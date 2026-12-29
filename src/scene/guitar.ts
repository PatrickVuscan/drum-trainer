import {
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  Shape,
  SRGBColorSpace,
} from "three";
import type { Part } from "./kit/part.ts";

function outline(bass: boolean) {
  const body = new Shape();
  body.moveTo(0, 0);
  body.bezierCurveTo(-0.55, 0, -0.53, 0.3, -0.39, 0.58);
  body.bezierCurveTo(-0.26, 0.87, -0.53, 1.14, -0.34, bass ? 1.43 : 1.31);
  body.bezierCurveTo(-0.22, bass ? 1.5 : 1.35, -0.36, 1.04, -0.08, 1.09);
  body.lineTo(0.08, 1.09);
  body.bezierCurveTo(0.17, 0.91, 0.32, 0.97, 0.33, 1.1);
  body.bezierCurveTo(0.36, 1.19, 0.46, 1.03, 0.36, 0.83);
  body.bezierCurveTo(0.22, 0.59, 0.46, 0.53, 0.46, bass ? 0.12 : 0.26);
  body.bezierCurveTo(0.46, bass ? -0.1 : 0.04, 0.23, 0, 0, 0);
  return body;
}

// Draw small hardware in local XY so the strings and frets filter together at a distance.
function paintInstrument(body: Shape, nut: number, bass: boolean) {
  const canvas = document.createElement("canvas");
  const scale = 400;
  canvas.width = 440;
  canvas.height = 1360;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw instrument finish.");
  ctx.setTransform(scale, 0, 0, -scale, canvas.width / 2, canvas.height - 24);
  ctx.fillStyle = bass ? "#00869b" : "#dd8437";
  ctx.fillRect(-0.55, -0.06, 1.1, 1.6);
  if (!bass) {
    ctx.beginPath();
    for (const point of body.getPoints()) ctx.lineTo(point.x, point.y);
    ctx.closePath();
    ctx.lineJoin = "round";
    for (let i = 20; i > 0; i--) {
      ctx.lineWidth = i * 0.02;
      ctx.strokeStyle = i > 12 ? "#8d23151e" : "#09091239";
      ctx.stroke();
    }
  }

  ctx.fillStyle = "#f9e8bd";
  ctx.beginPath();
  ctx.moveTo(-0.16, 1.05);
  ctx.bezierCurveTo(-0.06, 1.02, 0.29, 0.8, 0.34, 1.09);
  ctx.bezierCurveTo(0.4, 0.98, 0.27, 0.8, 0.3, 0.66);
  if (bass) {
    ctx.lineTo(0.16, 0.48);
    ctx.bezierCurveTo(-0.4, 0.5, -0.1, 0.54, -0.16, 1.05);
  } else {
    ctx.bezierCurveTo(0.34, 0.48, 0.54, 0.1, 0.29, 0.33);
    ctx.bezierCurveTo(0.07, 0.53, -0.37, 0.17, -0.19, 0.65);
    ctx.quadraticCurveTo(-0.12, 0.85, -0.16, 1.05);
  }
  ctx.fill();

  ctx.fillStyle = "#edba74";
  ctx.fillRect(-0.23, nut - 0.01, 0.46, 0.62);
  ctx.fillStyle = bass ? "#e6ae68" : "#271b1b";
  ctx.fillRect(-0.09, 0.87, 0.18, nut - 0.87);
  const bridge = bass ? 0.17 : 0.34;
  const fret = (n: number) => bridge + (nut - bridge) * 2 ** (-n / 12);
  for (let i = 0; fret(i) > 0.87; i++) {
    ctx.fillStyle = bass ? "#79502d" : "#c8bfb0";
    ctx.fillRect(-0.09, fret(i), 0.18, 0.008);
    if ([3, 5, 7, 9, 12, 15, 17, 19, 21].includes(i)) {
      ctx.beginPath();
      ctx.arc(0, (fret(i) + fret(i - 1)) / 2, 0.014, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  const strings = bass ? 4 : 6;
  for (const y of bass ? [0.37, 0.62] : [0.49, 0.66, 0.83]) {
    ctx.save();
    ctx.translate(0, y);
    if (y === 0.49) ctx.rotate(-0.15);
    ctx.fillStyle = bass ? "#130f13" : "#fffdf2";
    ctx.beginPath();
    ctx.roundRect(-0.125, -0.032, 0.25, 0.064, 0.023);
    ctx.fill();
    ctx.strokeStyle = "#776957";
    ctx.lineWidth = 0.005;
    ctx.stroke();
    ctx.fillStyle = bass ? "#88878a" : "#494441";
    for (let i = 0; i < strings; i++) {
      ctx.beginPath();
      ctx.arc(-0.09 + (i * 0.18) / (strings - 1), 0, 0.01, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = bass ? "#c5bfb7" : "#282324";
  ctx.fillRect(-0.125, bridge - 0.055, 0.25, 0.11);
  ctx.beginPath();
  if (bass) {
    ctx.moveTo(0.16, 0.48);
    ctx.lineTo(0.3, 0.66);
    ctx.lineTo(0.42, 0.16);
    ctx.quadraticCurveTo(0.38, 0.09, 0.2, 0.44);
  } else {
    ctx.ellipse(0.26, 0.2, 0.1, 0.046, -0.55, 0, 2 * Math.PI);
  }
  ctx.fill();

  for (let i = 0; i < strings; i++) {
    const t = i / (strings - 1);
    const x = -0.09 + 0.18 * t;
    const post = nut + 0.085 + t * 0.34;
    ctx.fillStyle = bass ? "#5c5549" : "#989494";
    ctx.fillRect(x - 0.012, bridge - 0.035, 0.024, 0.074);
    ctx.strokeStyle = bass ? "#80735e" : "#c1bec1";
    ctx.lineWidth = bass ? 0.007 : 0.004;
    ctx.beginPath();
    ctx.moveTo(x, bridge);
    ctx.lineTo(x * 0.6, post);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x * 0.6, post, 0.018, 0, 2 * Math.PI);
    ctx.fillStyle = "#403f42";
    ctx.fill();
    ctx.strokeStyle = "#ced0d2";
    ctx.stroke();
  }

  // ExtrudeGeometry uses the shape's XY coordinates for cap UVs.
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.repeat.set(scale / canvas.width, scale / canvas.height);
  map.offset.set(0.5, 24 / canvas.height);
  return map;
}

export function addGuitar(part: Part, stand: Group, bass: boolean) {
  const instrument = new Group();
  stand.add(instrument);
  instrument.position.y = 0.22;
  instrument.rotation.x = -0.09;
  const body = outline(bass);
  const nut = bass ? 2.74 : 2.35;
  const finish = part.material(0xffffff, bass ? 0.22 : 0.08, 0.28);
  finish.map = part.own(paintInstrument(body, nut, bass));

  function carve(
    shape: Shape,
    depth: number,
    z: number,
    bevelSize: number,
    edge: number,
  ) {
    const geometry = new ExtrudeGeometry(shape, {
      depth,
      bevelSize,
      bevelThickness: bevelSize,
      bevelSegments: 3,
      curveSegments: 12,
    });
    // Keep the sides a solid color rather than wrapping the face artwork over the rim.
    const mesh = new Mesh(part.own(geometry), [
      finish,
      part.material(edge, 0.12, 0.26),
    ]);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.z = z;
    instrument.add(mesh);
  }
  carve(body, 0.13, 0, 0.022, bass ? 0x006676 : 0x140e14);
  const neck = new Shape();
  neck.moveTo(-0.08, 0.88);
  neck.lineTo(-0.061, nut);
  neck.lineTo(-0.1, nut + 0.045);
  neck.lineTo(0.035, nut + 0.46);
  neck.bezierCurveTo(0.09, nut + 0.61, 0.25, nut + 0.48, 0.14, nut + 0.36);
  neck.quadraticCurveTo(0.095, nut + 0.34, 0.15, nut + 0.12);
  neck.quadraticCurveTo(0.06, nut + 0.1, 0.061, nut);
  neck.lineTo(0.08, 0.88);
  neck.closePath();
  carve(neck, 0.074, 0.104, 0.006, 0xdba560);

  const chrome = part.material(0xd9dadd, 0.65, 0.26);
  const peg = part.own(new CylinderGeometry(0.024, 0.024, 0.12, 10));
  const count = bass ? 4 : 6;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const tuner = part.mesh(peg, chrome);
    tuner.rotation.z = Math.PI / 2;
    tuner.position.set(-0.115 + t * 0.11, nut + 0.085 + t * 0.34, 0.145);
    instrument.add(tuner);
  }
  const knob = part.own(new CylinderGeometry(0.034, 0.038, 0.05, 12));
  const plastic = part.material(bass ? 0x181619 : 0xfff5d7);
  for (let i = 0; i < (bass ? 4 : 3); i++) {
    const control = part.mesh(knob, plastic);
    control.rotation.x = Math.PI / 2;
    control.position.set(
      bass ? 0.245 + 0.038 * i : 0.16 + 0.092 * i,
      bass ? 0.52 - 0.095 * i : 0.48 - 0.068 * i,
      0.174,
    );
    instrument.add(control);
  }
}
