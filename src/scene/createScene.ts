import {
  BoxGeometry,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
} from "three";
import { createLifecycle } from "../app/lifecycle.ts";

export function createScene() {
  const lifecycle = createLifecycle();
  const scene = new Scene();

  // The resize observer supplies the displayed aspect ratio before rendering.
  const camera = new PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(2, 1, 5);
  camera.lookAt(0, 0, 0);

  const geometry = new BoxGeometry(1, 1, 1);
  lifecycle.addCleanup(() => geometry.dispose());

  const material = new MeshStandardMaterial({ color: 0x68b8a5 });
  lifecycle.addCleanup(() => material.dispose());

  const cube = new Mesh(geometry, material);
  scene.add(cube);

  const light = new DirectionalLight(0xffffff, 3);
  light.position.set(3, 4, 5);
  scene.add(light);

  return { scene, camera, dispose: lifecycle.dispose };
}
