import {
  DirectionalLight,
  HemisphereLight,
  Mesh,
  ShadowMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
} from "three";
import { createLifecycle } from "../app/lifecycle.ts";
import { createKit } from "./kit/createKit.ts";
import { frameKit } from "./framing.ts";

export function createScene() {
  const lifecycle = createLifecycle();
  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.1, 100);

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
    light.position.set(-4, 7, 2);
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    Object.assign(light.shadow.camera, {
      left: -5,
      right: 5,
      top: 5,
      bottom: -5,
      near: 0.5,
      far: 20,
    });
    light.shadow.normalBias = 0.014;
    light.shadow.radius = 4;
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
