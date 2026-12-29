import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  DataTexture,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { addGuitar } from "./guitar.ts";
import { createPart, span } from "./kit/part.ts";

type Point = [number, number, number];

// Static scenery only. Nothing in this group participates in kit fitting or picking.
export function createBackline() {
  const part = createPart();
  const black = part.material(0x18191d);
  const cloth = part.material(0x393333);
  const chrome = part.material(0xa9adaf, 0.72, 0.32);
  const brass = part.material(0xd7a260, 0.45);
  const ivory = part.material(0xfff2db);
  const cube = part.own(new BoxGeometry());
  const cylinder = part.own(new CylinderGeometry(1, 1, 1, 16));

  function station(x: number, z: number, yaw: number) {
    const group = new Group();
    group.position.set(x, 0, z);
    group.rotation.y = yaw;
    part.group.add(group);
    return group;
  }

  // The player stands on the keyboard's local -Z side and looks across the keys.
  function facingCenter(x: number, z: number) {
    return station(x, z, Math.atan2(-x, -2.8 - z));
  }

  function box(group: Group, color: Material, size: Point, at: Point) {
    const mesh = part.mesh(cube, color);
    mesh.scale.set(...size);
    mesh.position.set(...at);
    group.add(mesh);
    return mesh;
  }

  function rod(
    group: Group,
    color: Material,
    radius: number,
    start: Point,
    end: Point,
  ) {
    const a = new Vector3(...start);
    const b = new Vector3(...end);
    const mesh = part.mesh(cylinder, color);
    mesh.scale.set(radius, a.distanceTo(b), radius);
    span(mesh, a, b);
    group.add(mesh);
  }

  // Convert the plugs and hanging sections from each station's axes to the room.
  function roomPoints(group: Group, points: Point[]) {
    return points.map((point) => group.localToWorld(new Vector3(...point)));
  }

  function cable(points: Vector3[]) {
    const path = new CatmullRomCurve3(points);
    part.mesh(new TubeGeometry(path, points.length * 8, 0.019, 8), black);
  }

  function amp(group: Group, bass: boolean) {
    const h = bass ? 1.85 : 1.35;
    box(group, black, [1.65, h, 0.85], [0, h / 2, 0]);
    box(group, brass, [1.52, h - 0.33, 0.03], [0, h / 2 - 0.09, 0.43]);
    box(group, cloth, [1.48, h - 0.37, 0.03], [0, h / 2 - 0.09, 0.45]);
    box(group, brass, [1.48, 0.14, 0.03], [0, h - 0.15, 0.43]);
    for (let i = -2; i <= 2; i++) {
      rod(
        group,
        black,
        0.05,
        [i * 0.18, h - 0.15, 0.45],
        [i * 0.18, h - 0.15, 0.52],
      );
    }
    box(group, black, [0.56, 0.09, 0.14], [0, h + 0.04, 0]);
    if (bass) {
      for (const x of [-0.36, 0.36])
        for (const y of [0.48, 1.18]) {
          rod(group, black, 0.32, [x, y, 0.46], [x, y, 0.48]);
          rod(group, cloth, 0.13, [x, y, 0.48], [x, y, 0.5]);
        }
    } else {
      box(group, ivory, [0.49, 0.09, 0.04], [0, 0.89, 0.48]);
    }
    function input(x: number) {
      const y = h - 0.15;
      rod(group, chrome, 0.059, [x, y, 0.44], [x, y, 0.56]);
      rod(group, black, 0.044, [x, y, 0.56], [x, y, 0.69]);
      return roomPoints(group, [
        [x, 0.02, 1.11],
        [x, 0.06, 0.94],
        [x, 0.22, 0.86],
        [x, y - 0.2, 0.82],
        [x, y - 0.05, 0.79],
        [x, y, 0.69],
      ]);
    }
    return { left: input(-0.61), right: input(0.61) };
  }

  function guitar(group: Group, bass: boolean) {
    addGuitar(part, group, bass);
    for (const side of [-1, 1]) {
      rod(group, black, 0.035, [0, 0.57, -0.3], [side * 0.4, 0.035, 0.24]);
      rod(
        group,
        black,
        0.04,
        [side * 0.21, 0.24, -0.31],
        [side * 0.21, 0.24, 0.22],
      );
    }
    rod(group, black, 0.04, [0, 0.04, -0.45], [0, 1.46, -0.05]);
    return roomPoints(group, [
      [0.26, 0.42, 0.13],
      [0.28, 0.37, 0.23],
      [0.32, 0.11, 0.29],
      [0.4, 0.025, 0.34],
      [0.54, 0.02, 0.41],
    ]);
  }

  function piano(group: Group) {
    const seat = new Group();
    seat.position.z = -1.12;
    seat.scale.setScalar(0.86);
    group.add(seat);
    stool(seat);

    for (const side of [-1, 1]) {
      rod(group, black, 0.065, [side, 0.06, 0], [-side, 1.56, 0]);
      rod(group, black, 0.065, [side, 0.065, -0.47], [side, 0.065, 0.47]);
    }
    box(group, black, [3.35, 0.23, 0.92], [0, 1.66, 0]);
    box(group, part.material(0x882a22), [3.39, 0.09, 0.93], [0, 1.59, 0]);
    box(group, ivory, [3, 0.08, 0.55], [0, 1.81, -0.16]);
    for (let i = 1; i < 35; i++) {
      if (i % 7 === 3 || i % 7 === 0) continue;
      box(
        group,
        black,
        [0.047, 0.038, 0.34],
        [1.5 - (i * 3) / 35, 1.868, -0.05],
      );
    }
    box(group, chrome, [0.45, 0.03, 0.18], [0, 1.79, 0.28]);
    rod(group, chrome, 0.047, [1.28, 1.69, 0.45], [1.28, 1.69, 0.6]);
    return roomPoints(group, [
      [1.28, 1.69, 0.6],
      [1.28, 1.62, 0.74],
      [1.33, 0.85, 0.83],
      [1.49, 0.15, 0.87],
      [1.62, 0.024, 0.88],
      [1.87, 0.02, 0.9],
    ]);
  }

  function condenser(stand: Group) {
    const mic = new Group();
    stand.add(mic);
    mic.position.set(0.83, 3.05, -0.32);
    mic.scale.setScalar(0.58);
    mic.rotation.z = -0.14;

    const nickel = part.material(0xe8daca, 0.58, 0.34);
    const body = part.mesh(new CylinderGeometry(0.15, 0.126, 0.58, 32), nickel);
    body.position.y = 0.11;
    mic.add(body);
    rod(mic, black, 0.151, [0, 0.36, 0], [0, 0.375, 0]);
    rod(mic, nickel, 0.157, [0, 0.375, 0], [0, 0.43, 0]);
    rod(mic, nickel, 0.079, [0, -0.18, 0], [0, -0.26, 0]);
    rod(mic, black, 0.058, [0, -0.26, 0], [0, -0.4, 0]);
    box(
      mic,
      part.material(0x403164),
      [0.066, 0.066, 0.014],
      [0, 0.105, 0.14],
    ).rotation.z = Math.PI / 4;

    // Filter the grille weave into a single tone at practice distance.
    const weave = new Uint8Array(4 * 4 * 4);
    for (let i = 0; i < 16; i++) {
      const value = i % 2 === 0 || Math.floor(i / 4) % 2 === 0 ? 182 : 22;
      weave.set([value, value, value, 255], 4 * i);
    }
    const map = part.own(new DataTexture(weave, 4, 4));
    map.wrapS = map.wrapT = RepeatWrapping;
    map.repeat.set(11, 16);
    map.generateMipmaps = true;
    map.minFilter = LinearMipmapLinearFilter;
    map.needsUpdate = true;
    const meshMetal = part.material(0xcdbfad, 0.52, 0.46);
    meshMetal.map = map;
    const grille = part.mesh(
      new RoundedBoxGeometry(0.298, 0.41, 0.227, 4, 0.078),
      meshMetal,
    );
    grille.position.y = 0.61;
    mic.add(grille);
    const frame = part.mesh(
      new RoundedBoxGeometry(0.307, 0.424, 0.026, 4, 0.012),
      nickel,
    );
    frame.position.y = 0.61;
    mic.add(frame);

    // A hoop on the boom supports the elastic suspension around the capsule.
    const hoop = part.mesh(new TorusGeometry(0.31, 0.016, 8, 40), nickel);
    hoop.rotation.x = Math.PI / 2;
    mic.add(hoop);
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const anchor: Point = [0.31 * Math.cos(angle), 0, 0.31 * Math.sin(angle)];
      for (const side of [-1, 1]) {
        const tip: Point = [
          0.24 * Math.cos(angle + (side * Math.PI) / 6),
          side * 0.22,
          0.24 * Math.sin(angle + (side * Math.PI) / 6),
        ];
        rod(mic, nickel, 0.011, anchor, tip);
        rod(mic, chrome, 0.009, tip, [
          0.135 * Math.cos(angle),
          side * 0.145,
          0.135 * Math.sin(angle),
        ]);
      }
    }
    // Attach the boom to the hoop in stand space, including the mic's tilt and scale.
    mic.updateMatrix();
    const joint = new Vector3(-0.31, 0, 0).applyMatrix4(mic.matrix);
    rod(stand, chrome, 0.026, [-0.33, 2.84, 0.16], joint.toArray());
    return roomPoints(mic, [[0, -0.4, 0]]);
  }

  function vocals(group: Group) {
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3;
      rod(
        group,
        black,
        0.036,
        [0, 0.36, 0],
        [0.63 * Math.sin(angle), 0.04, 0.63 * Math.cos(angle)],
      );
    }
    rod(group, black, 0.047, [0, 0.22, 0], [0, 1.78, 0]);
    rod(group, chrome, 0.033, [0, 1.78, 0], [0, 2.89, 0]);
    rod(group, black, 0.066, [0, 2.845, 0], [0, 2.99, 0]);
    return [
      ...condenser(group),
      ...roomPoints(group, [
        [0.65, 2.2, -0.23],
        [0, 1.78, 0],
        [0.1, 0.19, 0],
        [0.24, 0.03, 0.17],
        [0.53, 0.02, 0.22],
      ]),
    ];
  }

  function stool(group: Group) {
    rod(group, black, 0.55, [0, 1.14, 0], [0, 1.34, 0]);
    rod(group, chrome, 0.52, [0, 1.08, 0], [0, 1.14, 0]);
    const ring = part.mesh(new TorusGeometry(0.43, 0.026, 8, 32), chrome);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.41;
    group.add(ring);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        rod(
          group,
          chrome,
          0.036,
          [x * 0.36, 0.035, z * 0.36],
          [x * 0.24, 1.12, z * 0.24],
        );
      }
  }

  try {
    const guitarAmp = amp(facingCenter(-8.15, -10.85), false);
    const bassAmp = amp(facingCenter(8.15, -10.85), true);
    cable([
      ...piano(facingCenter(-4.58, -2.25)),
      new Vector3(-4.2, 0.02, -5.55),
      new Vector3(-6.12, 0.02, -6.84),
      new Vector3(-7.82, 0.02, -8.14),
      ...guitarAmp.left,
    ]);
    cable([
      ...vocals(station(-0.65, -9.1, -0.28)),
      new Vector3(1.35, 0.02, -9.15),
      new Vector3(3.7, 0.02, -10.53),
      new Vector3(5.98, 0.02, -10.65),
      ...bassAmp.left,
    ]);
    cable([
      ...guitar(facingCenter(-5, -8.5), false),
      new Vector3(-4.7, 0.02, -7.63),
      new Vector3(-5.98, 0.02, -7.86),
      ...guitarAmp.right,
    ]);
    cable([
      ...guitar(facingCenter(5, -8.5), true),
      new Vector3(5.97, 0.02, -7.75),
      new Vector3(7.49, 0.02, -8.32),
      ...bassAmp.right,
    ]);
    stool(station(5.5, -3.6, -0.3));
    return part;
  } catch (error) {
    part.dispose();
    throw error;
  }
}
