import type { addHighlight } from "./highlight.ts";
import { Group, Vector3 } from "three";
import { SHELL_FINISHES, type ShellFinish } from "./colors.ts";
import type { Mesh, MeshStandardMaterial } from "three";
import { createLifecycle } from "../../app/lifecycle.ts";
import type { HiHatState, PieceId } from "../../domain/practiceNotes.ts";
import { createCymbal } from "./createCymbal.ts";
import { createHiHat } from "./createHiHat.ts";
import { createDrum } from "./createDrum.ts";
import { createStand, createTomMount } from "./createHardware.ts";
import { createPedal } from "./createPedal.ts";
import {
  CYMBAL_LAYOUT,
  DRUM_LAYOUT,
  PEDAL_LAYOUT,
  KICK_LAYOUT,
} from "./layout.ts";

type TargetAction =
  { type: "strike"; pieceId: PieceId } | { type: "toggle-hi-hat" };
export type HitTarget = {
  id: PieceId | "kick-pedal" | "hi-hat-pedal";
  mesh: Mesh;
  setHighlight?: ReturnType<typeof addHighlight> | undefined;
  extraMeshes?: readonly Mesh[];
  action: TargetAction;
};

export function createKit() {
  const lifecycle = createLifecycle();
  const group = new Group();
  group.name = "drum-kit";
  lifecycle.addCleanup(() => group.removeFromParent());
  const hitTargets: HitTarget[] = [];

  function add<T extends { group: Group; dispose(): void }>(part: T): T {
    lifecycle.addCleanup(() => part.dispose());
    group.add(part.group);
    return part;
  }

  try {
    const shells: MeshStandardMaterial[] = [];
    const tomAttachments: Vector3[] = [];
    for (const placement of DRUM_LAYOUT) {
      const drum = add(createDrum(placement.radius, placement.depth));
      shells.push(drum.shellMaterial);
      drum.group.name = placement.id;
      drum.group.position.set(...placement.position);
      drum.group.rotation.set(placement.tilt, 0, placement.roll);
      if (placement.mount === "rack") {
        const side = placement.position[0] < KICK_LAYOUT.position[0] ? 1 : -1;
        tomAttachments.push(
          new Vector3(side * (placement.radius + 0.025), 0, 0)
            .applyEuler(drum.group.rotation)
            .add(drum.group.position),
        );
      } else {
        const stand = add(
          createStand(placement.position[1] - placement.depth / 2),
        );
        stand.group.position.set(
          placement.position[0],
          0,
          placement.position[2],
        );
      }
      hitTargets.push({
        id: placement.id,
        mesh: drum.hitTarget,
        setHighlight: drum.setHighlight,
        action: { type: "strike", pieceId: placement.id },
      });
    }

    const mountBase = new Vector3(...KICK_LAYOUT.position);
    mountBase.y += KICK_LAYOUT.radius;
    add(createTomMount(mountBase, tomAttachments));

    const kick = add(createDrum(KICK_LAYOUT.radius, KICK_LAYOUT.depth));
    shells.push(kick.shellMaterial);
    kick.group.name = "kick";
    kick.group.position.fromArray(KICK_LAYOUT.position);
    kick.group.rotation.x = Math.PI / 2;
    hitTargets.push({
      id: "kick",
      mesh: kick.hitTarget,
      setHighlight: kick.setHighlight,
      action: { type: "strike", pieceId: "kick" },
    });
    // The kick's head faces the drummer; two low supports anchor the shell.
    for (const x of [-0.53, 0.63]) {
      const support = add(createStand(0.3, 0.19));
      support.group.position.set(x, 0, -0.17);
    }

    const cymbals = new Map<PieceId, (x: number, z: number) => void>();
    let setHiHatLift: (amount: number) => void = () => {};
    let setKickPress: (amount: number) => void = () => {};
    for (const placement of CYMBAL_LAYOUT) {
      if (placement.id === "hi-hat") {
        const hiHat = add(
          createHiHat(
            placement.radius,
            placement.position[1],
            placement.tilt,
            placement.pedalYaw,
          ),
        );
        hiHat.group.name = "hi-hat";
        hiHat.group.position.set(
          placement.position[0],
          0,
          placement.position[2],
        );
        hitTargets.push(
          {
            id: "hi-hat",
            mesh: hiHat.cymbalTarget,
            setHighlight: hiHat.setHighlight,
            extraMeshes: hiHat.extraTargets,
            action: { type: "strike", pieceId: "hi-hat" },
          },
          {
            id: "hi-hat-pedal",
            mesh: hiHat.pedalTarget,
            action: { type: "toggle-hi-hat" },
          },
        );
        setHiHatLift = hiHat.setLift;
        cymbals.set(placement.id, hiHat.setTilt);
        continue;
      }
      const cymbal = add(createCymbal(placement.radius));
      cymbals.set(placement.id, cymbal.setTilt);
      cymbal.group.name = placement.id;
      cymbal.group.position.fromArray(placement.position);
      cymbal.group.rotation.set(placement.tilt, 0, placement.roll);
      const stand = add(createStand(placement.position[1]));
      stand.group.position.set(placement.position[0], 0, placement.position[2]);
      hitTargets.push({
        id: placement.id,
        mesh: cymbal.hitTarget,
        setHighlight: cymbal.setHighlight,
        action: { type: "strike", pieceId: placement.id },
      });
    }

    for (const placement of PEDAL_LAYOUT) {
      const pedal = add(createPedal(true));
      setKickPress = pedal.setPress;
      pedal.group.name = placement.id;
      pedal.group.position.fromArray(placement.position);
      pedal.group.rotation.y = placement.yaw;
      hitTargets.push({
        id: placement.id,
        mesh: pedal.hitTarget,
        setHighlight: pedal.setHighlight,
        action: { type: "strike", pieceId: "kick" },
      });
    }

    return {
      group,
      hitTargets: hitTargets as readonly HitTarget[],
      setShellFinish(finish: ShellFinish) {
        if (lifecycle.signal.aborted) return;
        for (const shell of shells) shell.setValues(SHELL_FINISHES[finish]);
      },
      cymbals,
      setKickPress,
      setHiHatLift,
      setHiHatState(state: HiHatState) {
        if (!lifecycle.signal.aborted) setHiHatLift(state === "open" ? 1 : 0);
      },
      dispose: lifecycle.dispose,
    };
  } catch (error) {
    lifecycle.dispose();
    throw error;
  }
}
