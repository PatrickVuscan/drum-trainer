import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
} from "three";
import { createLifecycle } from "../../app/lifecycle.ts";
import type { PieceId } from "../../domain/practiceNotes.ts";
import { KIT_COLORS } from "./colors.ts";

export function createSnare() {
  const lifecycle = createLifecycle();
  const group = new Group();
  const radius = 0.7;
  const shellHeight = 0.5;
  const headThickness = 0.02;

  const shellGeometry = new CylinderGeometry(radius, radius, shellHeight, 48);
  lifecycle.addCleanup(() => shellGeometry.dispose());
  const shellMaterial = new MeshStandardMaterial({
    color: KIT_COLORS.shell,
    roughness: 0.45,
  });
  lifecycle.addCleanup(() => shellMaterial.dispose());
  const shell = new Mesh(shellGeometry, shellMaterial);
  group.add(shell);

  const headGeometry = new CylinderGeometry(radius, radius, headThickness, 48);
  lifecycle.addCleanup(() => headGeometry.dispose());
  const headMaterial = new MeshStandardMaterial({ color: KIT_COLORS.head });
  lifecycle.addCleanup(() => headMaterial.dispose());
  const head = new Mesh(headGeometry, headMaterial);
  // Both positions are local to the group; keep the head on top of the shell.
  head.position.y = shellHeight / 2 + headThickness / 2;
  group.add(head);

  // Both rims share GPU resources, but each mesh has its own transform.
  const rimGeometry = new TorusGeometry(radius, 0.025, 12, 64);
  lifecycle.addCleanup(() => rimGeometry.dispose());
  const rimMaterial = new MeshStandardMaterial({
    color: KIT_COLORS.hardware,
    metalness: 0.5,
    roughness: 0.35,
  });
  lifecycle.addCleanup(() => rimMaterial.dispose());

  for (const y of [shellHeight / 2 + headThickness, -shellHeight / 2]) {
    const rim = new Mesh(rimGeometry, rimMaterial);
    // Toruses start in XY; a quarter turn around X puts them in XZ.
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y;
    group.add(rim);
  }

  return {
    group,
    pieceId: "snare" satisfies PieceId,
    dispose: lifecycle.dispose,
  };
}
