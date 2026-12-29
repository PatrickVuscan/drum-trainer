import { Color, Mesh, ShaderMaterial } from "three";
import type { Part } from "./part.ts";

// Reuse the playing surface so depth testing still hides the tint behind
// hoops, pedal grips and other hardware. Only the active overlay is drawn.
export function addHighlight(
  part: Part,
  surface: Mesh,
  radius: number | "pedal",
) {
  const tint = new Color();
  const opacity = { value: 0 };
  const material = part.own(
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      uniforms: {
        tint: { value: tint },
        opacity,
        radius: { value: radius === "pedal" ? 0 : radius },
      },
      vertexShader: `
      varying vec2 point;
      varying float facingUp;
      void main() {
        point = position.xz;
        facingUp = max(normal.y, 0.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
      fragmentShader: `
      uniform vec3 tint;
      uniform float opacity;
      uniform float radius;
      varying vec2 point;
      varying float facingUp;

      // Approximate the footboard's tapered sides and rounded toe in local space.
      float pedalEdge(vec2 p) {
        float along = -p.y;
        float width = 0.087 + 0.06 * clamp(along / 0.44, 0.0, 1.0);
        vec2 toe = vec2(p.x / width, max(along - 0.48, 0.0) / 0.24);
        return max(length(toe), 1.0 - along / 0.18);
      }

      void main() {
        float fade;
        if (radius > 0.0) {
          fade = smoothstep(0.35, 1.0, length(point) / radius);
        } else {
          // Spread the fade across the narrow board and leave its sides clear.
          fade = min(pedalEdge(point), 1.0) * facingUp;
        }
        gl_FragColor = vec4(tint, opacity * fade * fade);
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  const overlay = new Mesh(surface.geometry, material);
  overlay.visible = false;
  surface.add(overlay);

  return (result: "correct" | "wrong" | null, strength = 1) => {
    overlay.visible = result !== null && strength > 0;
    opacity.value = 0.84 * strength;
    if (result) tint.set(result === "correct" ? 0x51d88c : 0xed5367);
  };
}
