import { PMREMGenerator } from "three";
import type { WebGLRenderer } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// Procedural surroundings give metal visible reflections without an image asset.
export function createStudioEnvironment(renderer: WebGLRenderer) {
  const room = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  try {
    const environment = generator.fromScene(room, 0.04);
    return {
      texture: environment.texture,
      dispose: () => environment.dispose(),
    };
  } finally {
    generator.dispose();
    room.dispose();
  }
}
