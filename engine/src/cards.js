// Flat cartoon characters as lit cards standing in the 3D world (the cartoon-3d-short look): a bean-head drawing from
// cardtoon.js on a camera-facing plane, lit by the scene (Lambert, wrapped so a back light still reads), receiving
// shadows, with a soft contact blob under the feet. Same interface as makeChar in toon.js.
// The card turns to the camera itself (onBeforeRender, yaw only), so it never faces away and needs no look() call.
// Its texture is redrawn only when what it shows changes (expression, blink, mouth, walk phase, view), cached per key.
import * as THREE from 'three';
import { Pen, bodyFront, bodySide, fxContact, fxShadow, fxMood, mix } from './cardtoon.js';

// world metres per design unit. The design card is 600 x 1000 units with the soles at y = 975; at this scale an adult
// stands about 2.6 m and the head centre sits near 2.25 m, like the built-in 3D characters, so camera presets still fit.
export const SU = 0.0034;
const FPS = 30;

// outfits for the built-in kinds (South Asian village cast). kameez = how far the tunic runs down the leg (0..1).
// pants are dark on purpose: the stick legs are drawn half-way to ink, like the reference
const BROWN = '#5a3a22';
export const OUTFITS = {
  ali:       { jacket: '#4a6db0', pants: '#3b3f52', boots: BROWN, hat: 'hair', hairCut: 0.3, hair: '#17141f', skin: '#eec39a', kameez: 0.3, seed: 3 },
  elder:     { jacket: '#efece3', pants: '#5e584c', boots: '#a0702e', hat: 'pagri', pagri: '#f3f1ea', beard: '#f2efe8', moustache: '#d8d2c6', vest: '#7a4a2a', skin: '#e6b98f', kameez: 0.5, seed: 5, expr: 'stern' },
  ammi:      { jacket: '#2f8a55', pants: '#4f4036', boots: '#e3ad84', hat: 'dupatta', dupatta: '#8c2338', drape: '#8c2338', hair: '#2a1a16', skin: '#f0c8a0', kameez: 0.55, seed: 2 },
  dadi:      { jacket: '#a993d6', pants: '#544a66', boots: '#d9a37e', hat: 'dupatta', dupatta: '#f1ede4', drape: '#f1ede4', hair: '#b9b4ba', skin: '#e9c19c', glasses: true, kameez: 0.55, seed: 6 },
  bhai:      { jacket: '#f08a2c', pants: '#3b5b9a', boots: BROWN, hat: 'hair', hairCut: 0.3, hair: '#1d1820', skin: '#efc49c', kameez: 0.3, build: 'kid', seed: 4 },
  villagerA: { jacket: '#e9b630', pants: '#4a4338', boots: '#4a3020', hat: 'topi', topi: '#f1ead6', skin: '#d9a47a', kameez: 0.32, seed: 7, expr: 'worried' },
  villagerB: { jacket: '#7a46b0', pants: '#3d3a44', boots: '#3a2a22', hat: 'hair', hairCut: 0.3, hair: '#1e1a22', moustache: '#2a201a', skin: '#e3b38a', kameez: 0.32, seed: 1, expr: 'worried' },
};
export const CARD_KINDS = Object.keys(OUTFITS);

// blinks: gaps of 0.5-2.3 s, 4 frames half / shut / shut / half (cast.ts)
const hh = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const LID = [0.5, 1, 1, 0.5];
function lidAt(t, i) {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 600; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
}

// our expression names -> cardtoon faces
const EXPR = {
  neutral: 'neutral', happy: 'smile_closed', stern: 'stern', angry: 'angry', scared: 'scared', terrified: 'shock', shocked: 'shock', worried: 'worried',
  grin: 'grin', blank: 'neutral', sleep: 'sleep', smile_evil: 'evil', relieved: 'relieved', yawn: 'yawn', cry: 'crying', crying: 'crying',
  talk: 'neutral', laugh: 'laugh', dazed: 'dazed', surprised: 'surprised', confused: 'confused',
};
// what the arms do while someone only stands there and feels something
const IDLE_ARMS = {
  angry: ['hips', 'hips'], smile_evil: ['chest', 'chest'], scared: ['chest', 'chest'], terrified: ['cheek', 'cheek'], shocked: ['flail', 'flail'],
  crying: ['eyes', 'eyes'], cry: ['eyes', 'eyes'], worried: ['hang', 'chest'], laugh: ['fwd', 'fwd'], relieved: ['hang', 'chest'], confused: ['hang', 'shrug'],
};
// comic marks that come with a feeling
const MARKS = {
  terrified: ['shock', 'sweat'], shocked: ['shock'], scared: ['sweat'], angry: ['anger', 'steam'], crying: ['tears'], cry: ['tears'],
  sleep: ['zzz'], dazed: ['stars'], relieved: ['relief'], grin: ['sparkle'], confused: ['question'],
};

// ---- blob / shadow textures (multiply: white = no change) ----
let blobTex = null, tailTex = null;
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(new Pen(c.getContext('2d')));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; // grazing views keep the blob
  return t;
}
const multiply = map => new THREE.MeshBasicMaterial({
  map, depthWrite: false, fog: false, toneMapped: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide,
});
const sunCaches = new WeakMap();
const findSun = scene => {
  let s = sunCaches.get(scene);
  if (s === undefined) {
    s = null;
    scene.traverse(o => { if (!s && o.isDirectionalLight && o.castShadow) s = o; });
    sunCaches.set(scene, s);
  }
  return s;
};
const topOf = o => { while (o.parent) o = o.parent; return o; };

/** ground shadow under a card: a tight contact pool under the feet and a softer tail that runs away from the sun.
 *  Call update(group) after the group is placed. */
export function groundShadow(group) {
  blobTex ||= canvasTex(128, 128, p => fxContact(p, mix('#2a2238', '#ffffff', 0.08)));
  tailTex ||= canvasTex(128, 256, p => fxShadow(p, mix('#5a5478', '#ffffff', 0.2)));
  const g = new THREE.Group(); group.add(g);
  const flat = (tex, order, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), multiply(tex));
    m.rotation.x = -Math.PI / 2; m.layers.set(1); m.renderOrder = order; m.position.y = y;
    // shadows stay on the ground while the character hops, flies or falls
    m.onBeforeRender = () => { m.matrixWorld.elements[13] = y; };
    g.add(m); return m;
  };
  const tail = flat(tailTex, 0.4, 0.014), blob = flat(blobTex, 0.5, 0.018);
  const dir = new THREE.Vector3();
  return {
    group: g,
    update(lying) {
      const sun = findSun(topOf(group));
      let ox = 0.6, oz = -0.8, el = 0.8;
      if (sun) {
        dir.copy(sun.position).sub(sun.target.position).normalize();
        const hl = Math.hypot(dir.x, dir.z) || 1;
        ox = -dir.x / hl; oz = -dir.z / hl; el = Math.asin(Math.min(0.99, Math.max(0.1, dir.y)));
      }
      const len = Math.min(2.6, Math.max(0.7, 1.9 / Math.tan(el)));
      g.rotation.y = Math.atan2(-ox, -oz) - group.rotation.y;
      tail.scale.set(1.15, len + 0.8, 1);
      tail.position.z = -0.3 * (len + 0.8);
      blob.scale.set(lying ? 2.6 : 0.95, lying ? 1.2 : 0.7, 1);
      blob.rotation.z = -g.rotation.y - group.rotation.y;
      tail.visible = !lying;
    },
  };
}

// ---- scene light on a card ----
const lightsOf = scene => { const l = []; scene.traverse(o => { if (o.isLight) l.push(o); }); return l; };
const shownUp = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const LUM = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
/** the colour the scene's light would give a white card at `at`: a tint of brightness about 0.8 (night) to 0.96 (day),
 *  so drawings keep a bright floor and their own colours */
export function sceneTint(scene, at, out) {
  const sum = new THREE.Color(0, 0, 0), p = new THREE.Vector3();
  const add = (c, k) => { sum.r += c.r * k; sum.g += c.g * k; sum.b += c.b * k; };
  for (const l of lightsOf(scene)) {
    if (!shownUp(l) || !l.intensity) continue;
    if (l.isHemisphereLight) { add(l.color, 0.45 * l.intensity); add(l.groundColor, 0.15 * l.intensity); }
    else if (l.isAmbientLight) add(l.color, 0.5 * l.intensity);
    else if (l.isDirectionalLight) add(l.color, (l.castShadow ? 0.5 : 0.12) * l.intensity);
    else if (l.isPointLight) {
      const d = l.getWorldPosition(p).distanceTo(at);
      if (!l.distance || d < l.distance) add(l.color, 0.6 * l.intensity / (1 + d * d));
    }
  }
  const L = Math.max(LUM(sum), 1e-3);
  out.set(1, 1, 1).lerp(sum.multiplyScalar(1 / L), 0.34);
  const n = Math.max(LUM(out), 0.2), gain = Math.min(0.96, Math.max(0.78, 0.68 + 0.22 * L));
  return out.multiplyScalar(gain / n);
}

// card shading (after cardshade.ts): the drawing times the scene tint, a soft far-side gradient away from the sun,
// received shadows that only dim to a bright floor, and a thin warm rim on the sun edge in low golden light
function cardMaterial() {
  const m = new THREE.MeshLambertMaterial({ map: null, alphaTest: 0.5, side: THREE.DoubleSide });
  const U = { uTint: { value: new THREE.Color(0.92, 0.92, 0.92) }, uSun: { value: new THREE.Vector2(0.6, 0.6) }, uPx: { value: 1 } };
  m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTint; uniform vec2 uSun; uniform float uPx;')
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <opaque_fragment>', `
  {
    float side = sign(uSun.x) * smoothstep(0.0, 0.35, abs(uSun.x));
    float uu = clamp((vMapUv.x - 0.5) / 0.19, -1.0, 1.0) * sign(dFdx(vMapUv.x) + 1e-7);
    float t = uu * side;
    float dark = smoothstep(-0.15, 0.9, -t);
    outgoingLight = diffuseColor.rgb * uTint * mix(vec3(1.0), vec3(0.83, 0.81, 0.9), dark) * (1.0 + 0.04 * smoothstep(0.0, 0.9, t));
    outgoingLight *= mix(0.8, 1.0, getShadowMask());
    float warm = smoothstep(0.2, 0.45, 1.0 - uTint.b / max(uTint.r, 1e-3));
    vec2 d2 = uSun / max(length(uSun), 1e-4);
    vec2 duv = 2.0 * uPx * (d2.x * dFdx(vMapUv) + d2.y * dFdy(vMapUv));
    float edge = step(texture2D(map, vMapUv + duv).a, 0.5);
    vec4 c1 = texture2D(map, vMapUv - normalize(duv + vec2(1e-9)) * vec2(0.027, 0.016));
    float body = step(0.5, c1.a) * step(0.08, max(c1.r, max(c1.g, c1.b)));
    outgoingLight += vec3(0.6, 0.33, 0.1) * warm * edge * body;
  }
  #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'card-lit-2';
  return m;
}
// the outline pass must know the card's shape (layer 3), or lines from behind would show through it
const normalProxy = () => new THREE.ShaderMaterial({
  uniforms: { map: { value: null } }, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5, 0.5, 1., 0.5); }' // alpha 0.5 marks a card: the world ink skips it (cards draw their own outline),
});

/** a small drawn card (marks, fingers): its own canvas, redrawn only when its key changes; unlit, never outlined */
function sticker(geo, w, h, order) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  mesh.layers.set(1); mesh.renderOrder = order;
  // never toggled with .visible: it changes during the draw, after three has made its list; an empty canvas hides it
  mesh.frustumCulled = false;
  const proxy = new THREE.Mesh(geo, normalProxy()); proxy.material.uniforms.map.value = tex; proxy.layers.set(3); mesh.add(proxy); proxy.frustumCulled = false;
  let shown = '';
  return {
    mesh,
    draw(key, fn) {
      if (key === shown) return;
      shown = key;
      const g = cv.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
      fn(new Pen(g), g);
      tex.needsUpdate = true;
    },
  };
}

/** comic marks around any character's head. place(u,...) takes the design-space card geometry */
export function moodMarks(parent) {
  const geo = new THREE.PlaneGeometry(600 * SU, 1000 * SU); geo.translate(0, (975 - 500) * SU, 0);
  const st = sticker(geo, 540, 900, 2);
  return {
    mesh: st.mesh,
    /** kinds: names from fxMood; head: [x, y, a, b] in design units; t: time; side: +1 right */
    show(kinds, head, t, side = 1) {
      if (!kinds.length) return st.draw('', () => {});
      const u = Math.floor((((t * 0.9) % 1) + 1) % 1 * 24) / 24, h = head.map(Math.round);
      st.draw(`${kinds}|${h}|${u}|${side}`, (p, g) => { g.setTransform(0.9, 0, 0, 0.9, 0, 0); fxMood(p, kinds, h, u, side); });
    },
  };
}

// drawing resolution by camera distance: [canvas w, h, design scale]. Sized for the 1440 x 2560 output.
const tier = d => d < 4.6 ? [1680, 2800, 2.8] : d < 8 ? [1080, 1800, 1.8] : d < 16 ? [540, 900, 0.9] : [270, 450, 0.45];
const CACHE = 12;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const step = (x, n) => Math.round(x * n) / n;

export function makeCard(kind) {
  const o = OUTFITS[kind] || OUTFITS.ali, seed = o.seed;
  const group = new THREE.Group(); group.name = 'char_' + kind;
  const root = new THREE.Group(); group.add(root);       // squash / hop
  const bill = new THREE.Group(); bill.rotation.order = 'YXZ'; root.add(bill); // turns to the camera
  const lay = new THREE.Group(); bill.add(lay);                                 // lying down: rolled in the picture plane

  const geo = new THREE.PlaneGeometry(600 * SU, 1000 * SU); geo.translate(0, (975 - 500) * SU, 0);
  const mat = cardMaterial();
  const card = new THREE.Mesh(geo, mat); card.layers.set(1); card.receiveShadow = true; lay.add(card);
  card.renderOrder = -1; // before the props: drawing it places the hand, and so whatever the hand holds
  const proxy = new THREE.Mesh(geo, normalProxy()); proxy.layers.set(3); card.add(proxy);
  const shadow = groundShadow(group);
  const marks = moodMarks(lay); lay.add(marks.mesh); marks.mesh.position.z = 0.012;
  // fingers drawn over whatever the right hand holds
  const grip = sticker(new THREE.PlaneGeometry(0.26, 0.26), 128, 128, 3); lay.add(grip.mesh);
  grip.mesh.scale.setScalar(0);
  grip.draw('grip', (p, g) => {
    const skin = o.skin ?? '#ffe2c2';
    for (const y of [50, 68, 86]) { p.stroke([[52, y], [86, y + 3]], 22); p.stroke([[52, y], [86, y + 3]], 14, skin); }
    p.ell(52, 70, 26, 30, skin, 7);
    p.stroke([[48, 56], [76, 30]], 24); p.stroke([[48, 56], [76, 30]], 16, skin);
  });

  // the head: an invisible box of the head's real size (keepInFrame and shots that aim at heads use it)
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  head.name = 'charHead'; head.layers.set(7); lay.add(head);
  const handR = new THREE.Group(); handR.name = 'handR'; lay.add(handR);

  // stand-ins for the 3D rig parts other code touches (resetChar, backfeet, the churail veil)
  const limb = () => { const hip = new THREE.Group(), knee = new THREE.Group(), ankle = new THREE.Group(), foot = new THREE.Group(); hip.add(knee); knee.add(ankle); ankle.add(foot); group.add(hip); return { hip, knee, ankle, foot }; };
  const armOf = () => { const sh = new THREE.Group(), el = new THREE.Group(), hand = new THREE.Group(); sh.add(el); el.add(hand); group.add(sh); return { sh, el, hand }; };
  const parts = { torso: bill, skull: head, armL: armOf(), armR: armOf(), legL: limb(), legR: limb(), root };

  // ---- state set by pose() / setExpr(), turned into a drawing at render time
  let cur = 'neutral';
  const st = { mode: 'stand', phase: 0, lid: 0, talk: 0, arms: null, armK: 1, lie: 0, sit: false, run: false, breath: 0, tilt: 0, down: 0, lean: 0, look: 0, feetBack: false, marks: [], t: 0 };
  const cache = new Map();
  let shownKey = '';

  function texFor(view, d, light, side) {
    const [w, h, k] = tier(d);
    const face = EXPR[cur] || 'neutral';
    // something in the right hand (a phone, a prop) and no other arm pose: the hand comes up to hold it
    let arms = st.arms;
    if (holds() && (!arms || st.idle)) arms = { L: 'hang', R: 'hold' };
    if (arms && side < 0) { // one-armed gestures use the arm on the side they aim at
      const oneArm = ['point', 'beckon', 'beckon2', 'knock', 'knock2', 'lantern', 'wave1', 'wave2'];
      if (oneArm.includes(arms.R) && arms.L === 'hang') arms = { L: arms.R, R: 'hang' };
    }
    const mode = st.sit ? 'sit' : view.side ? (st.mode === 'stand' ? 'stand' : st.run ? 'run' : 'march') : st.run ? 'march' : st.mode;
    const common = { expr: face, mode, phase: st.phase, blink: st.lid, light, seed, talk: st.talk, breath: st.breath, feetBack: st.feetBack };
    const opts = view.side
      ? { ...common, stride: st.run ? 1 : 0.55, stomp: 0.6 }
      : { ...common, facing: st.lie ? 0 : view.facing, back: view.back, arms, armK: st.armK, lift: st.run ? 90 : 60, headTilt: st.tilt, down: st.down, look: st.look };
    const key = `${w}|${view.side ? 'S' : 'F'}|${JSON.stringify(opts)}`;
    let e = cache.get(key);
    if (e) { cache.delete(key); cache.set(key, e); return e; }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    const out = {};
    (view.side ? bodySide : bodyFront)(new Pen(g), o, { ...opts, out });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    e = { tex, out, key, arms };
    cache.set(key, e);
    if (cache.size > CACHE) { const [k0, old] = cache.entries().next().value; cache.delete(k0); old.tex.dispose(); }
    return e;
  }
  const holds = () => handR.children.some(c => c.visible);

  const camL = new THREE.Vector3(), tmp = new THREE.Vector3(), right = new THREE.Vector3(), sunDir = new THREE.Vector3(), at = new THREE.Vector3(), buf = new THREE.Vector2();
  card.onBeforeRender = (renderer, scene, camera) => {
    // yaw toward the camera, measured in the character's own frame (its rotation.y is the way it faces)
    camera.getWorldPosition(tmp); camL.copy(tmp); root.worldToLocal(camL);
    const yaw = Math.atan2(camL.x, camL.z), rel = wrap(-yaw), a = Math.abs(rel);
    const walking = st.mode !== 'stand', free = !st.sit && !st.lie;
    // the head may be turned away from the body ('turn')
    const relH = wrap(rel + head.rotation.y), aH = Math.abs(relH);
    const view = {
      side: free && ((walking && a > 1.0 && a < 2.3) || (st.feetBack && a > 0.6 && a < 2.5)),
      back: free && aH > 2.3,
      facing: aH < 0.35 || aH > 2.3 ? 0 : relH < 0 ? -1 : 1,
    };
    const mirror = view.side && rel < 0;
    bill.rotation.set(st.lean * 0.5, yaw, st.lie ? 0 : root.userData.sway || 0);
    if (st.sit || st.lie) seatOn(seatHeight());
    // light: which way the scene's sun comes from on this card, in 45-degree steps (a small texture cache)
    const sun = findSun(scene);
    let light = -2.094;
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    if (sun) {
      sunDir.copy(sun.position).sub(sun.target.position).normalize();
      const sx = sunDir.dot(right), sy = -Math.max(0.35, sunDir.y);
      mat.userData.U.uSun.value.set(sx, -sy);
      light = Math.round(Math.atan2(sy, sx * (mirror ? -1 : 1)) / (Math.PI / 4)) * (Math.PI / 4);
    }
    card.getWorldPosition(at);
    sceneTint(scene, at.clone().setY(at.y + 2), mat.userData.U.uTint.value);
    const rt = renderer.getRenderTarget();
    mat.userData.U.uPx.value = (rt ? rt.height : renderer.getDrawingBufferSize(buf).y) / 1920;
    const d = tmp.distanceTo(at.setY(tmp.y)) || 5;
    // which side of the picture they stand on: pointing and marks aim toward the middle
    at.setFromMatrixPosition(group.matrixWorld).project(camera);
    const side = view.facing || (at.x > 0.05 ? -1 : 1);
    const e = texFor(view, d, light, side);
    if (shownKey !== e.key) { shownKey = e.key; mat.map = e.tex; proxy.material.uniforms.map.value = e.tex; mat.needsUpdate = true; }
    card.scale.x = mirror ? -1 : 1;
    place(e.out, mirror, e.arms);
    const hd = e.out.head, hx = mirror ? 600 - hd[0] : hd[0];
    marks.show(st.marks, [hx, hd[1], hd[2], hd[3]], st.t + seed * 0.13, side);
    // asleep, the marks stay upright over the head
    const hy = (975 - hd[1]) * SU;
    marks.mesh.rotation.z = st.lie ? -Math.PI / 2 : 0;
    marks.mesh.position.set(st.lie ? -hy : 0, st.lie ? hy : 0, 0.012);
    lay.updateMatrixWorld(true);
    holdGrip(e.out, mirror);
    lay.updateMatrixWorld(true);
  };

  // head box, hand anchor and seat from the drawing (design units -> metres)
  const X = (x, m) => (m ? -1 : 1) * (x - 300) * SU, Y = y => (975 - y) * SU;
  function place(out, mirror, arms) {
    if (!out || !out.head) return;
    const [hx, hy, ha, hb] = out.head;
    head.position.set(X(hx, mirror), Y(hy), 0); head.scale.set(ha * SU, hb * SU, ha * SU * 0.8);
    handR.position.set(X(out.hand[0], mirror), Y(out.hand[1]), 0.02);
  }
  // a held thing sits in the fist: lift it so the hand is at its lower third and draw the fingers over it
  const box = new THREE.Box3(), part = new THREE.Box3(), inv = new THREE.Matrix4();
  function holdGrip(out, mirror) {
    grip.mesh.scale.setScalar(0);
    if (!holds()) return;
    box.makeEmpty(); inv.copy(lay.matrixWorld).invert();
    for (const c of handR.children) {
      if (!c.visible) continue;
      c.traverseVisible(m => {
        if (!m.isMesh || !m.geometry || m.material.blending === THREE.AdditiveBlending) return;
        m.geometry.boundingBox || m.geometry.computeBoundingBox();
        box.union(part.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(inv));
      });
    }
    if (box.isEmpty()) return;
    const hand = handR.position, h = box.max.y - box.min.y, mid = (box.max.y + box.min.y) / 2;
    if (mid < hand.y - 0.15) return; // hangs below the hand (a lantern): the drawn fist is enough
    const up = Math.min(0.28, h * 0.32);
    hand.y += up;
    grip.mesh.scale.setScalar(1);
    grip.mesh.position.set(X(out.hand[0], mirror) + (mirror ? -0.02 : 0.02), Y(out.hand[1]), box.max.z + 0.02);
  }
  // first guess before anything is drawn, so a head exists for framing from frame one
  place({ head: [300, 309, 118, 111], hand: [380, 600] }, false);

  function setExpr(name) { cur = EXPR[name] ? name : 'neutral'; }

  function pose(p = {}) {
    const w = p.walk || 0, walking = w !== 0, t = p.t ?? 0, lean = p.lean || 0;
    const ph = walking ? (((w / (Math.PI * 2)) % 1) + 1) % 1 : 0;
    st.t = t;
    st.run = walking && lean > 0.15;
    st.mode = walking ? 'stroll' : 'stand';
    st.phase = step(ph, 16) % 1;
    st.lid = p.t !== undefined ? lidAt(t, seed * 7 + 3) : 0;
    let open = Math.min(1, Math.max(0, p.talk || 0));
    if (p.t !== undefined && open) open *= 0.25 + 0.75 * Math.abs(Math.sin(t * 11 + 1.3 * Math.sin(t * 5.3)));
    st.talk = open < 0.12 ? 0 : open < 0.4 ? 1 : open < 0.7 ? 2 : 3;
    st.sit = !!p.sit;
    st.lie = p.lie || p.sleep >= 1 ? 1 : 0;
    st.feetBack = false;
    // arms: named poses drawn by cardtoon (null = the natural hang / walk swing)
    const gk = p.g ?? 1, g = p.gesture && gk > 0.05 ? p.gesture : null;
    const beat = (rate, a, b) => (Math.sin(t * rate) > 0 ? a : b);
    let arms = null;
    st.armK = g ? Math.max(0.25, step(Math.min(1, gk), 4)) : 1;
    st.idle = false;
    if ((p.armsUp || 0) > 0.5) arms = ['up', 'up'];
    else if (g === 'wave') arms = ['hang', beat(9, 'wave1', 'wave2')];
    else if (g === 'point') arms = ['hang', 'point'];
    else if (g === 'beckon') arms = ['hang', beat(8, 'beckon', 'beckon2')];
    else if (g === 'hands_mouth') arms = ['cheek', 'cheek'];
    else if (g === 'shrug') arms = ['shrug', 'shrug'];
    else if (g === 'knock' || typeof p.wag === 'number') arms = ['hang', beat(12.6, 'knock', 'knock2')];
    else if ((p.lantern || 0) > 0) arms = ['hang', 'lantern'];
    else if (p.carry || p.hold) arms = ['fwd', 'fwd'];
    else if ((p.bounce || 0) > 0.15) arms = ['flail', 'flail'];
    else if (!walking && !st.lie && IDLE_ARMS[cur]) { arms = IDLE_ARMS[cur]; st.idle = true; }
    else if (!walking && !st.lie && st.talk && Math.floor(t * 1.25 + seed) % 3 === 1) { arms = ['hang', 'beckon']; st.idle = true; }
    st.arms = arms && { L: arms[0], R: arms[1] };
    // idle life: breathing, head tilts, a glance now and then
    st.breath = walking ? 0 : step((Math.sin(t * 2.3 + seed) + 1) / 2, 2);
    const tiltBy = { confused: 9, worried: -5, smile_evil: -6, sleep: 8, sad: 8, crying: 6, scared: -4 }[cur] || 0;
    st.tilt = step((tiltBy + (p.headTilt || 0) * 40 + (g === 'shrug' ? 8 * Math.min(1, gk) : 0)) / 2, 1) * 2;
    st.down = step(Math.min(1, p.lookDown || 0) + (walking ? 0 : Math.min(0.6, lean * 2)), 4);
    st.lean = walking ? 0 : lean;
    st.look = Math.floor(t * 0.8 + seed * 0.7) % 5 === 3 ? -1 : 0;
    // marks: the feeling, plus what the action adds
    let m = MARKS[cur] ? [...MARKS[cur]] : [];
    if ((p.bounce || 0) > 0.02) m = [...m.filter(x => x !== 'sparkle'), 'exclaim'];
    if (g === 'shrug' && gk > 0.5) m = [...m.filter(x => x !== 'shock'), 'question'];
    if ((g === 'knock' || typeof p.wag === 'number') && gk > 0.5) m.push('knock');
    if (st.run) m.push('dust');
    st.marks = [...new Set(m)];
    // body life without redrawing: squash and stretch, a small sway, a tremble of fear
    const b = Math.min(1, Math.max(0, p.bounce || 0)), v = 2.1 * b * b - 1.1 * b;
    root.scale.set(1 - 0.08 * v, 1 + 0.14 * v, 1);
    const fear = cur === 'terrified' ? 0.014 : cur === 'scared' ? 0.006 : 0;
    root.position.set(fear * Math.sin(t * 46), 0.1 * Math.max(0, v), 0);
    root.userData.sway = 0.25 * (p.tilt || 0);
    lay.rotation.set(0, 0, 0); lay.scale.setScalar(1); lay.position.set(0, 0, 0);
    bill.position.set(0, 0, 0);
    shadow.group.visible = true;
    shadow.update(st.lie);
    if (st.lie) seatOn(lastSeat); // a first placement for framing; the render re-measures the bed
    group.updateMatrixWorld(true); // framing reads the head box before the draw: it must not be last shot's
  }

  // the seat under the character: a chair or bed prop standing at the same spot (or the floor). Measured at render time,
  // when every prop of the shot has been placed.
  function seatHeight() {
    let seat = 0;
    const par = group.parent;
    if (par) for (const c of par.children) {
      if (c === group || !c.visible || c.name.startsWith('char_') || c.isLight) continue;
      if (Math.abs(c.position.x - group.position.x) < 0.05 && Math.abs(c.position.z - group.position.z) < 0.05) {
        const bx = new THREE.Box3().setFromObject(c), h = bx.max.y - c.position.y;
        if (h > 0.2 && h < 2) seat = h > 1.2 ? 0.6 * c.scale.y : 0.82 * h;
      }
    }
    lastSeat = seat;
    return seat;
  }
  let lastSeat = 0;
  function seatOn(seat) {
    if (st.lie) {
      // lying in bed: the card turns on its side in the picture plane, head to the left, body over the mattress
      // the head lands just left of the spot (where the camera aims), the feet run off to the right
      const k = 0.78;
      lay.rotation.set(0, 0, Math.PI / 2); lay.scale.setScalar(k); lay.position.set((975 - 309) * SU * k - 0.45, seat + 0.3, seat ? 0.15 : 0);
      bill.position.set(0, 0, 0);
    } else {
      // the drawing's seat line is ~0.15 m above its soles; step forward so the card is in front of the seat
      lay.rotation.set(0, 0, 0); lay.scale.setScalar(1); lay.position.set(0, 0, 0);
      bill.position.set(0, Math.max(0, seat - 0.12), seat ? 0.5 : 0);
    }
    shadow.group.visible = !seat;
    group.updateMatrixWorld(true);
  }
  function sit() { st.sit = true; }

  setExpr(o.expr || 'neutral'); pose({});
  const api = {
    group, head, setExpr, pose, sit, handR, kind, card: true, setBackwardFeet(v) { st.feetBack = !!v; }, parts,
    get expr() { return cur; },
  };
  // pose() resets the seat; sit() is called after pose() each frame
  const pose0 = api.pose;
  api.pose = p => { bill.position.set(0, 0, 0); pose0(p); };
  return api;
}
