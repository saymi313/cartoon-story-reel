// Ready-made sets, props and atmosphere for lean reels. A set = floor + curved painted backdrop + a few 3D props.
import * as THREE from 'three';
import { toonMat, TEX, rng, makeBeam, GLOW_LAYER } from './toon.js';

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const add = (p, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
const box = (p, w, h, d, color, x, y, z, opts) => add(p, new THREE.BoxGeometry(w, h, d), toonMat(color, opts), x, y, z);
const cyl = (p, r0, r1, h, color, x, y, z) => add(p, new THREE.CylinderGeometry(r0, r1, h, 24), toonMat(color), x, y, z);
const ball = (p, r, color, x, y, z) => add(p, new THREE.SphereGeometry(r, 28, 20), toonMat(color), x, y, z);

const INK = '#1a1730';
const sky = (g, w, h, a, b) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
const block = (g, x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(x, y, w, h); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(x, y, w, h); };
const blob = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); };

// painters: (g, w, h, rand). The horizon sits at about y = h * 0.78.
const BACK = {
  city(g, w, h, r) { sky(g, w, h, '#2a2a78', '#f08a6a'); for (let x = 0; x < w; x += 90 + r() * 60) { const bh = 200 + r() * 420; block(g, x, h - bh, 80 + r() * 70, bh, ['#343a70', '#4a4078', '#2c5070'][r() * 3 | 0]); for (let y = h - bh + 25; y < h - 40; y += 45) for (let k = 0; k < 3; k++) if (r() > 0.45) { g.fillStyle = '#ffd070'; g.fillRect(x + 12 + k * 24, y, 12, 18); } } },
  street(g, w, h, r) { sky(g, w, h, '#4aa0e0', '#cfeaf6'); for (let x = 0; x < w; x += 250) { const bh = 330 + r() * 260, c = ['#e0a060', '#d86a50', '#60a890', '#c8b070'][r() * 4 | 0]; block(g, x, h - bh, 240, bh, c); for (let y = h - bh + 40; y < h - 200; y += 110) for (let k = 0; k < 2; k++) block(g, x + 40 + k * 100, y, 55, 70, '#2c3c60'); block(g, x + 90, h - 170, 80, 170, '#6a3a28'); } },
  office(g, w, h, r) { sky(g, w, h, '#b8c4cc', '#9aa6b0'); for (let x = 80; x < w; x += 420) { block(g, x, 250, 260, 330, '#bfe4f4'); block(g, x + 125, 250, 10, 330, '#7a8890'); block(g, x + 300, 420, 90, 400, '#7a5a40'); for (let y = 450; y < 790; y += 70) for (let k = 0; k < 4; k++) block(g, x + 308 + k * 20, y, 16, 55, ['#c04848', '#3a70b0', '#e0a030'][r() * 3 | 0]); } },
  classroom(g, w, h) { sky(g, w, h, '#f0d8a0', '#d8b878'); for (let x = 120; x < w; x += 640) { block(g, x, 330, 420, 280, '#24503c'); g.strokeStyle = '#e8f0e8'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + 40, 390 + i * 55); g.lineTo(x + 140 + i * 60, 390 + i * 55); g.stroke(); } block(g, x + 480, 300, 110, 260, '#bfe4f4'); } },
  palace(g, w, h) { sky(g, w, h, '#7a1f40', '#c8603a'); for (let x = 0; x < w; x += 260) { block(g, x, 160, 60, h, '#e8c060'); g.fillStyle = '#3a1038'; g.beginPath(); g.moveTo(x + 80, h); g.lineTo(x + 80, 520); g.quadraticCurveTo(x + 80, 380, x + 160, 300); g.quadraticCurveTo(x + 240, 380, x + 240, 520); g.lineTo(x + 240, h); g.fill(); g.lineWidth = 9; g.strokeStyle = '#f0c850'; g.stroke(); blob(g, x + 160, 210, 22, '#f0c850'); } },
  fort(g, w, h, r) { sky(g, w, h, '#f0a060', '#f8d8a0'); blob(g, w * 0.3, 300, 90, '#fff0c0'); for (let x = 0; x < w; x += 300) { block(g, x, 520, 230, h, '#b86a40'); for (let k = 0; k < 4; k++) block(g, x + k * 62, 480, 40, 45, '#b86a40'); block(g, x + 225, 420, 90, h, '#a05834'); blob(g, x + 270, 420, 52, '#c87848'); block(g, x + 90, 700, 50, 120, '#4a2418'); } },
  desert(g, w, h) { sky(g, w, h, '#3a80c8', '#ffd890'); blob(g, w * 0.55, 330, 85, '#fff4c0'); for (let i = 0; i < 9; i++) blob(g, i * 280, h + 180 - (i % 2) * 60, 380, i % 2 ? '#d89850' : '#e8b060'); },
  mountains(g, w, h, r) { sky(g, w, h, '#2860a8', '#c8e0f0'); for (let i = 0; i < 10; i++) { const x = i * 240, top = 260 + r() * 260; g.fillStyle = i % 2 ? '#4a6078' : '#607890'; g.beginPath(); g.moveTo(x - 260, h); g.lineTo(x, top); g.lineTo(x + 260, h); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#f4f8ff'; g.beginPath(); g.moveTo(x - 70, top + 100); g.lineTo(x, top); g.lineTo(x + 70, top + 100); g.fill(); } },
  sea(g, w, h, r) { sky(g, w, h, '#101850', '#6a70b0'); blob(g, w * 0.45, 260, 70, '#f4f0d0'); block(g, 0, 700, w, h - 700, '#1c3870'); g.strokeStyle = '#80a8e0'; g.lineWidth = 6; for (let i = 0; i < 160; i++) { const x = r() * w, y = 720 + r() * 280; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 25, y - 14, x + 50, y); g.stroke(); } },
  space(g, w, h, r) { sky(g, w, h, '#05041a', '#2a1458'); for (let i = 0; i < 700; i++) { g.fillStyle = '#fff'; g.fillRect(r() * w, r() * h, 3, 3); } blob(g, w * 0.3, 300, 120, '#e07848'); blob(g, w * 0.66, 520, 55, '#70b8d0'); },
  stadium(g, w, h, r) { sky(g, w, h, '#0a1240', '#3050a0'); block(g, 0, 380, w, h - 380, '#283058'); const shirt = ['#e04048', '#f4f4f4', '#3a78d0', '#f4c430', '#50b070']; for (let y = 410; y < 730; y += 34) for (let x = (y % 68) / 2; x < w; x += 34) { g.fillStyle = shirt[r() * 5 | 0]; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = '#d8a070'; g.beginPath(); g.arc(x, y - 14, 8, 0, 7); g.fill(); } block(g, 0, 735, w, 70, '#10141c'); for (let x = 40; x < w; x += 320) block(g, x, 750, 220, 38, ['#e8e8f0', '#f4c430', '#40c0d0'][r() * 3 | 0]); for (let x = 300; x < w; x += 700) { block(g, x, 130, 22, 250, '#60687c'); block(g, x - 70, 90, 165, 75, '#384058'); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) blob(g, x - 48 + i * 40, 110 + j * 34, 13, '#fffbe0'); } },
  graveyard(g, w, h, r) { sky(g, w, h, '#0c1038', '#584888'); blob(g, w * 0.55, 270, 80, '#f0ecd0'); for (let x = 0; x < w; x += 130 + r() * 90) { block(g, x, h - 200 - r() * 60, 70, 260, '#505878'); blob(g, x + 35, h - 200 - r() * 60, 35, '#505878'); } },
};
const FLOOR = { city: '#3a3a52', street: '#8a8078', office: '#70808a', classroom: '#a07850', palace: '#8a2838', fort: '#c08858', desert: '#d8a058', mountains: '#708858', sea: '#8a6038', space: '#585068', graveyard: '#3a4838', stadium: '#3f8a40' };
// painted backdrops in backdrops/<name>.jpg: [height in the picture where the floor begins, floor colour]
const PAINTED = { lockerroom: [0.70, '#b5aa9c'], pressroom: [0.80, '#4a4668'], tunnel: [0.72, '#4a4452'], boardroom: [0.70, '#70443c'], training: [0.56, '#6aa23c'], podium: [0.77, '#2c2a50'], pitch: [0.56, '#6aa23c'], fans: [0.77, '#468a54'] };
const paintings = {};
export async function loadBackdrops(names) {
  await Promise.all([...new Set(names)].filter(n => PAINTED[n]).map(async n => {
    const t = await new THREE.TextureLoader().loadAsync(`backdrops/${n}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; paintings[n] = t;
  }));
}
export const SETS = [...Object.keys(BACK), ...Object.keys(PAINTED)];

const place = (g, p, x, y, z) => {
  const o = makeProp(p), b = new THREE.Box3().setFromObject(o);
  (g.userData.solids ||= []).push({ x, z, hx: (b.max.x - b.min.x) / 2, hz: (b.max.z - b.min.z) / 2 }); // nobody may stand inside it
  o.position.set(x, y, z); g.add(o);
};
export function buildSet(name) {
  const g = new THREE.Group(), r = rng(7 + name.length);
  const art = PAINTED[name];
  let tex, high = 13, mid = 4.6;
  if (art) { // the picture keeps its shape in the middle of the arc and mirrors out to the sides
    high = 11; mid = high * (art[0] - 0.5);
    tex = paintings[name]; tex.wrapS = THREE.MirroredRepeatWrapping;
    const rep = Math.PI * 13 / (high * tex.image.width / tex.image.height);
    tex.repeat.set(rep, 1); tex.offset.set(0.5 - rep / 2, 0);
  } else tex = canvasTex(2400, 1024, (c, w, h) => BACK[name](c, w, h, r));
  // turned inside out so it faces inwards: the outline pass then sees it and draws nothing from behind it through it
  const back = add(g, new THREE.CylinderGeometry(13, 13, high, 64, 1, true, Math.PI / 2, Math.PI).scale(-1, 1, 1), new THREE.MeshBasicMaterial({ map: tex, fog: false }), 0, mid, 3);
  back.castShadow = back.receiveShadow = false;
  const fl = add(g, new THREE.CircleGeometry(15, 48), toonMat(art ? art[1] : FLOOR[name], { map: TEX.mud }), 0, 0, 0); fl.rotation.x = -Math.PI / 2;
  if (art) { // the painted colour exactly, unaffected by the lamps, with a soft shadow layer just above it
    fl.material = new THREE.MeshBasicMaterial({ color: art[1], fog: false }); fl.receiveShadow = false;
    const sh = add(g, new THREE.CircleGeometry(15, 48), new THREE.ShadowMaterial({ opacity: 0.28 }), 0, 0.002, 0);
    sh.rotation.x = -Math.PI / 2; sh.castShadow = false;
  }
  const key = new THREE.PointLight('#ffe8c8', 11, 20, 1.4); key.position.set(2.5, 4.5, 4); g.add(key);
  const fill = new THREE.PointLight('#88a8ff', 6, 18, 1.4); fill.position.set(-4, 3, 1); g.add(fill);
  if (name === 'office' || name === 'classroom') for (const x of [-2.6, 2.6]) place(g, 'desk', x, 0, -1.6);
  if (name === 'stadium' || name === 'training' || name === 'pitch') { // mown stripes and the halfway markings, flat on the grass
    const flat = (geo, color, y, z) => { const m = add(g, geo, art ? new THREE.MeshBasicMaterial({ color, fog: false }) : toonMat(color), 0, y, z); m.rotation.x = -Math.PI / 2; m.castShadow = false; };
    for (let i = -5; i < 5; i += 2) flat(new THREE.PlaneGeometry(24, 1.4), art ? '#78b044' : '#4a9a48', 0.004, i * 1.4);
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
