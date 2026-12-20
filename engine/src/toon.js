// src/toon.js (Agent B): toon materials, painted textures, cartoon characters and props for "Ulte Pair".
// Deterministic: every random number comes from rng(seed); nothing reads the clock. Poses come only from pose(p).
// No outline hulls (the lead's post pass inks edges). Small inner lines that the depth/normal pass cannot see
// (hair edges, beard edges, face features, waistcoat edges) are painted into the textures instead.
import * as THREE from 'three';

export const GLOW_LAYER = 1;
export const INK = '#1a1730';

// ---------------------------------------------------------------------------------------------------------------
// basics
export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let _grad;
function gradMap() { // soft 5-step ramp, linear filtered so the terminator is a smooth band like the reference
  if (_grad) return _grad;
  const d = new Uint8Array([88, 128, 176, 222, 255]);
  _grad = new THREE.DataTexture(d, d.length, 1, THREE.RedFormat);
  _grad.minFilter = _grad.magFilter = THREE.LinearFilter;
  _grad.generateMipmaps = false;
  _grad.needsUpdate = true;
  return _grad;
}

export function toonMat(color, opts = {}) {
  const o = { ...opts };
  if (o.emissive !== undefined && !(o.emissive instanceof THREE.Color)) o.emissive = new THREE.Color(o.emissive);
  return new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: gradMap(), ...o });
}

function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texFrom(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = x => Math.max(0, Math.min(1, x));
const sstep = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };

function shadeHex(hex, dv) {
  const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl, THREE.SRGBColorSpace);
  return '#' + new THREE.Color().setHSL(hsl.h, hsl.s, clamp01(hsl.l + dv), THREE.SRGBColorSpace).getHexString(THREE.SRGBColorSpace);
}

// grain and dust speckle in the reference's hand-painted way
function grain(g, w, h, r, n = 6000, a = 0.09, size = 2) {
  for (let i = 0; i < n; i++) {
    const v = r() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${r() * a})`;
    const s = size * (0.5 + r());
    g.fillRect(r() * w, r() * h, s, s);
  }
}
function blotches(g, w, h, r, color, n, rmin, rmax, a) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rr = lerp(rmin, rmax, r());
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { // wrap so the tile repeats without seams
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rr);
      gr.addColorStop(0, color.replace('A', (a * (0.5 + r() * 0.5)).toFixed(3)));
      gr.addColorStop(1, color.replace('A', '0'));
      g.fillStyle = gr; g.fillRect(x + dx - rr, y + dy - rr, rr * 2, rr * 2);
    }
  }
}
function inkLine(g, pts, wdt, col = INK, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = wdt; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); g.restore();
}
function crack(g, r, x, y, ang, len, wdt, depth = 0) { // branching ink crack
  const pts = [[x, y]]; let a = ang;
  const n = 6 + Math.floor(r() * 5);
  for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; pts.push([x, y]); }
  inkLine(g, pts, wdt, INK, 0.75);
  if (depth < 2) for (let i = 0; i < 2; i++) if (r() < 0.55) { const p = pts[1 + Math.floor(r() * (pts.length - 2))]; crack(g, r, p[0], p[1], a + (r() - 0.5) * 2.2, len * 0.45, wdt * 0.7, depth + 1); }
}

// ---------------------------------------------------------------------------------------------------------------
// painted set textures
function texDirt() {
  const S = 1024, c = canvas(S), g = c.getContext('2d'), r = rng(11);
  g.fillStyle = '#a27a52'; g.fillRect(0, 0, S, S);
  blotches(g, S, S, r, 'rgba(120,84,52,A)', 40, 60, 200, 0.45);
  blotches(g, S, S, r, 'rgba(196,160,116,A)', 30, 50, 160, 0.35);
  // wheel ruts / scuffs: soft long strokes
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(90,62,40,${0.08 + r() * 0.1})`; g.lineWidth = 6 + r() * 16; const x = r() * S, y = r() * S, a = r() * 6.28, L = 80 + r() * 200; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.4) * L / 2, y + Math.sin(a + 0.4) * L / 2, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  g.restore();
  // pebbles with a dark ink rim
  for (let i = 0; i < 160; i++) {
    const x = r() * S, y = r() * S, rw = 3 + r() * 9, rh = rw * (0.5 + r() * 0.4), a = r() * 3;
    g.fillStyle = r() < 0.5 ? '#c8a47a' : '#8a6644'; g.strokeStyle = INK; g.globalAlpha = 0.8; g.lineWidth = 2;
    g.beginPath(); g.ellipse(x, y, rw, rh, a, 0, 6.29); g.fill(); g.stroke(); g.globalAlpha = 1;
  }
  for (let i = 0; i < 7; i++) crack(g, r, r() * S, r() * S, r() * 6.28, 90 + r() * 100, 2.2);
  grain(g, S, S, r, 26000, 0.12, 2.2);
  return texFrom(c);
}
function texMud() { // mud-plaster wall (lipai): hand-smoothed swirls and cracks
  const S = 1024, c = canvas(S), g = c.getContext('2d'), r = rng(23);
  g.fillStyle = '#b8895c'; g.fillRect(0, 0, S, S);
  blotches(g, S, S, r, 'rgba(150,104,64,A)', 36, 60, 220, 0.4);
  blotches(g, S, S, r, 'rgba(212,170,122,A)', 30, 50, 180, 0.35);
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < 90; i++) { // palm-smoothing arcs
    const x = r() * S, y = r() * S, rr = 30 + r() * 70, a0 = r() * 6.28;
    g.strokeStyle = r() < 0.5 ? `rgba(230,190,140,${0.12 + r() * 0.12})` : `rgba(120,80,50,${0.1 + r() * 0.1})`;
    g.lineWidth = 5 + r() * 10; g.beginPath(); g.arc(x, y, rr, a0, a0 + 1 + r() * 1.5); g.stroke();
  }
  g.restore();
  for (let i = 0; i < 12; i++) crack(g, r, r() * S, r() * S, r() * 6.28, 120 + r() * 160, 2.8);
  // straw flecks
  for (let i = 0; i < 400; i++) { const x = r() * S, y = r() * S, a = r() * 3.14, L = 4 + r() * 8; inkLine(g, [[x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L]], 1.6, '#e3c48a', 0.7); }
  grain(g, S, S, r, 30000, 0.12, 2.2);
  return texFrom(c);
}
function texBrick() { // baked bricks, 8 courses per tile, dark mortar joints drawn as ink lines
  const S = 1024, c = canvas(S), g = c.getContext('2d'), r = rng(37);
  g.fillStyle = '#5a3a2e'; g.fillRect(0, 0, S, S);
  const rows = 8, bh = S / rows, bw = S / 4;
  for (let j = 0; j < rows; j++) for (let i = -1; i < 5; i++) {
    const x = i * bw + (j % 2) * bw / 2, y = j * bh;
    const base = ['#b5573c', '#a84e34', '#bf6446', '#9d4730', '#c2704e'][Math.floor(r() * 5)];
    g.fillStyle = base; g.fillRect(x + 5, y + 5, bw - 10, bh - 10);
    const gr = g.createLinearGradient(0, y, 0, y + bh); gr.addColorStop(0, 'rgba(255,220,180,0.18)'); gr.addColorStop(1, 'rgba(60,20,10,0.18)');
    g.fillStyle = gr; g.fillRect(x + 5, y + 5, bw - 10, bh - 10);
    if (r() < 0.35) { g.fillStyle = '#7f3a28'; g.beginPath(); const cx = x + 10 + r() * (bw - 20), cy = y + 10 + r() * (bh - 20); g.ellipse(cx, cy, 6 + r() * 12, 4 + r() * 6, r() * 3, 0, 6.29); g.fill(); }
  }
  g.strokeStyle = INK; g.lineWidth = 7;
  for (let j = 0; j <= rows; j++) { g.beginPath(); g.moveTo(0, j * bh); g.lineTo(S, j * bh); g.stroke(); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < 5; i++) { const x = i * bw + (j % 2) * bw / 2; g.beginPath(); g.moveTo(x, j * bh); g.lineTo(x, (j + 1) * bh); g.stroke(); }
  for (let i = 0; i < 5; i++) crack(g, r, r() * S, r() * S, r() * 6.28, 60 + r() * 60, 2);
  grain(g, S, S, r, 26000, 0.12, 2);
  return texFrom(c);
}
function texWood() { // vertical planks with wavy grain lines and knots
  const S = 512, c = canvas(S), g = c.getContext('2d'), r = rng(41);
  const planks = 4, pw = S / planks;
  for (let p = 0; p < planks; p++) {
    g.fillStyle = ['#a8652e', '#9b5a28', '#b37036', '#8f5224'][p % 4]; g.fillRect(p * pw, 0, pw, S);
    for (let k = 0; k < 9; k++) { // grain
      const x0 = p * pw + 6 + r() * (pw - 12), amp = 3 + r() * 6, fr = 0.01 + r() * 0.02, ph = r() * 6;
      const pts = []; for (let y = 0; y <= S; y += 8) pts.push([x0 + Math.sin(y * fr + ph) * amp, y]);
      inkLine(g, pts, 1.5 + r() * 1.5, k % 3 ? '#6b3a18' : INK, k % 3 ? 0.55 : 0.4);
    }
    if (r() < 0.8) { const x = p * pw + pw / 2 + (r() - 0.5) * pw * 0.4, y = r() * S; g.fillStyle = '#5e3216'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, 7, 13, 0, 0, 6.29); g.fill(); g.stroke(); }
  }
  g.strokeStyle = INK; g.lineWidth = 6; for (let p = 0; p <= planks; p++) { g.beginPath(); g.moveTo(p * pw, 0); g.lineTo(p * pw, S); g.stroke(); }
  grain(g, S, S, r, 9000, 0.1, 2);
  return texFrom(c);
}
function texWeave() { // charpai rope (baan / nivar) weave: over-under diagonal ropes, dark gaps
  const S = 512, c = canvas(S), g = c.getContext('2d'), r = rng(53);
  g.fillStyle = '#3a2a1e'; g.fillRect(0, 0, S, S);
  const n = 8, step = S / n, wdt = step * 0.42;
  const rope = (x0, y0, x1, y1, col) => {
    g.save(); g.lineCap = 'butt';
    g.strokeStyle = INK; g.lineWidth = wdt + 6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = col; g.lineWidth = wdt; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.restore();
  };
  // draw ropes one direction, then the other, then re-draw the "over" segments of the first in a checker pattern
  const A = [], B = [];
  for (let i = -n; i <= 2 * n; i++) { A.push([i * step, 0, i * step + S, S]); B.push([i * step, S, i * step + S, 0]); }
  for (const s of A) rope(s[0], s[1], s[2], s[3], '#d2b47c');
  for (const s of B) rope(s[0], s[1], s[2], s[3], '#c7a56a');
  g.save();
  for (let i = -n; i <= 2 * n; i++) for (let j = -n; j <= 2 * n; j++) if ((i + j) % 2 === 0) {
    // crossing point of A_i and B_j, re-draw A on top (over-under)
    const x = (i * step + j * step + S) / 2, y = (x - i * step);
    g.save(); g.beginPath(); g.rect(x - step * 0.42, y - step * 0.42, step * 0.84, step * 0.84); g.clip();
    rope(i * step, 0, i * step + S, S, '#d8bb84'); g.restore();
  }
  g.restore();
  // twisted-rope ticks
  for (let i = 0; i < 1800; i++) { const x = r() * S, y = r() * S; inkLine(g, [[x, y], [x + 4, y - 4]], 1.4, '#7a5a34', 0.5); }
  grain(g, S, S, r, 7000, 0.1, 2);
  return texFrom(c);
}
function texPlaster() { // lime-washed plaster: pale, stained, chipped to the mud underneath
  const S = 1024, c = canvas(S), g = c.getContext('2d'), r = rng(67);
  g.fillStyle = '#d8cbb0'; g.fillRect(0, 0, S, S);
  blotches(g, S, S, r, 'rgba(170,150,120,A)', 30, 60, 220, 0.35);
  blotches(g, S, S, r, 'rgba(240,232,214,A)', 26, 60, 200, 0.4);
  // drip stains from the top
  for (let i = 0; i < 20; i++) { const x = r() * S, L = 80 + r() * 300; const gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, 'rgba(120,100,70,0.28)'); gr.addColorStop(1, 'rgba(120,100,70,0)'); g.fillStyle = gr; g.fillRect(x, 0, 6 + r() * 14, L); }
  for (let i = 0; i < 14; i++) { // chips showing mud
    const x = r() * S, y = r() * S; g.fillStyle = '#a87a50'; g.strokeStyle = INK; g.lineWidth = 2.5;
    g.beginPath(); const k = 7; for (let j = 0; j < k; j++) { const a = j / k * 6.28, rr = 10 + r() * 22; j ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7); }
    g.closePath(); g.fill(); g.stroke();
  }
  for (let i = 0; i < 9; i++) crack(g, r, r() * S, r() * S, r() * 6.28, 120 + r() * 140, 2.4);
  grain(g, S, S, r, 26000, 0.1, 2.2);
  return texFrom(c);
}
function texField() { // ploughed field / crop rows with ink furrows and tufts
  const S = 1024, c = canvas(S), g = c.getContext('2d'), r = rng(79);
  g.fillStyle = '#5e7a3a'; g.fillRect(0, 0, S, S);
  blotches(g, S, S, r, 'rgba(120,140,60,A)', 30, 80, 240, 0.4);
  blotches(g, S, S, r, 'rgba(60,80,30,A)', 30, 80, 240, 0.4);
  const rows = 16, rh = S / rows;
  for (let j = 0; j < rows; j++) {
    const y = j * rh, ph = r() * 6;
    const pts = []; for (let x = 0; x <= S; x += 16) pts.push([x, y + Math.sin(x * 0.012 + ph) * 3]);
    g.save(); g.strokeStyle = 'rgba(60,44,28,0.55)'; g.lineWidth = rh * 0.32; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore();
    inkLine(g, pts, 3, INK, 0.7);
    for (let k = 0; k < 40; k++) { // tufts
      const x = r() * S, yy = y + rh * (0.35 + r() * 0.4);
      g.strokeStyle = r() < 0.5 ? '#8eae52' : '#4a6428'; g.lineWidth = 2.5; g.beginPath();
      for (let b = -1; b <= 1; b++) { g.moveTo(x, yy); g.lineTo(x + b * 5 + (r() - 0.5) * 3, yy - 9 - r() * 6); } g.stroke();
    }
  }
  grain(g, S, S, r, 26000, 0.1, 2.2);
  return texFrom(c);
}

export const TEX = {
  dirt: texDirt(), mud: texMud(), brick: texBrick(), wood: texWood(), weave: texWeave(), plaster: texPlaster(), field: texField(),
};

// ---------------------------------------------------------------------------------------------------------------
// geometry helpers

// A shell patch over a sphere: phi measured from +z toward +x, theta from +y down. th0/th1 may depend on phi,
// rad may depend on (phi, theta). UV: u along phi, v = 1 at th0 and 0 at th1 (so canvas top = th0 edge).
function shellGeom({ phi0, phi1, th0, th1, rad, su = 48, sv = 24 }) {
  const pos = [], uv = [], idx = [];
  const T0 = typeof th0 === 'function' ? th0 : () => th0, T1 = typeof th1 === 'function' ? th1 : () => th1;
  for (let i = 0; i <= su; i++) {
    const phi = lerp(phi0, phi1, i / su);
    for (let j = 0; j <= sv; j++) {
      const th = lerp(T0(phi), T1(phi), j / sv), r = rad(phi, th);
      pos.push(r * Math.sin(th) * Math.sin(phi), r * Math.cos(th), r * Math.sin(th) * Math.cos(phi));
      uv.push(i / su, 1 - j / sv);
    }
  }
  for (let i = 0; i < su; i++) for (let j = 0; j < sv; j++) {
    const a = i * (sv + 1) + j, b = a + sv + 1, c = a + 1, d = b + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

// bean / lathe profile sampled roughly evenly along its length; front of the lathe (+z) sits at u = 0.5
function beanGeom(h, rBot, rTop, { y0 = 0, pow = 0.75, n = 28, seg = 40, flare = 0 } = {}) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + Math.PI * i / n;
    const y = h / 2 + h / 2 * Math.sin(a), k = y / h;
    let r = lerp(rBot, rTop, k) * Math.pow(Math.max(0, Math.cos(a)), pow);
    r += flare * Math.pow(1 - k, 6);
    pts.push(new THREE.Vector2(Math.max(r, i === 0 || i === n ? 0 : 0.001), y0 + y));
  }
  return new THREE.LatheGeometry(pts, seg, Math.PI, Math.PI * 2);
}
function latheGeom(prof, seg = 40, phiStart = Math.PI, phiLen = Math.PI * 2) {
  return new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg, phiStart, phiLen);
}

const _stick = new Map();
function stickGeom(len, rad) { // a limb segment hanging from its pivot down -y, with round ends
  const key = len.toFixed(3) + '_' + rad.toFixed(3);
  if (!_stick.has(key)) { const g = new THREE.CapsuleGeometry(rad, len, 4, 8); g.translate(0, -len / 2, 0); _stick.set(key, g); }
  return _stick.get(key);
}

// ---------------------------------------------------------------------------------------------------------------
// glow sprite and beam
let _glowTex;
function glowTex() {
  if (_glowTex) return _glowTex;
  const S = 128, c = canvas(S), g = c.getContext('2d');
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.65)');
  gr.addColorStop(0.45, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  _glowTex = new THREE.CanvasTexture(c); _glowTex.colorSpace = THREE.SRGBColorSpace;
  return _glowTex;
}
export function makeGlow(color = '#ffb050', size = 1, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(color), opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.set(size, size, 1); s.layers.set(GLOW_LAYER); s.renderOrder = 10;
  s.userData.baseOpacity = opacity;
  return s;
}

// soft volumetric cone. Geometry is centred like THREE.CylinderGeometry (top at +height/2).
export function makeBeam(color = '#bcd0ff', radiusTop = 0.3, radiusBottom = 1.5, height = 6, opacity = 0.35) {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 48, 12, true);
  const mat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, opacity: { value: opacity }, h: { value: height } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; uniform float h;
      void main(){ vY = position.y / h + 0.5; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 color; uniform float opacity; varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ float f = abs(dot(normalize(vN), normalize(vV))); f = pow(f, 1.6);
        float v = smoothstep(0., 0.35, vY) * smoothstep(1., 0.8, vY) * (0.55 + 0.45 * vY);
        gl_FragColor = vec4(color * f * v * opacity, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(geo, mat); m.layers.set(GLOW_LAYER); m.renderOrder = 9;
  m.userData.setOpacity = k => { mat.uniforms.opacity.value = k; };
  return m;
}

// ---------------------------------------------------------------------------------------------------------------
// faces: features painted on a transparent canvas mapped to a sphere segment just in front of the head
const FACE_SPAN = THREE.MathUtils.degToRad(140); // phi -70..70 deg, theta 20..160 deg; square canvas = isotropic at the equator
const FACE_TH0 = THREE.MathUtils.degToRad(20);
const FS = 1024;
const deg = THREE.MathUtils.degToRad;
// canvas px for a direction on the head (phi deg from front, + = viewer's right; theta deg from top)
const fx = phiDeg => FS / 2 + phiDeg / 140 * FS;
const fy = thDeg => (thDeg - 20) / 140 * FS;
const EYE = { phi: 19, th: 84 }; // dot eyes
const MOUTH_TH = 104;

function paintFace(g, kind, expr, glowOnly = false) {
  g.clearRect(0, 0, FS, FS);
  const L = 19; // main ink line width (the reference's face lines are bold)
  g.lineCap = 'round'; g.lineJoin = 'round';
  const ex = [fx(-EYE.phi), fx(EYE.phi)], ey = fy(EYE.th), my = fy(MOUTH_TH);
  const churail = kind === 'churail';
  const stroke = (col = INK, w = L) => { g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  const fill = col => { g.fillStyle = col; g.fill(); };
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.29); fill(INK); };
  const brow = (x, y, tilt, len = 62, w = 12) => { // tilt > 0: inner end lower (angry); < 0: inner end higher (worried)
    for (const s of [-1, 1]) {
      const cx = x[s < 0 ? 0 : 1]; const inner = -s; // inner end points toward the nose
      g.beginPath(); g.moveTo(cx - inner * len / 2, y - tilt * 16); g.quadraticCurveTo(cx, y - 14 - Math.abs(tilt) * 2, cx + inner * len / 2, y + tilt * 16); stroke(INK, w);
    }
  };
  const underEyes = (a = 0.75) => {
    for (const x of ex) { const gr = g.createRadialGradient(x, ey + 30, 4, x, ey + 30, 72); gr.addColorStop(0, `rgba(40,24,50,${a})`); gr.addColorStop(1, 'rgba(40,24,50,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, ey + 26, 72, 58, 0, 0, 6.29); g.fill(); }
  };
  const sweat = (x, y, s = 1) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.moveTo(0, -44); g.bezierCurveTo(14, -16, 26, 2, 26, 16); g.arc(0, 16, 26, 0, Math.PI); g.bezierCurveTo(-26, 2, -14, -16, 0, -44);
    g.fillStyle = '#9ed8ff'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(-8, 14, 6, 10, 0.3, 0, 6.29); g.fillStyle = '#ffffff'; g.fill();
    g.restore();
  };
  const wideEyes = (r, pupil, look = 0) => {
    for (const x of ex) { g.beginPath(); g.ellipse(x, ey, r, r * 1.12, 0, 0, 6.29); fill('#ffffff'); stroke(INK, 10); dot(x + look, ey + 4, pupil); }
  };
  if (glowOnly) { // emissive map: only the churail's red eyes
    if (expr === 'grin') for (const x of ex) {
      const gr = g.createRadialGradient(x, ey, 0, x, ey, 40); gr.addColorStop(0, '#ffe0c0'); gr.addColorStop(0.35, '#ff3a1a'); gr.addColorStop(1, '#600000');
      g.beginPath(); g.ellipse(x, ey, 34, 30, 0, 0, 6.29); g.fillStyle = gr; g.fill();
    }
    return;
  }
  if (churail) underEyes(expr === 'grin' ? 0.85 : 0.45);

  // moustaches (painted) and elder's white moustache
  const moustache = (col, rim) => {
    g.beginPath(); g.moveTo(fx(0), my - 30);
    g.bezierCurveTo(fx(-10), my - 50, fx(-22), my - 30, fx(-26), my - 6);
    g.bezierCurveTo(fx(-18), my - 18, fx(-8), my - 16, fx(0), my - 14);
    g.bezierCurveTo(fx(8), my - 16, fx(18), my - 18, fx(26), my - 6);
    g.bezierCurveTo(fx(22), my - 30, fx(10), my - 50, fx(0), my - 30);
    g.fillStyle = col; g.fill(); g.lineWidth = 8; g.strokeStyle = rim; g.stroke();
  };

  switch (expr) {
    case 'happy': {
      for (const x of ex) { g.beginPath(); g.arc(x, ey + 18, 32, Math.PI * 1.12, Math.PI * 1.88); stroke(INK, L); }
      g.beginPath(); g.arc(fx(0), my - 50, 70, Math.PI * 0.2, Math.PI * 0.8); stroke(INK, L);
      break;
    }
    case 'stern': {
      for (const x of ex) dot(x, ey + 6, 22);
      brow(ex, ey - 58, 1, 78, 15);
      g.beginPath(); g.moveTo(fx(-9), my + 6); g.quadraticCurveTo(fx(0), my - 10, fx(9), my + 6); stroke(INK, L);
      break;
    }
    case 'scared': {
      wideEyes(38, 15);
      brow(ex, ey - 78, -0.9, 60, 11);
      g.beginPath(); g.moveTo(fx(-8), my); for (let i = 1; i <= 4; i++) g.lineTo(fx(-8 + i * 4), my + (i % 2 ? -10 : 0)); stroke(INK, 10);
      sweat(fx(36), fy(62));
      break;
    }
    case 'terrified': {
      wideEyes(46, 11);
      brow(ex, ey - 92, -1.2, 64, 11);
      g.beginPath(); g.ellipse(fx(0), my + 12, 30, 40, 0, 0, 6.29); fill('#3a1420'); stroke(INK, 10);
      g.beginPath(); g.ellipse(fx(0), my + 34, 18, 12, 0, 0, 6.29); fill('#c8505a');
      sweat(fx(38), fy(60), 1.15); sweat(fx(-42), fy(70), 0.75);
      break;
    }
    case 'worried': {
      for (const x of ex) dot(x, ey + 4, 21);
      brow(ex, ey - 62, -0.9, 62, 12);
      g.beginPath(); g.moveTo(fx(-10), my + 8); g.quadraticCurveTo(fx(-5), my - 8, fx(0), my + 2); g.quadraticCurveTo(fx(5), my + 10, fx(10), my - 2); stroke(INK, 11);
      break;
    }
    case 'grin': { // the churail's evil grin: red eyes, too-wide teeth rectangle
      for (const x of ex) { g.beginPath(); g.ellipse(x, ey, 34, 30, 0, 0, 6.29); fill('#ff3420'); stroke(INK, 9); g.beginPath(); g.ellipse(x, ey, 8, 16, 0, 0, 6.29); fill('#3a0000'); }
      brow(ex, ey - 56, 1.2, 70, 13);
      const x0 = fx(-40), x1 = fx(40), top = my - 34, bot = my + 30, lift = 56;
      const path = () => { g.beginPath(); g.moveTo(x0, top - lift); g.quadraticCurveTo(fx(0), top + lift * 0.55, x1, top - lift); g.lineTo(x1 - 8, top - lift + 26); g.quadraticCurveTo(fx(0), bot + lift * 0.9, x0 + 8, top - lift + 26); g.closePath(); };
      path(); fill('#f1ead2');
      g.save(); path(); g.clip();
      g.strokeStyle = INK; g.lineWidth = 6;
      for (let i = 1; i < 12; i++) { const x = lerp(x0, x1, i / 12); g.beginPath(); g.moveTo(x, top - 80); g.lineTo(x, bot + 80); g.stroke(); }
      g.beginPath(); g.moveTo(x0, top - lift + 12); g.quadraticCurveTo(fx(0), (top + bot) / 2 + lift * 0.7, x1, top - lift + 12); g.stroke();
      g.restore();
      path(); stroke(INK, 11);
      break;
    }
    case 'blank': {
      for (const x of ex) dot(x, ey + 4, 19);
      if (!churail) { g.beginPath(); g.moveTo(fx(-5), my); g.lineTo(fx(5), my); stroke(INK, 10); }
      else { g.beginPath(); g.moveTo(fx(-4), my + 4); g.lineTo(fx(4), my + 4); stroke(INK, 7); }
      break;
    }
    default: { // neutral
      for (const x of ex) dot(x, ey + 4, 21);
      g.beginPath(); g.moveTo(fx(-8), my); g.quadraticCurveTo(fx(0), my + 12, fx(8), my); stroke(INK, L);
    }
  }
  if (kind === 'villagerB') moustache('#1c1620', INK);
  if (kind === 'elder' && expr !== 'grin') moustache('#f4f1ea', '#8b877e');
  // soft blush for the living
  if (!churail && (expr === 'happy' || expr === 'neutral')) for (const s of [-1, 1]) { const x = fx(s * 30), y = fy(98); const gr = g.createRadialGradient(x, y, 0, x, y, 40); gr.addColorStop(0, 'rgba(240,120,110,0.28)'); gr.addColorStop(1, 'rgba(240,120,110,0)'); g.fillStyle = gr; g.fillRect(x - 40, y - 40, 80, 80); }
}

function faceGeom(R) {
  return new THREE.SphereGeometry(R, 48, 48, Math.PI / 2 - FACE_SPAN / 2, FACE_SPAN, FACE_TH0, FACE_SPAN);
}
// direction on the head (phi deg from front, + toward +x), theta deg
function headPoint(R, phiDeg, thDeg, out = new THREE.Vector3()) {
  const p = deg(phiDeg), t = deg(thDeg);
  return out.set(R * Math.sin(t) * Math.sin(p), R * Math.cos(t), R * Math.sin(t) * Math.cos(p));
}

// ---------------------------------------------------------------------------------------------------------------
// painted textures for hair, clothes and headwear
function hairTex(col, seed, { strands = 26, edge = true, part = null } = {}) {
  const W = 512, H = 256, c = canvas(W, H), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = col; g.fillRect(0, 0, W, H);
  const hi = shadeHex(col, 0.16), lo = shadeHex(col, -0.08);
  for (let i = 0; i < strands; i++) {
    const x = r() * W, bend = (r() - 0.5) * 40;
    g.strokeStyle = r() < 0.5 ? hi : lo; g.lineWidth = 3 + r() * 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + bend, H * 0.5, x + bend * 1.4, H * (0.7 + r() * 0.3)); g.stroke();
  }
  // a soft sheen band, then drawn ink strands, as the reference's hair has
  g.save(); g.globalAlpha = 0.22; g.fillStyle = shadeHex(col, 0.45); g.fillRect(0, H * 0.22, W, H * 0.1); g.globalAlpha = 0.12; g.fillRect(0, H * 0.19, W, H * 0.16); g.restore();
  for (let i = 0; i < strands * 0.9; i++) { const x = r() * W; inkLine(g, [[x, H * (0.05 + r() * 0.2)], [x + (r() - 0.5) * 34, H * (0.6 + r() * 0.35)]], 5, INK, 0.85); }
  if (part != null) inkLine(g, [[part * W, 0], [part * W + 6, H * 0.45]], 6, INK, 0.8);
  if (edge) { g.fillStyle = INK; g.fillRect(0, H - 12, W, 12); }
  grain(g, W, H, r, 2500, 0.08, 2);
  return texFrom(c, false);
}

// kameez body: flat colour, a placket with buttons down the front, neckline, side shading and grain
function kameezTex(col, seed, { placket = true, buttons = 3, trim = null, dress = false, emb = null } = {}) {
  const W = 512, H = 512, c = canvas(W, H), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = col; g.fillRect(0, 0, W, H);
  blotches(g, W, H, r, 'rgba(0,0,0,A)', 10, 40, 120, 0.05);
  // fabric folds: soft vertical strokes
  for (let i = 0; i < 18; i++) { const x = r() * W; g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,30,0.10)'; g.lineWidth = 6 + r() * 10; g.beginPath(); g.moveTo(x, H * (0.3 + r() * 0.4)); g.lineTo(x + (r() - 0.5) * 30, H); g.stroke(); }
  const cx = W / 2, sx = 0.43; // circumference is ~2.3x the height: draw round things squashed in x
  if (placket) {
    g.fillStyle = shadeHex(col, -0.08); g.fillRect(cx - 9, 22, 18, H * 0.42);
    inkLine(g, [[cx - 9, 22], [cx - 9, 22 + H * 0.42]], 3, INK, 0.75); inkLine(g, [[cx + 9, 22], [cx + 9, 22 + H * 0.42]], 3, INK, 0.75);
    for (let i = 0; i < buttons; i++) { g.save(); g.translate(cx, 60 + i * 52); g.scale(sx, 1); g.beginPath(); g.arc(0, 0, 13, 0, 6.29); g.fillStyle = '#f4efe0'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.restore(); }
  }
  // collar (band collar) / neckline
  g.save(); g.translate(cx, 6); g.scale(sx, 1); g.beginPath(); g.ellipse(0, 0, 120, 30, 0, 0, Math.PI); g.lineWidth = 7; g.strokeStyle = INK; g.globalAlpha = 0.85; g.stroke(); g.restore();
  if (emb) { // embroidered neck yoke
    for (let i = 0; i < 9; i++) { g.save(); g.translate(cx + (i - 4) * 13, 50 + Math.abs(i - 4) * -2); g.scale(sx * 1.6, 1); g.beginPath(); g.arc(0, 0, 6, 0, 6.29); g.fillStyle = emb; g.fill(); g.restore(); }
  }
  if (trim) { g.fillStyle = trim; g.fillRect(0, H - 26, W, 14); inkLine(g, [[0, H - 26], [W, H - 26]], 3, INK, 0.6); }
  if (dress) { // churail: grime, stains and torn-hem marks
    blotches(g, W, H, r, 'rgba(110,100,80,A)', 26, 10, 50, 0.22);
    for (let i = 0; i < 30; i++) { const x = r() * W; inkLine(g, [[x, H * (0.55 + r() * 0.2)], [x + (r() - 0.5) * 20, H]], 2 + r() * 2, INK, 0.35); }
    const gr = g.createLinearGradient(0, H * 0.75, 0, H); gr.addColorStop(0, 'rgba(70,60,50,0)'); gr.addColorStop(1, 'rgba(70,60,50,0.45)'); g.fillStyle = gr; g.fillRect(0, H * 0.75, W, H * 0.25);
  }
  grain(g, W, H, r, 7000, 0.08, 2);
  return texFrom(c, false);
}

function vestTex(col, seed) { // waistcoat: brown with ink edge lines at the front opening and hem, buttons, pocket welt
  const W = 512, H = 256, c = canvas(W, H), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = col; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { const y = r() * H; inkLine(g, [[0, y], [W, y + (r() - 0.5) * 10]], 1.5, shadeHex(col, -0.08), 0.5); }
  g.fillStyle = INK; g.fillRect(0, 0, 9, H); g.fillRect(W - 9, 0, 9, H); g.fillRect(0, H - 9, W, 9); g.fillRect(0, 0, W, 7);
  for (let i = 0; i < 3; i++) for (const x of [26, W - 26]) { g.save(); g.translate(x, 50 + i * 60); g.scale(0.45, 1); g.beginPath(); g.arc(0, 0, 12, 0, 6.29); g.fillStyle = '#d9b25a'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.restore(); }
  for (const x of [W * 0.22, W * 0.78]) inkLine(g, [[x - 26, H * 0.62], [x + 26, H * 0.6]], 5, INK, 0.8);
  grain(g, W, H, r, 3000, 0.08, 2);
  return texFrom(c, false);
}
function pagriTex(seed) { // white turban cloth: diagonal wrap folds drawn as soft grey and ink lines
  const W = 512, H = 256, c = canvas(W, H), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, W, H);
  for (let i = -8; i < 20; i++) {
    const x = i * 40 + r() * 10;
    g.strokeStyle = 'rgba(150,150,170,0.35)'; g.lineWidth = 12; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + 50, H * 0.5, x + 120, 0); g.stroke();
    inkLine(g, [[x + 6, H], [x + 30, H * 0.65], [x + 64, H * 0.3], [x + 126, 0]], 3.5, INK, 0.5);
  }
  g.fillStyle = INK; g.fillRect(0, H - 10, W, 10);
  grain(g, W, H, r, 3000, 0.06, 2);
  return texFrom(c, false);
}
function topiTex(seed) { // embroidered prayer cap: cream with maroon/gold zigzag bands
  const W = 512, H = 128, c = canvas(W, H), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#f1ead6'; g.fillRect(0, 0, W, H);
  for (const [y, col] of [[30, '#8e2a2a'], [64, '#c99a2e'], [98, '#2a5a8e']]) {
    const pts = []; for (let x = 0; x <= W; x += 16) pts.push([x, y + ((x / 16) % 2 ? -10 : 10)]); inkLine(g, pts, 7, col, 0.95);
  }
  for (let x = 8; x < W; x += 32) { g.beginPath(); g.arc(x, 47, 4, 0, 6.29); g.fillStyle = '#8e2a2a'; g.fill(); g.beginPath(); g.arc(x + 16, 81, 4, 0, 6.29); g.fillStyle = '#c99a2e'; g.fill(); }
  g.fillStyle = INK; g.fillRect(0, H - 8, W, 8); g.fillRect(0, 0, W, 5);
  grain(g, W, H, r, 1500, 0.07, 2);
  return texFrom(c, false);
}
function beardTex(seed) {
  const W = 512, H = 256, c = canvas(W, H), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#f2efe8'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H * 0.6; g.strokeStyle = r() < 0.6 ? 'rgba(150,150,165,0.55)' : 'rgba(255,255,255,0.9)'; g.lineWidth = 3 + r() * 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 20, y + 40, x + (r() - 0.5) * 16, y + 60 + r() * 60); g.stroke(); }
  g.fillStyle = INK; g.fillRect(0, 0, W, 9); g.fillRect(0, 0, 8, H); g.fillRect(W - 8, 0, 8, H);
  grain(g, W, H, r, 2000, 0.05, 2);
  return texFrom(c, false);
}
function skinTex(col, seed, dirty = false) {
  const W = 256, H = 128, c = canvas(W, H), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = col; g.fillRect(0, 0, W, H);
  if (dirty) blotches(g, W, H, r, 'rgba(90,80,70,A)', 16, 6, 24, 0.3);
  grain(g, W, H, r, 1500, dirty ? 0.1 : 0.05, 2);
  return texFrom(c, false);
}

// ---------------------------------------------------------------------------------------------------------------
// characters
const KINDS = {
  ali:       { skin: '#fbf6ee', body: '#2f66d0', hair: '#17141f', shoe: '#5a3a22', seed: 101, expr: 'neutral' },
  elder:     { skin: '#f6dcbc', body: '#efece3', vest: '#7a4a2a', hair: '#e9e6df', shoe: '#a0702e', seed: 202, expr: 'stern' },
  churail:   { skin: '#d3d7d9', body: '#e7e1d1', hair: '#0e0c14', seed: 303, expr: 'blank' },
  villagerA: { skin: '#f0cfa2', body: '#e9b630', hair: '#201a1c', shoe: '#4a3020', seed: 404, expr: 'worried' },
  villagerB: { skin: '#f7e5c6', body: '#7a46b0', hair: '#1e1a22', shoe: '#3a2a22', seed: 505, expr: 'worried' },
};

// heights (metres, world): head centre 2.2, head radius 0.56 (egg, y x1.06) => head ~43% of total height
const HR = 0.56, HEGG = 1.06, HIP_Y = 0.84, TORSO_Y = 0.8, NECK = 0.95 /* torso local */, HEAD_UP = 2.2 - TORSO_Y - NECK;
const SHOULDER = { x: 0.33, y: 0.72 }; // torso local
const UPPER = 0.36, FORE = 0.34, THIGH = 0.38, SHIN = 0.36, LIMB_R = 0.02;

export function makeChar(kind) {
  const K = KINDS[kind] || KINDS.ali;
  const churail = kind === 'churail';
  const R = rng(K.seed);
  const ink = new THREE.MeshBasicMaterial({ color: new THREE.Color(INK) }); // stick limbs and ball hands: flat pure ink
  const group = new THREE.Group(); group.name = 'char_' + kind;
  const root = new THREE.Group(); group.add(root);          // bob / overall
  const torso = new THREE.Group(); torso.position.y = TORSO_Y; root.add(torso);
  const skinMat = toonMat(K.skin, churail ? { map: skinTex(K.skin, K.seed + 1, true) } : {});

  // ---- body (bean)
  if (churail) {
    // long dress to the ankles, slightly flared, ragged hem
    const dressH = 1.6, y0 = 0.3 - TORSO_Y;
    const geo = beanGeom(dressH, 0.44, 0.34, { y0, pow: 0.55, flare: 0.08, n: 32, seg: 48 });
    const p = geo.attributes.position, rr = rng(9);
    const hemJag = []; for (let i = 0; i < 64; i++) hemJag.push(rr());
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < y0 + 0.25) {
        const a = Math.atan2(p.getX(i), p.getZ(i)); const k = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 24) % 24;
        const w = 1 - (y - y0) / 0.25;
        p.setY(i, y + w * hemJag[k] * 0.12);
        // keep the bottom open-ish: pull the closing vertices outward so the hem reads as a skirt edge
        if (y < y0 + 0.02) { const s = 0.42 / Math.max(0.001, Math.hypot(p.getX(i), p.getZ(i))); p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); }
      }
    }
    geo.computeVertexNormals();
    const body = new THREE.Mesh(geo, toonMat(K.body, { map: kameezTex(K.body, K.seed, { placket: false, dress: true }), side: THREE.DoubleSide }));
    torso.add(body);
    // dupatta: an off-white shawl over the shoulders with two tails in front
    const dup = new THREE.Mesh(latheGeom([[0.36, 0.6], [0.4, 0.68], [0.37, 0.82], [0.27, 0.95], [0.18, 1.0]], 40), toonMat('#efe9da', { map: kameezTex('#efe9da', 77, { placket: false, dress: true }), side: THREE.DoubleSide }));
    torso.add(dup);
    for (const s of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.03), toonMat('#ece5d4'));
      tail.position.set(s * 0.2, 0.35, 0.31); tail.rotation.set(-0.12, 0, s * 0.06); torso.add(tail);
    }
  } else {
    const geo = beanGeom(1.08, 0.43, 0.3, { y0: -0.05 });
    const tex = kameezTex(K.body, K.seed, {
      buttons: kind === 'elder' ? 0 : 3, placket: kind !== 'elder',
      trim: kind === 'villagerA' ? '#b07a18' : kind === 'villagerB' ? '#4e2a78' : null,
      emb: kind === 'villagerB' ? '#e2c05a' : null,
    });
    torso.add(new THREE.Mesh(geo, toonMat(K.body, { map: tex })));
    if (kind === 'elder') { // brown waistcoat over the white kameez, open at the front
      const prof = []; for (let i = 0; i <= 14; i++) { const k = i / 14, y = lerp(0.3, 0.98, k); const a = -Math.PI / 2 + Math.PI * (y + 0.05) / 1.08; prof.push([lerp(0.43, 0.3, (y + 0.05) / 1.08) * Math.pow(Math.max(0, Math.cos(a)), 0.75) * 1.05 + 0.012, y - 0.05]); }
      const gap = 0.42;
      const vest = new THREE.Mesh(latheGeom(prof, 40, gap, Math.PI * 2 - 2 * gap), toonMat(K.vest, { map: vestTex(K.vest, 9), side: THREE.DoubleSide }));
      torso.add(vest);
    }
  }

  // ---- head (pivot at the neck; rotate head.rotation.y for turns)
  const head = new THREE.Group(); head.name = 'head'; head.position.y = NECK; torso.add(head);
  const skull = new THREE.Group(); skull.position.y = HEAD_UP; skull.scale.y = HEGG; head.add(skull);
  skull.add(new THREE.Mesh(new THREE.SphereGeometry(HR, 48, 32), skinMat));
  // face decal
  const faceCanvas = canvas(FS), fg = faceCanvas.getContext('2d');
  const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8;
  const glowCanvas = canvas(256), gg = glowCanvas.getContext('2d');
  const glowMapTex = new THREE.CanvasTexture(glowCanvas); glowMapTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = toonMat('#ffffff', { map: faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    emissive: '#000000', emissiveMap: glowMapTex, emissiveIntensity: 0 });
  const face = new THREE.Mesh(faceGeom(HR * 1.004), faceMat); face.renderOrder = 2; skull.add(face);
  // red eye glows (churail)
  const eyeGlows = [];
  if (churail) for (const s of [-1, 1]) {
    const gl = makeGlow('#ff2a10', 0.55, 0.0); headPoint(HR * 1.05, s * EYE.phi, EYE.th, gl.position); skull.add(gl); eyeGlows.push(gl);
  }

  // ---- hair and headwear
  const hairMat = toonMat(K.hair, { map: hairTex(K.hair, K.seed + 7, { part: kind === 'ali' ? 0.42 : churail ? 0.5 : null }), side: THREE.DoubleSide });
  const capR = (phi, th) => HR * 1.05;
  if (kind === 'ali') {
    // side-parted cap with a fringe swept across the forehead
    skull.add(new THREE.Mesh(shellGeom({ phi0: -Math.PI, phi1: Math.PI, th0: 0, th1: phi => { const f = Math.cos(phi); return lerp(deg(108), deg(54), sstep(-0.2, 1, f)) + (phi > 0 ? deg(6) * f : -deg(4) * f); }, rad: capR }), hairMat));
  } else if (kind === 'villagerA' || kind === 'villagerB') {
    skull.add(new THREE.Mesh(shellGeom({ phi0: -Math.PI, phi1: Math.PI, th0: 0, th1: phi => lerp(deg(100), deg(kind === 'villagerB' ? 50 : 56), sstep(-0.2, 1, Math.cos(phi))), rad: capR }), hairMat));
  } else if (kind === 'elder') {
    // white side hair under the pagri
    skull.add(new THREE.Mesh(shellGeom({ phi0: -Math.PI, phi1: Math.PI, th0: deg(40), th1: phi => lerp(deg(100), deg(62), sstep(0, 1, Math.cos(phi))), rad: capR }), hairMat));
  } else if (churail) {
    // centre-parted cap; hair frames the face and falls low at the sides
    skull.add(new THREE.Mesh(shellGeom({ phi0: -Math.PI, phi1: Math.PI, th0: 0, th1: phi => { const a = Math.abs(phi); return a < deg(62) ? lerp(deg(42), deg(150), sstep(deg(8), deg(62), a)) : deg(160); }, rad: (phi, th) => HR * (1.05 + 0.06 * sstep(deg(70), deg(160), th)) }), hairMat));
  }

  if (kind === 'elder') { // white pagri (turban): wrapped lathe, tilted back so the front rises over the brow, with a small fan (turra)
    const prof = [[HR * 1.02, 0.17], [HR * 1.1, 0.26], [HR * 1.13, 0.38], [HR * 1.07, 0.5], [HR * 0.92, 0.6], [HR * 0.66, 0.68], [HR * 0.3, 0.72], [0.001, 0.73]];
    const pag = new THREE.Mesh(latheGeom(prof, 48), toonMat('#f3f1ea', { map: pagriTex(31), side: THREE.DoubleSide }));
    pag.rotation.x = -0.2; pag.scale.y = 1 / HEGG; skull.add(pag);
    const band = new THREE.Mesh(new THREE.TorusGeometry(HR * 1.08, 0.055, 10, 48), toonMat('#e6e2d8'));
    band.rotation.x = Math.PI / 2 - 0.2; band.position.y = 0.25 / HEGG; band.position.z = -0.03; skull.add(band);
    const fan = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 12, 1, true), toonMat('#f3f1ea', { side: THREE.DoubleSide }));
    fan.position.set(0.18, 0.75 / HEGG, -0.12); fan.rotation.set(0.3, 0, -0.5); fan.scale.set(1, 1, 0.35); fan.visible = false; skull.add(fan);
    // beard: full, rounded, coming up the sides to the turban
    const beard = new THREE.Mesh(shellGeom({
      phi0: -deg(100), phi1: deg(100), su: 48, sv: 20,
      th0: phi => lerp(deg(112), deg(80), sstep(deg(25), deg(80), Math.abs(phi))),
      th1: phi => lerp(deg(178), deg(140), sstep(deg(30), deg(100), Math.abs(phi))),
      rad: (phi, th) => HR * (1.03 + 0.42 * sstep(deg(115), deg(178), th) * Math.pow(Math.cos(phi * 0.9), 2)),
    }), toonMat('#f2efe8', { map: beardTex(5), side: THREE.DoubleSide }));
    skull.add(beard);
  }
  if (kind === 'villagerA') { // topi (prayer cap)
    const topi = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.37, 0.2, 40, 1, false), [toonMat('#f1ead6', { map: topiTex(3) }), toonMat('#efe7d2'), toonMat('#efe7d2')]);
    topi.position.y = 0.47 / HEGG; topi.scale.y = 1 / HEGG; topi.rotation.x = -0.12; skull.add(topi);
  }

  // churail long hair: back-of-head curtain to the shoulders (turns with the head), plus a body curtain to the waist (stays)
  if (churail) {
    const backHead = new THREE.Mesh(shellGeom({
      phi0: deg(70), phi1: deg(290), su: 40, sv: 18, th0: deg(60), th1: deg(178),
      rad: (phi, th) => HR * (1.06 + 0.12 * sstep(deg(90), deg(178), th)),
    }), hairMat);
    skull.add(backHead);
    // hanging sheet behind the head, from the nape down past the shoulders: a half tube widening downward
    const mkCurtain = (top, bot, r0, r1, a0, a1, z0) => {
      const prof = [];
      for (let i = 0; i <= 12; i++) { const k = i / 12; prof.push([lerp(r0, r1, Math.pow(k, 0.7)) + Math.sin(k * 9) * 0.008, lerp(top, bot, k)]); }
      prof.reverse();
      const g = latheGeom(prof, 36, a0, a1 - a0);
      const p = g.attributes.position, rr = rng(1234 + Math.round(top * 100));
      const jag = []; for (let i = 0; i < 40; i++) jag.push(rr());
      for (let i = 0; i < p.count; i++) { // ragged ends of the hair
        const y = p.getY(i); if (y < bot + 0.12) { const a = Math.atan2(p.getX(i), p.getZ(i)); const k = Math.floor((a + Math.PI) / (2 * Math.PI) * 30) % 30; p.setY(i, y + (1 - (y - bot) / 0.12) * (jag[k] - 0.3) * 0.12); }
        p.setZ(i, p.getZ(i) + z0);
      }
      g.computeVertexNormals();
      return g;
    };
    // head-attached: from the head's equator to the neck (in skull space, y scaled by egg)
    // lathe phi is measured from +z toward +x, so phi = pi is the back (-z)
    const hc = new THREE.Mesh();
    hc.material = hairMat;
    hc.geometry = mkCurtain(0.0, -0.78 / HEGG, HR * 1.1, HR * 0.95, Math.PI * 0.5 + 0.2, Math.PI * 1.5 - 0.2, 0);
    skull.add(hc);
    // body-attached: from the shoulders to the waist, wrapping the back of the dress
    const bc = new THREE.Mesh(mkCurtain(0.95, 0.12, 0.43, 0.48, Math.PI * 0.5 + 0.15, Math.PI * 1.5 - 0.15, -0.02), hairMat);
    torso.add(bc);
    // two long front locks framing the face (turn with the head)
    for (const s of [-1, 1]) {
      const pts = [headPoint(HR * 1.06, s * 66, 70), headPoint(HR * 1.16, s * 72, 120), headPoint(HR * 1.12, s * 68, 165), new THREE.Vector3(s * HR * 0.62, -HR * 1.55, HR * 0.28), new THREE.Vector3(s * HR * 0.6, -HR * 2.05, HR * 0.3)];
      const curve = new THREE.CatmullRomCurve3(pts);
      const tg = new THREE.TubeGeometry(curve, 30, 0.075, 8, false);
      const lock = new THREE.Mesh(tg, hairMat); lock.scale.z = 1; skull.add(lock);
    }
  }

  // ---- arms: shoulder -> elbow -> hand (thin ink sticks, ball hands)
  const handMat = churail ? toonMat('#bfc3c6') : ink;
  const limbMat = ink;
  const mkArm = s => {
    const sh = new THREE.Group(); sh.position.set(s * SHOULDER.x, SHOULDER.y, 0); torso.add(sh);
    sh.add(new THREE.Mesh(stickGeom(UPPER, LIMB_R), limbMat));
    const el = new THREE.Group(); el.position.y = -UPPER; sh.add(el);
    el.add(new THREE.Mesh(stickGeom(FORE, LIMB_R), limbMat));
    const hand = new THREE.Group(); hand.position.y = -FORE; el.add(hand);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), handMat); hand.add(ball);
    if (churail) for (let f = -1; f <= 1; f++) { const n = new THREE.Mesh(stickGeom(0.1, 0.012), toonMat('#2c2630')); n.position.set(f * 0.03, -0.04, 0.02); n.rotation.x = 0.3; hand.add(n); } // long nails
    return { sh, el, hand };
  };
  const armL = mkArm(1), armR = mkArm(-1);
  // handR: follows the right fist but always stays upright in the character's frame (so a lantern hangs straight)
  const handR = new THREE.Group(); handR.name = 'handR'; armR.hand.add(handR);
  let finger = null;
  if (kind === 'elder') { finger = new THREE.Mesh(stickGeom(0.14, 0.022), ink); finger.position.y = 0.04; finger.rotation.x = Math.PI; finger.visible = false; armR.hand.add(finger); }

  // ---- legs: hip -> knee -> ankle -> foot
  const legMat = churail ? skinMat : ink;
  const legR_ = churail ? 0.03 : LIMB_R;
  const shoeMat = churail ? null : toonMat(K.shoe);
  const mkLeg = s => {
    const hip = new THREE.Group(); hip.position.set(s * 0.15, HIP_Y, 0); root.add(hip);
    hip.add(new THREE.Mesh(stickGeom(THIGH, legR_), legMat));
    const knee = new THREE.Group(); knee.position.y = -THIGH; hip.add(knee);
    knee.add(new THREE.Mesh(stickGeom(SHIN, legR_), legMat));
    const ankle = new THREE.Group(); ankle.position.y = -SHIN; knee.add(ankle);
    const foot = new THREE.Group(); ankle.add(foot);
    if (churail) {
      // BACKWARD bare foot: built as a normal foot (toes +z, big toe on the inner side) then turned 180 degrees,
      // so the heel points forward and the toes point back.
      const f = new THREE.Group(); foot.add(f);
      const sole = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), skinMat); sole.scale.set(0.085, 0.05, 0.16); sole.position.set(0, -0.045, 0.1); f.add(sole);
      const heel = new THREE.Mesh(new THREE.SphereGeometry(0.068, 20, 14), skinMat); heel.position.set(0, -0.04, -0.03); f.add(heel);
      const ankleBone = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), skinMat); ankleBone.position.set(0, 0.0, 0.0); f.add(ankleBone);
      const toes = [[0.045, 0.034, 0.268], [0.004, 0.026, 0.272], [-0.03, 0.024, 0.262], [-0.06, 0.022, 0.246], [-0.085, 0.019, 0.224]];
      const nailMat = toonMat('#6b6258');
      for (const [x, r, z] of toes) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), skinMat); toe.position.set(x * -s, -0.065, z); toe.scale.set(1, 0.85, 1.15); f.add(toe);
        const nail = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 10, 8), nailMat); nail.position.set(x * -s, -0.05, z + r * 0.75); nail.scale.set(1, 0.45, 0.7); f.add(nail);
      }
      // dirt on the sole edge
      f.rotation.y = Math.PI;
    } else {
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), shoeMat); shoe.scale.set(0.1, 0.075, 0.17); shoe.position.set(0, -0.02, 0.06); foot.add(shoe);
      const sole = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24), toonMat(shadeHex(K.shoe, -0.15))); sole.scale.set(0.1, 0.025, 0.17); sole.position.set(0, -0.075, 0.06); foot.add(sole);
      if (kind === 'elder') { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 10), shoeMat); tip.position.set(0, -0.0, 0.24); tip.rotation.x = 0.9; foot.add(tip); } // khussa curl
    }
    return { hip, knee, ankle, foot };
  };
  const legL = mkLeg(1), legR = mkLeg(-1);

  group.traverse(o => { if (o.isMesh && o.layers.mask === 1) o.castShadow = true; });

  // ---- expressions (cached textures per expression)
  const cache = new Map();
  let cur = null;
  function setExpr(name) {
    if (name === cur) return;
    cur = name;
    if (!cache.has(name)) {
      const fc = canvas(FS); paintFace(fc.getContext('2d'), kind, name);
      const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
      let gt = null;
      if (churail && name === 'grin') { const gc = canvas(FS); paintFace(gc.getContext('2d'), kind, name, true); gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace; }
      cache.set(name, { ft, gt });
    }
    const { ft, gt } = cache.get(name);
    faceMat.map = ft;
    faceMat.emissiveMap = gt || glowMapTex;
    faceMat.emissive.set(gt ? '#ffffff' : '#000000');
    faceMat.emissiveIntensity = gt ? 2.2 : 0;
    faceMat.needsUpdate = true;
    for (const gl of eyeGlows) gl.material.opacity = name === 'grin' ? 0.9 : 0;
  }
  setExpr(K.expr);

  // ---- pose
  const qTmp = new THREE.Quaternion();
  function pose(p = {}) {
    const w = p.walk || 0, walking = w !== 0;
    const sw = walking ? Math.sin(w) : 0, cw = walking ? Math.cos(w) : 0;
    const lant = clamp01(p.lantern || 0), up = clamp01(p.armsUp || 0), lean = p.lean || 0, look = clamp01(p.lookDown || 0);
    const wagOn = typeof p.wag === 'number' && kind === 'elder' || (typeof p.wag === 'number' && p.wagAll);
    const A = 0.5;
    // legs: + rot.x swings the foot backward
    const legPose = (L, ph) => {
      const s = walking ? Math.sin(w + ph) : 0, c = walking ? Math.cos(w + ph) : 0;
      L.hip.rotation.set(-A * s, 0, 0);
      const bend = walking ? 0.9 * Math.max(0, c) * 0.9 + 0.12 : 0;
      L.knee.rotation.x = bend;
      L.ankle.rotation.x = -(L.hip.rotation.x + bend); // keep the sole flat
    };
    legPose(legL, 0); legPose(legR, Math.PI);
    root.position.y = walking ? -0.035 * Math.abs(cw) + 0.01 : 0;
    root.rotation.z = walking ? 0.025 * sw : 0;
    torso.rotation.set(lean, walking ? 0.06 * sw : 0, 0);

    // arms: rest pose hangs slightly out; walk swing opposite to the legs
    const swing = walking ? 0.45 * sw : 0;
    const armPose = (Aa, s, sw2) => {
      Aa.sh.rotation.set(sw2 * (1 - up), 0, s * lerp(0.2, 2.5, up));
      Aa.el.rotation.set(lerp(-0.12, -0.2, up) - (walking ? 0.25 : 0), 0, s * lerp(0, 0.9, up));
    };
    armPose(armL, 1, swing);
    armPose(armR, -1, -swing);
    // right arm holds the lantern: 0 = hanging low (slightly forward), 1 = raised forward, hand near shoulder height
    if (lant > 0 || p.lantern !== undefined) {
      const k = lant * (1 - up);
      armR.sh.rotation.x = lerp(-swing * 0.35 - 0.18, -1.55, k);
      armR.sh.rotation.z = lerp(-0.18, -0.05, k);
      armR.el.rotation.x = lerp(-0.05, -0.55, k);
      armR.el.rotation.z = 0;
    }
    if (finger) finger.visible = wagOn;
    if (wagOn) { // finger wag: forearm up, hand rocks side to side
      const amt = p.wagAmt ?? 1;
      armR.sh.rotation.set(lerp(armR.sh.rotation.x, -0.9, amt), 0, lerp(armR.sh.rotation.z, -0.25, amt));
      armR.el.rotation.set(lerp(armR.el.rotation.x, -1.6, amt), 0, Math.sin(p.wag) * 0.35 * amt);
    }
    head.rotation.x = look * 0.55 - (up > 0 ? 0.1 * up : 0);
    head.rotation.z = p.tilt || 0;
    // keep handR upright relative to the character group
    group.updateMatrixWorld(true);
    qTmp.identity();
    for (let o = armR.hand; o && o !== group; o = o.parent) qTmp.premultiply(o.quaternion);
    handR.quaternion.copy(qTmp).invert();
    handR.updateMatrixWorld(true);
  }
  pose({});

  return { group, head, setExpr, pose, handR, kind, get expr() { return cur; }, parts: { torso, skull, armL, armR, legL, legR, root } };
}

// ---------------------------------------------------------------------------------------------------------------
// lantern (lalten / hurricane lamp). Origin at the base bottom, ~0.45 m tall. LANTERN_GRIP = height of the handle top:
// to hang it from a hand, add it to char.handR at position (0, -LANTERN_GRIP, 0) (or call lantern.hang(char)).
export const LANTERN_GRIP = 0.47;
export function makeLantern() {
  const group = new THREE.Group(); group.name = 'lantern';
  // the lamp's own light sits a few cm from its body, so the body is drawn unlit (flat cartoon colour), not lit by it
  const flat = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c) });
  const red = flat('#b8302a'), redDark = flat('#7e1c18'), metal = flat('#3a3540'), wire = flat(INK);
  // fuel tank (base)
  const tank = new THREE.Mesh(latheGeom([[0.001, 0], [0.11, 0], [0.125, 0.015], [0.13, 0.05], [0.12, 0.075], [0.08, 0.09], [0.05, 0.095]], 32), red);
  group.add(tank);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.008, 8, 32), redDark); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; group.add(ring);
  // burner collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.03, 20), metal); collar.position.y = 0.105; group.add(collar);
  // glass globe
  const glassMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0'), transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  glassMat.emissiveIntensity = 0; // kept so setLit can write it
  const glassBase = new THREE.Color('#ffd9a0'), glassOff = new THREE.Color('#d8d4cc');
  const glass = new THREE.Mesh(latheGeom([[0.05, 0.11], [0.075, 0.14], [0.095, 0.19], [0.092, 0.24], [0.07, 0.28], [0.05, 0.3]], 32), glassMat);
  glass.renderOrder = 3; group.add(glass);
  // flame (on GLOW_LAYER so it is not inked and stays bright)
  const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd27a'), transparent: true, opacity: 1, depthWrite: false, fog: false });
  const flame = new THREE.Mesh(latheGeom([[0.001, 0], [0.016, 0.012], [0.02, 0.03], [0.012, 0.055], [0.001, 0.075]], 16), flameMat);
  flame.position.y = 0.155; flame.layers.set(GLOW_LAYER); group.add(flame);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false })); core.position.y = 0.17; core.layers.set(GLOW_LAYER); group.add(core);
  // top: chimney cap and vent
  const top = new THREE.Mesh(latheGeom([[0.06, 0.3], [0.1, 0.305], [0.1, 0.32], [0.07, 0.345], [0.04, 0.36], [0.04, 0.375], [0.001, 0.378]], 32), red);
  group.add(top);
  // side tubes (the frame of a hurricane lamp) from the tank to the top
  for (const s of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.12, 0.07, 0), new THREE.Vector3(s * 0.135, 0.2, 0), new THREE.Vector3(s * 0.105, 0.31, 0)]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.012, 8, false), red));
  }
  // wire cage: vertical guards and two rings
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) / 4 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x * 0.07, 0.11, z * 0.07), new THREE.Vector3(x * 0.108, 0.19, z * 0.108), new THREE.Vector3(x * 0.075, 0.29, z * 0.075)]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(c, 10, 0.005, 6, false), wire));
  }
  for (const [y, rr] of [[0.15, 0.093], [0.24, 0.1]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.005, 6, 32), wire); t.rotation.x = Math.PI / 2; t.position.y = y; group.add(t); }
  // hoop handle
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.007, 8, 32, Math.PI), wire); hoop.position.y = 0.36; group.add(hoop);
  // light and glow
  const light = new THREE.PointLight('#ffae4a', 4, 10, 1.5); light.position.y = 0.19; group.add(light);
  const glow = makeGlow('#ffb050', 1.1, 0.75); glow.position.y = 0.19; group.add(glow);
  const glow2 = makeGlow('#fff0c0', 0.28, 0.9); glow2.position.y = 0.18; group.add(glow2);
  group.traverse(o => { if (o.isMesh && o.layers.mask === 1) o.castShadow = true; });
  const flameBase = new THREE.Color('#ffd27a');
  function setLit(k) {
    k = Math.max(0, k);
    light.intensity = 4 * k; light.visible = k > 0.001;
    flame.visible = core.visible = k > 0.02;
    flame.scale.set(1, 0.6 + 0.4 * Math.min(k, 1.2), 1);
    flameMat.color.copy(flameBase).multiplyScalar(0.6 + 0.6 * Math.min(k, 1.2));
    glassMat.color.copy(glassOff).lerp(glassBase, Math.min(k, 1)); glassMat.opacity = 0.35 + 0.25 * Math.min(k, 1);
    glow.material.opacity = 0.75 * Math.min(k, 1.2); glow.visible = k > 0.001;
    glow2.material.opacity = 0.9 * Math.min(k, 1.2); glow2.visible = k > 0.001;
  }
  setLit(1);
  function hang(char) { char.handR.add(group); group.position.set(0, -LANTERN_GRIP, 0); group.rotation.set(0, 0, 0); }
  return { group, light, setLit, hang, grip: LANTERN_GRIP };
}

// ---------------------------------------------------------------------------------------------------------------
// charpai: woven rope bed, 2 m along x, 1 m along z, top at y = 0.55
export function makeCharpai() {
  const g = new THREE.Group(); g.name = 'charpai';
  const woodTex = TEX.wood.clone(); woodTex.repeat.set(0.25, 2); woodTex.needsUpdate = true;
  const wood = toonMat('#b06a32', { map: woodTex });
  const L = 2, Wd = 1, top = 0.55, rail = 0.05;
  // rails (round-ish posts)
  for (const z of [-Wd / 2, Wd / 2]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rail, rail, L + 0.08, 12), wood); m.rotation.z = Math.PI / 2; m.position.set(0, top - rail, z); g.add(m); }
  for (const x of [-L / 2, L / 2]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rail * 0.9, rail * 0.9, Wd + 0.08, 12), wood); m.rotation.x = Math.PI / 2; m.position.set(x, top - rail, 0); g.add(m); }
  // turned legs (lathe with bulges), painted
  const legProf = [[0.045, 0], [0.06, 0.04], [0.05, 0.1], [0.075, 0.2], [0.08, 0.26], [0.06, 0.32], [0.05, 0.4], [0.065, 0.46], [0.065, top + 0.03], [0.001, top + 0.04]];
  const legMat = toonMat('#9a4a24', { map: woodTex });
  for (const x of [-L / 2, L / 2]) for (const z of [-Wd / 2, Wd / 2]) { const m = new THREE.Mesh(latheGeom(legProf, 16), legMat); m.position.set(x, 0, z); g.add(m); }
  // painted bands on the legs
  for (const x of [-L / 2, L / 2]) for (const z of [-Wd / 2, Wd / 2]) for (const y of [0.2, 0.3]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.012, 6, 16), toonMat(y < 0.25 ? '#2e6a4a' : '#c8322a')); t.rotation.x = Math.PI / 2; t.position.set(x, y + 0.03, z); g.add(t); }
  // woven top, sagging a little in the middle
  const wt = TEX.weave.clone(); wt.repeat.set(4, 2); wt.needsUpdate = true;
  const geo = new THREE.PlaneGeometry(L, Wd, 24, 12); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (L / 2), z = p.getZ(i) / (Wd / 2); p.setY(i, -0.05 * (1 - x * x) * (1 - z * z)); }
  geo.computeVertexNormals();
  const web = new THREE.Mesh(geo, toonMat('#d8bb84', { map: wt, side: THREE.DoubleSide })); web.position.y = top - 0.02; g.add(web);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// footprints: bare-foot prints, damp dark dirt with soft edges, as decals a few mm above the ground (GLOW_LAYER)
let _printTex;
function printTex() {
  if (_printTex) return _printTex;
  const W = 256, H = 512, c = canvas(W, H), g = c.getContext('2d');
  // drawn as a LEFT foot, toes at the top of the canvas, big toe on the right side (the inner side of a left foot... mirrored per side)
  const draw = (blur, a) => {
    g.save(); g.filter = `blur(${blur}px)`; g.globalAlpha = a; g.fillStyle = '#ffffff';
    // sole: ball + arch + heel
    g.beginPath(); g.ellipse(W * 0.54, H * 0.36, W * 0.27, H * 0.13, 0.08, 0, 6.29); g.fill();          // ball
    g.beginPath(); g.ellipse(W * 0.44, H * 0.56, W * 0.17, H * 0.14, 0.05, 0, 6.29); g.fill();          // outer arch
    g.beginPath(); g.ellipse(W * 0.46, H * 0.76, W * 0.2, H * 0.12, 0, 0, 6.29); g.fill();              // heel
    // toes
    const toes = [[0.72, 0.17, 0.085], [0.55, 0.14, 0.062], [0.41, 0.15, 0.055], [0.3, 0.18, 0.05], [0.21, 0.23, 0.044]];
    for (const [x, y, r] of toes) { g.beginPath(); g.ellipse(W * x, H * y, W * r, W * r * 1.2, 0, 0, 6.29); g.fill(); }
    g.restore();
  };
  draw(9, 0.55); draw(3, 0.9);
  // damp darker centre
  _printTex = new THREE.CanvasTexture(c); _printTex.colorSpace = THREE.SRGBColorSpace;
  return _printTex;
}
export function makeFootprints(n = 10, opts = {}) {
  const g = new THREE.Group(); g.name = 'footprints';
  const [x0, z0] = opts.from || [0, 0], [x1, z1] = opts.to || [0, -5];
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 1;
  const dir = new THREE.Vector2(dx / len, dz / len), side = new THREE.Vector2(-dir.y, dir.x);
  const spacing = opts.spacing ?? (n > 1 ? len / (n - 1) : 0);
  const size = opts.size ?? 1;
  const toe = opts.backward ? dir.clone().negate() : dir.clone();
  const geo = new THREE.PlaneGeometry(0.16 * size, 0.32 * size); geo.rotateX(-Math.PI / 2); // canvas top (toes) -> -z
  const mat = new THREE.MeshBasicMaterial({ map: printTex(), color: new THREE.Color(opts.color || '#2e2016'), transparent: true, opacity: opts.opacity ?? 0.85, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const yaw = Math.atan2(-toe.x, -toe.y); // rotate the -z toes direction onto `toe` (x, z)
  const r = rng(opts.seed ?? 7);
  for (let i = 0; i < n; i++) {
    const lr = i % 2 ? 1 : -1; // alternate left (-1) / right (+1) relative to travel
    const d = i * spacing;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x0 + dir.x * d + side.x * lr * 0.11 * size, opts.y ?? 0.004, z0 + dir.y * d + side.y * lr * 0.11 * size);
    m.rotation.y = yaw + (r() - 0.5) * 0.12 + lr * 0.06;
    // the texture is a left foot; mirror for the right foot. With backward toes, left/right swap relative to the toe direction.
    const rightFoot = lr > 0;
    if (rightFoot !== !!opts.backward) m.scale.x = -1;
    m.layers.set(GLOW_LAYER); m.renderOrder = 1;
    g.add(m);
  }
  return g;
}
