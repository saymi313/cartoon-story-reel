// Ready-made sets, props and atmosphere for lean reels. A set = layered 3D world (near props, mid buildings and trees,
// far skyline, sky) built with dressing.js; football sets keep their painted backdrop with 3D pieces beside the action.
import * as THREE from 'three';
import { toonMat, TEX, rng, makeBeam, GLOW_LAYER } from './toon.js';
import { Batch, at, quad, ctex, lam, col, lampMat, glow, ground, kerb, house, houseRow, lampPost, bench, pot, crate, barrel, stall, bunting, flagPole,
  signBoard, tree, hedge, palm, leafMat, clouds, moonDisc, hills, mountain, farTown, treeBelt, interior, windowOn, bookshelf, frame, wallClock, pendant,
  rug, desk, studentDesk, chair, locker, camera, archway, palacePillar, curtain, chhatri, cannon, cactus, boat, rocket, headstone, deadTree,
  disc, U, pick, GROUND, LEAN_SETS, onLook } from './dressing.js';

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const add = (p, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
const box = (p, w, h, d, color, x, y, z, opts) => add(p, new THREE.BoxGeometry(w, h, d), toonMat(color, opts), x, y, z);
const cyl = (p, r0, r1, h, color, x, y, z) => add(p, new THREE.CylinderGeometry(r0, r1, h, 24), toonMat(color), x, y, z);
const ball = (p, r, color, x, y, z) => add(p, new THREE.SphereGeometry(r, 28, 20), toonMat(color), x, y, z);

const INK = '#1a1730';
const blob = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); };

// painted backdrops in backdrops/<name>.jpg: [height in the picture where the floor begins, floor colour]
const PAINTED = { lockerroom: [0.70, '#b5aa9c'], pressroom: [0.80, '#4a4668'], tunnel: [0.72, '#4a4452'], boardroom: [0.70, '#70443c'], training: [0.56, '#6aa23c'], podium: [0.77, '#2c2a50'], pitch: [0.56, '#6aa23c'], fans: [0.77, '#468a54'] };
const paintings = {};
export async function loadBackdrops(names) {
  await Promise.all([...new Set(names)].filter(n => PAINTED[n]).map(async n => {
    const t = await new THREE.TextureLoader().loadAsync(`backdrops/${n}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; paintings[n] = t;
  }));
}
export const SETS = ['city', 'street', 'office', 'classroom', 'palace', 'fort', 'desert', 'mountains', 'sea', 'space', 'stadium', 'graveyard', ...Object.keys(PAINTED)];

// ---------- sets. Actors stand around the origin, the camera sits up to 13 units out on +z (up to 5 to the sides) and looks
// toward -z. Keep |x| < 3, |z| < 2.5 clear, and anything with z > 0 beyond |x| = 7.
const INDOOR = ['office', 'classroom', 'palace'];
const PI = Math.PI, H = PI / 2;
// terraces down both sides, fronts facing the action
const sideRows = (b, x, seed, o = {}) => { for (const s of [-1, 1]) houseRow(b, s * x, o.z ?? -3, s < 0 ? H : -H, o.len ?? 20, seed + (s > 0 ? 3 : 0), o); };
const BUILD = {
  city(b, g) {
    ground(g, 'cobble', 200, 200, 0, 0, 0, '#d4c4cc');
    ground(g, 'asphalt', 120, 5.4, 0, -7.6, 0.012);
    for (let x = -30; x <= 30; x += 2.4) b.box(col('#ffd23a'), x, 0.022, -7.6, 1.1, 0.01, 0.16);
    kerb(b, 0, -4.8, 40); kerb(b, 0, -10.4, 40);
    houseRow(b, 0, -19, 0, 40, 2, { heights: [5.6, 5.6, 5.6, 8.4], kinds: ['gable', 'gable', 'desi'], shop: true, balcony: true });
    sideRows(b, 11.5, 4, { z: -5, len: 22, heights: [8.4, 8.4, 11.2], kinds: ['gable', 'desi'], shop: true });
    houseRow(b, 0, -34, 0, 60, 9, { heights: [11.2, 14, 8.4], widths: [5, 6.6], kinds: ['desi'] });
    for (const x of [-7.2, -3.3, 3.3, 7.2]) lampPost(b, g, x, -4.2);
    for (const [x, h] of [[-5.4, 3.3], [5.6, 3.6], [-8.8, 3], [9, 3.2]]) { tree(b, x, -11.6, h, 'round', x * 3); }
    bench(b, -4.8, -3, 0.35); pot(b, 3.9, -3.1); pot(b, 4.5, -2.8, 0.8, '#ffd23a'); barrel(b, 5.6, -2.9, 0.9);
    signBoard(b, 5.2, 2.4, -4.4, 1.5, 0.6, 'MAIN ST'); b.cyl(col('#35506a'), 5.2, 1.1, -4.5, 0.05, 0.05, 2.2, 8);
    hills(b, -60); clouds(g, 2); moonDisc(g, -7, 15, -48);
  },
  street(b, g) {
    ground(g, 'cobble', 200, 200, 0, 0, 0, '#e8c8a8');
    ground(g, 'dirt', 120, 5, 0, -7.4, 0.012);
    kerb(b, 0, -4.8, 40); kerb(b, 0, -10, 40);
    houseRow(b, 0, -17.5, 0, 34, 1, { heights: [5.6, 5.6, 5.6, 8.4], kinds: ['desi'], shop: true, balcony: true });
    sideRows(b, 10.5, 6, { z: -4, len: 20, heights: [5.6, 8.4], kinds: ['desi'], shop: true, balcony: true });
    farTown(b, 5, { z: -32, kinds: ['desi', 'gable'] });
    stall(b, -5.2, -5.4, 0.35, '#e0483c', 2); stall(b, 5.4, -6, -0.35, '#2f8a8a', 3);
    for (const x of [-3.4, 3.4]) lampPost(b, g, x, -4.4, 3);
    bunting(b, [-9, 5.6, -11], [0, 5.3, -11], 0.6); bunting(b, [0, 5.3, -11], [9, 5.6, -11], 0.6); bunting(b, [-9, 5, -7], [9, 5.4, -15], 0.9, 24);
    pot(b, -3.8, -2.9, 1.1, '#ffd23a'); pot(b, -4.5, -2.5, 0.75); crate(b, 4.2, -3, 0.65); crate(b, 4.9, -2.8, 0.55, 0, -0.3); crate(b, 4.4, -3, 0.45, 0.65, 0.5);
    tree(b, -7.6, -10.8, 4.2, 'round', 4); tree(b, 7.8, -11.4, 3.6, 'round', 8);
    hills(b, -60); clouds(g, 3); moonDisc(g, 7, 15, -48);
  },
  office(b, g) {
    interior(b, g, { floor: 'planks', wall: '#f4e2bc', dado: '#3f8a96', trim: '#a8683a' });
    for (const x of [-2, 2]) windowOn(b, g, x, 2.75, -5.3, 1.7, 1.7, '#3f6fb5');
    for (const x of [-4.6, 4.6]) bookshelf(b, x, -5.15, 0, x > 0 ? 3 : 1);
    wallClock(b, 0, 4, -5.28); frame(b, 0, 2.6, -5.3, 1.1, 0.8, 2);
    b.box(col('#a8683a'), 0, 0.55, -4.85, 1.7, 1.1, 0.7); for (const x of [-0.42, 0.42]) b.box(col('#ffd23a'), x, 0.7, -4.48, 0.3, 0.07, 0.05);
    pot(b, 0, -4.8, 0.7, null, 1.1); pot(b, -3.2, -4.6, 1.6, null); pot(b, 3.2, -4.6, 1.6, '#ff6a8a');
    for (const x of [-5.6, 5.6]) { desk(b, x, -2.6, x < 0 ? 0.6 : -0.6); }
    for (const s of [-1, 1]) { bookshelf(b, s * 7.1, -1.5, -s * H, 2 + s); windowOn(b, g, s * 7.3, 2.75, 2, 1.8, 1.7, '#3f6fb5', -s * H); }
    for (const x of [-2.4, 2.4]) pendant(b, g, x, 4.5, -3, '#e8922c');
    rug(b, 0, 0, 5.4, 3.6, '#c8485a', '#f4c46a');
  },
  classroom(b, g) {
    interior(b, g, { floor: 'planks', wall: '#fbe6a8', dado: '#5aa85a', trim: '#a8683a' });
    signBoard(b, 0, 2.75, -5.26, 3.6, 1.7, '2 + 2 = 4', '#24654a', '#f4fff0'); b.box(col('#a8683a'), 0, 1.83, -5.15, 3.7, 0.08, 0.22);
    for (const x of [-0.9, -0.6, 0.7]) b.box(col('#ffffff'), x, 1.9, -5.12, 0.2, 0.05, 0.05);
    for (const x of [-3.4, 3.4]) windowOn(b, g, x, 2.8, -5.3, 1.3, 1.8, '#2f8a8a');
    for (let i = 0; i < 6; i++) b.box(col(['#ff5a4a', '#3ac0c8', '#ffd23a', '#7ac843', '#e85aa8', '#5a86ff'][i]), -1.75 + i * 0.7, 4.1, -5.3, 0.46, 0.58, 0.04, 0, (i % 3 - 1) * 0.08);
    bunting(b, [-5, 5, -5.1], [5, 5, -5.1], 0.35, 22);
    wallClock(b, 2.45, 3.9, -5.28);
    bookshelf(b, -5.3, -5.1, 0, 4);
    b.cyl(col('#8a5a30'), 4.9, 0.5, -4.6, 0.06, 0.06, 1); b.box(col('#8a5a30'), 4.9, 0.05, -4.6, 0.7, 0.1, 0.5); b.ball(col('#3a90d8'), 4.9, 1.45, -4.6, 0.46); for (const [x, y, z] of [[0.2, 0.2, 0.34], [-0.25, -0.1, 0.33], [0.1, -0.28, 0.3]]) b.ball(col('#62b83c'), 4.9 + x, 1.45 + y, -4.6 + z, 0.18);
    for (const s of [-1, 1]) { for (const z of [-3, -0.6, 1.8]) studentDesk(b, s * 4.6, z); windowOn(b, g, s * 7.3, 2.8, -1.5, 1.8, 1.8, '#2f8a8a', -s * H); frame(b, s * 7.3, 3, 2, 1.4, 1, 4 + s, -s * H); }
    pot(b, -4, -4.7, 1.2); for (const x of [-2.4, 2.4]) pendant(b, g, x, 4.7, -2.6, '#3f8a96');
  },
  palace(b, g) {
    interior(b, g, { floor: 'checker', wall: '#b8486a', dado: '#8a2a58', trim: '#f4c848', h: 8 });
    for (const x of [-3.6, 0, 3.6]) { archway(b, x, -5.3, x ? 2 : 2.4, x ? 3.6 : 4.3); }
    for (const x of [-5.4, -1.8, 1.8, 5.4]) palacePillar(b, x, -4.8);
    // throne on a dais
    for (const [w, y, z] of [[2.6, 0.09, -4.45], [2, 0.27, -4.6]]) b.box(col('#e8c060'), 0, y, z, w, 0.18, 1.2);
    b.box(col('#f4c430'), 0, 1.5, -4.95, 1.15, 2.2, 0.18); b.ball(col('#f4c430'), 0, 2.65, -4.95, 0.58, 0.42, 0.1); b.box(col('#b02048'), 0, 1.45, -4.84, 0.8, 1.6, 0.1);
    b.box(col('#b02048'), 0, 0.85, -4.6, 0.9, 0.22, 0.7); for (const s of [-1, 1]) { b.box(col('#f4c430'), s * 0.55, 1.05, -4.6, 0.14, 0.14, 0.75); b.ball(col('#f4c430'), s * 0.55, 1.14, -4.22, 0.11); }
    for (const x of [-1.8, 1.8]) curtain(b, x * 1.95, -5, 1.1, 4.6, '#a81c44');
    for (const s of [-1, 1]) {
      b.box(col('#e8c060'), s * 7.3, 3.3, -0.5, 0.1, 0.16, 11);
      for (const z of [-3.4, -0.4, 2.6]) { palacePillar(b, s * 6.6, z); }
      for (const z of [-1.9, 1.1]) { curtain(b, s * 7.2, z, 1.3, 3.2, '#2f6a9a', -s * H); }
      pot(b, s * 3.3, -3.9, 1.3, '#ffd23a');
    }
    rug(b, 0, -1.2, 2.4, 6.4, '#b02048', '#f4c430');
    for (const x of [-2.2, 2.2]) pendant(b, g, x, 4.8, -2.8, '#f4c430');
  },
  fort(b, g) {
    ground(g, 'sand', 200, 200, 0, 0, 0, '#ecd4b0'); ground(g, 'cobble', 12, 11, 0, -3, 0.012, '#dcae80');
    const sm = lam('fortWall', () => toonMat('#ffffff', { map: GROUND.sandstone.tex() })), trim = col('#f0c890');
    const rampart = (x0, x1, z, h) => {
      const w = x1 - x0;
      b.add(quad(new THREE.Vector3(x0, 0, z), new THREE.Vector3(x1, 0, z), new THREE.Vector3(x1, h, z), new THREE.Vector3(x0, h, z), w / 2.4, h / 2.4), sm);
      b.box(trim, (x0 + x1) / 2, h, z, w, 0.24, 0.5);
      for (let x = x0 + 0.4; x < x1; x += 1.1) { b.box(col('#d88c52'), x, h + 0.42, z, 0.62, 0.62, 0.4); b.ball(col('#d88c52'), x, h + 0.73, z, 0.31, 0.22, 0.2); }
    };
    rampart(-24, -2.2, -16, 4.2); rampart(2.2, 24, -16, 4.2); rampart(-2.2, 2.2, -16.2, 6);
    archway(b, 0, -15.9, 2.6, 4.2, '#f0c890', '#5a2c28'); for (const s of [-1, 1]) b.box(col('#8a5030'), s * 0.62, 1.4, -15.8, 1.15, 2.8, 0.1);
    for (const x of [-7.5, -2.9, 2.9, 7.5]) {
      const h = Math.abs(x) < 3 ? 7 : 5.6, r = Math.abs(x) < 3 ? 0.9 : 1.2;
      b.cyl(col('#dc9258'), x, h / 2, -16, r, r * 1.12, h, 20); b.cyl(trim, x, h, -16, r * 1.2, r * 1.2, 0.3, 20);
      chhatri(b, x, h, -16, r * 0.95); flagPole(b, x, -16, 1.2, x < 0 ? '#e0483c' : '#2f8a8a', h + r * 2.1);
    }
    for (const s of [-1, 1]) {
      at(b, s * 12, 0, -5, -s * H, () => { rampart(-11, 11, 0, 3.4); });
      cannon(b, s * 5.2, -6, -s * 0.5); barrel(b, s * 6.6, -4.4); barrel(b, s * 7.3, -5.1, 0.85); crate(b, s * 6.9, -3.2, 0.7);
      palm(b, s * 8.4, -10, 4.6, s + 3); flagPole(b, s * 3.6, -8, 3.6, s < 0 ? '#e0483c' : '#f4a020');
    }
    houseRow(b, 0, -28, 0, 36, 4, { kinds: ['desi'], heights: [8.4, 5.6] });
    hills(b, -55, ['#d89a5a', '#c8844c', '#e8b070'], 9); clouds(g, 4); moonDisc(g, -7, 15, -46);
  },
  desert(b, g) {
    ground(g, 'sand', 200, 200, 0, 0, 0, '#e8cca8');
    const dune = (x, z, rx, h, c) => b.ball(col(c), x, -h * 0.25, z, rx, h, rx * 0.5);
    for (const [x, z, rx, h, c] of [[-9, -14, 8, 1.9, '#eeb768'], [10, -17, 9, 2.4, '#e6a858'], [-2, -28, 14, 3, '#dc9c50'], [-22, -30, 14, 4.5, '#e6a858'], [22, -34, 16, 4, '#eeb768'], [-16, -4, 6, 1.6, '#e6a858'], [16, -2, 6, 1.8, '#dc9c50']]) dune(x, z, rx, h, c);
    for (const [x, z, h] of [[-9, -40, 9], [2, -46, 12], [13, -42, 7.5]]) { b.cone(col('#d8904c'), x, h / 2, z, h * 0.85, h, 4, 0.5); }
    palm(b, -4.6, -7, 4.2, 1); palm(b, -6, -8.6, 3.4, 2); palm(b, 6.4, -10, 4.8, 3); palm(b, -10, -2, 3.8, 4); palm(b, 10.5, -5, 4, 5);
    b.ball(col('#2cb4d0'), -5.6, 0.01, -7.2, 2.2, 0.04, 1.1); for (const [x, z] of [[-7.3, -6.6], [-4.2, -6.3], [-6.8, -8]]) b.ball(leafMat(2), x, 0.18, z, 0.34, 0.26);
    for (const [x, z, s] of [[4.2, -5, 1], [8.2, -6.5, 1.3], [-9, -10, 1.2], [3.6, -13, 1.1]]) cactus(b, x, z, s);
    // tent and clay huts
    b.cone(col('#e0584a'), 6.4, 1.3, -6.8, 1.7, 2.6, 8); b.cone(col('#fdf0d0'), 6.4, 1.95, -6.8, 0.92, 1.35, 8); b.box(col('#4a2a3a'), 6.4, 0.6, -5.28, 0.6, 1.2, 0.05); flagPole(b, 6.4, -6.8, 0.6, '#f4c430', 2.4);
    for (const [x, z, w] of [[-4, -19, 3.4], [0.6, -21, 2.8], [5, -20, 3.6], [-9.5, -20, 3]]) house(b, x, z, 0, { kind: 'desi', w, h: 2.9, si: Math.abs(Math.round(x)) % 2 ? 7 : 5, d: 2.6 });
    for (const [x, z, s] of [[-3.7, -4, 0.7], [3.9, -3, 0.45], [5, -3.4, 0.3], [-7.4, -4.6, 1]]) b.ball(col('#c07a50'), x, s * 0.25, z, s * 0.7, s * 0.5, s * 0.6);
    clouds(g, 5); moonDisc(g, 6, 15, -46);
    disc(g, 11, 17, -52, 2.6, '#fff2b0', ['morning', 'golden']);
  },
  mountains(b, g) {
    ground(g, 'grass', 200, 200); ground(g, 'dirt', 3.6, 30, 0, -10, 0.012);
    for (const [x, z, r, h, c] of [[-20, -52, 15, 20, '#6a80b0'], [2, -62, 18, 26, '#7a90c0'], [24, -50, 15, 18, '#6a80b0'], [-44, -34, 16, 20, '#7a90c0'], [45, -30, 16, 22, '#6a80b0'], [-10, -46, 10, 12, '#5a7aa0'], [14, -44, 9, 10, '#5a7aa0']]) mountain(b, x, z, r, h, c);
    hills(b, -34, ['#6cb84c', '#58a448', '#84c85a'], 3.6);
    for (const [x, z, si, w] of [[-5.6, -13, 1, 4.2], [6, -15, 4, 4.6], [-11.5, -8, 2, 4], [12, -7, 0, 4]]) house(b, x, z, x < -9 ? H * 0.8 : x > 9 ? -H * 0.8 : -x * 0.03, { w, h: 2.9, si, d: 3 });
    for (const [x, z, h] of [[-2.8, -19, 4], [2.6, -22, 5], [-8.5, -18, 5.5], [9.5, -20, 4.6], [-13, -16, 4], [15, -15, 5], [-9, -4, 3.4], [9.2, -2.5, 3.8], [-9.5, 2.5, 4], [10, 3.5, 3.4], [0.5, -26, 4.5], [-16, -24, 6], [17, -26, 6]]) tree(b, x, z, h, 'cone', x * 7 + z);
    for (const s of [-1, 1]) {
      for (let z = -10; z <= -3; z += 1.1) b.box(col('#c88a4a'), s * 3.4, 0.4, z, 0.14, 0.8, 0.14);
      for (const y of [0.34, 0.64]) b.box(col('#e0a866'), s * 3.4, y, -6.5, 0.09, 0.11, 7.2);
      hedge(b, s * 5.2, -4.4, 2.2, 0.8, s * 0.3); pot(b, s * 4.1, -3, 0.8, '#ff6a8a');
      b.ball(col('#a8a0b4'), s * 4.8, 0.2, -2.6, 0.5, 0.35, 0.4);
    }
    clouds(g, 6); moonDisc(g, -7, 16, -44);
  },
  sea(b, g) {
    ground(g, 'water', 240, 200, 0, -106, 0.004); // the sea, from the pier's edge to the horizon
    ground(g, 'water', 240, 40, 0, 14, -0.3);
    ground(g, 'planks', 14, 12, 0, 0, 0.012);
    b.box(col('#8a5a34'), 0, -0.12, -6.05, 14.2, 0.3, 0.2);
    for (let x = -6.8; x <= 6.8; x += 1.7) { b.cyl(col('#a86c3c'), x, 0.4, -5.9, 0.13, 0.15, 1.1, 10); b.ball(col('#e0b070'), x, 0.96, -5.9, 0.15, 0.1); if (x < 6) for (const y of [0.56, 0.82]) b.box(col('#f0d8a0'), x + 0.85, y - (y > 0.6 ? 0.04 : 0.1), -5.9, 1.7, 0.045, 0.045); }
    for (const s of [-1, 1]) for (let z = -4.6; z <= 6; z += 2) { b.cyl(col('#a86c3c'), s * 6.9, 0.35, z, 0.13, 0.15, 1, 10); b.ball(col('#e0b070'), s * 6.9, 0.86, z, 0.15, 0.1); }
    barrel(b, -4.8, -4.6); barrel(b, -5.6, -4, 0.85); crate(b, 4.6, -4.4, 0.8); crate(b, 5.3, -3.6, 0.55, 0, 0.6); lampPost(b, g, -3.4, -5.2, 2.8); lampPost(b, g, 3.4, -5.2, 2.8);
    boat(b, -5, -11, 0.25, '#e0483c'); boat(b, 6.5, -17, -0.4, '#ffd23a'); boat(b, -12, -24, 0.1, '#2f8a8a');
    // lighthouse on its island
    b.ball(col('#c8a878'), 4.6, -0.2, -27, 4.6, 1.3, 3); b.ball(col('#72b848'), 4.6, 0.5, -27.4, 3.6, 1, 2.4);
    for (let i = 0; i < 5; i++) b.cyl(col(i % 2 ? '#e0483c' : '#fdf6ea'), 4.6, 2 + i, -27, 0.78 - i * 0.07, 0.85 - i * 0.07, 1, 20);
    b.cyl(col('#35506a'), 4.6, 6.55, -27, 0.75, 0.75, 0.14, 20); b.box(lampMat('#fff0a0', '#d8f0f8'), 4.6, 6.95, -27, 0.6, 0.65, 0.6); b.cone(col('#e0483c'), 4.6, 7.6, -27, 0.62, 0.65, 12); glow(g, 4.6, 6.95, -26.5, 5, '#fff0a0', 0.7);
    tree(b, 2.2, -26.4, 2.6, 'bush', 3, 0.5); palm(b, 7.2, -26.6, 4, 6); palm(b, -9.5, -5, 4.4, 2); palm(b, 9.8, -7, 3.8, 3);
    for (const s of [-1, 1]) { b.ball(col('#c8a878'), s * 11, -0.3, -6, 3.6, 1, 6); b.ball(col('#c8a878'), s * 25, -0.4, -44, 14, 4, 7); b.ball(col('#66ae4c'), s * 25, 1.4, -44.5, 11, 3.4, 5.4); }
    houseRow(b, -18, -37, 0.2, 14, 3, { heights: [5.6], kinds: ['desi', 'gable'] });
    clouds(g, 7); moonDisc(g, -6, 14, -46);
  },
  space(b, g) {
    // its own sky: deep violet with stars whatever the mode
    const dome = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 24), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: ctex('spaceSky', 2048, 1024, (c, r, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c0a30'); gr.addColorStop(0.45, '#2a1a68'); gr.addColorStop(0.55, '#6a3a98'); gr.addColorStop(1, '#2a1a58'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 1500; i++) { c.fillStyle = r() < 0.15 ? '#ffe8a0' : '#ffffff'; const s = r() < 0.04 ? 5 : 2; c.fillRect(r() * w, r() * h, s, s); }
    }) }));
    dome.layers.set(GLOW_LAYER); dome.renderOrder = -8; g.add(dome);
    ground(g, 'tiles', 200, 200, 0, 0, 0, '#8e88c0');
    const planet = (x, y, z, r, c, ring) => { b.ball(col(c), x, y, z, r); b.ball(col('#ffffff', { transparent: false }), x - r * 0.45, y + r * 0.45, z + r * 0.72, r * 0.14, r * 0.1, r * 0.08); if (ring) { const m = new THREE.Mesh(new THREE.RingGeometry(r * 1.35, r * 1.9, 64), new THREE.MeshBasicMaterial({ color: ring, side: THREE.DoubleSide, fog: false })); m.position.set(x, y, z); m.rotation.set(1.25, 0.25, 0); g.add(m); } };
    planet(-7, 9, -34, 3.4, '#e8884c', '#f4d890'); planet(8, 6.2, -36, 1.7, '#58c0d8'); planet(2.4, 14, -40, 1.1, '#d878b0'); planet(-30, 7, -16, 3, '#78c858'); planet(28, 12, -20, 4, '#e8c050', '#f8e8b0');
    for (const [x, z, s] of [[-7, -11, 2.4], [8.5, -14, 3], [-14, -4, 2]]) { // domed base modules
      b.cyl(col('#d8dcf0'), x, 0.5, z, s, s * 1.05, 1, 24); b.ball(col('#8ad0f0'), x, 1, z, s * 0.9, s * 0.75, s * 0.9);
      for (let i = -2; i <= 2; i++) b.box(lampMat('#ffe890', '#fff0a8'), x + i * s * 0.34, 0.55, z + Math.cos(i * 0.34) * s, 0.28, 0.3, 0.1);
    }
    rocket(b, 5, -9.5);
    for (const [x, z] of [[-3.8, -6], [3.4, -5]]) { b.cyl(col('#c8ccd8'), x, 0.9, z, 0.05, 0.08, 1.8, 8); b.ball(col('#ff5a5a'), x, 1.9, z, 0.14); }
    b.cyl(col('#c8ccd8'), -5, 1.2, -8, 0.1, 0.1, 2.4, 8); b.ball(col('#e8ecf8'), -5, 2.6, -7.8, 1, 1, 0.3); b.ball(col('#ff8a4a'), -5, 2.6, -7.2, 0.14);
    for (const [x, z, s] of [[-4.4, -3, 0.6], [4.2, -2.8, 0.45], [6.8, -4, 0.9], [-9, -7, 1.4], [2, -16, 1.6], [-2.6, -20, 2.2], [12, -8, 1.3], [-20, -30, 6], [18, -34, 7], [0, -44, 9]]) b.ball(col('#9a92c4'), x, -s * 0.1, z, s, s * 0.6, s * 0.8);
    for (const s of [-1, 1]) crate(b, s * 6, -4.6, 0.8);
  },
  stadium(b, g) {
    ground(g, 'grass', 200, 200);
    const shirts = ['#e04048', '#f4f4f4', '#3a78d0', '#f4c430', '#50b070'];
    const stand = (len, seed) => { // stepped tiers with a crowd, front facing +z
      const r = rng(seed);
      for (let i = 0; i < 6; i++) {
        b.box(col(i % 2 ? '#8a90c0' : '#a4a8d4'), 0, 0.5 + i * 0.62, -i * 0.8, len, 1 + (i ? 0.25 : 0), 0.8);
        for (let x = -len / 2 + 0.4; x < len / 2 - 0.3; x += 0.62) {
          const y = 1.1 + i * 0.62 + (i ? 0.12 : 0), px = x + U(r, -0.1, 0.1);
          b.ball(col(shirts[r() * 5 | 0]), px, y + 0.18, -i * 0.8, 0.22, 0.27, 0.16);
          b.ball(col(['#f0c098', '#d8a070', '#a86a48'][r() * 3 | 0]), px, y + 0.56, -i * 0.8, 0.15);
        }
      }
      b.box(col('#35406a'), 0, 5.6, -5.2, len + 0.4, 0.3, 2.4); for (let x = -len / 2; x <= len / 2; x += len / 6) b.cyl(col('#c8ccd8'), x, 2.8, -4.9, 0.08, 0.08, 5.6, 8);
    };
    at(b, 0, 0, -15, 0, () => stand(30, 5));
    for (const s of [-1, 1]) {
      at(b, s * 13, 0, -3, -s * H, () => stand(20, 9 + s));
      for (const [x, z, c] of [[s * 2.6, -12.6, '#f4c430'], [s * 7.6, -12.6, '#40c0d0']]) signBoard(b, x, 0.55, z, 4.6, 0.8, x * s > 5 ? 'GOAL!' : 'SPORTS', c, '#1a1730');
      b.cyl(col('#8890b0'), s * 8.4, 5, -20.5, 0.16, 0.26, 10, 10); b.box(col('#384058'), s * 8.4, 10.2, -20.5, 2.2, 1.2, 0.3);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.ball(lampMat('#fffbe0', '#e8ecf8'), s * 8.4 - 0.75 + i * 0.5, 9.95 + j * 0.5, -20.3, 0.17);
      glow(g, s * 8.4, 10.2, -19.8, 8, '#fff6d0', 0.8);
      flagPole(b, s * 11, -11.4, 3.4, s < 0 ? '#e0483c' : '#3a78d0');
    }
    for (const x of [-1.9, 1.9]) b.box(col('#f8f8ff'), x, 0.95, -9, 0.1, 1.9, 0.1);
    b.box(col('#f8f8ff'), 0, 1.9, -9, 3.9, 0.1, 0.1); for (let x = -1.6; x <= 1.61; x += 0.4) b.box(col('#d8e0f0'), x, 0.95, -9.8, 0.02, 1.9, 0.02); for (let y = 0.3; y < 1.9; y += 0.4) b.box(col('#d8e0f0'), 0, y, -9.8, 3.8, 0.02, 0.02);
    clouds(g, 8); moonDisc(g, 0, 17, -46, 1.4);
  },
  graveyard(b, g) {
    ground(g, 'grass', 200, 200, 0, 0, 0, '#6c9498'); ground(g, 'dirt', 4.4, 30, 0, -9, 0.012, '#a89cb0');
    const r = rng(61), stone = ['#a8accc', '#c0c2dc', '#949ac0'];
    for (let row = 0; row < 4; row++) for (let i = -5; i <= 5; i++) {
      const x = i * 1.9 + U(r, -0.4, 0.4), z = -5 - row * 2.6 + U(r, -0.4, 0.4);
      if (Math.abs(x) < 2.4 && row === 0) continue;
      headstone(b, x, z, pick(r, stone), r() * 3 | 0, U(r, -0.09, 0.09), U(r, 0.8, 1.15));
    }
    for (const s of [-1, 1]) for (const z of [-2.8, 0.2, 3]) headstone(b, s * 7.4, z, stone[1], 1, s * 0.06, 1);
    for (let x = -16; x <= 16; x += 0.6) { if (Math.abs(x) < 2) continue; b.box(col('#35385a'), x, 0.75, -15.5, 0.08, 1.5, 0.08); b.cone(col('#35385a'), x, 1.6, -15.5, 0.09, 0.2, 4); }
    for (const s of [-1, 1]) { b.box(col('#35385a'), s * 9, 1.2, -15.5, 14, 0.08, 0.08); b.box(col('#8a86a8'), s * 2.2, 1.3, -15.5, 0.6, 2.6, 0.6); b.ball(col('#a8a4c4'), s * 2.2, 2.8, -15.5, 0.34); }
    // domed tomb behind the gate
    b.box(col('#cfc8e0'), 0, 1.5, -23, 5, 3, 4); b.cyl(col('#cfc8e0'), 0, 3.3, -23, 1.6, 1.6, 0.6, 24); b.ball(col('#58a890'), 0, 3.6, -23, 1.6, 1.8, 1.6); b.cone(col('#f4c430'), 0, 5.7, -23, 0.12, 0.8, 8);
    archway(b, 0, -20.9, 1.5, 2.3, '#e8e0f0', '#3a2c50'); for (const s of [-1, 1]) { b.cyl(col('#cfc8e0'), s * 2.9, 2.2, -21.2, 0.26, 0.3, 4.4, 14); b.ball(col('#58a890'), s * 2.9, 4.55, -21.2, 0.36, 0.42); }
    for (const [x, z, h] of [[-5, -9, 4.2], [6.2, -12, 4.8], [-10, -3, 4], [10.5, -6, 4.4]]) deadTree(b, x, z, h, x * 11);
    for (const s of [-1, 1]) { lampPost(b, g, s * 3, -4, 2.8); tree(b, s * 8.5, -17, 6, 'cone', s + 4); tree(b, s * 12.5, -14, 5, 'cone', s + 7); }
    treeBelt(b, -32, 8, { kinds: ['cone', 'cone', 'tall'], h0: 4, h1: 7.5 }); for (const [x, z, h] of [[-7.4, -13, 5], [7.8, -14, 5.4]]) deadTree(b, x, z, h, x * 17);
    hills(b, -55, ['#4a7a70', '#406a68', '#588878'], 8); clouds(g, 9); moonDisc(g, 4.5, 13, -40, 2.6);
  },
};
// 3D dressing in front of the painted football backdrops: beside and behind the action, never over the middle
const SIDES = {
  lockerroom: b => { for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) locker(b, s * 7, -4 + i * 1.3, -s * H, i % 2 ? '#3a78d0' : '#e04048'); bench(b, s * 4.6, -3.4, s * -0.5); barrel(b, s * 5.8, -5.4, 0.7); b.ball(col('#f4f4f4'), s * 3.6, 0.22, -3.2, 0.22); } },
  pressroom: b => { for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) chair(b, s * (3.8 + j * 1.3), -3 - i * 1.2, PI); camera(b, s * 3.4, -2.6, s * 0.5); pot(b, s * 6.6, -5.5, 1.6, null); flagPole(b, s * 5, -7, 3.2, s < 0 ? '#e0483c' : '#3a78d0'); } },
  tunnel: b => { for (const s of [-1, 1]) { for (let z = -8; z <= 2; z += 2.5) { b.box(col('#5a5478'), s * 7, 2.2, z, 0.4, 4.4, 0.4); b.box(lampMat('#fff0b0', '#fff4c8'), s * 6.75, 3.2, z, 0.12, 0.7, 0.3); } crate(b, s * 5.4, -4.6, 0.9); crate(b, s * 5.6, -3.5, 0.6, 0, 0.5); barrel(b, s * 4.8, -5.6, 0.8); } },
  boardroom: b => { for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) chair(b, s * 4.6, -4 + i * 1.5, -s * H); pot(b, s * 6, -6, 2, '#ff6a8a'); bookshelf(b, s * 8, -4, -s * H, 3 + s); } },
  training: (b, g) => { for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { b.cone(col('#ff8a2a'), s * (3.4 + i * 0.25), 0.18, -1.8 - i * 1.3, 0.16, 0.36, 12); } for (let i = 0; i < 3; i++) flagPole(b, s * 6.6, -3 - i * 2.4, 1.6, '#ffd23a'); b.ball(col('#f4f4f4'), s * 4.6, 0.24, -3.6, 0.24); hedge(b, s * 9, -5, 10, 1.1, H); tree(b, s * 10.5, -8, 4.4, 'round', s + 9); } },
  podium: b => { for (const s of [-1, 1]) { b.box(col('#e8c050'), s * 4.6, 0.35, -4, 1.4, 0.7, 1); b.box(col('#c8ccd8'), s * 6, 0.22, -4, 1.4, 0.44, 1); for (let i = 0; i < 4; i++) { const x = s * (3.6 + i * 1.2); b.cyl(col('#f4c430'), x, 0.5, -2.6 - i * 0.3, 0.05, 0.08, 1, 10); b.ball(col('#f4c430'), x, 1.05, -2.6 - i * 0.3, 0.1); } flagPole(b, s * 5.4, -6.4, 3.8, s < 0 ? '#e0483c' : '#3a78d0'); } bunting(b, [-8, 5.4, -7], [8, 5.4, -7], 0.8, 26); },
  pitch: b => { for (const s of [-1, 1]) { flagPole(b, s * 4.4, -5, 1.5, '#ffd23a'); signBoard(b, s * 6, 0.45, -8, 4, 0.7, 'SPORTS', s < 0 ? '#f4c430' : '#40c0d0', '#1a1730'); b.ball(col('#f4f4f4'), s * 3.8, 0.24, -3.4, 0.24); } },
  fans: (b, g) => { for (const s of [-1, 1]) { for (let z = -6; z <= 0; z += 1.6) { b.cyl(col('#c8ccd8'), s * 5, 0.5, z, 0.06, 0.06, 1, 8); if (z < 0) b.box(col('#e0483c'), s * 5, 0.9, z + 0.8, 0.08, 0.12, 1.6); } flagPole(b, s * 4.2, -6.4, 3.4, s < 0 ? '#e0483c' : '#3a78d0'); flagPole(b, s * 6.4, -4, 2.8, '#ffd23a'); barrel(b, s * 5.8, -2.4, 0.8); } },
};

const place = (g, p, x, y, z) => {
  const o = makeProp(p), b = new THREE.Box3().setFromObject(o);
  (g.userData.solids ||= []).push({ x, z, hx: (b.max.x - b.min.x) / 2, hz: (b.max.z - b.min.z) / 2 }); // nobody may stand inside it
  o.position.set(x, y, z); g.add(o);
};
export function buildSet(name) {
  const g = new THREE.Group(), b = new Batch();
  LEAN_SETS.push(g);
  const art = PAINTED[name];
  if (art) { // the picture keeps its shape in the middle of the arc and mirrors out to the sides
    const high = 11, mid = high * (art[0] - 0.5);
    const tex = paintings[name]; tex.wrapS = THREE.MirroredRepeatWrapping;
    const rep = Math.PI * 13 / (high * tex.image.width / tex.image.height);
    tex.repeat.set(rep, 1); tex.offset.set(0.5 - rep / 2, 0);
    // turned inside out so it faces inwards: the outline pass then sees it and draws nothing from behind it through it
    const back = add(g, new THREE.CylinderGeometry(13, 13, high, 64, 1, true, Math.PI / 2, Math.PI).scale(-1, 1, 1), new THREE.MeshBasicMaterial({ map: tex, fog: false }), 0, mid, 3);
    back.castShadow = back.receiveShadow = false;
    // the painted colour exactly, unaffected by the lamps, with a soft shadow layer just above it
    const fl = add(g, new THREE.CircleGeometry(15, 48), new THREE.MeshBasicMaterial({ color: art[1], fog: false }), 0, 0, 0); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = false;
    const sh = add(g, new THREE.CircleGeometry(15, 48), new THREE.ShadowMaterial({ opacity: 0.28 }), 0, 0.002, 0);
    sh.rotation.x = -Math.PI / 2; sh.castShadow = false;
    SIDES[name]?.(b, g);
  } else BUILD[name](b, g);
  b.build(g);
  const indoor = INDOOR.includes(name);
  const key = new THREE.PointLight('#ffe8c8', 11, 20, 1.4); key.position.set(2.5, 4.5, 4); g.add(key);
  const fill = new THREE.PointLight('#88a8ff', 6, 18, 1.4); fill.position.set(-4, 3, 1); g.add(fill);
  onLook(mode => { // after dark the key is a low warm lamp indoors and cool moonlight outdoors
    const night = mode === 'night' || mode === 'red';
    key.color.set(night ? (indoor ? '#ffb868' : '#a8bcff') : '#ffe8c8'); key.intensity = night ? (indoor ? 10 : 4) : 10; fill.intensity = night ? 4 : 6;
  });
  if (name === 'office' || name === 'classroom') for (const x of [-2.6, 2.6]) place(g, 'desk', x, 0, -1.6);
  if (name === 'stadium' || name === 'training' || name === 'pitch') { // mown stripes and the halfway markings, flat on the grass
    const flat = (geo, color, y, z) => { const m = add(g, geo, art ? new THREE.MeshBasicMaterial({ color, fog: false }) : toonMat(color), 0, y, z); m.rotation.x = -Math.PI / 2; m.castShadow = false; };
    for (let i = -5; i < 5; i += 2) flat(new THREE.PlaneGeometry(24, 1.4), art ? '#78b044' : '#66ac34', 0.004, i * 1.4);
    flat(new THREE.PlaneGeometry(24, 0.07), '#e8f4e8', 0.008, -1.6);
    flat(new THREE.RingGeometry(2.0, 2.08, 64), '#e8f4e8', 0.009, -1.6);
  }
  if (name === 'palace') for (const x of [-3.2, 3.2]) place(g, 'pillar', x, 0, -2);
  if (['desert', 'mountains', 'fort', 'graveyard'].includes(name)) for (const [x, z] of [[-3, -2], [3.4, -3], [-4, 1]]) place(g, 'rock', x, 0, z);
  return g;
}

// ---------- props. Origin on the ground (or the hand-held centre); `text` for signs ----------
// crests and flags cut by logos.py into logos/; loaded before the first frame
const logos = {};
export async function loadLogos(keys) {
  await Promise.all([...new Set(keys)].map(async k => {
    const t = await new THREE.TextureLoader().loadAsync(`logos/${k}.png`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; logos[k] = t;
  }));
}
// a flat picture; layer 1 + a cut-out normal proxy on layer 3, so the outline pass does not draw its rectangle
function picture(g, map, w, x, y) {
  const geo = new THREE.PlaneGeometry(w, w * map.image.height / map.image.width);
  const m = add(g, geo, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, fog: false, color: '#e8e8e8' }), x, y, 0);
  g.name = 'char_logo'; m.name = 'charHead'; // the camera keeps it in frame like a head
  m.receiveShadow = false; m.layers.set(1);
  const p = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5, 0.5, 1., 1.); }' }));
  p.layers.set(3); m.add(p);
}

const PROP = {
  crest(g, text) { const t = logos['crest-' + text], w = 1.25 * Math.min(1, t.image.width / t.image.height); picture(g, t, w, 0, 1.45); },
  item(g, text) { const t = logos['item-' + text], w = 1.05 * Math.min(1, t.image.width / t.image.height); picture(g, t, w, 0, 1.2); },
  flag(g, text) { picture(g, logos['flag-' + text], 1.3, 0.65, 1.85); cyl(g, 0.04, 0.04, 2.3, '#c8ccd8', -0.02, 1.15, 0); },
  football(g) { const b = ball(g, 0.24, '#f4f4f4', 0, 0.24, 0); const t = (1 + Math.sqrt(5)) / 2; for (const [x, y, z] of [[0, 1, t], [0, -1, t], [0, 1, -t], [0, -1, -t], [1, t, 0], [-1, t, 0], [1, -t, 0], [-1, -t, 0], [t, 0, 1], [t, 0, -1], [-t, 0, 1], [-t, 0, -1]]) { const v = new THREE.Vector3(x, y, z).normalize().multiplyScalar(0.205); ball(b, 0.06, '#20202c', v.x, v.y, v.z); } },
  trophy(g) { cyl(g, 0.22, 0.26, 0.2, '#2f6a40', 0, 0.1, 0); cyl(g, 0.07, 0.14, 0.45, '#f4c430', 0, 0.42, 0); cyl(g, 0.3, 0.1, 0.4, '#f4c430', 0, 0.84, 0); ball(g, 0.2, '#f4c430', 0, 1.15, 0); },
  goal(g) { for (const x of [-1.3, 1.3]) box(g, 0.1, 1.9, 0.1, '#f4f4f4', x, 0.95, 0); box(g, 2.7, 0.1, 0.1, '#f4f4f4', 0, 1.9, 0); for (let x = -1.05; x < 1.3; x += 0.3) box(g, 0.02, 1.9, 0.02, '#c8d0e0', x, 0.95, -0.6); for (let y = 0.2; y < 1.9; y += 0.3) box(g, 2.6, 0.02, 0.02, '#c8d0e0', 0, y, -0.6); },
  sign(g, text = '?') {
    const t = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#fff4d8'; c.fillRect(0, 0, w, h); c.lineWidth = 26; c.strokeStyle = INK; c.strokeRect(0, 0, w, h); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = 300; do { c.font = `900 ${s}px M, sans-serif`; s -= 10; } while (c.measureText(text).width > w - 90); c.fillText(text, w / 2, h / 2 + 10); });
    add(g, new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, fog: false, color: '#d8d0c0' }), 0, 1.9, 0);
    cyl(g, 0.06, 0.06, 1.4, '#6a4228', 0, 0.7, -0.05);
  },
  chest(g) { box(g, 1.2, 0.6, 0.75, '#7a4420', 0, 0.3, 0, { map: TEX.wood }); const lid = box(g, 1.2, 0.18, 0.75, '#8a5028', 0, 0.82, -0.38, { map: TEX.wood }); lid.rotation.x = -1.0; const r = rng(3); for (let i = 0; i < 60; i++) ball(g, 0.07, '#f4c430', (r() - 0.5) * 1.0, 0.6 + r() * 0.14, (r() - 0.5) * 0.55); },
  coins(g) { const r = rng(5); for (let i = 0; i < 90; i++) { const a = r() * 7, d = r() * 0.7; cyl(g, 0.09, 0.09, 0.025, '#f4c430', Math.cos(a) * d, 0.02 + (0.7 - d) * r() * 0.5, Math.sin(a) * d); } },
  crown(g) { cyl(g, 0.32, 0.28, 0.2, '#f4c430', 0, 1.1, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; add(g, new THREE.ConeGeometry(0.08, 0.26, 12), toonMat('#f4c430'), Math.cos(a) * 0.28, 1.32, Math.sin(a) * 0.28); ball(g, 0.05, '#c82040', Math.cos(a) * 0.31, 1.1, Math.sin(a) * 0.31); } cyl(g, 0.3, 0.4, 1, '#6a1830', 0, 0.5, 0); },
  globe(g) { const b = ball(g, 0.55, '#3a80c0', 0, 1.35, 0); const r = rng(9); for (let i = 0; i < 16; i++) { const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.5); ball(b, 0.14, '#58a050', v.x, v.y, v.z); } },
  book(g) { box(g, 0.9, 0.9, 0.8, '#6a4228', 0, 0.45, 0, { map: TEX.wood }); for (const s of [-1, 1]) { const p = box(g, 0.42, 0.06, 0.55, '#f4ecd8', s * 0.22, 0.95, 0); p.rotation.z = s * 0.18; } },
  desk(g) { box(g, 1.5, 0.1, 0.8, '#8a5a34', 0, 0.85, 0, { map: TEX.wood }); for (const x of [-0.65, 0.65]) box(g, 0.1, 0.82, 0.7, '#6a4228', x, 0.41, 0); box(g, 0.55, 0.4, 0.05, '#20243a', 0, 1.15, -0.15); },
  phone(g) { box(g, 0.34, 0.65, 0.06, '#20202c', 0, 1.3, 0); const s = add(g, new THREE.PlaneGeometry(0.29, 0.56), new THREE.MeshBasicMaterial({ color: '#90d0ff' }), 0, 1.3, 0.035); s.layers.set(GLOW_LAYER); },
  clock(g, text = '3:00') { const [h, m] = text.split(':').map(Number); const f = cyl(g, 0.6, 0.6, 0.12, '#f4ecd8', 0, 1.9, 0); f.rotation.x = Math.PI / 2; add(g, new THREE.TorusGeometry(0.6, 0.06, 12, 48), toonMat('#8a2030'), 0, 1.9, 0.06); for (const [len, th, a] of [[0.45, 0.05, (m || 0) * Math.PI / 30], [0.3, 0.075, ((h % 12) + (m || 0) / 60) * Math.PI / 6]]) { const p = new THREE.Group(); p.position.set(0, 1.9, 0.09); p.rotation.z = -a; box(p, th, len, 0.03, INK, 0, len / 2, 0); g.add(p); } },
  pillar(g) { cyl(g, 0.3, 0.36, 4, '#e8d8b0', 0, 2, 0); box(g, 0.9, 0.2, 0.9, '#f0c850', 0, 4.05, 0); box(g, 0.9, 0.2, 0.9, '#f0c850', 0, 0.1, 0); },
  rock(g) { const m = add(g, new THREE.DodecahedronGeometry(0.6, 0), toonMat('#8a7868', { map: TEX.mud }), 0, 0.3, 0); m.scale.y = 0.7; },
  grave(g) { box(g, 0.8, 1.0, 0.2, '#6a7088', 0, 0.5, 0, { map: TEX.plaster }); const c = cyl(g, 0.4, 0.4, 0.2, '#6a7088', 0, 1.0, 0); c.rotation.x = Math.PI / 2; },
  crate(g) { box(g, 0.8, 0.8, 0.8, '#a07040', 0, 0.4, 0, { map: TEX.wood }); },
  tree(g) { cyl(g, 0.18, 0.3, 2.4, '#5a3820', 0, 1.2, 0); for (const [x, y, r] of [[0, 3, 1.1], [-0.7, 2.6, 0.7], [0.7, 2.7, 0.75]]) ball(g, r, '#2f6a40', x, y, 0); },
  map(g) { box(g, 1.8, 0.1, 1.2, '#6a4228', 0, 0.9, 0, { map: TEX.wood }); const t = canvasTex(512, 340, (c, w, h) => { c.fillStyle = '#e8cf98'; c.fillRect(0, 0, w, h); const r = rng(11); c.fillStyle = '#b89058'; for (let i = 0; i < 9; i++) blob(c, r() * w, r() * h, 20 + r() * 50, '#b89058'); c.setLineDash([16, 12]); c.strokeStyle = '#b02030'; c.lineWidth = 8; c.beginPath(); c.moveTo(60, 280); c.bezierCurveTo(160, 60, 320, 300, 450, 80); c.stroke(); }); const m = add(g, new THREE.PlaneGeometry(1.7, 1.1), toonMat('#ffffff', { map: t }), 0, 0.96, 0); m.rotation.x = -Math.PI / 2; for (const x of [-0.8, 0.8]) box(g, 0.1, 0.85, 1.0, '#5a3820', x, 0.43, 0); },
  car(g) { box(g, 2.0, 0.55, 1.0, '#d03848', 0, 0.55, 0); box(g, 1.1, 0.5, 0.95, '#e86070', -0.1, 1.05, 0); box(g, 0.45, 0.32, 0.98, '#bfe4f4', 0.15, 1.08, 0); for (const x of [-0.65, 0.65]) for (const z of [-0.5, 0.5]) { const w = cyl(g, 0.3, 0.3, 0.18, '#20202c', x, 0.3, z); w.rotation.x = Math.PI / 2; } },
  house(g) { box(g, 1.9, 1.5, 1.4, '#e0a060', 0, 0.75, 0); const r = add(g, new THREE.ConeGeometry(1.55, 1.0, 4), toonMat('#a03830'), 0, 2.0, 0); r.rotation.y = Math.PI / 4; box(g, 0.45, 0.85, 0.05, '#6a3a28', 0, 0.43, 0.72); for (const x of [-0.6, 0.6]) box(g, 0.35, 0.35, 0.05, '#ffd070', x, 0.95, 0.72); },
  building(g) { box(g, 1.5, 4.2, 1.2, '#4a5890', 0, 2.1, 0); for (let y = 0.6; y < 4; y += 0.6) for (const x of [-0.45, 0, 0.45]) box(g, 0.24, 0.3, 0.05, (x + y * 3) % 1 > 0.4 ? '#ffd070' : '#202848', x, y, 0.62); },
  lift(g) { box(g, 2.6, 3.4, 0.2, '#8890a0', 0, 1.7, -0.5); box(g, 1.8, 2.8, 0.06, '#181828', 0, 1.4, -0.38); const d = [-1, 1].map(s => box(g, 0.9, 2.8, 0.1, '#c8ccd8', s * 0.45, 1.4, -0.28)); box(g, 0.6, 0.28, 0.08, '#ff5030', 0, 3.1, -0.36); g.userData.open = k => d.forEach((m, i) => { m.position.x = (i ? 1 : -1) * (0.45 + 0.8 * k); m.scale.x = 1 - 0.75 * k; }); },
  door(g) { box(g, 1.5, 2.9, 0.12, '#4a2a1a', 0, 1.45, -0.15); box(g, 1.2, 2.6, 0.04, '#101020', 0, 1.3, -0.07); const h = new THREE.Group(); h.position.set(-0.6, 0, 0); g.add(h); box(h, 1.2, 2.6, 0.08, '#8a5028', 0.6, 1.3, 0, { map: TEX.wood }); ball(h, 0.07, '#f4c430', 1.05, 1.25, 0.08); g.userData.open = k => { h.rotation.y = -1.7 * k; }; },
  bed(g) { box(g, 2.2, 0.35, 1.1, '#6a4228', 0, 0.4, 0, { map: TEX.wood }); box(g, 2.1, 0.25, 1.05, '#b8324a', 0.05, 0.68, 0); box(g, 0.45, 0.18, 0.75, '#efe2c8', -0.78, 0.88, 0); box(g, 0.12, 1.0, 1.1, '#5a3820', -1.1, 0.6, 0); },
  button(g) { box(g, 0.8, 0.9, 0.6, '#505868', 0, 0.45, 0); const b = cyl(g, 0.26, 0.28, 0.22, '#e02838', 0, 1.0, 0); g.userData.open = k => { b.position.y = 1.0 - 0.14 * Math.sin(Math.min(1, k) * Math.PI); }; },
  box(g) { box(g, 0.9, 0.8, 0.9, '#7a3a9a', 0, 0.4, 0); box(g, 0.14, 0.82, 0.92, '#f4c430', 0, 0.4, 0); const l = new THREE.Group(); l.position.set(0, 0.86, -0.48); g.add(l); box(l, 1.0, 0.14, 1.0, '#8a48b0', 0, 0, 0.48); g.userData.open = k => { l.rotation.x = -2.0 * k; }; },
  bulb(g) { cyl(g, 0.02, 0.02, 1.4, INK, 0, 3.4, 0); cyl(g, 0.12, 0.14, 0.2, '#505868', 0, 2.65, 0); const b = add(g, new THREE.SphereGeometry(0.26, 24, 18), new THREE.MeshBasicMaterial({ color: '#ffe890' }), 0, 2.32, 0); g.userData.open = k => b.material.color.set(k > 0.5 ? '#303040' : '#ffe890'); },
  sun(g) { add(g, new THREE.SphereGeometry(0.75, 32, 24), new THREE.MeshBasicMaterial({ color: '#ffc040', fog: false }), 0, 2.6, -1); },
  moon(g) { add(g, new THREE.SphereGeometry(0.6, 32, 24), new THREE.MeshBasicMaterial({ color: '#e8ecf8', fog: false }), 0, 2.7, -1); },
  money(g) { const r = rng(13); for (let i = 0; i < 14; i++) { const m = box(g, 0.5, 0.07, 0.26, '#60b060', (r() - 0.5) * 0.9, 0.05 + i * 0.05, (r() - 0.5) * 0.5); m.rotation.y = r() * 3; } },
  chair(g) { box(g, 0.75, 0.1, 0.7, '#8a5a34', 0, 0.55, 0, { map: TEX.wood }); box(g, 0.75, 0.9, 0.1, '#8a5a34', 0, 1.05, -0.33); for (const x of [-0.3, 0.3]) for (const z of [-0.28, 0.28]) box(g, 0.08, 0.55, 0.08, '#6a4228', x, 0.27, z); },
};
export const PROPS = Object.keys(PROP);
export function makeProp(name, text) { const g = new THREE.Group(); PROP[name](g, text); return g; }

// ---------- atmosphere: drifting particles and light shafts, deterministic in t ----------
export const ATMOS = { dust: ['#ffe8b0', 0.035, 0.12, 0.05], fireflies: ['#c8ff70', 0.07, 0.25, 0.08], rain: ['#a8c8ff', 0.04, -7, 0], snow: ['#ffffff', 0.06, -0.6, 0.15], embers: ['#ff8030', 0.055, 0.7, 0.12] };
export function makeAtmos(kind) {
  const [color, size, vy, sway] = ATMOS[kind], n = kind === 'rain' ? 900 : 260, r = rng(21);
  const base = Array.from({ length: n }, () => [(r() - 0.5) * 12, r() * 6, (r() - 0.5) * 12, r() * 7]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const dot = canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, color, size: size * 1.6, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.layers.set(GLOW_LAYER); pts.frustumCulled = false;
  const update = t => { const p = geo.attributes.position; base.forEach(([x, y, z, ph], i) => p.setXYZ(i, x + sway * Math.sin(t * 1.3 + ph) * 3, (((y + vy * t) % 6) + 6) % 6, z + sway * Math.cos(t + ph) * 3)); p.needsUpdate = true; };
  return { obj: pts, update };
}
export function makeShaft() { const b = makeBeam('#ffe0b0', 0.3, 1.6, 8, 0.2); b.position.set(-1.6, 4, -1); b.rotation.z = -0.35; return b; }
