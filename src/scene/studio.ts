import {
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  type Scene,
} from "three";
import { createLifecycle } from "../app/lifecycle.ts";
import { createLogger } from "../lib/logger.ts";
import { createBackline } from "./createBackline.ts";
import floorUrl from "./oak.jpg";
import wallUrl from "./studio.svg?no-inline";

const logger = createLogger("scene/studio.ts");

export function mountStudio(scene: Scene, render: () => void) {
  const lifecycle = createLifecycle();

  async function load(url: string) {
    const image = new Image();
    lifecycle.addCleanup(() => image.removeAttribute("src"));
    image.src = url;
    await image.decode();
    return image;
  }

  function surface(
    image: HTMLImageElement,
    width: number,
    height: number,
    repeats: number,
  ) {
    const map = new Texture(image);
    lifecycle.addCleanup(() => map.dispose());
    map.colorSpace = SRGBColorSpace;
    map.wrapS = map.wrapT = RepeatWrapping;
    map.repeat.set(
      repeats,
      (((repeats * height) / width) * image.width) / image.height,
    );
    map.needsUpdate = true;
    const geometry = new PlaneGeometry(width, height);
    lifecycle.addCleanup(() => geometry.dispose());
    const material = new MeshBasicMaterial({ map, toneMapped: false });
    lifecycle.addCleanup(() => material.dispose());
    return new Mesh(geometry, material);
  }

  // Install both surfaces together. Practice and the shadow receiver work without them.
  void Promise.all([load(floorUrl), load(wallUrl)])
    .then(([wood, studio]) => {
      if (lifecycle.signal.aborted) return;
      const floor = surface(wood, 100, 100, 12);
      floor.rotation.x = -Math.PI / 2;
      floor.rotation.z = Math.PI / 2;
      floor.position.y = -0.005;
      const wall = surface(studio, 84, 7, 3);
      wall.position.set(0, 3.49, -12);
      const equipment = createBackline();
      lifecycle.addCleanup(equipment.dispose);
      scene.add(floor, wall, equipment.group);
      lifecycle.addCleanup(() => scene.remove(floor, wall));
      render();
    })
    .catch((error: unknown) => {
      if (!lifecycle.signal.aborted)
        logger.error("Studio backdrop unavailable.", error);
    });
  return lifecycle;
}
