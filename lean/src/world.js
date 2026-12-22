// src/world.js (Agent C): the Punjab village set, sky, lights and modes. Everything built from code.
import * as THREE from 'three';
import { GLOW_LAYER, INK, rng, toonMat, TEX, makeChar, makeLantern, makeCharpai, makeFootprints, makeGlow, makeBeam } from './toon.js';
import { Batch, at, col, lampMat, glow, ground as paving, house, houseRow, tree as plant, bunting, pot, clouds, hills, treeBelt, farTown, lampPost, bench, stall,
  barrel, crate, hedge, bookshelf, frame, rug, chair, pendant, archway, setLook, LEAN_SETS } from './dressing.js';

// ---------- small helpers ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;

// Box whose UVs repeat once per `s` metres on every face, so the shared TEX textures keep a constant scale.
function boxUV(w, h, d, s = 1) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; // +x -x +y -y +z -z
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const j = f * 4 + i;
    uv.setXY(j, uv.getX(j) * dims[f][0] / s, uv.getY(j) * dims[f][1] / s);
  }
  return g;
}
function planeUV(w, h, s = 1) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / s, uv.getY(i) * h / s);
  return g;
}
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
function glowLayer(o) { o.traverse(c => c.layers.set(GLOW_LAYER)); return o; }
function tube(points, r, mat, seg = 24, rseg = 7) {
  const c = new THREE.CatmullRomCurve3(points);
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, seg, r, rseg, false), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
// tapered tube: radius r0 at the start to r1 at the end
function taperTube(points, r0, r1, mat, seg = 28, rseg = 9) {
  const c = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(c, seg, 1, rseg, false);
  const pos = g.attributes.pos || g.attributes.position;
  const frames = c.computeFrenetFrames(seg, false);
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const r = lerp(r0, r1, i / seg);
    c.getPointAt(i / seg, p);
    for (let j = 0; j <= rseg; j++) {
      const k = i * (rseg + 1) + j;
      q.fromBufferAttribute(pos, k).sub(p).multiplyScalar(r).add(p);
      pos.setXYZ(k, q.x, q.y, q.z);
    }
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
  return m;
}
// Put a beam (whatever its own origin) so it spans from `top` to `bottom`, matching its length.
function placeBeam(beam, top, bottom) {
  const pivot = new THREE.Group();
  beam.geometry.computeBoundingBox();
  const bb = beam.geometry.boundingBox, h = bb.max.y - bb.min.y, cy = (bb.max.y + bb.min.y) / 2;
  const a = V(...top), b = V(...bottom), dir = a.clone().sub(b), len = dir.length();
  pivot.position.copy(a).add(b).multiplyScalar(0.5);
  pivot.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  beam.position.set(0, -cy * (len / h), 0);
  beam.scale.y = len / h;
  pivot.add(beam);
  glowLayer(pivot);
  return pivot;
}
// sagging wire between two points (every wire is kept in ALL_WIRES so a shot can hide them)
const ALL_WIRES = [];
function wire(a, b, sag, mat) {
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const f = i / 12;
    pts.push(V(lerp(a[0], b[0], f), lerp(a[1], b[1], f) - sag * 4 * f * (1 - f), lerp(a[2], b[2], f)));
  }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.018, 4, false), mat);
  ALL_WIRES.push(m);
  return m;
}

// ---------- reusable set-piece builders (exported for later reels) ----------
// a flat canvas-textured toon material
function paintedMat(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return toonMat('#ffffff', { map: tex, ...opts });
}

// Night-time house door on the lane: mud wall, teal frame, studded leaves, a warm bulb above. Faces +z.
export function makeHouseDoor({ w = 1.7, h = 3.0, wallW = 6.4, wallH = 4.2 } = {}) {
  const g = new THREE.Group(); g.name = 'houseDoor';
  const wall = toonMat('#d6a878', { map: TEX.mud }), frame = toonMat('#2f8a8a', { map: TEX.wood }), wood = toonMat('#a8683a', { map: TEX.wood }), metal = toonMat('#3a3f52');
  const side = (wallW - w - 0.3) / 2;
  for (const s of [-1, 1]) mesh(boxUV(side, wallH, 0.3, 1.2), wall, s * (w / 2 + 0.15 + side / 2), wallH / 2, -0.1, g);
  mesh(boxUV(w + 0.3, wallH - h - 0.15, 0.3, 1.2), wall, 0, h + 0.15 + (wallH - h - 0.15) / 2, -0.1, g);
  for (const s of [-1, 1]) mesh(boxUV(0.15, h + 0.15, 0.36, 0.5), frame, s * (w / 2 + 0.07), (h + 0.15) / 2, -0.08, g);
  mesh(boxUV(w + 0.3, 0.15, 0.36, 0.5), frame, 0, h + 0.07, -0.08, g);
  for (const s of [-1, 1]) {
    mesh(boxUV(w / 2 - 0.02, h, 0.1, 0.6), wood, s * w / 4, h / 2, -0.12, g);
    for (const y of [0.6, 1.4, 2.2]) for (const x of [0.15, 0.4, 0.65]) mesh(new THREE.SphereGeometry(0.035, 6, 4), metal, s * x * w / 1.7, y, -0.05, g);
    mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 14), metal, s * 0.12, 1.55, -0.04, g);
  }
  mesh(boxUV(w + 0.7, 0.16, 0.6, 0.6), toonMat('#b8b0a0'), 0, 0.08, 0.2, g);
  const bulb = mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd890' }), 0, h + 0.55, 0.2, g);
  const glow = makeGlow('#ffb050', 1.6, 0.55); glow.position.copy(bulb.position); g.add(glow);
  const light = new THREE.PointLight('#ffb060', 5, 7, 1.5); light.position.set(0, h + 0.4, 0.9); g.add(light);
  g.userData = { light, glow };
  return g;
}

// Interior door with a kundi (sliding bolt). Origin at floor centre of the opening, inside face toward +z.
// setOpen(0..1) swings the leaf inward, setBolt(0..1) slides the bolt home, setShake(x) rattles it.
export function makeBoltDoor({ w = 1.7, h = 3.1 } = {}) {
  const g = new THREE.Group(); g.name = 'boltDoor';
  const wood = toonMat('#b4743f', { map: TEX.wood }), dark = toonMat('#7c4a28', { map: TEX.wood }), frame = toonMat('#2f8a8a', { map: TEX.wood }),
    iron = toonMat('#3a3f52'), brass = toonMat('#d9b24a');
  for (const s of [-1, 1]) mesh(boxUV(0.14, h + 0.14, 0.34, 0.5), frame, s * (w / 2 + 0.07), (h + 0.14) / 2, 0, g);
  mesh(boxUV(w + 0.28, 0.14, 0.34, 0.5), frame, 0, h + 0.07, 0, g);
  const hinge = new THREE.Group(); hinge.position.set(w / 2, 0, 0.04); g.add(hinge);
  const leaf = new THREE.Group(); leaf.position.x = -w / 2; hinge.add(leaf);
  mesh(boxUV(w - 0.04, h - 0.02, 0.1, 0.7), wood, 0, h / 2, 0, leaf);
  for (const y of [0.35, 1.15, 2.7]) mesh(boxUV(w - 0.08, 0.16, 0.05, 0.6), dark, 0, y, 0.07, leaf);
  for (const y of [0.35, 1.15, 2.7]) for (const x of [-0.6, -0.2, 0.2, 0.6]) mesh(new THREE.SphereGeometry(0.035, 8, 6), iron, x * w / 1.7, y, 0.11, leaf);
  // kundi: two staples and a thick bar with a knob, on the free edge
  const bolt = new THREE.Group(); bolt.position.set(-w / 2 + 0.38, 1.62, 0.11); leaf.add(bolt);
  const bar = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 12), brass, 0, 0, 0.02, bolt); bar.rotation.z = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.075, 12, 10), brass, 0.16, -0.08, 0.05, bolt);
  for (const x of [-0.14, 0.14]) mesh(boxUV(0.07, 0.19, 0.12, 0.3), iron, -w / 2 + 0.38 + x, 1.62, 0.1, leaf);
  mesh(boxUV(0.1, 0.22, 0.14, 0.3), iron, -w / 2 - 0.05, 1.62, 0.2, g); // keeper on the frame
  const setOpen = k => { hinge.rotation.y = 1.5 * k; };
  const setBolt = k => { bolt.position.x = -w / 2 + lerp(0.62, 0.24, k); };
  const setShake = x => { leaf.position.z = x * 0.09; leaf.rotation.z = x * 0.012; };
  setOpen(0); setBolt(1);
  return { group: g, setOpen, setBolt, setShake, w, h };
}

// Small barred window filled with moonlight; setShadow(k, x) slides a woman's silhouette across it. Faces +z.
export function makeMoonWindow({ w = 1.0, h = 1.15 } = {}) {
  const g = new THREE.Group(); g.name = 'moonWindow';
  const frame = toonMat('#3a5ab0', { map: TEX.wood }), ink = toonMat(INK);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#6f94e8', fog: false })); pane.position.z = -0.1; g.add(pane);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), new THREE.MeshBasicMaterial({ color: '#f4f0d8', fog: false })); moon.position.set(-w * 0.27, h * 0.27, -0.095); g.add(moon);
  const sh = new THREE.Group(); sh.position.z = -0.08; g.add(sh);
  const black = new THREE.MeshBasicMaterial({ color: '#07060f', fog: false });
  const head = new THREE.Mesh(new THREE.CircleGeometry(0.24, 32), black); head.position.y = 0.08; sh.add(head);
  const sp = new THREE.Shape(); sp.moveTo(-0.36, -0.62); sp.quadraticCurveTo(-0.34, 0, -0.2, 0.2); sp.lineTo(0.2, 0.2); sp.quadraticCurveTo(0.34, 0, 0.36, -0.62);
  sh.add(new THREE.Mesh(new THREE.ShapeGeometry(sp), black));
  const eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.028, 12), new THREE.MeshBasicMaterial({ color: '#ff3020', fog: false })); e.position.set(s * 0.08, 0.1, 0.003); sh.add(e); eyes.push(e); }
  for (const s of [-1, 1]) {
    mesh(boxUV(0.1, h + 0.2, 0.3, 0.5), frame, s * (w / 2 + 0.05), 0, 0, g);
    mesh(boxUV(w + 0.2, 0.1, 0.3, 0.5), frame, 0, s * (h / 2 + 0.05), 0, g);
  }
  for (let i = 1; i < 4; i++) mesh(new THREE.BoxGeometry(0.035, h, 0.035), ink, -w / 2 + w * i / 4, 0, 0.02, g);
  const setShadow = (k, x = 0) => { sh.visible = k > 0; sh.position.x = x; sh.scale.setScalar(0.85 + 0.25 * k); };
  setShadow(0);
  return { group: g, setShadow };
}

export function makeClayPots() {
  const g = new THREE.Group(); g.name = 'clayPots';
  const a = toonMat('#c0603a'), b = toonMat('#94452a');
  for (const [x, y, z, s, m] of [[0, 0.34, 0, 1.2, a], [0, 0.9, 0, 0.8, b], [0.65, 0.25, 0.2, 0.85, b], [-0.55, 0.2, 0.35, 0.65, a]]) {
    const p = mesh(new THREE.SphereGeometry(0.3 * s, 16, 12), m, x, y, z, g); p.scale.y = 0.95;
    mesh(new THREE.CylinderGeometry(0.11 * s, 0.14 * s, 0.11 * s, 12), b, x, y + 0.31 * s, z, g);
  }
  return g;
}

// wall clock; setTime(t) swings the pendulum and steps the second hand. Faces +z.
export function makeWallClock() {
  const g = new THREE.Group(); g.name = 'wallClock';
  const wood = toonMat('#7c4a28', { map: TEX.wood }), ink = toonMat(INK);
  const body = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 32), wood, 0, 0, 0, g); body.rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(0.27, 32), toonMat('#efe2c8'), 0, 0, 0.065, g);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; mesh(new THREE.BoxGeometry(0.018, 0.05, 0.01), ink, Math.sin(a) * 0.22, Math.cos(a) * 0.22, 0.07, g).rotation.z = -a; }
  const hand = (len, th) => { const p = new THREE.Group(); p.position.z = 0.08; g.add(p); mesh(new THREE.BoxGeometry(th, len, 0.01), ink, 0, len / 2, 0, p); return p; };
  const hr = hand(0.13, 0.035), mn = hand(0.2, 0.025), sc = hand(0.21, 0.01);
  hr.rotation.z = -0.02; mn.rotation.z = -0.25;
  const pend = new THREE.Group(); pend.position.set(0, -0.3, 0); g.add(pend);
  mesh(new THREE.BoxGeometry(0.02, 0.36, 0.02), ink, 0, -0.18, 0, pend);
  mesh(new THREE.SphereGeometry(0.08, 16, 12), toonMat('#d9b24a'), 0, -0.38, 0, pend);
  const setTime = t => { sc.rotation.z = -Math.floor(t) * Math.PI / 30; pend.rotation.z = Math.sin(t * Math.PI * 2) * 0.22; };
  return { group: g, setTime };
}

// A bare foot, warm skin, built toes +z / sole -y (same shape family as the churail's).
export function makeBareFoot(side = 1, skin = '#e8b48c') {
  const f = new THREE.Group();
  const sm = toonMat(skin), nail = toonMat('#5a1c24');
  mesh(new THREE.SphereGeometry(1, 24, 16), sm, 0, -0.05, 0.17, f).scale.set(0.125, 0.052, 0.1);
  mesh(new THREE.SphereGeometry(1, 24, 16), sm, 0, -0.038, 0.07, f).scale.set(0.072, 0.055, 0.14);
  mesh(new THREE.SphereGeometry(0.075, 20, 14), sm, 0, -0.035, -0.04, f);
  [[0.062, 0.05], [-0.002, 0.036], [-0.047, 0.032], [-0.086, 0.029], [-0.118, 0.026]].forEach(([x, r], i) => {
    const z = 0.29 - i * i * 0.0045;
    mesh(new THREE.SphereGeometry(r, 14, 10), sm, x * side * 1.08, -0.052, z, f).scale.set(1, 0.9, 1.25);
    mesh(new THREE.SphereGeometry(r * 0.6, 10, 8), nail, x * side * 1.08, -0.052 + r * 0.8, z + r * 0.6, f).scale.set(1.1, 0.45, 1);
  });
  return f;
}

// Charpai with pillow, patchwork quilt and two BACKWARD bare feet poking out of the foot end.
// Local frame: bed runs along z, head at -z, feet at +z; woven top at y = topY.
// sit(k) folds the chest flap up with a rising sleeper.
export function makeQuiltBed() {
  const g = new THREE.Group(); g.name = 'quiltBed';
  const S = 1.35, topY = 0.55 * S;
  const cp = makeCharpai(); cp.rotation.y = Math.PI / 2; cp.scale.setScalar(S); g.add(cp);
  const quiltMat = paintedMat(512, 512, (c, w, h) => {
    const cols = ['#b8324a', '#e0a030', '#2f7a8a', '#7a3a9a', '#d0604a', '#3a5ab0'];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { c.fillStyle = cols[(i * 2 + j * 5 + (i * j) % 3) % 6]; c.fillRect(i * w / 6, j * h / 6, w / 6, h / 6); }
    c.strokeStyle = INK; c.lineWidth = 5; for (let i = 0; i <= 6; i++) { c.beginPath(); c.moveTo(i * w / 6, 0); c.lineTo(i * w / 6, h); c.moveTo(0, i * h / 6); c.lineTo(w, i * h / 6); c.stroke(); }
    c.strokeStyle = 'rgba(255,240,210,.75)'; c.lineWidth = 3; c.setLineDash([9, 9]); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) c.strokeRect(i * w / 6 + 12, j * h / 6 + 12, w / 6 - 24, h / 6 - 24);
  }, { side: THREE.DoubleSide });
  // a lumpy half-tube from z0 to z1
  const sheet = (z0, z1, half, hf) => {
    const nu = 28, nv = 36, geo = new THREE.PlaneGeometry(1, 1, nu, nv), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i), v = uv.getY(i), z = lerp(z0, z1, v), a = (u - 0.5) * Math.PI;
      const hh = hf(v);
      p.setXYZ(i, Math.sin(a) * half, Math.pow(Math.max(0, Math.cos(a)), 0.55) * hh + Math.sin(v * 23 + u * 9) * 0.012 - 0.04, z);
      uv.setXY(i, u, v * (z1 - z0) / 1.4);
    }
    quiltMat.map.wrapT = THREE.RepeatWrapping;
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, quiltMat); m.castShadow = m.receiveShadow = true; return m;
  };
  const legs = sheet(0.25, 1.12, 0.72, v => 0.8 - 0.3 * v + 0.05 * Math.sin(v * Math.PI * 2)); legs.position.y = topY; g.add(legs);
  const flap = new THREE.Group(); flap.position.set(0, topY, 0.27); g.add(flap);
  flap.add(sheet(-0.55, 0.02, 0.73, v => 0.68 + 0.12 * v));
  // open foot end of the quilt: a dark lining so no hollow shows
  const cap = mesh(new THREE.CircleGeometry(1, 32, 0, Math.PI), toonMat('#3a1a2a', { side: THREE.DoubleSide }), 0, topY - 0.04, 1.11, g); cap.scale.set(0.72, 0.5, 1);
  const pil = mesh(new THREE.CapsuleGeometry(0.2, 0.55, 6, 14), toonMat('#efe2c8'), 0, topY + 0.1, -1.05, g); pil.rotation.z = Math.PI / 2; pil.scale.z = 1.3;
  // the feet: ankles out of the quilt, heels UP and toes hanging DOWN toward whoever stands at the foot end
  const feet = new THREE.Group(); g.add(feet);
  for (const s of [-1, 1]) {
    const x = s * 0.22;
    const ank = mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.42, 14), toonMat('#e8b48c'), x, topY + 0.3, 1.24, feet); ank.rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(0.096, 0.016, 8, 20), toonMat('#d9b24a'), x, topY + 0.3, 1.27, feet);
    const f = makeBareFoot(s); f.scale.setScalar(1.55); f.position.set(x, topY + 0.34, 1.45); f.rotation.set(Math.PI / 2 - 0.18, 0, s * 0.1); feet.add(f);
  }
  const sit = k => { flap.rotation.x = 1.05 * k; flap.scale.z = 1 - 0.45 * k; };
  return { group: g, feet, sit, topY };
}

// The whole interior, centred on its own origin: back wall (door + window) at z = -3.5.
export function buildRoom() {
  const g = new THREE.Group(); g.name = 'room';
  const wall = toonMat('#f4cc98', { map: TEX.plaster }), wall2 = toonMat('#eab488', { map: TEX.plaster }), floor = toonMat('#c48a62', { map: TEX.mud }), wood = toonMat('#6a4228', { map: TEX.wood }),
    dado = toonMat('#2f7a78', { map: TEX.plaster });
  const X0 = -3.4, X1 = 4.4, H = 4.4, BZ = -3.5, FZ = 4.6;
  const fl = mesh(planeUV(X1 - X0, FZ - BZ, 2), floor, (X0 + X1) / 2, 0, (FZ + BZ) / 2, g); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
  const ce = mesh(planeUV(X1 - X0, FZ - BZ, 2), wood, (X0 + X1) / 2, H, (FZ + BZ) / 2, g); ce.rotation.x = Math.PI / 2; ce.castShadow = false;
  for (let i = 0; i < 6; i++) mesh(boxUV(X1 - X0, 0.14, 0.2, 0.8), wood, (X0 + X1) / 2, H - 0.07, BZ + 0.6 + i * 1.35, g);
  // back wall around the door opening (x 0.05..1.75, h 3.1) and the window (x -2.0..-1.0, y 1.55..2.7)
  const slab = (x0, x1, y0, y1) => mesh(boxUV(x1 - x0, y1 - y0, 0.24, 1.4), wall, (x0 + x1) / 2, (y0 + y1) / 2, BZ - 0.02, g);
  slab(X0, -2.05, 0, H); slab(-2.05, -0.95, 0, 1.5); slab(-2.05, -0.95, 2.75, H); slab(-0.95, -0.02, 0, H); slab(-0.02, 1.82, 3.14, H); slab(1.82, X1, 0, H);
  for (const [a, b] of [[X0, -0.02], [1.82, X1]]) mesh(boxUV(b - a, 0.8, 0.04, 1), dado, (a + b) / 2, 0.4, BZ + 0.12, g);
  for (const [x, ry] of [[X0, Math.PI / 2], [X1, -Math.PI / 2]]) {
    const w = mesh(planeUV(FZ - BZ, H, 1.4), wall2, x, H / 2, (FZ + BZ) / 2, g); w.rotation.y = ry; w.castShadow = false;
  }
  const front = mesh(planeUV(X1 - X0, H, 1.4), wall2, (X0 + X1) / 2, H / 2, FZ, g); front.rotation.y = Math.PI; front.castShadow = false;
  const door = makeBoltDoor(); door.group.position.set(0.9, 0, BZ + 0.04); g.add(door.group);
  // what is outside the open door
  const out = new THREE.Mesh(new THREE.PlaneGeometry(4, 5), new THREE.MeshBasicMaterial({ color: '#0d1140', fog: false })); out.position.set(0.9, 2, BZ - 1.4); g.add(out);
  const win = makeMoonWindow(); win.group.position.set(-1.5, 2.12, BZ + 0.02); g.add(win.group);
  const bed = makeQuiltBed(); bed.group.position.set(-2.55, 0, -1.4); g.add(bed.group); // along the left wall: nothing between the lens and the actor
  const pots = makeClayPots(); pots.position.set(-0.9, 0, -3.1); pots.scale.setScalar(0.75); g.add(pots);
  const pots2 = makeClayPots(); pots2.position.set(3.7, 0, -1.2); pots2.rotation.y = 1; g.add(pots2);
  const clock = makeWallClock(); clock.group.position.set(-0.55, 3.35, BZ + 0.18); g.add(clock.group);
  // lamp on a shelf
  mesh(boxUV(0.9, 0.08, 0.35, 0.5), wood, 2.55, 2.25, BZ + 0.28, g);
  const lamp = makeLantern(); lamp.group.position.set(2.5, 2.29, BZ + 0.3); lamp.setLit(0.28); lamp.light.visible = false; g.add(lamp.group);
  // a framed picture and a rope with cloth for wall interest
  mesh(boxUV(0.8, 0.6, 0.06, 0.5), wood, 2.9, 3.2, BZ + 0.14, g); mesh(new THREE.PlaneGeometry(0.66, 0.46), toonMat('#7ab0c8'), 2.9, 3.2, BZ + 0.18, g);
  { // furnishings: curtains, rug, trunk, shelves, pictures, a hanging lamp
    const b = new Batch(), teal = col('#2f8a8a'), brass = col('#f4c430');
    for (const sx of [-2.14, -0.86]) for (let i = 0; i < 3; i++) b.ball(col('#e0485a'), sx + (i - 1) * 0.085, 2.08, BZ + 0.2 + (i % 2) * 0.03, 0.065, 0.78, 0.06);
    b.cyl(brass, -1.5, 2.9, BZ + 0.22, 0.03, 0.03, 1.8, 8, Math.PI / 2);
    rug(b, 0.3, -1.1, 3.4, 2.6, '#c8405a', '#f4c46a');
    b.box(col('#3a6ab0'), 2.55, 0.36, BZ + 0.55, 1.15, 0.68, 0.65); b.box(col('#4a80c8'), 2.55, 0.76, BZ + 0.55, 1.2, 0.14, 0.7); for (const x of [2.15, 2.95]) b.box(brass, x, 0.42, BZ + 0.9, 0.09, 0.82, 0.03); b.ball(brass, 2.55, 0.66, BZ + 0.92, 0.07);
    b.ball(col('#f4a020'), 2.3, 0.97, BZ + 0.5, 0.26, 0.14, 0.2); b.ball(col('#7ac843'), 2.8, 0.97, BZ + 0.52, 0.22, 0.13, 0.2);
    for (const y of [3.75]) { b.box(col('#a8683a'), 2.55, y, BZ + 0.24, 2.3, 0.08, 0.34); for (let i = 0; i < 6; i++) { const x = 1.62 + i * 0.37, r = i % 2 ? 0.13 : 0.16; b.ball(col(i % 3 ? '#f0b848' : '#d8684a'), x, y + 0.04 + r, BZ + 0.24, r, r); b.cyl(col('#f0b848'), x, y + 0.08 + 2 * r, BZ + 0.24, r * 0.6, r * 0.45, 0.08, 12); } }
    bookshelf(b, 3.75, BZ + 0.36, 0, 5);
    frame(b, -2.75, 3.05, BZ + 0.1, 0.75, 0.6, 8); frame(b, 0.35, 3.72, BZ + 0.1, 0.5, 0.36, 3);
    frame(b, X0 + 0.02, 2.5, -1.2, 1.2, 0.9, 6, Math.PI / 2); frame(b, X1 - 0.02, 2.6, -0.8, 1.3, 1, 9, -Math.PI / 2);
    b.box(teal, X0 + 0.14, 3.4, -0.9, 0.24, 0.08, 2); for (let i = 0; i < 4; i++) b.ball(col(['#e04a48', '#3a78c8', '#f4b430', '#4aa858'][i]), X0 + 0.16, 3.6, -1.65 + i * 0.5, 0.12, 0.16);
    chair(b, 3.6, 0.2, -Math.PI / 2 - 0.3); pot(b, 1.95, BZ + 0.5, 0.65, '#ffd23a');
    pendant(b, g, 2.2, 3.55, -1.6, '#e8922c'); pendant(b, g, -2.2, 3.55, -1.6, '#3f8a96');
    b.build(g);
  }
  const warm = new THREE.PointLight('#ffae5a', 0, 11, 1.2); warm.position.set(2.3, 2.9, -1.6); g.add(warm);
  const blue = new THREE.PointLight('#6a90ff', 0, 8, 1.3); blue.position.set(-1.5, 2.3, -2.5); g.add(blue);
  const fill = new THREE.PointLight('#ffd0a0', 0, 10, 1.2); fill.position.set(1.2, 3.2, 2.6); g.add(fill);
  return { group: g, door, win, bed, clock, lamp, lights: { warm, blue, fill } };
}

// leaves drifting down through a box; update(t) is deterministic.
export function makeDriftLeaves(n = 40) {
  const g = new THREE.Group(); g.name = 'driftLeaves';
  const sh = new THREE.Shape(); sh.moveTo(0, 0.12); sh.bezierCurveTo(0.09, 0.02, 0.07, -0.06, 0, -0.07); sh.bezierCurveTo(-0.07, -0.06, -0.09, 0.02, 0, 0.12);
  const geo = new THREE.ShapeGeometry(sh), r = rng(515);
  const items = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, toonMat(['#8a9a40', '#c09040', '#6a8a3a'][i % 3], { side: THREE.DoubleSide })); g.add(m);
    items.push({ m, x: (r() - 0.5) * 5, y: r() * 5, z: (r() - 0.5) * 4, p: r() * 6, v: 0.3 + r() * 0.4 });
  }
  const update = t => { for (const it of items) { const y = (((it.y - t * it.v) % 5) + 5) % 5; it.m.position.set(it.x + Math.sin(t * 1.3 + it.p) * 0.35 + 0.15 * t % 1 * 0, y, it.z); it.m.rotation.set(t * 1.7 + it.p, it.p, Math.sin(t * 2 + it.p)); } };
  update(0);
  return { group: g, update };
}

// a dupatta hood that shadows a face; add to a character's parts.skull
export function makeVeil(color = '#77707e') {
  const g = new THREE.Group(); g.name = 'veil';
  const mat = toonMat(color, { side: THREE.DoubleSide });
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.69, 40, 24, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.7), mat);
  g.add(hood);
  const brim = new THREE.Mesh(new THREE.SphereGeometry(0.7, 40, 8, 0, Math.PI * 2, 0, 0.98), mat); brim.rotation.x = 0.1; g.add(brim);
  const sheer = new THREE.Mesh(new THREE.SphereGeometry(0.665, 40, 20, Math.PI / 2 - 1.0, 2.0, 0.8, 1.45), new THREE.MeshBasicMaterial({ color: '#05040e', transparent: true, opacity: 0.42, depthWrite: false }));
  sheer.layers.set(GLOW_LAYER); sheer.renderOrder = 4; g.add(sheer);
  return g;
}

// ---------- mode presets ----------
const C = c => new THREE.Color(c);
const MODES = {
  night: {
    hemiSky: C('#5a78e0'), hemiGround: C('#382c78'), hemiI: 1.35,
    moonC: C('#94acff'), moonI: 1.25, rimC: C('#5fd0ff'), rimI: 0.8,
    fogC: C('#4a68c0'), fogD: 0.006,
    skyTop: C('#10206a'), skyMid: C('#2448a8'), skyHor: C('#7890e0'), skyGlow: C('#c890e0'), glowK: 0.6,
    win: 1, stars: 1, moon: 1, sun: 0, mbeam: 1, sil: C('#283070'), warmI: 7, blueI: 4, fillI: 5, warmC: C('#ffb868'),
  },
  red: {
    hemiSky: C('#5a1a5a'), hemiGround: C('#200818'), hemiI: 0.7,
    moonC: C('#7a6cff'), moonI: 0.5, rimC: C('#ff2a2a'), rimI: 3.2,
    fogC: C('#4a0c30'), fogD: 0.016,
    skyTop: C('#0c0218'), skyMid: C('#3a0a3a'), skyHor: C('#a01a3a'), skyGlow: C('#ff3a4a'), glowK: 1.2,
    win: 0.35, stars: 1, moon: 1, sun: 0, mbeam: 0.6, sil: C('#16051a'),
  },
  room: {
    hemiSky: C('#a49ab4'), hemiGround: C('#5a3a30'), hemiI: 1.3,
    moonC: C('#8aa8ff'), moonI: 0.55, rimC: C('#6a90ff'), rimI: 0.5,
    fogC: C('#201838'), fogD: 0.0,
    skyTop: C('#070a2e'), skyMid: C('#16207a'), skyHor: C('#5a3a9a'), skyGlow: C('#e0709a'), glowK: 1.0,
    win: 0, stars: 0, moon: 0, sun: 0, mbeam: 0, sil: C('#0e0c30'), warmI: 9, blueI: 4, fillI: 5, warmC: C('#ffae5a'),
  },
  room_red: {
    hemiSky: C('#6a3a6a'), hemiGround: C('#2a1018'), hemiI: 0.9,
    moonC: C('#8a8cff'), moonI: 0.35, rimC: C('#ff4a4a'), rimI: 0.9,
    fogC: C('#3a0820'), fogD: 0.0,
    skyTop: C('#0c0218'), skyMid: C('#3a0a3a'), skyHor: C('#a01a3a'), skyGlow: C('#ff3a4a'), glowK: 1.2,
    win: 0, stars: 0, moon: 0, sun: 0, mbeam: 0, sil: C('#16051a'), warmI: 6, blueI: 6, fillI: 3, warmC: C('#ffb0a0'),
  },
  golden: { // low sun behind the scene: peach horizon, orange key, violet-blue shadows (never brown)
    hemiSky: C('#8a86d8'), hemiGround: C('#5a4a80'), hemiI: 1.8,
    moonC: C('#ffb36b'), moonI: 3.2, rimC: C('#ffcf9e'), rimI: 1.3,
    fogC: C('#f0b898'), fogD: 0.005,
    skyTop: C('#5a74c8'), skyMid: C('#e89a90'), skyHor: C('#ffd08a'), skyGlow: C('#ffb050'), glowK: 1.0,
    win: 0.3, stars: 0, moon: 0, sun: 1, mbeam: 0, sil: C('#4a3068'),
  },
  morning: {
    hemiSky: C('#eaf2ff'), hemiGround: C('#9a90c0'), hemiI: 2.4,
    moonC: C('#fff2cc'), moonI: 2.6, rimC: C('#ffb070'), rimI: 0.4,
    fogC: C('#c4ddf6'), fogD: 0.004,
    skyTop: C('#2a72d0'), skyMid: C('#58a2ec'), skyHor: C('#d4ecfc'), skyGlow: C('#fff0d0'), glowK: 0.3,
    win: 0, stars: 0, moon: 0, sun: 1, mbeam: 0, sil: C('#9aa4c8'),
  },
};

export function buildWorld(scene) {
  const R = rng(1337);
  const root = new THREE.Group(); root.name = 'world'; scene.add(root);

  // ---------- materials ----------
  const M = {
    dirt: toonMat('#f0c8a0', { map: TEX.dirt }),
    dirtDark: toonMat('#86706a', { map: TEX.dirt }),
    mud: toonMat('#f4c48c', { map: TEX.mud }),
    mud2: toonMat('#f0a884', { map: TEX.mud }),
    mud3: toonMat('#e2bc92', { map: TEX.plaster }),
    brick: toonMat('#e07452', { map: TEX.brick }),
    wood: toonMat('#a8683a', { map: TEX.wood }),
    woodTeal: toonMat('#2f8a8a', { map: TEX.wood }),
    woodBlue: toonMat('#3a5ab0', { map: TEX.wood }),
    plaster: toonMat('#efe2c8', { map: TEX.plaster }),
    field: toonMat('#5a7a3a', { map: TEX.field }),
    ink: toonMat(INK),
    pole: toonMat('#9aa0b0'),
    metal: toonMat('#3a3f52'),
    tank: toonMat('#26283a'),
    clay: toonMat('#c0603a'),
    clayDark: toonMat('#94452a'),
    leaf: toonMat('#62bc44', { emissive: '#14300c' }), leaf2: toonMat('#4ca840', { emissive: '#102a0c' }), leaf3: toonMat('#7cd04c', { emissive: '#1a360c' }),
    bark: toonMat('#b87c50', { map: TEX.wood, emissive: '#24140c' }), barkDark: toonMat('#946040', { emissive: '#1c100a' }),
    root: toonMat('#8a6044'),
    hay: toonMat('#e0b050'),
    red: toonMat('#d02a2a'), yellow: toonMat('#f0c020'),
    sil: new THREE.MeshBasicMaterial({ color: '#0e0c30', fog: false }),
  };
  const winMat = new THREE.MeshBasicMaterial({ color: '#ffc060' });
  const winDarkMat = new THREE.MeshBasicMaterial({ color: '#ffc060' });
  const winGlows = []; // sprites to dim with the mode

  // ---------- ground ----------
  paving(root, 'grass', 400, 400, 0, 0, -0.01);
  paving(root, 'cobble', 6.4, 30, 0, -1.5, 0.001);
  const clearing = mesh(new THREE.CircleGeometry(8.5, 48), M.dirt, 0, 0.002, -14, root); clearing.rotation.x = -Math.PI / 2; clearing.castShadow = false;
  { // scale the circle UVs so the dirt texture matches
    const uv = clearing.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 8);
  }
  // open drain strip along the walls (nali) and wheel ruts
  for (const s of [-1, 1]) {
    const d = mesh(new THREE.PlaneGeometry(0.28, 16), M.metal, s * 2.62, 0.004, 3, root); d.rotation.x = -Math.PI / 2; d.castShadow = false;
  }
  // ---------- lane walls and houses ----------
  const doorsZ = { '-1': [10.2, 4.6, -1.2], '1': [9, 5.4, 0.6, -3.4] }; // gaps for doors (z centres)
  function addDoor(parent, x, z, facing, mat = M.wood, w = 1.1, h = 2.0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = facing; parent.add(g);
    mesh(boxUV(w + 0.3, h + 0.2, 0.12, 0.5), M.woodTeal, 0, (h + 0.2) / 2, 0, g); // frame
    mesh(boxUV(w / 2 - 0.03, h, 0.08, 0.6), mat, -w / 4, h / 2, 0.06, g);
    mesh(boxUV(w / 2 - 0.03, h, 0.08, 0.6), mat, w / 4, h / 2, 0.06, g);
    for (const yy of [0.5, 1.0, 1.5]) for (const xx of [-0.35, -0.15, 0.15, 0.35]) mesh(new THREE.SphereGeometry(0.025, 6, 4), M.metal, xx * w, yy * h / 2 * 1.3, 0.11, g); // studs
    mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), M.metal, -0.08, h * 0.55, 0.12, g); // knocker rings
    mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), M.metal, 0.08, h * 0.55, 0.12, g);
    return g;
  }
  for (const s of [-1, 1]) {
    const face = s < 0 ? Math.PI / 2 : -Math.PI / 2; // facing the lane
    const xIn = s * 2.85; // lane-side face of the wall
    // wall segments between door gaps
    const gaps = doorsZ[String(s)].slice().sort((a, b) => b - a);
    let zTop = 11;
    const segs = [];
    for (const gz of gaps) { segs.push([zTop, gz + 0.75]); zTop = gz - 0.75; }
    segs.push([zTop, -5]);
    for (const [za, zb] of segs) {
      const L = za - zb; if (L <= 0.05) continue;
      const mat = R() < 0.5 ? M.mud : M.mud2;
      mesh(boxUV(0.3, 1.2, L, 1.2), mat, s * 3, 0.6, (za + zb) / 2, root); // low: the side camera looks over it
      mesh(boxUV(0.42, 0.12, L + 0.04, 0.8), M.mud3, s * 3, 1.24, (za + zb) / 2, root); // coping
      // exposed brick patches where the plaster fell off
      const n = Math.max(1, Math.round(L / 2.2));
      for (let i = 0; i < n; i++) {
        const pw = 0.5 + R() * 0.9, ph = 0.3 + R() * 0.3;
        const pz = zb + 0.3 + R() * (L - 0.6), py = 0.45 + R() * 0.4;
        const p = mesh(planeUV(pw, ph, 0.9), M.brick, xIn - s * 0.006, py, pz, root); p.rotation.y = face; p.castShadow = false;
      }
      // a damp darker band at the bottom of the wall
      const band = mesh(planeUV(L, 0.35, 1.2), M.dirtDark, xIn - s * 0.004, 0.17, (za + zb) / 2, root); band.rotation.y = face; band.castShadow = false;
    }
    // doors in the gaps (with a lintel over)
    for (const gz of gaps) {
      addDoor(root, s * 2.98, gz, face, R() < 0.5 ? M.wood : M.woodBlue);
      mesh(boxUV(0.34, 0.3, 1.6, 0.6), M.brick, s * 3, 2.2, gz, root);
    }
  }
  { // painted houses behind the compound walls, bunting and pots along the lane
    const b = new Batch();
    for (const side of [-1, 1]) {
      houseRow(b, side * 6.8, 2.5, side < 0 ? Math.PI / 2 : -Math.PI / 2, 19, side < 0 ? 1 : 4, { kinds: ['desi'], heights: [5.6, 5.6, 6.4], balcony: true });
      for (const [z, h] of [[-8.6, 4.6], [13, 4.2], [1.6, 3.6]]) plant(b, side * (z === 1.6 ? 4.4 : 5.6), z, h, 'round', z + side * 9);
      pot(b, side * 2.5, -4.7, 1, '#ffd23a'); pot(b, side * 2.55, 2.2, 0.8, '#ff6a8a');
      for (const z of [-2.6, 7]) hedge(b, side * 2.72, z, 1.4, 0.55, Math.PI / 2);
    }
    bunting(b, [-5.1, 4.6, 0.5], [5.1, 4.4, -1.5], 0.6, 22); bunting(b, [-5.1, 4.3, -4.2], [5.1, 4.7, -3.6], 0.7, 22);
    b.build(root);
  }

  // ---------- the elder's courtyard door (right side, z = 9) with a hanging lamp ----------
  const elderLamp = new THREE.Group(); elderLamp.position.set(2.7, 2.65, 7.95); root.add(elderLamp);
  mesh(new THREE.BoxGeometry(0.5, 0.05, 0.05), M.ink, 0.12, 0.25, 0, elderLamp).rotation.z = 0; // bracket arm
  mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.25, 4), M.ink, -0.1, 0.12, 0, elderLamp);
  const lampShade = mesh(new THREE.ConeGeometry(0.2, 0.18, 12, 1, true), M.metal, -0.1, 0.0, 0, elderLamp); lampShade.material = toonMat('#3a3f52', { side: THREE.DoubleSide });
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffd890' });
  mesh(new THREE.SphereGeometry(0.08, 10, 8), bulbMat, -0.1, -0.08, 0, elderLamp);
  const elderGlow = makeGlow('#ffb050', 2.6, 0.75); elderGlow.position.set(-0.1, -0.1, 0); elderLamp.add(elderGlow);
  const elderLight = new THREE.PointLight('#ffb060', 4, 6, 1.6); elderLight.position.set(-0.3, -0.2, 0); elderLamp.add(elderLight);
  // a name-plate and a small niche with a diya beside the door
  mesh(new THREE.BoxGeometry(0.03, 0.18, 0.45), M.yellow, 2.84, 1.75, 10.05, root);
  // potted tulsi and a stool by the door
  {
    const pot = mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 12), M.clay, 2.45, 0.18, 10.15, root);
    for (let i = 0; i < 4; i++) mesh(new THREE.IcosahedronGeometry(0.16, 0), M.leaf3, 2.45 + (R() - 0.5) * 0.2, 0.45 + R() * 0.2, 10.15 + (R() - 0.5) * 0.2, root);
    const st = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10), M.wood, 2.4, 0.42, 7.6, root);
    for (let i = 0; i < 3; i++) { const a = i * 2.1; mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 4), M.ink, 2.4 + Math.cos(a) * 0.15, 0.21, 7.6 + Math.sin(a) * 0.15, root); }
    void pot; void st;
  }

  // ---------- the charpai with hookah and pots ----------
  const corner = new THREE.Group(); corner.position.set(-0.1, 0, -10.3); root.add(corner); // up the lane, clear of the lens
  const charpai = makeCharpai(); charpai.position.set(-1.6, 0, 7.5); charpai.rotation.y = Math.PI / 2; corner.add(charpai); // 2 m along the lane
  { // pillow + folded blanket
    const pil = mesh(new THREE.CapsuleGeometry(0.12, 0.45, 4, 10), toonMat('#e85a8a'), -1.6, 0.64, 6.7, corner); pil.rotation.z = Math.PI / 2;
    mesh(boxUV(0.8, 0.1, 0.5, 0.5), toonMat('#3a6ad0', { map: TEX.weave }), -1.6, 0.62, 7.2, corner);
    // hookah (huqqa) next to the charpai
    const hx = -2.35, hz = 8.6;
    mesh(new THREE.SphereGeometry(0.22, 14, 10), M.metal, hx, 0.22, hz, corner);
    mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.6, 8), M.wood, hx, 0.7, hz, corner);
    mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.14, 10), M.clay, hx, 1.06, hz, corner);
    const pipe = tube([V(hx + 0.1, 0.4, hz), V(hx + 0.5, 0.25, hz - 0.2), V(hx + 0.75, 0.58, hz - 0.5)], 0.02, toonMat('#b03a2a'), 12, 5); corner.add(pipe);
    // a ghara (clay water pot) on a wooden stand
    mesh(new THREE.SphereGeometry(0.26, 14, 10), M.clay, -2.45, 0.62, 6.2, corner).scale.y = 0.9;
    mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 10), M.clayDark, -2.45, 0.9, 6.2, corner);
    mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.35, 4, 1, true), M.wood, -2.45, 0.18, 6.2, corner);
    mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 10), M.wood, -2.45, 0.37, 6.2, corner);
  }

  // ---------- hand pump and clay pots ----------
  {
    const px = 2.25, pz = -2.6; // clear of the side camera
    mesh(boxUV(0.9, 0.12, 0.9, 0.5), toonMat('#b8b0a0'), px, 0.06, pz, root);
    mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.0, 10), toonMat('#3a7a5a'), px, 0.6, pz, root);
    mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 10), toonMat('#3a7a5a'), px, 1.15, pz, root);
    const spout = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 6), toonMat('#3a7a5a'), px - 0.2, 0.95, pz, root); spout.rotation.z = Math.PI / 2.4;
    const handle = mesh(new THREE.BoxGeometry(0.04, 0.04, 0.9), M.ink, px, 1.38, pz + 0.35, root); handle.rotation.x = -0.35;
    const bucket = mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.28, 12, 1, true), toonMat('#c0c4d0', { side: THREE.DoubleSide }), px - 0.38, 0.26, pz + 0.05, root);
    void bucket;
  }
  const potSpots = [[-2.5, 5.0], [-2.35, 4.6], [2.5, 1.2], [2.35, 1.55], [-2.5, -2.2], [2.5, -4.3], [-2.5, 0.8]];
  for (const [x, z] of potSpots) {
    const s = 0.7 + R() * 0.5;
    const p = mesh(new THREE.SphereGeometry(0.28 * s, 12, 10), R() < 0.5 ? M.clay : M.clayDark, x, 0.25 * s, z, root); p.scale.y = 0.95;
    mesh(new THREE.CylinderGeometry(0.1 * s, 0.13 * s, 0.1 * s, 10), M.clayDark, x, 0.52 * s, z, root);
  }
  // a stack of firewood and a bicycle-ish wheel leaning on the wall
  {
    for (let i = 0; i < 7; i++) { const l = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 6), M.bark, -2.55, 0.08 + Math.floor(i / 3) * 0.11, -3.6 + (i % 3) * 0.13, root); l.rotation.x = Math.PI / 2; l.rotation.z = (R() - 0.5) * 0.3; }
    const w = mesh(new THREE.TorusGeometry(0.42, 0.035, 6, 20), M.wood, 2.72, 0.44, -0.2, root); w.rotation.y = Math.PI / 2; w.rotation.x = 0.15;
    for (let i = 0; i < 6; i++) { const sp = mesh(new THREE.BoxGeometry(0.02, 0.8, 0.02), M.wood, 0, 0, 0, w); sp.rotation.z = i * Math.PI / 6; }
  }

  const treeWires = [];
  // ---------- electric poles with sagging wires ----------
  const poles = [[-2.55, 10.8], [-2.55, 3.8], [-2.55, -3.6], [3.6, -9.5]];
  const poleTops = [];
  for (const [x, z] of poles) {
    mesh(new THREE.CylinderGeometry(0.07, 0.12, 7, 8), M.pole, x, 3.5, z, root);
    const arm = mesh(new THREE.BoxGeometry(1.3, 0.08, 0.08), M.metal, x, 6.6, z, root);
    arm.rotation.y = x < 0 ? 0 : 0.3;
    for (const dx of [-0.55, 0, 0.55]) mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 6), toonMat('#e8e8f0'), x + dx, 6.72, z, root);
    poleTops.push([x, 6.75, z]);
  }
  {
    const wm = toonMat('#101020');
    for (let i = 0; i < poleTops.length - 1; i++) {
      const a = poleTops[i], b = poleTops[i + 1];
      for (const dx of [-0.55, 0, 0.55]) { const w = wire([a[0] + dx, a[1], a[2]], [b[0] + dx, b[1], b[2]], 0.6 + Math.abs(dx) * 0.3, wm); root.add(w); if (i === poleTops.length - 2) treeWires.push(w); }
    }
    // service drops across the lane to the houses
    for (const [a, b] of [[[-2.55, 6.6, 10.8], [3.2, 3.2, 8.4]], [[-2.55, 6.6, 3.8], [3.2, 3.5, 5.0]], [[-2.55, 6.6, 3.8], [-3.3, 3.4, 1.4]], [[-2.55, 6.6, -3.6], [3.2, 3.3, -2.0]], [[-2.55, 6.6, -3.6], [-3.2, 3.2, -4.8]]]) root.add(wire(a, b, 0.7, wm));
    // a tangle of cable on the last pole
    root.add(wire([-2.5, 6.2, -3.55], [-2.6, 5.0, -3.6], 0.2, wm));
  }
  // a street bulb on the middle pole
  const streetBulb = new THREE.Group(); streetBulb.position.set(-2.3, 5.4, 3.8); root.add(streetBulb);
  mesh(new THREE.BoxGeometry(0.5, 0.04, 0.04), M.metal, 0.2, 0.1, 0, streetBulb);
  mesh(new THREE.SphereGeometry(0.1, 10, 8), bulbMat, 0.42, 0, 0, streetBulb);
  const streetGlow = makeGlow('#ffe0a0', 2.2, 0.6); streetGlow.position.x = 0.42; streetBulb.add(streetGlow);
  const streetLight = new THREE.PointLight('#ffd890', 3.5, 8, 1.6); streetLight.position.set(0.4, -0.2, 0); streetBulb.add(streetLight);

  // ---------- the peepal tree ----------
  const tree = new THREE.Group(); tree.position.set(0, 0, -14); root.add(tree);
  {
    // chabutra: round brick platform with a plastered top
    mesh(new THREE.CylinderGeometry(2.2, 2.25, 0.45, 40), M.brick, 0, 0.225, 0, tree);
    { const g = tree.children[tree.children.length - 1].geometry, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 0.45); }
    mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.08, 40), M.plaster, 0, 0.47, 0, tree);
    // massive twisted trunk: a bundle of tapered tubes spiralling up, plus flared roots
    mesh(new THREE.CylinderGeometry(0.75, 1.05, 5.4, 14), M.barkDark, 0, 2.9, 0, tree);
    const tr = rng(77);
    for (let i = 0; i < 9; i++) {
      const a0 = (i / 9) * Math.PI * 2, twist = 1.4 + tr() * 0.8;
      const pts = [];
      for (let k = 0; k <= 6; k++) {
        const f = k / 6, a = a0 + twist * f, r = lerp(1.25, 0.55, Math.pow(f, 0.7)) + (tr() - 0.5) * 0.15;
        pts.push(V(Math.cos(a) * r, 0.4 + f * 5.2, Math.sin(a) * r));
      }
      tree.add(taperTube(pts, 0.42 + tr() * 0.15, 0.22, i % 2 ? M.bark : M.barkDark, 30, 8));
    }
    // flared buttress roots over the platform edge
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      tree.add(taperTube([V(Math.cos(a) * 0.9, 1.3, Math.sin(a) * 0.9), V(Math.cos(a) * 1.5, 0.7, Math.sin(a) * 1.5), V(Math.cos(a) * 2.0, 0.5, Math.sin(a) * 2.0)], 0.3, 0.07, M.bark, 12, 7));
    }
    // red and yellow mannat threads tied round the trunk
    for (const [y, m] of [[1.45, M.red], [1.6, M.yellow], [1.75, M.red]]) { const t = mesh(new THREE.TorusGeometry(1.2, 0.035, 6, 40), m, 0, y, 0, tree); t.rotation.x = Math.PI / 2; t.scale.set(1, 1, 1); }
    // big branches
    const branchEnds = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + tr() * 0.4, L = 4 + tr() * 3;
      const end = V(Math.cos(a) * L, 6.2 + tr() * 2, Math.sin(a) * L);
      tree.add(taperTube([V(Math.cos(a) * 0.4, 4.6 + tr(), Math.sin(a) * 0.4), V(Math.cos(a) * L * 0.5, 6 + tr() * 0.8, Math.sin(a) * L * 0.5), end], 0.35, 0.08, M.barkDark, 16, 7));
      branchEnds.push(end);
    }
    // wide dark layered canopy
    const leafMats = [M.leaf, M.leaf2, M.leaf3];
    const canopyGeo = new THREE.IcosahedronGeometry(1, 2);
    for (let i = 0; i < 70; i++) {
      const a = tr() * Math.PI * 2, rMax = Math.sin(a) > 0 ? lerp(5.8, 3.2, Math.sin(a)) : 6.4, r = Math.sqrt(tr()) * rMax;
      const y = 6.3 + tr() * 2.6 + (1 - r / 7.2) * 1.2;
      const s = 1.4 + tr() * 1.4;
      const b = mesh(canopyGeo, leafMats[i % 3], Math.cos(a) * r, y, Math.sin(a) * r, tree);
      b.scale.set(s * 1.1, s * 0.62, s * 1.1); b.rotation.y = tr() * 3; b.castShadow = false; // open shade: actors stay bright under it
    }
    // hanging aerial roots
    for (let i = 0; i < 60; i++) {
      const a = tr() * Math.PI * 2, r = 1.6 + tr() * 5.2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, top = 5.4 + tr() * 0.6, bot = 1.2 + tr() * 2.6;
      if (z > 0.8 && Math.abs(x) < 3.4) continue; // keep the lane side clear so the churail and trunk read
      if (z > 3.5) continue;
      tree.add(tube([V(x, top, z), V(x + (tr() - 0.5) * 0.3, (top + bot) / 2, z + (tr() - 0.5) * 0.3), V(x + (tr() - 0.5) * 0.25, bot, z + (tr() - 0.5) * 0.25)], 0.025 + tr() * 0.03, M.root, 8, 4));
    }
    // a clay diya on the platform and a few offerings
    mesh(new THREE.CylinderGeometry(0.1, 0.05, 0.06, 10), M.clay, 0.9, 0.54, 1.4, tree);
    mesh(new THREE.SphereGeometry(0.08, 8, 6), M.clay, -1.1, 0.56, 1.3, tree);
    mesh(new THREE.SphereGeometry(0.07, 8, 6), M.yellow, -0.95, 0.56, 1.45, tree);
  }
  const diyaGlow = makeGlow('#ffa040', 0.7, 0.9); diyaGlow.position.set(0.9, 0.66, -12.6); root.add(diyaGlow);
  const diyaLight = new THREE.PointLight('#ff9a40', 2.5, 4, 1.5); diyaLight.position.set(0.9, 0.8, -12.6); root.add(diyaLight);

  // fallen peepal leaves (heart shaped) and straw around the tree and down the lane
  {
    const sh = new THREE.Shape(); sh.moveTo(0, 0.12); sh.bezierCurveTo(0.09, 0.02, 0.07, -0.06, 0, -0.07); sh.bezierCurveTo(-0.07, -0.06, -0.09, 0.02, 0, 0.12);
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
    const cols = ['#8a7a30', '#a06a2a', '#5a6a2a', '#b08a3a'];
    const lr = rng(808);
    for (let c = 0; c < cols.length; c++) {
      const N = 70, im = new THREE.InstancedMesh(g, toonMat(cols[c], { side: THREE.DoubleSide }), N), o = new THREE.Object3D();
      for (let i = 0; i < N; i++) {
        const a = lr() * Math.PI * 2, r = 2.3 + Math.pow(lr(), 0.7) * 7;
        let x = Math.cos(a) * r, z = -14 + Math.sin(a) * r;
        if (lr() < 0.3) { x = (lr() - 0.5) * 5.6; z = -4 - lr() * 6; }
        if (x > -0.9 && x < 1.3 && z < -4.8 && z > -12.2) x += x < 0.2 ? -1.6 : 1.6; // keep the footprint trail clear
        o.position.set(x, 0.008 + lr() * 0.004, z); o.rotation.set((lr() - 0.5) * 0.3, lr() * 6.3, 0); const s = 0.9 + lr() * 0.8; o.scale.set(s, s, s);
        o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      }
      im.receiveShadow = true; root.add(im);
    }
  }

  // ---------- open ground by the tree: haystacks, a cart, a thorn bush, field bunds ----------
  for (const [x, z, s] of [[-6.5, -10.5, 1.2], [-8.5, -13.5, 0.9], [7.2, -15.5, 1.1]]) {
    const h = mesh(new THREE.ConeGeometry(1.4 * s, 2.4 * s, 14), M.hay, x, 1.2 * s, z, root);
    mesh(new THREE.CylinderGeometry(1.4 * s, 1.5 * s, 0.5 * s, 14), M.hay, x, 0.25 * s, z, root);
    void h;
  }
  { // bullock cart with big wheels
    const cg = new THREE.Group(); cg.position.set(5.6, 0, -7.2); cg.rotation.y = 0.5; root.add(cg);
    mesh(boxUV(1.3, 0.1, 2.4, 0.6), M.wood, 0, 0.85, 0, cg);
    for (const s of [-1, 1]) {
      const w = mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 20), M.wood, s * 0.75, 0.58, 0.2, cg); w.rotation.y = Math.PI / 2;
      for (let i = 0; i < 4; i++) { const sp = mesh(new THREE.BoxGeometry(0.04, 1.05, 0.04), M.wood, 0, 0, 0, w); sp.rotation.z = i * Math.PI / 4; }
    }
    const yoke = mesh(new THREE.BoxGeometry(0.08, 0.08, 2.2), M.wood, 0, 0.6, 2.0, cg); yoke.rotation.x = 0.25;
  }
  for (const [x, z] of [[-4.6, -7.5], [4.3, -12], [-3.8, -18.5]]) { // thorn bushes
    for (let i = 0; i < 4; i++) mesh(new THREE.IcosahedronGeometry(0.45 + R() * 0.3, 0), M.leaf2, x + (R() - 0.5) * 0.8, 0.35 + R() * 0.3, z + (R() - 0.5) * 0.8, root);
  }
  // field bunds (low mud ridges) and crop tufts
  for (const z of [-20, -28, -38, -50]) for (const s of [-1, 1]) {
    const b = mesh(boxUV(40, 0.25, 0.4, 1), M.dirtDark, s * 23, 0.12, z, root); void b;
  }
  {
    const g = new THREE.ConeGeometry(0.18, 0.55, 5); g.translate(0, 0.27, 0);
    const N = 2600, im = new THREE.InstancedMesh(g, toonMat('#6a8a3a'), N); const o = new THREE.Object3D();
    let n = 0; const fr = rng(4242);
    while (n < N) {
      const x = (fr() - 0.5) * 90, z = -6 - fr() * 70;
      if (Math.abs(x) < 4.5 && z > -24) continue;
      if (Math.hypot(x, z + 14) < 9) continue;
      if (Math.abs(x) < 9 && z > -8) continue;
      o.position.set(x, 0, z); o.rotation.y = fr() * 3; const s = 0.7 + fr() * 0.8; o.scale.set(s, s, s); o.updateMatrix(); im.setMatrixAt(n++, o.matrix);
    }
    im.receiveShadow = true; root.add(im);
  }
  // fields to the sides of the village too (beyond the houses)
  // the far town: rows of painted houses, puffy trees, a mosque and green hills all round, under painted clouds
  {
    const b = new Batch();
    houseRow(b, 0, -34, 0, 46, 2, { heights: [5.6, 5.6, 8.4], kinds: ['desi', 'desi', 'gable'] });
    for (const side of [-1, 1]) {
      houseRow(b, side * 14.5, -13, side < 0 ? Math.PI / 2 : -Math.PI / 2, 17, side < 0 ? 6 : 3, { kinds: ['desi'], heights: [5.6, 5.6], balcony: true });
      for (const [x, z, h] of [[9.5, -20, 4.6], [11, -6.5, 4], [8, -27, 3.8], [17, -25, 5.5], [19, 2, 5], [13, 8, 4.4]]) plant(b, side * x, z, h, h > 5 ? 'tall' : 'round', x * z * side);
    }
    treeBelt(b, -46, 3, { span: 80, n: 30, h0: 4, h1: 8 });
    // mosque: white walls, green domes and two minarets
    const white = col('#f8f0e0'), dome = col('#3aa880'), gold = col('#f4c430');
    b.box(white, -13, 4, -52, 10, 8, 6); b.cyl(white, -13, 8.5, -52, 3, 3, 1, 24); b.ball(dome, -13, 9, -52, 3.1, 3.5, 3.1); b.cone(gold, -13, 13, -52, 0.2, 1.4, 8);
    for (const x of [-19.4, -6.6]) { b.cyl(white, x, 7, -51, 0.55, 0.75, 14, 14); b.cyl(gold, x, 11, -51, 0.9, 0.9, 0.35, 14); b.ball(dome, x, 14.2, -51, 0.8, 1); }
    archway(b, -13, -48.9, 2.6, 5, '#f4c430', '#3a5890');
    hills(b, -70, ['#7cc25a', '#63ad62', '#92cc66'], 9);
    b.build(root, false);
    clouds(root, 1);
  }
  // everything built so far is the village; it steps aside while one of the lean sets is on screen
  const village = new THREE.Group(); village.name = 'village';
  for (const o of [...root.children]) village.add(o);
  Object.defineProperty(village, 'visible', { get: () => !LEAN_SETS.some(set => set.visible && set.parent), set: () => {} });
  root.add(village);

  // ---------- sky dome, moon and stars ----------
  const skyU = {
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color() }, uGlowK: { value: 1 }, uGlowDir: { value: V(0.25, 0, -1).normalize() },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 20), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform vec3 uTop,uMid,uHor,uGlow; uniform float uGlowK; uniform vec3 uGlowDir; varying vec3 vDir;
      void main(){ float h = vDir.y;
        vec3 c = mix(uHor, uMid, smoothstep(-0.02, 0.22, h));
        c = mix(c, uTop, smoothstep(0.22, 0.75, h));
        float d = max(dot(normalize(vec3(vDir.x,0.0,vDir.z)), uGlowDir), 0.0);
        float g = (0.45 + 0.55 * pow(d, 3.0)) * exp(-max(h,0.0) * 9.0) * uGlowK;
        c = mix(c, uGlow, clamp(g, 0.0, 1.0) * 0.85);
        if (h < 0.0) c = mix(c, uHor * 0.6, smoothstep(0.0, -0.1, h));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10; sky.frustumCulled = false; root.add(sky);

  const moonDir = V(-0.5, 0.42, -1).normalize();
  const moon = new THREE.Group(); moon.position.copy(moonDir).multiplyScalar(170); root.add(moon);
  {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
    const mr = rng(5);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(200,180,170,${0.25 + mr() * 0.3})`; g.beginPath(); g.arc(40 + mr() * 176, 40 + mr() * 176, 8 + mr() * 22, 0, Math.PI * 2); g.fill(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(11, 48), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }));
    disc.lookAt(0, 0, 0); disc.position.set(0, 0, 0); moon.add(disc);
    const h1 = makeGlow('#c8b8ff', 70, 0.55), h2 = makeGlow('#ffe8c8', 34, 0.6);
    moon.add(h1); moon.add(h2);
    for (const s of [h1, h2]) { s.material.fog = false; }
  }
  moon.traverse(o => { if (o.material) o.material.fog = false; });

  const stars = (() => {
    const N = 900, pos = new Float32Array(N * 3), sr = rng(2024);
    for (let i = 0; i < N; i++) {
      const u = sr(), v = 0.06 + sr() * 0.94, th = u * Math.PI * 2, y = v, r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(th) * r * 400, y * 400, Math.sin(th) * r * 400], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#e8e8ff', size: 2.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9, depthWrite: false }));
    p.layers.set(GLOW_LAYER); p.renderOrder = -9;
    return p;
  })();
  root.add(stars);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight('#4a5ad8', '#251a4a', 1.2); root.add(hemi);
  const moonLight = new THREE.DirectionalLight('#a9bcff', 1.6);
  moonLight.position.set(-11, 16, -22); moonLight.target.position.set(0, 0, -2);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  Object.assign(moonLight.shadow.camera, { left: -20, right: 20, top: 22, bottom: -22, near: 1, far: 70 });
  moonLight.shadow.bias = -0.0008; moonLight.shadow.normalBias = 0.03;
  root.add(moonLight); root.add(moonLight.target);
  const rimLight = new THREE.DirectionalLight('#8a7cff', 0.6); rimLight.position.set(-6, 5, -30); rimLight.target.position.set(0, 1, -8);
  root.add(rimLight); root.add(rimLight.target);
  scene.fog = new THREE.FogExp2('#1d2160', 0.03);

  // ---------- light beams ----------
  const moonBeam = placeBeam(makeBeam('#b8c4ff', 0.5, 1.5, 10, 0.2), [1.6, 9.5, -12.5], [0, 0, -10.8]);
  root.add(moonBeam);
  const sunBeams = new THREE.Group(); root.add(sunBeams);
  {
    const sb = rng(31);
    for (let i = 0; i < 6; i++) {
      const z = -5 - i * 1.9 + sb() * 0.6, x = -4 + sb() * 2;
      sunBeams.add(placeBeam(makeBeam('#ffd23a', 0.35 + sb() * 0.3, 0.9 + sb() * 0.5, 12, 0.025), [x + 9, 11, z + 2.5], [x - 1, 0, z]));
    }
  }

  // ---------- characters and per-shot props ----------
  const chars = {
    ali: makeChar('ali'), elder: makeChar('elder'), churail: makeChar('churail'),
    villagerA: makeChar('villagerA'), villagerB: makeChar('villagerB'),
  };
  for (const c of Object.values(chars)) root.add(c.group);
  const lantern = makeLantern(); root.add(lantern.group);
  const lanternDropped = makeLantern(); lanternDropped.setLit(0); root.add(lanternDropped.group);
  let ammi;
  try { ammi = makeChar('ammi'); } catch { ammi = makeChar('villagerB'); }
  chars.ammi = ammi; root.add(ammi.group);
  const ORIGIN = V(60, 0, 0);
  const room = buildRoom(); room.group.position.copy(ORIGIN); root.add(room.group);
  const houseDoor = makeHouseDoor(); houseDoor.position.set(0, 0, 12.6); houseDoor.rotation.y = Math.PI; root.add(houseDoor);
  const leaves = makeDriftLeaves(46); root.add(leaves.group);
  const veil = makeVeil(); chars.churail.parts.skull.add(veil);
  const footprints = makeFootprints(10, { backward: true, spacing: 0.62, size: 2.1, opacity: 0.97, color: '#24140a', from: [0.35, -6.35], to: [0.05, -11.7] });
  root.add(footprints);

  // ---------- modes ----------
  let curMode = 'night', curK = 1;
  const tmpC = new THREE.Color();
  function mixC(key, mode, k) { return tmpC.copy(MODES[base][key]).lerp(MODES[mode][key], k); }
  function mixN(key, mode, k) { return lerp(MODES[base][key], MODES[mode][key], k); }
  let base = 'night';
  function setMode(mode = 'night', k = 1, from = 'night') {
    base = MODES[from] ? from : 'night';
    if (!MODES[mode]) mode = 'night';
    k = Math.min(1, Math.max(0, k));
    curMode = mode; curK = k;
    setLook(mode);
    hemi.color.copy(mixC('hemiSky', mode, k)); hemi.groundColor.copy(mixC('hemiGround', mode, k)); hemi.intensity = mixN('hemiI', mode, k);
    moonLight.color.copy(mixC('moonC', mode, k)); moonLight.intensity = mixN('moonI', mode, k);
    rimLight.color.copy(mixC('rimC', mode, k)); rimLight.intensity = mixN('rimI', mode, k);
    scene.fog.color.copy(mixC('fogC', mode, k)); scene.fog.density = mixN('fogD', mode, k);
    skyU.uTop.value.copy(mixC('skyTop', mode, k)); skyU.uMid.value.copy(mixC('skyMid', mode, k));
    skyU.uHor.value.copy(mixC('skyHor', mode, k)); skyU.uGlow.value.copy(mixC('skyGlow', mode, k)); skyU.uGlowK.value = mixN('glowK', mode, k);
    // morning sun comes from the east (+x), low; night moonlight from the moon side (-z)
    if (mode === 'morning') { moonLight.position.set(lerp(-11, 22, k), lerp(16, 12, k), lerp(-22, -2, k)); }
    else if (mode === 'golden') { moonLight.position.set(6, 6, -20); } // backlit low sun
    else { moonLight.position.set(-11, 16, -22); }
    const L = room.lights, rv = (key) => lerp(MODES[base][key] || 0, MODES[mode][key] || 0, k);
    L.warm.intensity = rv('warmI'); L.blue.intensity = rv('blueI'); L.fill.intensity = rv('fillI');
    L.warm.color.copy(MODES[base].warmC || MODES.room.warmC).lerp(MODES[mode].warmC || MODES.room.warmC, k);
    M.sil.color.copy(mixC('sil', mode, k));
    const win = mixN('win', mode, k), st = mixN('stars', mode, k), mo = mixN('moon', mode, k), su = mixN('sun', mode, k), mb = mixN('mbeam', mode, k);
    winMat.color.set('#ffc060').multiplyScalar(0.25 + 0.75 * win);
    for (const g of winGlows) { g.visible = win > 0.02; g.material.opacity = 0.55 * win; }
    elderGlow.visible = streetGlow.visible = diyaGlow.visible = win > 0.02;
    elderGlow.material.opacity = 0.75 * win; streetGlow.material.opacity = 0.6 * win; diyaGlow.material.opacity = 0.9 * win;
    elderLight.intensity = 4 * win; streetLight.intensity = 3.5 * win; diyaLight.intensity = 2.5 * win;
    bulbMat.color.set('#ffd890').multiplyScalar(0.3 + 0.7 * win);
    stars.visible = st > 0.02; stars.material.opacity = 0.9 * st;
    moon.visible = mo > 0.02;
    moonBeam.visible = mb > 0.02; beamOpacity(moonBeam, mb);
    sunBeams.visible = su > 0.02; beamOpacity(sunBeams, su);
    beamColor(moonBeam, tmpC.set('#b8c4ff').lerp(C('#ff9ab0'), mode === 'red' ? k : 0));
  }

  function dim(k, rim = 1) { hemi.intensity *= k; moonLight.intensity *= k; rimLight.intensity *= rim; }

  // beams from toon.js keep opacity/colour in shader uniforms; fall back to material props for anything else
  function beamOpacity(obj, k) {
    obj.traverse(o => {
      if (!o.material) return;
      const m = o.material, ud = o.userData;
      if (m.uniforms && m.uniforms.opacity) { ud.o0 ??= m.uniforms.opacity.value; m.uniforms.opacity.value = ud.o0 * k; }
      else { ud.o0 ??= m.opacity; m.opacity = ud.o0 * k; }
    });
  }
  function beamColor(obj, c) {
    obj.traverse(o => { if (!o.material) return; const m = o.material; if (m.uniforms && m.uniforms.color) m.uniforms.color.value.copy(c); else if (m.color) m.color.copy(c); });
  }
  function resetChar(c) {
    if (c.group.parent !== root) root.add(c.group);
    c.group.visible = false;
    c.group.position.set(0, 0, 0); c.group.rotation.set(0, 0, 0, 'XYZ'); c.group.scale.set(1, 1, 1);
    const P = c.parts; if (P) for (const o of [P.armL.sh, P.armR.sh, P.legL.hip, P.legR.hip]) o.visible = true;
    if (c.kind === 'churail') { P.legL.foot.scale.set(1, 1, 1); P.legR.foot.scale.set(1, 1, 1); }
    c.head.rotation.set(0, 0, 0);
    c.pose({ walk: 0, lantern: 0, lean: 0, armsUp: 0, lookDown: 0 });
    c.setExpr('neutral');
  }
  function hideAll() {
    for (const c of Object.values(chars)) resetChar(c);
    for (const l of [lantern, lanternDropped]) {
      if (l.group.parent !== root) root.add(l.group);
      l.group.visible = false; l.group.position.set(0, 0, 0); l.group.rotation.set(0, 0, 0); l.group.scale.set(1, 1, 1);
    }
    lantern.setLit(1); lanternDropped.setLit(0);
    footprints.visible = false;
    for (const w of ALL_WIRES) w.visible = false; // overhead wires kept off so nothing crosses the lens
    leaves.group.visible = false; veil.visible = false; houseDoor.visible = false;
    room.group.visible = false; room.door.setOpen(0); room.door.setBolt(1); room.door.setShake(0); room.win.setShadow(0); room.bed.sit(0); room.bed.feet.visible = false;
  }

  const world = {
    root, chars, room, houseDoor, leaves, veil, dim, ORIGIN, moonBeam, lantern, lanternDropped, footprints, setMode, hideAll, treeWires: ALL_WIRES,
    // extras for shots.js (not in the contract, harmless to others)
    charpaiTop: V(-1.7, 0.55, -2.8), lanternSpot: V(-1.55, 0.55, -2.25), tree: V(0, 0, -14), churailSpot: V(0, 0, -10.8),
    droppedSpot: V(0.45, 0, -5.9), moonDir,
    get mode() { return curMode; }, get modeK() { return curK; },
  };
  hideAll();
  setMode('night', 1);
  return world;
}
