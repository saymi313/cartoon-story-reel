// Set-building kit for the cartoon world: painted house rows, puffy trees, clouds, paving, water, street furniture.
// The merge batch, house relief (plinth, cornice, sills, hoods, step, chimney pots), painted facade / roof / cobble /
// grass / stone / cloud textures and rounded vegetation are ported to plain JS from the cartoon-3d-short skill's bridge
// template (build.ts, paint.ts), MIT (c) 2026 Mr omi: see THIRD_PARTY.md. Flat-roof South Asian houses are added here.
// Deterministic: every random number comes from rng(seed); nothing is downloaded.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonMat, rng, makeGlow, GLOW_LAYER } from './toon.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
export const U = (r, a, b) => a + (b - a) * r();
export const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];

// ---------- day / night: windows, lamps, clouds and moons follow the world's mode ----------
const LIT = { night: 1, red: 0.6, golden: 0.4, morning: 0, room: 0.7, room_red: 0.7 };
let curMode = 'night';
const lookFns = [];
export function onLook(fn) { lookFns.push(fn); fn(curMode, LIT[curMode] ?? 1); }
export function setLook(mode) { if (mode === curMode) return; curMode = mode; for (const f of lookFns) f(mode, LIT[mode] ?? 1); }
// lean sets register here; the village around the origin hides itself while one of them is on screen
export const LEAN_SETS = [];

// ---------- canvases and materials ----------
const texCache = new Map();
export function ctex(key, w, h, draw, repeat = true) {
  let t = texCache.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    let s = 7; for (const ch of key) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    draw(c.getContext('2d'), rng(s), w, h);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    texCache.set(key, t);
  }
  return t;
}
const matCache = new Map();
export function lam(key, make) {
  let m = matCache.get(key);
  if (!m) { m = make(); matCache.set(key, m); }
  return m;
}
export const col = (c, opts) => lam('c' + c + (opts ? JSON.stringify(opts) : ''), () => toonMat(c, opts));
export const flatCol = c => lam('f' + c, () => new THREE.MeshBasicMaterial({ color: c, fog: false }));
// a self-lit material: `day` colour by day, `night` colour once the lamps are on
export function lampMat(night = '#ffdc80', day = '#c9c2b0') {
  return lam('lamp' + night + day, () => {
    const m = new THREE.MeshBasicMaterial({ color: day });
    onLook((_, k) => m.color.set(day).lerp(new THREE.Color(night), Math.min(1, k * 1.4)));
    return m;
  });
}
export function glow(parent, x, y, z, size, color = '#ffb050', op = 0.6) {
  const s = makeGlow(color, size, op); s.position.set(x, y, z); parent.add(s);
  onLook((_, k) => { s.visible = k > 0.05; s.material.opacity = op * k; });
  return s;
}

const blotch = (g, x, y, rad, sx, rgb, a) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, 2 * rad, 2 * rad); g.restore();
};
const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

// ---------- ground textures (each canvas covers TILE metres) ----------
export const GROUND = {
  cobble: { tile: 4, tex: () => ctex('cobble', 1024, 1024, (g, r, S) => {
    g.fillStyle = '#8d7d68'; g.fillRect(0, 0, S, S);
    const n = 20, c = S / n;
    for (let row = 0; row < n; row++) for (let i = -1; i <= n; i++) {
      const x = i * c + (row % 2) * c / 2, y = row * c;
      g.fillStyle = pick(r, ['#d9c9ab', '#cdbc9c', '#e3d5ba', '#c4b294', '#d3c4a8']);
      rrect(g, x + 3 + U(r, -1, 1), y + 3, c - 6, c - 6, 13); g.fill();
      g.fillStyle = 'rgba(255,250,240,.25)'; rrect(g, x + 7, y + 6, c - 18, 8, 4); g.fill();
    }
  }) },
  grass: { tile: 5, tex: () => ctex('grass', 1024, 1024, (g, r, S) => {
    g.fillStyle = '#78bd3c'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) blotch(g, U(r, 100, S - 100), U(r, 100, S - 100), U(r, 60, 100), 1.3, r() > 0.5 ? '150,212,78' : '86,150,42', 0.35);
    g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 1300; i++) {
      const x = U(r, 10, S - 10), y = U(r, 20, S - 10), h = U(r, 7, 16);
      g.strokeStyle = r() < 0.4 ? 'rgba(180,232,100,.5)' : 'rgba(70,128,34,.45)';
      g.beginPath(); g.moveTo(x - 4, y - h); g.lineTo(x, y); g.lineTo(x + 4, y - h * 0.8); g.stroke();
    }
    for (let i = 0; i < 40; i++) { g.fillStyle = pick(r, ['#fff7e8', '#ffd84a', '#ff9fbe']); g.beginPath(); g.arc(U(r, 8, S - 8), U(r, 8, S - 8), 5, 0, TAU); g.fill(); }
  }) },
  sand: { tile: 6, tex: () => ctex('sand', 1024, 1024, (g, r, S) => {
    g.fillStyle = '#efc374'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 30; i++) blotch(g, U(r, 100, S - 100), U(r, 100, S - 100), U(r, 50, 100), 1.6, r() > 0.5 ? '255,226,160' : '206,146,70', 0.35);
    g.lineCap = 'round'; g.lineWidth = 4;
    for (let i = 0; i < 220; i++) { const x = U(r, 40, S - 100), y = U(r, 20, S - 20), l = U(r, 20, 60); g.strokeStyle = 'rgba(190,130,60,.35)'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 9, x + l, y); g.stroke(); }
  }) },
  dirt: { tile: 4, tex: () => ctex('dirt', 512, 512, (g, r, S) => {
    g.fillStyle = '#c29a72'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) blotch(g, U(r, 60, S - 60), U(r, 60, S - 60), U(r, 25, 55), 1.4, r() > 0.5 ? '226,190,140' : '140,100,70', 0.35);
    for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(110,80,55,.5)' : 'rgba(245,220,185,.6)'; g.beginPath(); g.ellipse(U(r, 6, S - 6), U(r, 6, S - 6), U(r, 2, 5), U(r, 2, 4), 0, 0, TAU); g.fill(); }
  }) },
  planks: { tile: 3, tex: () => ctex('planks', 768, 768, (g, r, S) => {
    const n = 10, w = S / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = pick(r, ['#c98a50', '#b97a44', '#d69a5e']); g.fillRect(i * w, 0, w, S);
      g.strokeStyle = 'rgba(110,60,30,.3)'; g.lineWidth = 2;
      for (let k = 0; k < 3; k++) { const x = i * w + U(r, 8, w - 8); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 5, S / 3, x - 5, S * 2 / 3, x, S); g.stroke(); }
      g.fillStyle = '#4a2c18'; g.fillRect(i * w, 0, 3, S); g.fillRect(i * w, U(r, 0, S), w, 4);
    }
  }) },
  checker: { tile: 2.4, tex: () => ctex('checker', 512, 512, (g, r) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.fillStyle = (i + j) % 2 ? '#e8d8bc' : '#b8486a'; g.fillRect(i * 128, j * 128, 128, 128);
      blotch(g, i * 128 + 64, j * 128 + 64, 60, 1, '255,255,255', 0.18);
      g.strokeStyle = '#d4a84a'; g.lineWidth = 4; g.strokeRect(i * 128, j * 128, 128, 128);
    }
  }) },
  tiles: { tile: 3, tex: () => ctex('tiles', 512, 512, (g, r) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.fillStyle = pick(r, ['#c9d2da', '#c2ccd6', '#d0d8de']); g.fillRect(i * 128, j * 128, 128, 128);
      g.strokeStyle = '#98a4b2'; g.lineWidth = 4; g.strokeRect(i * 128, j * 128, 128, 128);
    }
  }) },
  asphalt: { tile: 4, tex: () => ctex('asphalt', 512, 512, (g, r, S) => {
    g.fillStyle = '#6c6684'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,36,60,.25)' : 'rgba(210,205,235,.2)'; g.fillRect(U(r, 0, S), U(r, 0, S), 3, 3); }
  }) },
  stone: { tile: 2.4, tex: () => stoneTex('wallStone', ['#d6c8b2', '#cbbda6', '#e0d4bf', '#c2b299']) },
  sandstone: { tile: 2.4, tex: () => stoneTex('sandStone', ['#e09a5c', '#d48c50', '#eaa96a', '#c87f48'], '#9a5c38') },
  water: { tile: 8, tex: () => ctex('water', 1024, 1024, (g, r, S) => {
    g.fillStyle = '#1fa6c4'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 20; i++) blotch(g, U(r, 130, S - 130), U(r, 130, S - 130), U(r, 70, 130), 1.6, r() > 0.5 ? '60,200,215' : '20,110,180', 0.4);
    g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const x = U(r, 20, S - 100), y = U(r, 20, S - 20), l = U(r, 25, 70); g.strokeStyle = 'rgba(210,248,255,.6)'; g.lineWidth = U(r, 3, 5); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 11, x + l, y); g.stroke(); }
  }) },
};
function stoneTex(key, cols, mortar = '#8d7c66') {
  return ctex(key, 512, 512, (g, r) => {
    g.fillStyle = mortar; g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 8; row++) {
      let x = row % 2 ? -50 : 0;
      while (x < 512) {
        const w = U(r, 80, 140), c = pick(r, cols);
        for (const o of [0, -512]) { g.fillStyle = c; g.fillRect(x + o + 3, row * 64 + 3, w - 6, 58); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + o + 3, row * 64 + 3, w - 6, 8); }
        x += w;
      }
    }
  });
}

// ---------- geometry and the merge batch (ported) ----------
export const quad = (a, b, c, d, u1 = 1, v1 = 1) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap(v => [v.x, v.y, v.z]), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u1, 0, u1, v1, 0, 0, u1, v1, 0, v1], 2));
  return g;
};
const tri = (a, b, c) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c].flatMap(v => [v.x, v.y, v.z]), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  return g;
};
const f32 = a => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};
const UB = new THREE.BoxGeometry(1, 1, 1);
const geoCache = new Map();
const geo = (key, make) => { let g = geoCache.get(key); if (!g) { g = make(); geoCache.set(key, g); } return g; };
const lobe = () => geo('lobe', () => new THREE.SphereGeometry(1, 20, 14));

export class Batch {
  constructor() { this.g = new Map(); this.base = null; }
  add(g, mat, m) {
    const src = g.index ? g.toNonIndexed() : g;
    const x = new THREE.BufferGeometry();
    x.setAttribute('position', f32(src.attributes.position));
    x.setAttribute('normal', f32(src.attributes.normal));
    x.setAttribute('uv', src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    if (this.base) x.applyMatrix4(this.base);
    const l = this.g.get(mat); if (l) l.push(x); else this.g.set(mat, [x]);
  }
  // axis box by centre and size
  box(mat, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) {
    this.add(UB, mat, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(w, h, d)));
  }
  cyl(mat, x, y, z, r0, r1, h, seg = 16, rz = 0, rx = 0) {
    this.add(geo(`cyl${r0}_${r1}_${seg}`, () => new THREE.CylinderGeometry(r0, r1, 1, seg)), mat,
      new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), V(1, h, 1)));
  }
  cone(mat, x, y, z, r, h, seg = 16, ry = 0) {
    this.add(geo('cone' + seg, () => new THREE.ConeGeometry(1, 1, seg)), mat,
      new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(r, h, r)));
  }
  ball(mat, x, y, z, rx, ry = rx, rz = rx) { this.add(lobe(), mat, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(rx, ry, rz))); }
  build(parent, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast && !mat.isMeshBasicMaterial; mesh.receiveShadow = true;
      parent.add(mesh);
    }
    this.g.clear();
    return parent;
  }
}
// run `draw` with every piece moved to (x, y, z) and turned by yaw
export function at(b, x, y, z, yaw, draw) {
  const prev = b.base, m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  b.base = prev ? prev.clone().multiply(m) : m; draw(); b.base = prev;
}

// ---------- vegetation (ported cartoon plants) ----------
const LEAF = ['#62b83c', '#4fa638', '#79c843', '#57ad48', '#3f9642'];
const leafTex = c => ctex('leaf' + c, 256, 128, (g, r) => {
  const base = new THREE.Color(c), top = base.clone().offsetHSL(0.015, 0.03, 0.1), bot = base.clone().offsetHSL(-0.015, 0, -0.08);
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(0.42, '#' + base.getHexString()); gr.addColorStop(1, '#' + bot.getHexString());
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  g.lineWidth = 2.5; g.lineCap = 'round';
  for (let k = 0; k < 46; k++) {
    const x = r() * 256, y = 10 + r() * 108, rad = 5 + r() * 9, light = y < 64 ? r() < 0.7 : r() < 0.25;
    for (const ox of [-256, 0, 256]) { g.strokeStyle = light ? 'rgba(225,255,170,.3)' : 'rgba(20,70,30,.22)'; g.beginPath(); g.arc(x + ox, y + rad * 0.6, rad, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  }
});
export const leafMat = i => lam('leaf' + i, () => toonMat('#ffffff', { map: leafTex(LEAF[i % LEAF.length]) }));
export function tree(b, x, z, h, kind = 'round', seed = 1, y = 0) {
  const r = rng(seed * 97 + 13), leaf = leafMat(kind === 'cone' ? 4 : Math.floor(r() * 4)), bark = col('#93603c');
  const trunk = (th, tr) => b.cyl(bark, x, y + th / 2 - 0.05, z, tr * 0.6, tr, th + 0.1, 10);
  const put = (px, py, pz, rad, sy = 0.9) => b.ball(leaf, x + px, y + py, z + pz, rad, rad * sy);
  const ring = (n, dist, r0, r1, cy, dy) => { const a0 = r() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + i * 6.28 / n + U(r, -0.35, 0.35), d = dist * U(r, 0.85, 1.12); put(Math.cos(a) * d, cy + U(r, -dy, dy), Math.sin(a) * d, U(r, r0, r1)); } };
  if (kind === 'round') { trunk(0.48 * h, 0.06 * h); put(0, 0.64 * h, 0, 0.26 * h); ring(4, 0.18 * h, 0.17 * h, 0.21 * h, 0.59 * h, 0.04 * h); put(0, 0.81 * h, 0, 0.17 * h); }
  else if (kind === 'tall') { trunk(0.34 * h, 0.045 * h); put(0, 0.47 * h, 0, 0.17 * h, 1.3); put(0, 0.65 * h, 0, 0.15 * h, 1.3); put(0, 0.82 * h, 0, 0.11 * h, 1.25); ring(3, 0.1 * h, 0.1 * h, 0.12 * h, 0.55 * h, 0.06 * h); }
  else if (kind === 'cone') { trunk(0.2 * h, 0.05 * h); put(0, 0.3 * h, 0, 0.26 * h, 0.62); put(0, 0.5 * h, 0, 0.2 * h, 0.66); put(0, 0.68 * h, 0, 0.14 * h, 0.75); put(0, 0.84 * h, 0, 0.08 * h, 1); }
  else { put(0, 0.46 * h, 0, 0.5 * h); ring(3, 0.42 * h, 0.32 * h, 0.38 * h, 0.32 * h, 0.04 * h); } // bush
}
const hedgeGeo = () => geo('hedge', () => { // rounded box, smooth normals
  const g = new THREE.BoxGeometry(1, 1, 1, 18, 10, 10), p = g.attributes.position, n = g.attributes.normal;
  const R = [0.1, 0.28, 0.36], v = new THREE.Vector3(), e = new THREE.Vector3(), q = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (let a = 0; a < 3; a++) { const c = v.getComponent(a), lim = a === 1 && c < 0 ? 0.5 : 0.5 - R[a]; q[a] = THREE.MathUtils.clamp(c, -lim, lim); e.setComponent(a, (c - q[a]) / R[a]); }
    const L = e.length(); if (L < 1e-6) continue;
    e.divideScalar(L);
    p.setXYZ(i, q[0] + e.x * R[0], q[1] + e.y * R[1], q[2] + e.z * R[2]);
    const nn = new THREE.Vector3(e.x / R[0], e.y / R[1], e.z / R[2]).normalize(); n.setXYZ(i, nn.x, nn.y, nn.z);
  }
  g.translate(0, 0.5, 0);
  return g;
});
export function hedge(b, x, z, len, h = 0.9, yaw = 0, y = 0) {
  const n = Math.max(1, Math.round(len / 2.2)), L = len / n;
  for (let i = 0; i < n; i++) {
    const o = -len / 2 + L * (i + 0.5);
    b.add(hedgeGeo(), leafMat(1), new THREE.Matrix4().compose(V(x + Math.cos(yaw) * o, y, z - Math.sin(yaw) * o), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(L * 1.02, h, Math.max(0.7, h * 0.8))));
  }
}
export function palm(b, x, z, h, seed = 1) {
  const r = rng(seed * 31 + 5), lean = U(r, -0.5, 0.5), n = 7;
  for (let i = 0; i < n; i++) { const f = i / n; b.cyl(col(i % 2 ? '#a8723c' : '#c08a4c'), x + lean * f * f, h * (f + 0.5 / n), z, 0.12, 0.17, h / n + 0.03, 9, -lean * f * 2 / h); }
  const tx = x + lean, frond = col('#3f9a3c', { side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8 + r(), L = h * U(r, 0.34, 0.44), c = Math.cos(a), s = Math.sin(a);
    const p0 = V(tx, h, z), p1 = V(tx + c * L * 0.55, h + L * 0.3, z + s * L * 0.55), p2 = V(tx + c * L, h - L * 0.25, z + s * L), w = V(-s * L * 0.16, 0, c * L * 0.16);
    b.add(tri(p0, p1.clone().add(w), p1.clone().sub(w)), frond); b.add(tri(p1.clone().sub(w), p1.clone().add(w), p2), frond);
  }
  for (const d of [-0.14, 0.14]) b.ball(col('#8a5a28'), tx + d, h - 0.16, z + 0.06, 0.14);
}

// ---------- houses ----------
const trimMat = () => col('#f2e6cc'), capMat = () => col('#a08b78');
const WEST = [['#f0dcb0', '#3f6fb5', '#d97a5c'], ['#e8ad52', '#2f7a4a', '#c0624a'], ['#d9775a', '#2f6a74', '#8f9ab4'], ['#f6e3bc', '#2f6a74', '#cf6f50'],
  ['#e8c370', '#6a4230', '#d97a5c'], ['#d79c66', '#3f6fb5', '#9880b0'], ['#eac795', '#9c3b50', '#cf6f50'], ['#c9604a', '#35506a', '#8f9ab4']];
const DESI = [['#f7b6a8', '#2f8a8a'], ['#8fd6cc', '#b8583a'], ['#f9d77a', '#3a6ab0'], ['#f8efdc', '#2f8a5a'], ['#a9cdf2', '#8a4a2c'], ['#f4a05c', '#2f6a74'], ['#d9b6e8', '#3a7a5a'], ['#f2e3c0', '#b8423a']];
const PITCH = 72;
// painted front: floors of shuttered windows, an optional door, and the matching night map of lit panes
function facade(kind, si, wm, hm, door) {
  const PX = Math.min(PITCH, 1024 / Math.max(wm, hm)), W = Math.round(wm * PX), H = Math.round(hm * PX), m = v => v * PX;
  const [wall, shutter] = kind === 'desi' ? DESI[si % DESI.length] : WEST[si % WEST.length];
  const floors = Math.max(1, Math.floor(hm / 2.8)), nWin = Math.max(1, Math.floor(wm / 2.2));
  const lit = [];
  const key = `${kind}${si % 8}_${wm}_${hm}_${door}`;
  const win = (g, x0, y0, ww, wh, arch) => {
    g.beginPath();
    if (arch) { g.moveTo(x0, y0 + wh); g.lineTo(x0, y0 + ww / 2); g.arc(x0 + ww / 2, y0 + ww / 2, ww / 2, Math.PI, 0); g.lineTo(x0 + ww, y0 + wh); g.closePath(); }
    else g.rect(x0, y0, ww, wh);
  };
  const map = ctex('fac' + key, W, H, (g, r) => {
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    for (let i = 0; i < Math.round(wm * hm / 3) + 6; i++) { const l = r() > 0.5; blotch(g, U(r, 0, W), U(r, 0, H), m(U(r, 0.4, 1.4)), 1.5, l ? '255,255,255' : '120,80,50', l ? 0.12 : 0.07); }
    g.fillStyle = 'rgba(70,45,35,.3)'; g.fillRect(0, H - m(0.45), W, m(0.45));
    if (kind === 'desi') for (let fl = 1; fl <= floors; fl++) { g.fillStyle = shutter; g.fillRect(0, H - m(fl * 2.8) - m(0.04), W, m(0.09)); g.fillStyle = '#fbf3e0'; g.fillRect(0, H - m(fl * 2.8) + m(0.05), W, m(0.1)); }
    for (let fl = 0; fl < floors; fl++) for (let i = 0; i < nWin; i++) {
      const cx = (i + 0.5) * W / nWin, by = H - m(fl * 2.8 + 0.9), arch = kind === 'desi';
      if (door && fl === 0 && i === Math.floor(nWin / 2)) {
        const dw = m(1.15), dh = m(2.15);
        win(g, cx - dw / 2 - m(0.12), H - dh - m(0.12), dw + m(0.24), dh + m(0.12), true); g.fillStyle = arch ? shutter : '#f2ead8'; g.fill();
        win(g, cx - dw / 2, H - dh, dw, dh, true); g.fillStyle = arch ? '#8a4f2a' : '#7d4a2c'; g.fill(); g.strokeStyle = '#3a2418'; g.lineWidth = 3; g.stroke();
        g.fillStyle = 'rgba(40,20,10,.5)'; g.fillRect(cx - 1.5, H - dh + m(0.1), 3, dh - m(0.1));
        for (const s of [-1, 1]) { g.fillStyle = '#e8c45a'; g.beginPath(); g.arc(cx + s * m(0.12), H - m(1.05), m(0.04), 0, TAU); g.fill(); }
        continue;
      }
      const ww = m(0.85), wh = m(1.3), x0 = cx - ww / 2, y0 = by - wh, tr = m(0.08), sw = m(0.4);
      for (const sx of [x0 - tr - sw, x0 + ww + tr]) {
        g.fillStyle = shutter; g.fillRect(sx, y0 + (arch ? m(0.25) : 0), sw, wh - (arch ? m(0.25) : 0));
        g.fillStyle = 'rgba(0,0,0,.22)'; for (let ly = y0 + m(0.34); ly < y0 + wh - m(0.04); ly += m(0.1)) g.fillRect(sx + m(0.05), ly, sw - m(0.1), m(0.025));
      }
      win(g, x0 - tr, y0 - tr, ww + 2 * tr, wh + 2 * tr, arch); g.fillStyle = '#fbf6ea'; g.fill(); g.strokeStyle = 'rgba(60,45,40,.6)'; g.lineWidth = 2; g.stroke();
      const gl = g.createLinearGradient(0, y0, 0, y0 + wh); gl.addColorStop(0, '#93aee8'); gl.addColorStop(1, '#5468b4');
      win(g, x0, y0, ww, wh, arch); g.fillStyle = gl; g.fill();
      g.save(); win(g, x0, y0, ww, wh, arch); g.clip();
      if (r() < 0.4) { g.fillStyle = pick(r, ['#f6c4c8', '#f6e4bc', '#d4ecc8']); for (const [a, b] of [[x0, x0 + ww * 0.42], [x0 + ww, x0 + ww * 0.58]]) { g.beginPath(); g.moveTo(a, y0); g.lineTo(b, y0); g.lineTo(a, y0 + wh * 0.75); g.fill(); } }
      g.fillStyle = 'rgba(255,255,255,.45)'; g.translate(x0 + ww * 0.35, y0 + wh * 0.5); g.rotate(Math.PI / 4); g.fillRect(-m(0.04), -wh, m(0.08), wh * 2);
      g.restore();
      g.fillStyle = '#fbf6ea'; g.fillRect(cx - m(0.025), y0, m(0.05), wh); g.fillRect(x0, y0 + wh * 0.45, ww, m(0.05));
      g.fillStyle = '#efe6d4'; g.fillRect(x0 - tr - m(0.06), by + tr, ww + 2 * tr + m(0.12), m(0.08));
      if (r() < 0.62) lit.push([x0, y0, ww, wh, arch]);
    }
  }, false);
  const night = ctex('facN' + key, W, H, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (const [x0, y0, ww, wh, arch] of lit) {
      win(g, x0, y0, ww, wh, arch); g.fillStyle = '#ffbe4c'; g.fill();
      g.fillStyle = '#7a4a10'; g.fillRect(x0 + ww / 2 - m(0.025), y0, m(0.05), wh); g.fillRect(x0, y0 + wh * 0.45, ww, m(0.05));
    }
  }, false);
  return lam('fm' + key, () => {
    const mat = toonMat('#ffffff', { map, emissive: '#ffffff' }); mat.emissiveMap = night;
    onLook((_, k) => { mat.emissiveIntensity = k * 0.95; });
    return mat;
  });
}
const roofTex = c => ctex('roof' + c, 512, 512, (g, r) => {
  g.fillStyle = c; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    for (let i = 0; i < 9; i++) {
      const x = i * 64 + (row % 2) * 32 - 32, y = row * 64, t = U(r, -1, 1);
      g.fillStyle = t > 0 ? `rgba(255,240,225,${0.16 * t})` : `rgba(60,25,20,${-0.16 * t})`; g.fillRect(x, y, 64, 64);
      g.fillStyle = 'rgba(60,25,20,.25)'; g.fillRect(x, y, 3, 64);
    }
    g.fillStyle = 'rgba(255,235,220,.3)'; g.fillRect(0, row * 64 + 54, 512, 4);
    g.fillStyle = 'rgba(55,22,18,.4)'; g.fillRect(0, row * 64 + 58, 512, 6);
  }
});
const awningTex = c => ctex('awn' + c, 256, 64, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fdf4e0' : c; g.fillRect(i * 32, 0, 32, 64); } });
export function awning(b, x, y, z, w, color = '#e0483c', yaw = 0, d = 0.8) {
  const mat = lam('awning' + color, () => toonMat('#ffffff', { map: awningTex(color), side: THREE.DoubleSide }));
  at(b, x, y, z, yaw, () => {
    b.add(quad(V(-w / 2, -0.35, d), V(w / 2, -0.35, d), V(w / 2, 0, 0), V(-w / 2, 0, 0), w / 1.6, 1), mat);
    for (let i = 0, n = Math.round(w / 0.26); i < n; i++) b.ball(col(i % 2 ? '#fdf4e0' : color), -w / 2 + (i + 0.5) * w / n, -0.37, d, w / n / 2, 0.09, 0.03);
  });
}
export function signBoard(b, x, y, z, w, h, text, bg = '#1f5a8a', fg = '#ffe9b0', yaw = 0) {
  const t = ctex(`sign${text}${bg}${w}_${h}`, 512, Math.round(512 * h / w), (g, r, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(12, 12, W - 24, H - 24);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = H * 0.62; do { g.font = `900 ${s}px M, sans-serif`; s -= 4; } while (g.measureText(text).width > W - 60 && s > 20); g.fillText(text, W / 2, H / 2 + 4);
  }, false);
  at(b, x, y, z, yaw, () => {
    b.box(col('#6a4228'), 0, 0, -0.04, w + 0.14, h + 0.14, 0.06);
    b.add(quad(V(-w / 2, -h / 2, 0.001), V(w / 2, -h / 2, 0.001), V(w / 2, h / 2, 0.001), V(-w / 2, h / 2, 0.001)), lam('signM' + t.uuid, () => toonMat('#ffffff', { map: t })));
  });
}
const SHOPS = ['CHAI', 'KIRYANA', 'TAILOR', 'MITHAI', 'BOOKS', 'BAKERY', 'HOTEL', 'CAFE', 'TOYS', 'SILK'];
// a house whose front faces local +z. o: {kind:'gable'|'desi'|'tower', w, d, h, si, door, balcony, awning, shop}
export function house(b, x, z, yaw, o = {}) {
  const { kind = 'gable', w = 5, d = 3.2, h = 5.6, si = 0, door = true, balcony = false, shop = false } = o;
  const facKind = kind === 'desi' ? 'desi' : 'west';
  const [wall, , roofCol] = kind === 'desi' ? [DESI[si % DESI.length][0]] : WEST[si % WEST.length];
  const front = facade(facKind, si, w, h, door), side = facade(facKind, si, d, h, false), wm = col(wall);
  const hw = w / 2, hd = d / 2, floors = Math.max(1, Math.floor(h / 2.8)), tm = trimMat();
  at(b, x, 0, z, yaw, () => {
    b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd)), front);
    b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd)), wm);
    b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd)), side);
    b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd)), side);
    b.box(lam('plinth', () => toonMat('#ffffff', { map: stoneTex('plinthStone', ['#c9bba4', '#bcae97', '#d4c7b0']) })), 0, 0.2, 0, w + 0.14, 0.45, d + 0.14); // plinth
    // window sills and hoods, door step and hood (the facade's window layout)
    const n = Math.max(1, Math.floor(w / 2.2));
    for (let fl = 0; fl < floors; fl++) for (let i = 0; i < n; i++) {
      const px = -hw + (i + 0.5) / n * w, yb = fl * 2.8 + 0.9;
      if (door && fl === 0 && i === Math.floor(n / 2)) { b.box(col('#bcae97'), px, 0.1, hd + 0.27, 1.7, 0.2, 0.5); b.box(tm, px, 2.42, hd + 0.17, 1.6, 0.13, 0.34); continue; }
      b.box(tm, px, yb - 0.14, hd + 0.08, 1.15, 0.12, 0.16);
      b.box(tm, px, yb + 1.46, hd + 0.05, 1.05, 0.1, 0.1);
    }
    if (kind === 'gable') {
      const rh = d * 0.42, ov = 0.3, rm = lam('rm' + roofCol, () => toonMat('#ffffff', { map: roofTex(roofCol), side: THREE.DoubleSide }));
      b.box(tm, 0, h - 0.2, 0, w + 0.3, 0.22, d + 0.3); // cornice
      b.add(tri(V(-hw, h, -hd), V(-hw, h, hd), V(-hw, h + rh, 0)), wm);
      b.add(tri(V(hw, h, hd), V(hw, h, -hd), V(hw, h + rh, 0)), wm);
      const ru = (w + 2 * ov) / 4, rv = Math.hypot(hd + ov, rh) / 4;
      b.add(quad(V(-hw - ov, h - 0.12, hd + ov), V(hw + ov, h - 0.12, hd + ov), V(hw + ov, h + rh, 0), V(-hw - ov, h + rh, 0), ru, rv), rm);
      b.add(quad(V(hw + ov, h - 0.12, -hd - ov), V(-hw - ov, h - 0.12, -hd - ov), V(-hw - ov, h + rh, 0), V(hw + ov, h + rh, 0), ru, rv), rm);
      const cx = hw * 0.5 * (si % 2 ? 1 : -1), cz = -hd * 0.3, top = h + rh + 0.55;
      b.box(col('#c4664a'), cx, (top + h) / 2, cz, 0.55, top - h, 0.55);
      b.box(capMat(), cx, top + 0.08, cz, 0.72, 0.16, 0.72);
      b.cyl(col('#c87850'), cx, top + 0.34, cz, 0.11, 0.14, 0.36, 10);
    } else { // flat roof: cornice, parapet with little piers, rooftop things
      b.box(tm, 0, h - 0.08, 0, w + 0.34, 0.18, d + 0.34);
      for (const [px, pz, pw, pd] of [[0, hd, w, 0.14], [0, -hd, w, 0.14], [-hw, 0, 0.14, d], [hw, 0, 0.14, d]]) b.box(wm, px, h + 0.3, pz, pw, 0.55, pd);
      b.box(tm, 0, h + 0.6, hd, w + 0.08, 0.1, 0.22);
      for (let px = -hw; px <= hw + 0.01; px += w / Math.max(2, Math.round(w / 1.3))) { b.box(tm, px, h + 0.4, hd, 0.22, 0.75, 0.24); b.ball(tm, px, h + 0.86, hd, 0.12); }
      if (si % 3 === 0) { b.cyl(col('#3c4664'), hw * 0.45, h + 0.75, -hd * 0.3, 0.45, 0.45, 0.85, 16); b.ball(col('#3c4664'), hw * 0.45, h + 1.17, -hd * 0.3, 0.45, 0.14); }
      else if (si % 3 === 1) { // chhatri: a little domed pavilion
        for (const [px, pz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) b.cyl(tm, -hw * 0.45 + px, h + 0.55, pz, 0.07, 0.07, 1.1, 8);
        b.box(tm, -hw * 0.45, h + 1.15, 0, 1.25, 0.12, 1.25); b.ball(col('#e07850'), -hw * 0.45, h + 1.2, 0, 0.6, 0.55); b.cone(col('#f4c430'), -hw * 0.45, h + 1.85, 0, 0.08, 0.3, 8);
      }
    }
    if (balcony && floors > 1) {
      const y = 2.8, bw = Math.min(w - 0.4, 3.2);
      b.box(tm, 0, y - 0.06, hd + 0.35, bw, 0.14, 0.72);
      for (let px = -bw / 2 + 0.05; px <= bw / 2; px += 0.24) b.cyl(col('#8a5030'), px, y + 0.3, hd + 0.66, 0.03, 0.03, 0.6, 6);
      b.box(col('#8a5030'), 0, y + 0.62, hd + 0.66, bw, 0.08, 0.1);
      for (const s of [-1, 1]) b.box(tm, s * (bw / 2 - 0.15), y - 0.3, hd + 0.16, 0.16, 0.36, 0.3);
    }
    if (shop) {
      awning(b, 0, 2.55, hd + 0.02, w - 0.5, pick(rng(si * 7 + 3), ['#e0483c', '#2f8a8a', '#3a6ab0', '#e8922c']));
      signBoard(b, 0, 2.86, hd + 0.08, Math.min(2.6, w - 1), 0.52, SHOPS[(si * 3 + Math.round(w)) % SHOPS.length]);
    }
  });
}
// a terrace of houses side by side from x0 to x1 (in the row's own frame, front facing +z turned by yaw)
export function houseRow(b, cx, cz, yaw, len, seed, o = {}) {
  const r = rng(seed * 53 + 11);
  let u = -len / 2;
  let si = seed;
  while (u < len / 2 - 2) {
    const w = Math.min(len / 2 - u, pick(r, o.widths || [4.4, 4.4, 5, 6.6]));
    const h = pick(r, o.heights || [5.6, 5.6, 6.2, 8.4]);
    const mid = u + w / 2;
    const kind = o.kinds ? pick(r, o.kinds) : 'gable';
    house(b, cx + Math.cos(yaw) * mid, cz - Math.sin(yaw) * mid, yaw, { kind, w: Math.round(w * 10) / 10, h, si: si++, balcony: o.balcony && r() < 0.6, shop: o.shop && r() < 0.75, d: o.d || 3.2 });
    u += w + (r() < 0.22 ? U(r, 0.4, 1.2) : 0.05);
  }
}

// ---------- street furniture ----------
export function lampPost(b, g, x, z, h = 3.2) {
  const iron = col('#35506a');
  b.cyl(iron, x, 0.15, z, 0.14, 0.2, 0.3); b.cyl(iron, x, h / 2, z, 0.05, 0.08, h);
  b.box(lampMat('#ffe08a', '#dff0f4'), x, h + 0.18, z, 0.26, 0.34, 0.26);
  b.cone(iron, x, h + 0.47, z, 0.26, 0.24, 4, Math.PI / 4); b.ball(iron, x, h + 0.62, z, 0.05);
  glow(g, x, h + 0.18, z + 0.16, 2.0, '#ffc060', 0.6);
}
export function bench(b, x, z, yaw = 0) {
  at(b, x, 0, z, yaw, () => {
    const wood = col('#c07840'), iron = col('#35506a');
    for (const d of [-0.18, 0.02, 0.2]) b.box(wood, 0, 0.5, d, 1.7, 0.06, 0.16);
    for (const y of [0.78, 0.98]) b.box(wood, 0, y, -0.32, 1.7, 0.15, 0.05, 0, 0, -0.14);
    for (const s of [-1, 1]) { b.box(iron, s * 0.75, 0.25, 0, 0.08, 0.5, 0.5); b.box(iron, s * 0.75, 0.75, -0.3, 0.08, 0.6, 0.06, 0, 0, -0.14); }
  });
}
export function pot(b, x, z, s = 1, flowers = '#ff6a8a', y = 0) {
  b.cyl(col('#d0704a'), x, y + 0.2 * s, z, 0.24 * s, 0.16 * s, 0.4 * s, 14); b.cyl(col('#e08a60'), x, y + 0.41 * s, z, 0.27 * s, 0.27 * s, 0.07 * s, 14);
  b.ball(leafMat(0), x, y + 0.6 * s, z, 0.25 * s, 0.22 * s);
  if (flowers) for (const [dx, dy, dz] of [[-0.14, 0.7, 0.12], [0.13, 0.74, 0.1], [0, 0.82, 0.04], [0.02, 0.62, 0.22]]) b.ball(col(flowers), x + dx * s, y + dy * s, z + dz * s, 0.065 * s);
}
export function crate(b, x, z, s = 0.7, y = 0, ry = 0.2) {
  b.box(col('#c88a4a'), x, y + s / 2, z, s, s, s, ry);
  for (const t of [0.1, 0.9]) b.box(col('#8a5a30'), x, y + s * t, z, s * 1.05, s * 0.1, s * 1.05, ry);
}
export function barrel(b, x, z, s = 1) {
  b.cyl(col('#b8763c'), x, 0.45 * s, z, 0.34 * s, 0.34 * s, 0.9 * s, 16);
  for (const y of [0.15, 0.75]) b.cyl(col('#4a4458'), x, y * s, z, 0.36 * s, 0.36 * s, 0.08 * s, 16);
}
export function stall(b, x, z, yaw, color = '#e0483c', seed = 1) {
  const r = rng(seed * 41);
  at(b, x, 0, z, yaw, () => {
    b.box(col('#b8763c'), 0, 0.8, 0, 2.0, 0.1, 1.0); b.box(col('#d69a5e'), 0, 0.42, 0.42, 1.9, 0.68, 0.08);
    for (const sx of [-0.92, 0.92]) for (const sz of [-0.45, 0.45]) b.cyl(col('#8a5a30'), sx, 1.2, sz, 0.045, 0.045, 2.4, 8);
    awning(b, 0, 2.55, -0.5, 2.3, color, 0, 1.25);
    for (let i = 0; i < 22; i++) b.ball(col(pick(r, ['#f0a020', '#e03848', '#78c040', '#f4d040', '#8a4ab0'])), U(r, -0.85, 0.85), 0.95 + U(r, 0, 0.08), U(r, -0.25, 0.35), 0.12);
  });
}
// a sagging line of little flags
export function bunting(b, a, c, sag = 0.5, n = 14) {
  const cols = ['#ff5a4a', '#ffd23a', '#3ac0c8', '#7ac843', '#e85aa8', '#5a86ff'];
  const p = f => V(a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f - sag * 4 * f * (1 - f), a[2] + (c[2] - a[2]) * f);
  for (let i = 0; i < n; i++) {
    const p0 = p(i / n), p1 = p((i + 1) / n), mid = p0.clone().add(p1).multiplyScalar(0.5), d = p1.clone().sub(p0);
    b.box(col('#4a3a50'), mid.x, mid.y, mid.z, d.length(), 0.025, 0.025, -Math.atan2(d.z, d.x), Math.asin(d.y / d.length()));
    const q0 = p((i + 0.15) / n), q1 = p((i + 0.85) / n), tip = p((i + 0.5) / n); tip.y -= 0.34;
    b.add(tri(q0, tip, q1), col(cols[i % cols.length], { side: THREE.DoubleSide }));
  }
}
export function flagPole(b, x, z, h, color = '#e0483c', y = 0) {
  b.cyl(col('#d8dce8'), x, y + h / 2, z, 0.035, 0.05, h, 8); b.ball(col('#f4c430'), x, y + h + 0.06, z, 0.08);
  const m = col(color, { side: THREE.DoubleSide }), n = 6;
  for (let i = 0; i < n; i++) {
    const px = k => x + 0.95 * k / n, pz = k => z + 0.1 * Math.sin(k * 1.4), yy = k => y + h - 0.05 - 0.07 * (k / n);
    b.add(quad(V(px(i), yy(i) - 0.6, pz(i)), V(px(i + 1), yy(i + 1) - 0.6, pz(i + 1)), V(px(i + 1), yy(i + 1), pz(i + 1)), V(px(i), yy(i), pz(i))), m);
  }
}
// a wall with a coping, along x in its own frame
export function wall(b, x, z, len, h = 1, yaw = 0, color = '#e8d4b4', cope = '#f6ead0') {
  at(b, x, 0, z, yaw, () => {
    b.box(col(color), 0, h / 2, 0, len, h, 0.3);
    b.box(col(cope), 0, h + 0.06, 0, len + 0.08, 0.14, 0.42);
    for (let u = -len / 2; u <= len / 2 + 0.01; u += len / Math.max(1, Math.round(len / 2.4))) { b.box(col(color), u, (h + 0.25) / 2, 0, 0.42, h + 0.25, 0.44); b.ball(col(cope), u, h + 0.38, 0, 0.18, 0.14); }
  });
}

// ---------- ground planes ----------
export function ground(parent, kind, w, d, x = 0, z = 0, y = 0, tint = '#ffffff') {
  const G = GROUND[kind], g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w + x - w / 2) / G.tile, (uv.getY(i) * d - z - d / 2) / G.tile);
  const m = new THREE.Mesh(g, lam('g' + kind + tint, () => toonMat(tint, { map: G.tex() })));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; parent.add(m);
  return m;
}
// a raised kerb stone line along x
export function kerb(b, x, z, len, yaw = 0) {
  at(b, x, 0, z, yaw, () => { for (let u = -len / 2; u < len / 2; u += 0.9) b.box(col(Math.round((u + len) / 0.9) % 2 ? '#f0e6d2' : '#d8ccb4'), u + 0.45, 0.07, 0, 0.86, 0.14, 0.24); });
}

// ---------- sky: painted cumulus, a moon, rolling hills, mountains ----------
const cloudTex = seed => ctex('cloud' + seed, 1024, 512, g => {
  const r = rng(seed * 7919 + 17), base = 400, n = 6 + Math.floor(r() * 4), lobes = [];
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, rad = (60 + 110 * Math.sin(Math.PI * t) ** 0.8) * U(r, 0.75, 1.1); lobes.push({ x: 180 + t * 664 + U(r, -30, 30), y: base - rad * U(r, 0.35, 0.65), r: rad }); }
  for (let i = 0; i < n / 2; i++) { const t = U(r, 0.25, 0.75), rad = U(r, 60, 105); lobes.push({ x: 180 + t * 664, y: base - 150 - rad * U(r, 0.3, 0.6), r: rad }); }
  const layer = (dx, dy, k, c, blur) => { g.save(); g.filter = `blur(${blur}px)`; g.fillStyle = c; g.beginPath(); for (const l of lobes) { const x = l.x + dx * l.r, y = l.y + dy * l.r; g.moveTo(x + l.r * k, y); g.arc(x, y, l.r * k, 0, TAU); } g.fill(); g.restore(); };
  layer(0, 0, 1, '#c3cbe9', 5); layer(-0.04, -0.12, 0.9, '#e3e7f5', 8); layer(-0.1, -0.26, 0.72, '#fdfaf3', 10);
  g.globalCompositeOperation = 'destination-in';
  const m = g.createLinearGradient(0, base - 18, 0, base + 6); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = m; g.fillRect(0, 0, 1024, 512);
}, false);
const CLOUD_TINT = { morning: ['#ffffff', 1], golden: ['#ffc4a0', 0.95], night: ['#7890d8', 0.6], red: ['#b05078', 0.6], room: ['#7890d8', 0.6], room_red: ['#b05078', 0.6] };
export function cloudMat(i) {
  return lam('cloudM' + i, () => {
    const m = new THREE.MeshBasicMaterial({ map: cloudTex(i), transparent: true, depthWrite: false, fog: false });
    onLook(mode => { const [c, o] = CLOUD_TINT[mode] || CLOUD_TINT.night; m.color.set(c); m.opacity = o; });
    return m;
  });
}
export function clouds(parent, seed = 1, list) {
  const r = rng(seed * 17 + 3);
  list ||= [[-13, 11.5, -48, 13], [6, 14, -55, 16], [-2, 22, -60, 18], [22, 10, -46, 12], [-30, 16, -40, 16], [34, 18, -30, 16],
    [-42, 13, -8, 15], [44, 14, -4, 15], [2, 8.6, -58, 9], [-22, 25, -50, 15], [16, 27, -48, 14]];
  list.forEach(([x, y, z, w], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), cloudMat((i + seed) % 4));
    m.position.set(x + U(r, -2, 2), y, z); m.rotation.y = Math.atan2(-x, -z + 6); m.layers.set(GLOW_LAYER); m.renderOrder = -5; parent.add(m);
  });
}
export function moonDisc(parent, x, y, z, s = 2) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(s, 48), new THREE.MeshBasicMaterial({ color: '#fdf6da', fog: false, depthWrite: false }));
  m.position.set(x, y, z); m.layers.set(GLOW_LAYER); m.renderOrder = -6; parent.add(m);
  const gl = makeGlow('#c8c8ff', s * 6, 0.5); gl.position.set(x, y, z - 0.1); gl.material.fog = false; parent.add(gl);
  onLook(mode => { m.visible = gl.visible = mode === 'night' || mode === 'red'; });
}
export function hills(b, z = -55, color = ['#7cc25a', '#63ad62', '#92cc66'], h = 6) {
  [[-34, 0, 18, h], [-6, -6, 24, h * 0.7], [24, -2, 20, h * 1.1], [52, 8, 22, h], [-58, 14, 22, h * 1.2], [-52, 40, 16, h * 0.8], [52, 40, 16, h * 0.8]].forEach(([x, dz, sx, sy], i) =>
    b.ball(col(color[i % color.length]), x, -0.5, z + dz, sx, sy, sx * 0.4));
}
export function mountain(b, x, z, r, h, color, snow = '#f4f8ff') {
  b.cone(col(color), x, h / 2 - 0.5, z, r, h, 7, x);
  if (snow) b.cone(col(snow), x, h * 0.82 - 0.45, z, r * 0.37, h * 0.36, 7, x);
}
// far town: rows of houses and trees filling the horizon behind and beside the set
export function farTown(b, seed, o = {}) {
  const z = o.z ?? -27;
  houseRow(b, 0, z, 0, o.len ?? 46, seed + 3, { heights: o.heights || [5.6, 8.4], widths: [4.4, 5, 6.6], kinds: o.kinds });
  const r = rng(seed * 11 + 7);
  for (let x = -24; x <= 24; x += 5.4) tree(b, x + U(r, -1.5, 1.5), z + U(r, 3, 4.5), U(r, 2.2, 3.4), r() < 0.3 ? 'tall' : 'round', seed + x);
  for (const s of [-1, 1]) for (let zz = z + 7; zz < 14; zz += 5.5) tree(b, s * U(r, 17, 21), zz, U(r, 3, 5), 'round', seed + zz);
}
// a band of trees across the back and sides
export function treeBelt(b, z, seed, o = {}) {
  const r = rng(seed * 19 + 1), n = o.n ?? 22, span = o.span ?? 46;
  for (let i = 0; i < n; i++) tree(b, -span / 2 + (i + 0.5) * span / n + U(r, -0.8, 0.8), z + U(r, -3, 2), U(r, o.h0 ?? 3, o.h1 ?? 5.5), pick(r, o.kinds || ['round', 'round', 'tall', 'cone']), seed + i);
}

// ---------- indoors ----------
// back wall at z = -5.4 and side walls at |x| = 7.4, open toward the camera and above
export function interior(b, g, { floor, wall: wc, dado, trim, h = 7 }) {
  ground(g, floor, 60, 60);
  const wm = col(wc), dm = col(dado), tm = col(trim);
  b.box(wm, 0, h / 2, -5.5, 15, h, 0.3); b.box(dm, 0, 0.55, -5.33, 14.8, 1.1, 0.06); b.box(tm, 0, 1.14, -5.3, 14.8, 0.1, 0.08); b.box(tm, 0, 0.09, -5.29, 14.8, 0.18, 0.1);
  b.box(tm, 0, 5.2, -5.3, 14.8, 0.18, 0.12);
  for (const s of [-1, 1]) {
    b.box(wm, s * 7.55, h / 2, 2.4, 0.3, h, 16); b.box(dm, s * 7.38, 0.55, 2.4, 0.06, 1.1, 16); b.box(tm, s * 7.35, 1.14, 2.4, 0.08, 0.1, 16); b.box(tm, s * 7.35, 5.2, 2.4, 0.12, 0.18, 16);
  }
}
const viewTex = night => ctex('view' + night, 256, 320, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, night ? '#14246a' : '#3f8fe4'); gr.addColorStop(1, night ? '#5a6ac0' : '#cfeafc'); g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  g.fillStyle = night ? '#e8ecff' : '#ffffff';
  if (night) { for (let i = 0; i < 30; i++) g.fillRect(r() * 256, r() * 150, 3, 3); g.beginPath(); g.arc(190, 70, 26, 0, TAU); g.fill(); }
  else for (const [x, y, s] of [[60, 80, 26], [90, 70, 34], [125, 84, 24], [200, 130, 20], [222, 124, 24]]) { g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); }
  for (let x = 0; x < 256; x += 44) { const h = U(r, 60, 120); g.fillStyle = night ? '#232a5c' : pick(r, ['#e8a860', '#d87860', '#f0d490', '#90b8c8']); g.fillRect(x, 320 - h, 42, h); g.fillStyle = night ? '#ffc860' : '#5a78b0'; for (let y = 320 - h + 14; y < 300; y += 28) for (const dx of [8, 26]) if (!night || r() < 0.55) g.fillRect(x + dx, y, 9, 14); }
  g.fillStyle = night ? '#1c3848' : '#62b840'; for (let x = 0; x < 270; x += 36) { g.beginPath(); g.arc(x, 318, U(r, 22, 34), 0, TAU); g.fill(); }
}, false);
export function windowOn(b, g, x, y, z, w, h, frameColor = '#3f6fb5', yaw = 0) {
  const m = lam('view', () => { const mm = new THREE.MeshBasicMaterial({ fog: false }); onLook(mode => { mm.map = viewTex(mode === 'night' || mode === 'red' || mode === 'room_red'); mm.needsUpdate = true; }); return mm; });
  const f = col(frameColor);
  at(b, x, y, z, yaw, () => {
    b.add(quad(V(-w / 2, -h / 2, 0.02), V(w / 2, -h / 2, 0.02), V(w / 2, h / 2, 0.02), V(-w / 2, h / 2, 0.02)), m);
    for (const s of [-1, 1]) { b.box(f, s * (w / 2 + 0.05), 0, 0.05, 0.12, h + 0.22, 0.14); b.box(f, 0, s * (h / 2 + 0.05), 0.05, w + 0.22, 0.12, 0.14); }
    b.box(f, 0, 0, 0.05, 0.06, h, 0.06); b.box(f, 0, h * 0.12, 0.05, w, 0.06, 0.06);
    b.box(col('#f6ead0'), 0, -h / 2 - 0.15, 0.14, w + 0.5, 0.1, 0.3);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.ball(col('#e86a5a'), s * (w / 2 + 0.13 + i * 0.1), -i * 0.02, 0.1 + (i % 2) * 0.04, 0.09, h / 2 + 0.06, 0.06);
    b.cyl(col('#6a4228'), 0, h / 2 + 0.16, 0.12, 0.03, 0.03, w + 0.9, 8, H);
  });
}
const H = Math.PI / 2;
export function bookshelf(b, x, z, yaw = 0, seed = 1) {
  const r = rng(seed * 29 + 3);
  at(b, x, 0, z, yaw, () => {
    const wood = col('#a8683a');
    b.box(col('#7c4a28'), 0, 1.4, -0.14, 1.7, 2.8, 0.08);
    for (const s of [-1, 1]) b.box(wood, s * 0.86, 1.4, 0, 0.1, 2.85, 0.42);
    for (const y of [0.06, 0.72, 1.4, 2.08, 2.8]) b.box(wood, 0, y, 0, 1.8, 0.09, 0.44);
    for (const y of [0.11, 0.77, 1.45, 2.13]) for (let u = -0.78; u < 0.72;) {
      const w = U(r, 0.08, 0.15), h = U(r, 0.34, 0.54);
      if (r() < 0.1) { b.ball(col('#3f9a3c'), u + 0.12, y + 0.14, 0.02, 0.14); u += 0.28; continue; }
      b.box(col(pick(r, ['#e04a48', '#3a78c8', '#f4b430', '#4aa858', '#9a58b8', '#f4ecd8'])), u + w / 2, y + h / 2, 0.02, w * 0.9, h, 0.28); u += w;
    }
  });
}
export function frame(b, x, y, z, w, h, seed = 1, yaw = 0) {
  const t = ctex('art' + seed, 256, 192, (g, r) => {
    g.fillStyle = pick(r, ['#8fd0f0', '#f8c890', '#b8e0c0']); g.fillRect(0, 0, 256, 192);
    g.fillStyle = '#fff0a0'; g.beginPath(); g.arc(U(r, 50, 200), 50, 24, 0, TAU); g.fill();
    for (const [c, y0] of [['#6ab04a', 130], ['#4a9048', 160]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 192); g.quadraticCurveTo(U(r, 30, 100), y0 - 50, 140, y0); g.quadraticCurveTo(200, y0 - 40, 256, y0); g.lineTo(256, 192); g.fill(); }
  }, false);
  at(b, x, y, z, yaw, () => {
    b.box(col('#d9a840'), 0, 0, 0.04, w + 0.16, h + 0.16, 0.08);
    b.add(quad(V(-w / 2, -h / 2, 0.09), V(w / 2, -h / 2, 0.09), V(w / 2, h / 2, 0.09), V(-w / 2, h / 2, 0.09)), lam('artM' + seed, () => toonMat('#ffffff', { map: t })));
  });
}
export function wallClock(b, x, y, z) {
  b.cyl(col('#a8404a'), x, y, z, 0.42, 0.42, 0.1, 32, 0, H); b.cyl(col('#fdf6e6'), x, y, z + 0.04, 0.34, 0.34, 0.06, 32, 0, H);
  b.box(col('#2a2440'), x, y + 0.11, z + 0.09, 0.04, 0.24, 0.02); b.box(col('#2a2440'), x + 0.08, y, z + 0.09, 0.18, 0.05, 0.02);
}
export function pendant(b, g, x, y, z, color) {
  b.cyl(col('#3a3450'), x, y + 1, z, 0.02, 0.02, 2, 6);
  b.cone(col(color), x, y, z, 0.42, 0.34, 20); b.ball(lampMat('#fff0b0', '#fff6d8'), x, y - 0.2, z, 0.14);
  glow(g, x, y - 0.25, z, 2.4, '#ffd070', 0.7);
}
export function rug(b, x, z, w, d, color, edge) {
  b.box(col(edge), x, 0.008, z, w, 0.01, d); b.box(col(color), x, 0.014, z, w - 0.3, 0.012, d - 0.3); b.box(col(edge), x, 0.02, z, w - 0.8, 0.012, d - 0.8); b.box(col(color), x, 0.026, z, w - 0.96, 0.012, d - 0.96);
}
export function desk(b, x, z, yaw = 0) {
  at(b, x, 0, z, yaw, () => {
    b.box(col('#c07840'), 0, 0.85, 0, 1.6, 0.1, 0.85); for (const s of [-1, 1]) b.box(col('#8a5030'), s * 0.7, 0.4, 0, 0.1, 0.8, 0.75);
    b.box(col('#35406a'), 0, 1.32, -0.15, 0.66, 0.46, 0.07); b.box(lampMat('#9ad8ff', '#8ac8f0'), 0, 1.32, -0.11, 0.56, 0.36, 0.02); b.box(col('#35406a'), 0, 1.0, -0.15, 0.08, 0.2, 0.08);
    b.cyl(col('#e0483c'), 0.55, 0.99, 0.15, 0.08, 0.07, 0.18, 12); b.box(col('#fdf6e6'), -0.5, 0.93, 0.12, 0.34, 0.05, 0.42, 0.3);
  });
}
export function studentDesk(b, x, z) {
  b.box(col('#c88448'), x, 0.72, z, 1.15, 0.08, 0.6); for (const s of [-1, 1]) b.box(col('#4a6a9a'), x + s * 0.5, 0.35, z, 0.08, 0.7, 0.5);
  b.box(col('#c88448'), x, 0.45, z + 0.6, 1.05, 0.07, 0.32); for (const s of [-1, 1]) b.box(col('#4a6a9a'), x + s * 0.45, 0.22, z + 0.6, 0.07, 0.44, 0.26);
  b.box(col(Math.round(z) % 2 ? '#e04a48' : '#3a78c8'), x - 0.2, 0.8, z, 0.3, 0.07, 0.36, 0.2);
}
export function chair(b, x, z, yaw = 0) {
  at(b, x, 0, z, yaw, () => {
    b.box(col('#4a5a9a'), 0, 0.52, 0, 0.66, 0.1, 0.62); b.box(col('#4a5a9a'), 0, 0.98, -0.28, 0.66, 0.8, 0.09);
    for (const sx of [-0.27, 0.27]) for (const sz of [-0.25, 0.25]) b.cyl(col('#35304a'), sx, 0.25, sz, 0.035, 0.035, 0.5, 8);
  });
}
export function locker(b, x, z, yaw, color) {
  at(b, x, 0, z, yaw, () => {
    b.box(col(color), 0, 1.3, 0, 1.2, 2.6, 0.5); b.box(col('#e8ecf8'), 0, 2.64, 0, 1.28, 0.1, 0.58); b.box(col('#35304a'), 0, 1.3, 0.26, 0.03, 2.5, 0.02);
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.box(col('#35304a'), s * 0.3, 2.2 - i * 0.12, 0.26, 0.34, 0.04, 0.02); b.ball(col('#f4c430'), s * 0.1, 1.25, 0.28, 0.05); }
  });
}
export function camera(b, x, z, yaw) {
  at(b, x, 0, z, yaw, () => {
    for (let i = 0; i < 3; i++) { const a = i * 2.09; b.cyl(col('#35304a'), Math.cos(a) * 0.22, 0.6, Math.sin(a) * 0.22, 0.025, 0.025, 1.3, 6, Math.cos(a) * 0.33, -Math.sin(a) * 0.33); }
    b.box(col('#4a4468'), 0, 1.35, 0, 0.36, 0.3, 0.55); b.cyl(col('#2a2440'), 0, 1.35, -0.4, 0.13, 0.1, 0.28, 16, 0, H); b.ball(col('#ff4a4a'), 0.1, 1.54, 0.15, 0.05);
  });
}
// pointed Mughal arch standing against a wall: coloured surround, darker niche
export function archway(b, x, z, w, h, edge = '#f4c848', fill = '#4a1c4a') {
  const shape = (ww, hh) => { const s = new THREE.Shape(); s.moveTo(-ww / 2, 0); s.lineTo(-ww / 2, hh - ww * 0.6); s.quadraticCurveTo(-ww / 2, hh - ww * 0.15, 0, hh); s.quadraticCurveTo(ww / 2, hh - ww * 0.15, ww / 2, hh - ww * 0.6); s.lineTo(ww / 2, 0); return new THREE.ShapeGeometry(s, 16); };
  b.add(shape(w + 0.36, h + 0.26), col(edge), new THREE.Matrix4().makeTranslation(x, 0, z + 0.02));
  b.add(shape(w, h), col(fill), new THREE.Matrix4().makeTranslation(x, 0, z + 0.05));
  b.ball(col(edge), x, h + 0.42, z + 0.05, 0.14);
}
export function palacePillar(b, x, z) {
  const c = col('#f4e4c4'), gold = col('#f4c430');
  b.box(gold, x, 0.15, z, 0.62, 0.3, 0.62); b.cyl(c, x, 2.3, z, 0.19, 0.24, 4, 16); for (const y of [0.45, 3.9, 4.3]) b.ball(gold, x, y, z, 0.29, 0.1); b.box(gold, x, 4.55, z, 0.66, 0.26, 0.66);
}
export function curtain(b, x, z, w, h, color, yaw = 0) {
  at(b, x, 0, z, yaw, () => {
    for (let i = 0; i < 6; i++) b.ball(col(color), -w / 2 + (i + 0.5) * w / 6, h / 2, (i % 2) * 0.05, w / 10, h / 2, 0.12);
    b.box(col('#f4c430'), 0, h - 0.05, 0.08, w + 0.2, 0.22, 0.22); b.box(col('#f4c430'), 0, h * 0.34, 0.14, w * 0.9, 0.1, 0.06);
  });
}

// ---------- outdoor extras ----------
export function chhatri(b, x, y, z, r) {
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; b.cyl(col('#f6e2bc'), x + Math.cos(a) * r * 0.8, y + r * 0.6, z + Math.sin(a) * r * 0.8, 0.08, 0.08, r * 1.2, 8); }
  b.cyl(col('#f0c890'), x, y + r * 1.25, z, r * 1.15, r * 1.15, 0.16, 20); b.ball(col('#e8704c'), x, y + r * 1.3, z, r, r * 0.85); b.cone(col('#f4c430'), x, y + r * 2.25, z, 0.09, 0.4, 8);
}
export function cannon(b, x, z, yaw) {
  at(b, x, 0, z, yaw, () => {
    b.cyl(col('#4a4664'), 0, 0.72, 0.2, 0.17, 0.26, 1.5, 16, 0, H - 0.12);
    for (const s of [-1, 1]) { b.cyl(col('#a86c3c'), s * 0.34, 0.42, -0.1, 0.42, 0.42, 0.12, 20, H); b.cyl(col('#f0c890'), s * 0.42, 0.42, -0.1, 0.1, 0.1, 0.08, 10, H); }
  });
}
export function cactus(b, x, z, s = 1) {
  const c = col('#4a9c4c');
  b.cyl(c, x, 0.8 * s, z, 0.22 * s, 0.24 * s, 1.6 * s, 12); b.ball(c, x, 1.6 * s, z, 0.22 * s);
  for (const [d, y] of [[-1, 0.7], [1, 0.95]]) { b.cyl(c, x + d * 0.3 * s, y * s, z, 0.11 * s, 0.11 * s, 0.4 * s, 10, H); b.cyl(c, x + d * 0.48 * s, (y + 0.3) * s, z, 0.12 * s, 0.12 * s, 0.62 * s, 10); b.ball(c, x + d * 0.48 * s, (y + 0.62) * s, z, 0.12 * s); }
  b.ball(col('#ff6a8a'), x, 1.83 * s, z, 0.09 * s);
}
export function boat(b, x, z, yaw, color) {
  at(b, x, 0, z, yaw, () => {
    b.ball(col(color), 0, 0.16, 0, 1.5, 0.42, 0.62); b.box(col('#e8c090'), 0, 0.52, 0, 2.3, 0.08, 0.72);
    b.cyl(col('#8a5a30'), 0.1, 1.55, 0, 0.04, 0.05, 2.1, 8);
    b.add(tri(V(0.16, 2.55, 0), V(0.16, 0.8, 0), V(1.35, 0.8, 0)), col('#fdf6ea', { side: THREE.DoubleSide }));
    b.add(tri(V(0.02, 2.3, 0), V(-0.95, 0.85, 0), V(0.02, 0.85, 0)), col('#ffd23a', { side: THREE.DoubleSide }));
  });
}
export function rocket(b, x, z) {
  b.cyl(col('#f4f4fc'), x, 2.2, z, 0.75, 0.85, 2.8, 24); b.cone(col('#e0483c'), x, 4.35, z, 0.77, 1.5, 24);
  b.cyl(col('#35506a'), x, 2.7, z + 0.72, 0.38, 0.38, 0.12, 24, 0, H); b.cyl(col('#8ad8f8'), x, 2.7, z + 0.76, 0.28, 0.28, 0.1, 24, 0, H);
  for (const [dx, dz] of [[-0.95, 0], [0.95, 0], [0, 0.9]]) b.box(col('#e0483c'), x + dx, 0.75, z + dz, dx ? 0.5 : 0.14, 1.5, dx ? 0.14 : 0.5, 0, -dx * 0.35);
  b.cyl(col('#4a4668'), x, 0.6, z, 0.42, 0.6, 0.5, 20);
}
export function headstone(b, x, z, color, kind, tilt, s) {
  const m = col(color);
  if (kind === 0) { b.box(m, x, 0.45 * s, z, 0.66 * s, 0.9 * s, 0.18, 0, tilt); b.cyl(m, x - Math.sin(tilt) * 0.9 * s, 0.9 * s, z, 0.33 * s, 0.33 * s, 0.18, 20, 0, H); }
  else if (kind === 1) { b.box(m, x, 0.6 * s, z, 0.18, 1.2 * s, 0.16, 0, tilt); b.box(m, x - Math.sin(tilt) * 0.3, 0.86 * s, z, 0.68 * s, 0.17, 0.16, 0, tilt); }
  else { b.box(m, x, 0.16, z + 0.5, 0.75, 0.32, 1.5); b.ball(col('#4a9a68'), x, 0.34, z + 0.5, 0.3, 0.2, 0.7); b.box(m, x, 0.55, z - 0.3, 0.6, 1.1 * s, 0.16); b.ball(m, x, 1.1 * s, z - 0.3, 0.3, 0.18, 0.08); }
}
export function deadTree(b, x, z, h, seed) {
  const r = rng(Math.abs(Math.floor(seed)) + 3), m = col('#584668');
  b.cyl(m, x, h * 0.35, z, h * 0.035, h * 0.07, h * 0.7, 10);
  for (let i = 0; i < 6; i++) {
    const y = h * U(r, 0.4, 0.75), d = i % 2 ? 1 : -1, L = h * U(r, 0.22, 0.36), a = U(r, 0.5, 1.1);
    b.cyl(m, x + d * Math.sin(a) * L / 2, y + Math.cos(a) * L / 2, z + U(r, -0.1, 0.1), h * 0.012, h * 0.028, L, 7, -d * a);
  }
}
// a flat painted sun (or any disc) that only shows in the given modes
export function disc(parent, x, y, z, r, color, modes) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color, fog: false, depthWrite: false }));
  m.position.set(x, y, z); m.layers.set(GLOW_LAYER); m.renderOrder = -6; parent.add(m);
  onLook(mode => { m.visible = modes.includes(mode); });
}
