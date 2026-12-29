import type { Vector3 } from "three";
import { createPractice } from "../practice/createPractice.ts";
import type { HiHatState, PracticeNote } from "../domain/practiceNotes.ts";
import type { HitTarget } from "../scene/kit/createKit.ts";
import { mountPointerPicking } from "../input/pointerPicking.ts";
import "./app.css";
import { mountLoadingStatus } from "../loading/status.ts";
import { mountNotationView } from "../notation/mountNotationView.ts";
import { createLifecycle } from "./lifecycle.ts";
import { createDrumAudio } from "../audio/audio.ts";
import { resolveSamples } from "../audio/samples.ts";
import { mountSettings } from "../ui/settings.ts";
import { mountScene } from "../scene/mountScene.ts";
import { DEFAULT_FINISH } from "../scene/kit/colors.ts";
import { createLogger } from "../lib/logger.ts";

const logger = createLogger("app/startApp.ts");

type App = { dispose(): void };

function requireElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing application element: ${selector}`);
  return element;
}

export function startApp(): App {
  const status = requireElement("#loading-status");
  const notationContainer = requireElement("#notation");
  const sceneContainer = requireElement("#scene-preview");
  const preview = requireElement<HTMLDivElement>("#practice-note");
  const trigger = requireElement<HTMLButtonElement>(".settings-trigger");
  const dialog = requireElement<HTMLDialogElement>(".settings-dialog");

  const lifecycle = createLifecycle();
  try {
    const audio = createDrumAudio(resolveSamples(import.meta.env.BASE_URL));
    lifecycle.addCleanup(audio.dispose);

    function enableSoundOnClick(event: MouseEvent) {
      if (!event.isTrusted) return;
      document.removeEventListener("click", enableSoundOnClick, true);
      if (audio.getStatus().phase === "off") void audio.enable();
    }
    // On touch, Safari grants activation at the end of the tap.
    document.addEventListener("click", enableSoundOnClick, {
      capture: true,
      signal: lifecycle.signal,
    });

    const loading = mountLoadingStatus(status);
    lifecycle.addCleanup(loading.dispose);

    let attempt: ReturnType<typeof createLifecycle> | undefined;
    let scene: ReturnType<typeof mountScene> | undefined;
    let finish = DEFAULT_FINISH;
    let labels = false;
    let reducedMotion = false;
    let additionalFeedback = false;
    let practiceReady = false;
    let usableLayout = true;
    lifecycle.addCleanup(() => attempt?.dispose());

    lifecycle.addCleanup(
      mountSettings(trigger, dialog, {
        audio,
        setFinish(value) {
          finish = value;
          scene?.setShellFinish(value);
        },
        setLabels(value) {
          labels = value;
          scene?.setLabels(value);
        },
        setReducedMotion(value) {
          reducedMotion = value;
          scene?.setReducedMotion(value);
        },
        setAdditionalFeedback(value) {
          additionalFeedback = value;
          scene?.setAdditionalFeedback(value);
        },
      }).dispose,
    );

    function updateLayout() {
      if (lifecycle.signal.aborted || !practiceReady) return;
      const bounds = sceneContainer.getBoundingClientRect();
      usableLayout =
        bounds.width >= 320 &&
        bounds.height >= 160 &&
        window.innerHeight >= 280;
      sceneContainer.inert = !usableLayout;
      loading.show(
        usableLayout ? "ready" : "guidance",
        usableLayout
          ? ""
          : "Enlarge the window or rotate your device to make room for the kit.",
      );
    }

    const layoutObserver = new ResizeObserver(updateLayout);
    layoutObserver.observe(sceneContainer);
    lifecycle.addCleanup(() => {
      layoutObserver.disconnect();
      sceneContainer.inert = false;
    });
    window.addEventListener("resize", updateLayout, {
      signal: lifecycle.signal,
    });

    async function loadPractice() {
      const current = createLifecycle();
      attempt = current;
      practiceReady = false;
      sceneContainer.inert = true;
      loading.show("loading", "Loading kit and notation…");
      let failureMessage =
        "The 3D kit is unavailable. Check that your browser supports WebGL 2 and has hardware acceleration enabled.";

      function fail(error: unknown) {
        if (current.signal.aborted) return;
        logger.error("Practice became unavailable.", error);
        practiceReady = false;
        sceneContainer.inert = true;
        scene = undefined;
        try {
          current.dispose();
        } catch (cleanupError) {
          logger.error("Practice cleanup failed.", cleanupError);
        }
        loading.show("error", failureMessage, () => void loadPractice());
      }

      try {
        const mountedScene = mountScene(sceneContainer, (error) => {
          failureMessage =
            "The 3D kit stopped rendering. Retry to restart the kit.";
          fail(error);
        });
        scene = mountedScene;
        current.addCleanup(mountedScene.dispose);
        mountedScene.setShellFinish(finish);
        mountedScene.setLabels(labels);
        mountedScene.setReducedMotion(reducedMotion);
        mountedScene.setAdditionalFeedback(additionalFeedback);
        const notation = mountNotationView(preview, notationContainer);
        current.addCleanup(notation.dispose);

        await Promise.all([
          mountedScene.ready,
          notation.ready.catch((error: unknown) => {
            if (!current.signal.aborted) {
              failureMessage =
                "The drum notation could not load. Check your connection and retry.";
              fail(error);
            }
          }),
        ]);
        if (current.signal.aborted) return;

        let displayedNote: PracticeNote | undefined;
        let displayedHiHat: HiHatState = "closed";
        const practice = createPractice<HitTarget>(
          ({ note, hiHatState, feedback }) => {
            if (
              (displayedNote && note !== displayedNote) ||
              (displayedHiHat === "open" && hiHatState === "closed")
            ) {
              audio.chokeHiHat();
            }
            if (note !== displayedNote) {
              notation.showNote(note);
              displayedNote = note;
            }
            if (hiHatState !== displayedHiHat) {
              mountedScene.setHiHatState(hiHatState);
              displayedHiHat = hiHatState;
            }
            mountedScene.setFeedback(feedback);
          },
        );
        current.addCleanup(practice.dispose);

        function activateTarget(target: HitTarget, point?: Vector3) {
          if (current.signal.aborted || !practiceReady || !usableLayout) return;
          const { action } = target;
          if (action.type === "toggle-hi-hat") practice.toggleHiHat();
          else {
            const { pieceId } = action;
            audio.strike(
              pieceId === "hi-hat" ? `hi-hat-${displayedHiHat}` : pieceId,
            );
            mountedScene.strike(target, point);
            practice.strike(pieceId, target);
          }
        }
        const picking = mountPointerPicking(
          mountedScene.canvas,
          mountedScene.camera,
          mountedScene.hitTargets,
          activateTarget,
        );
        current.addCleanup(picking.dispose);
        mountedScene.connectKitControls(activateTarget);
        document.addEventListener(
          "visibilitychange",
          () => {
            if (!document.hidden) practice.reconcileFeedback();
          },
          { signal: current.signal },
        );
        practiceReady = true;
        updateLayout();
      } catch (error) {
        fail(error);
      }
    }

    document.addEventListener(
      "visibilitychange",
      () => audio.setPageVisible(!document.hidden),
      { signal: lifecycle.signal },
    );
    void loadPractice();
    return lifecycle;
  } catch (error) {
    try {
      lifecycle.dispose();
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Application startup and cleanup failed.",
      );
    }
    throw error;
  }
}
