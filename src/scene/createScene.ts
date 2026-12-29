import {
  DirectionalLight,
  HemisphereLight,
  Mesh,
  ShadowMaterial,
  PlaneGeometry,
  Scene,
} from "three";
import { createLifecycle } from "../app/lifecycle.ts";
import { createKit } from "./kit/createKit.ts";
import { createThroneCamera, frameKit } from "./framing.ts";

export function createScene() {
  const lifecycle = createLifecycle();
  const scene = new Scene();
  const camera = createThroneCamera();

  try {
    const kit = createKit();
    lifecycle.addCleanup(kit.dispose);
    scene.add(kit.group);

    const floorGeometry = new PlaneGeometry(200, 200);
    lifecycle.addCleanup(() => floorGeometry.dispose());
    const floorMaterial = new ShadowMaterial({
      color: 0x25180f,
      opacity: 0.42,
    });
    lifecycle.addCleanup(() => floorMaterial.dispose());
    const floor = new Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const light = new DirectionalLight(0xffebd1, 2.05);
    light.position.set(-8, 14, 0);
    light.target.position.z = -4;
    scene.add(light.target);
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    Object.assign(light.shadow.camera, {
      left: -11,
      right: 11,
      top: 11,
      bottom: -11,
      near: 0.5,
      far: 32,
    });
    light.shadow.normalBias = 0.014;
    light.shadow.radius = 2;
    const rim = new DirectionalLight(0xffefd8, 1.05);
    rim.position.set(3, 4, -4);
    lifecycle.addCleanup(() => rim.dispose());
    lifecycle.addCleanup(() => light.dispose());
    scene.add(light, rim, new HemisphereLight(0xe0efff, 0x665542, 0.55));

    return {
      scene,
      camera,
      kit,
      frame(aspect: number) {
        frameKit(camera, kit.group, aspect);
      },
      dispose: lifecycle.dispose,
    };
  } catch (error) {
    lifecycle.dispose();
    throw error;
  }
}
