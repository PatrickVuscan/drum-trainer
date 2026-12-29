import { Group, Vector3 } from "three";
import { createLifecycle } from "../../app/lifecycle.ts";
import { createCymbal } from "./createCymbal.ts";
import { createStand } from "./createHardware.ts";
import { createPedal } from "./createPedal.ts";

// The pedal is anchored to the post, so its angle cannot disconnect the base.
export function createHiHat(
  radius: number,
  height: number,
  tilt: number,
  yaw: number,
) {
  const lifecycle = createLifecycle();
  const group = new Group();
  lifecycle.addCleanup(() => group.removeFromParent());
  try {
    const stand = createStand(height);
    lifecycle.addCleanup(stand.dispose);
    // Leave a gap between the front legs for the footboard.
    stand.group.rotation.y = yaw + Math.PI / 3;
    group.add(stand.group);

    const cymbal = createCymbal(radius, true);
    lifecycle.addCleanup(cymbal.dispose);
    cymbal.group.position.y = height;
    cymbal.group.rotation.x = tilt;
    group.add(cymbal.group);

    const pedal = createPedal(false);
    lifecycle.addCleanup(pedal.dispose);
    pedal.group.rotation.y = yaw;
    pedal.group.position
      .copy(pedal.standAnchor)
      .applyAxisAngle(new Vector3(0, 1, 0), yaw)
      .negate();
    group.add(pedal.group);

    return {
      group,
      setHighlight: cymbal.setHighlight,
      cymbalTarget: cymbal.hitTarget,
      extraTargets: cymbal.extraTargets,
      pedalTarget: pedal.hitTarget,
      setTilt: cymbal.setTilt,
      setLift(this: void, amount: number) {
        pedal.setPress(1 - amount);
        cymbal.setLift(amount);
      },
      dispose: lifecycle.dispose,
    };
  } catch (error) {
    lifecycle.dispose();
    throw error;
  }
}
