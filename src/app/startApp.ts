import { createPractice } from "../practice/createPractice.ts";
import type { HiHatState, PracticeNote } from "../domain/practiceNotes.ts";
import type { HitTarget } from "../scene/kit/createKit.ts";
import { mountPointerPicking } from "../input/pointerPicking.ts";
import "./app.css";
import { showLoadingStatus } from "../loading/status.ts";
import { mountNotationView } from "../notation/mountNotationView.ts";
import { createLifecycle } from "./lifecycle.ts";
import { createDrumAudio } from "../audio/audio.ts";
import { resolveSamples } from "../audio/samples.ts";
import { mountSoundControl } from "../ui/soundControl.ts";
import { mountFinishSelector } from "../ui/finishSelector.ts";
import { mountPracticeOptions } from "../ui/practiceOptions.ts";
import { mountScene } from "../scene/mountScene.ts";
import { createLogger } from "../lib/logger.ts";

const logger = createLogger("app/startApp.ts");

type App = { dispose(): void };

export function startApp(): App {
  const status = document.querySelector<HTMLElement>("#loading-status");

  if (!status) {
    throw new Error("The application loading status is missing.");
  }
  const audioContainer = document.querySelector<HTMLElement>("#sound-control");
  if (!audioContainer) throw new Error("The audio container is missing.");
  const notationContainer = document.querySelector<HTMLElement>("#notation");
  if (!notationContainer) throw new Error("The notation container is missing.");
  const sceneContainer = document.querySelector<HTMLElement>("#scene-preview");
  if (!sceneContainer) throw new Error("The scene container is missing.");

  const preview = document.querySelector<HTMLDivElement>("#practice-note");
  if (!preview) throw new Error("The practice note container is missing.");

  const header = document.querySelector<HTMLElement>(".app-header");
  if (!header) throw new Error("The app header is missing.");

  const lifecycle = createLifecycle();
  try {
    const audio = createDrumAudio(resolveSamples(import.meta.env.BASE_URL));
    lifecycle.addCleanup(audio.dispose);
    lifecycle.addCleanup(mountSoundControl(audioContainer, audio).dispose);

    let scene: ReturnType<typeof mountScene>;
    try {
      scene = mountScene(sceneContainer);
      lifecycle.addCleanup(scene.dispose);
    } catch (error) {
      logger.error("Scene initialization failed.", error);
      showLoadingStatus(
        status,
        "error",
        "The 3D preview requires WebGL 2. Try a current browser with hardware acceleration enabled, then reload this page.",
      );
      return lifecycle;
    }

    const selector = mountFinishSelector(header, scene.setShellFinish);
    lifecycle.addCleanup(selector.dispose);

    lifecycle.addCleanup(
      mountPracticeOptions(header, scene.setLabels, scene.setAdditionalFeedback)
        .dispose,
    );

    const notation = mountNotationView(preview, notationContainer);
    lifecycle.addCleanup(notation.dispose);
    showLoadingStatus(status, "loading", "Loading kit and notation…");
    void Promise.all([scene.ready, notation.ready])
      .then(() => {
        if (lifecycle.signal.aborted) return;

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
              scene.setHiHatState(hiHatState);
              displayedHiHat = hiHatState;
            }
            scene.setFeedback(feedback);
          },
        );
        lifecycle.addCleanup(practice.dispose);

        function activateTarget(target: HitTarget) {
          const { action } = target;
          if (action.type === "toggle-hi-hat") practice.toggleHiHat();
          else {
            const { pieceId } = action;
            audio.strike(
              pieceId === "hi-hat" ? `hi-hat-${displayedHiHat}` : pieceId,
            );
            practice.strike(pieceId, target);
          }
        }
        const picking = mountPointerPicking(
          scene.canvas,
          scene.camera,
          scene.hitTargets,
          activateTarget,
        );
        lifecycle.addCleanup(picking.dispose);
        scene.connectKitControls(activateTarget);
        showLoadingStatus(status, "ready", "");
        status.hidden = true;
        lifecycle.addCleanup(() => {
          status.hidden = false;
        });
      })
      .catch((error: unknown) => {
        if (lifecycle.signal.aborted) return;
        logger.error("Practice initialization failed.", error);
        showLoadingStatus(
          status,
          "error",
          "The kit or notation could not load. Check your connection and WebGL support, then reload to retry.",
        );
      });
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
