import {
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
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
    const floorMaterial = new MeshStandardMaterial({
      color: 0x454947,
      roughness: 1,
    });
    lifecycle.addCleanup(() => floorMaterial.dispose());
    const floor = new Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const light = new DirectionalLight(0xfff0d9, 3);
    light.position.set(-3, 7, 4);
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
    light.shadow.normalBias = 0.025;
    lifecycle.addCleanup(() => light.dispose());
    scene.add(light, new HemisphereLight(0xe0efff, 0x665542, 2));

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
