// Flat cartoon characters as lit cards standing in the 3D world (the cartoon-3d-short look): a bean-head drawing from
// cardtoon.js on a camera-facing plane, lit by the scene (Lambert, wrapped so a back light still reads), receiving
// shadows, with a soft contact blob under the feet. Same interface as makeChar in toon.js.
// The card turns to the camera itself (onBeforeRender, yaw only), so it never faces away and needs no look() call.
// Its texture is redrawn only when what it shows changes (expression, blink, mouth, walk phase, view), cached per key.
import * as THREE from 'three';
import { Pen, bodyFront, bodySide, fxContact, mix } from './cardtoon.js';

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

// our expression names -> cardtoon faces (+ eyes shut)
const EXPR = {
  neutral: ['neutral'], happy: ['smile_closed'], stern: ['stern'], scared: ['nervous'], terrified: ['shock'], worried: ['nervous'],
  grin: ['grin'], blank: ['neutral'], sleep: ['neutral', 1], smile_evil: ['grin'], relieved: ['relief'], yawn: ['shock', 1], cry: ['pained'],
  angry: ['stern'], shocked: ['shock'], crying: ['pained'], talk: ['neutral'], laugh: ['laugh'], dazed: ['dazed'],
};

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

// card shading: Lambert, but light from behind the card still lights it (wrap), so a moonlit face stays readable
function cardMaterial() {
  const m = new THREE.MeshLambertMaterial({ map: null, alphaTest: 0.5, side: THREE.DoubleSide });
  m.emissive.set('#ffffff'); m.emissiveIntensity = 0.12; // a floor: faces never sink to black
  m.onBeforeCompile = sh => {
    // the scene light sets the brightness, but 40 % of the drawing's own hue is kept, so skin stays skin under blue night light
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      'float lumO = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)), lumA = max(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 1e-3);\n'
      + 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * lumO / lumA, 0.4);\n#include <opaque_fragment>');
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_lambert_pars_fragment>',
      THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
        'float dotNL = 0.62 + 0.38 * abs( dot( geometryNormal, directLight.direction ) );'));
  };
  m.customProgramCacheKey = () => 'card-wrap';
  return m;
}
// the outline pass must know the card's shape (layer 3), or lines from behind would show through it
const normalProxy = () => new THREE.ShaderMaterial({
  uniforms: { map: { value: null } }, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5, 0.5, 1., 0.5); }' // alpha 0.5 marks a card: the world ink skips it (cards draw their own outline),
});

let blobTex = null;
function contactTexture() {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  fxContact(new Pen(c.getContext('2d')), mix('#2a2238', '#ffffff', 0.25));
  blobTex = new THREE.CanvasTexture(c); blobTex.colorSpace = THREE.SRGBColorSpace;
  blobTex.generateMipmaps = false; blobTex.minFilter = THREE.LinearFilter; // grazing views keep the blob
  return blobTex;
}
const blobMaterial = () => new THREE.MeshBasicMaterial({
  map: contactTexture(), depthWrite: false, fog: false, toneMapped: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
});

// drawing resolution by camera distance: [canvas w, h, design scale]. Sized for the 1440 x 2560 output.
const tier = d => d < 4.6 ? [1680, 2800, 2.8] : d < 8 ? [1080, 1800, 1.8] : d < 16 ? [540, 900, 0.9] : [270, 450, 0.45];
const CACHE = 10;

const findSun = scene => {
  let s = null;
  scene.traverse(o => { if (!s && o.isDirectionalLight && o.castShadow && o.visible) s = o; });
  return s;
};

export function makeCard(kind) {
  const o = OUTFITS[kind] || OUTFITS.ali, seed = o.seed;
  const group = new THREE.Group(); group.name = 'char_' + kind;
  const root = new THREE.Group(); group.add(root);       // squash / hop
  const bill = new THREE.Group(); bill.rotation.order = 'YXZ'; root.add(bill); // turns to the camera
  const lay = new THREE.Group(); bill.add(lay);                                 // lying down: rolled in the picture plane

  const geo = new THREE.PlaneGeometry(600 * SU, 1000 * SU); geo.translate(0, (975 - 500) * SU, 0);
  const mat = cardMaterial();
  const card = new THREE.Mesh(geo, mat); card.layers.set(1); card.receiveShadow = true; card.renderOrder = 1; lay.add(card);
  const proxy = new THREE.Mesh(geo, normalProxy()); proxy.layers.set(3); card.add(proxy);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobMaterial());
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.015; blob.layers.set(1); blob.renderOrder = 0.5; group.add(blob);

  // the head: an invisible box of the head's real size (keepInFrame and shots that aim at heads use it)
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  head.name = 'charHead'; head.layers.set(7); lay.add(head);
  const handR = new THREE.Group(); handR.name = 'handR'; lay.add(handR);

  // stand-ins for the 3D rig parts other code touches (resetChar, backfeet, the churail veil)
  const limb = () => { const hip = new THREE.Group(), knee = new THREE.Group(), ankle = new THREE.Group(), foot = new THREE.Group(); hip.add(knee); knee.add(ankle); ankle.add(foot); group.add(hip); return { hip, knee, ankle, foot }; };
  const armOf = () => { const sh = new THREE.Group(), el = new THREE.Group(), hand = new THREE.Group(); sh.add(el); el.add(hand); group.add(sh); return { sh, el, hand }; };
  const parts = { torso: bill, skull: head, armL: armOf(), armR: armOf(), legL: limb(), legR: limb(), root };

  // ---- state set by pose() / setExpr(), turned into a drawing at render time
  let cur = 'neutral', st = { mode: 'stand', phase: 0, lid: 0, talk: 0, arms: null, lie: 0, sit: false, sitSeat: 0 };
  const cache = new Map();
  let anchors = null, shownKey = '';

  function texFor(view, d, light) {
    const [w, h, k] = tier(d);
    const [face, shut] = EXPR[cur] || EXPR.neutral;
    const lid = shut ? 1 : st.lid;
    const side = view.side && !st.sit && !st.lie;
    // something in the right hand (a phone, a prop) and no other arm pose: both hands come forward to hold it
    const holding = !st.arms && handR.children.some(c => c.visible);
    const arms = st.arms || (holding ? { L: 'fwd', R: 'fwd' } : null);
    const mode = st.sit ? 'sit' : side ? (st.mode === 'stand' ? 'stand' : 'march') : st.mode;
    const opts = side
      ? { expr: face, mode, phase: st.phase, blink: lid, light, seed, talk: st.talk, stride: st.mode === 'march' ? 1.15 : 0.75, stomp: 0.6 }
      : { expr: face, mode, phase: st.phase, blink: lid, light, seed, talk: st.talk, facing: st.lie ? 0 : view.facing, arms, lift: 60 };
    const key = `${w}|${side ? 'S' : 'F'}|${JSON.stringify(opts)}`;
    let e = cache.get(key);
    if (e) { cache.delete(key); cache.set(key, e); return e; }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    const out = {};
    (side ? bodySide : bodyFront)(new Pen(g), o, { ...opts, out });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    e = { tex, out, key };
    cache.set(key, e);
    if (cache.size > CACHE) { const [k0, old] = cache.entries().next().value; cache.delete(k0); old.tex.dispose(); }
    return e;
  }

  const camL = new THREE.Vector3(), tmp = new THREE.Vector3(), right = new THREE.Vector3(), sunDir = new THREE.Vector3();
  let sunCache = null, sunScene = null;
  card.onBeforeRender = (renderer, scene, camera) => {
    // yaw toward the camera, measured in the character's own frame (its rotation.y is the way it faces)
    camera.getWorldPosition(tmp); camL.copy(tmp); root.worldToLocal(camL);
    const yaw = Math.atan2(camL.x, camL.z), rel = Math.atan2(Math.sin(-yaw), Math.cos(-yaw)), a = Math.abs(rel);
    const walking = st.mode !== 'stand';
    const view = { side: walking && a > 1.0 && a < 2.3, facing: a < 0.35 || a > 2.3 ? 0 : rel < 0 ? -1 : 1 };
    const mirror = view.side && rel < 0;
    bill.rotation.set(0, yaw, st.lie ? 0 : root.userData.sway || 0);
    if (st.sit || st.lie) seatOn(seatHeight());
    // light: which way the scene's sun comes from on this card, in 45-degree steps (a small texture cache)
    if (sunScene !== scene) { sunScene = scene; sunCache = findSun(scene); }
    let light = -2.094;
    if (sunCache) {
      sunDir.copy(sunCache.position).sub(sunCache.target.position).normalize();
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      const sx = sunDir.dot(right) * (mirror ? -1 : 1), sy = -Math.max(0.35, sunDir.y);
      light = Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
    }
    const d = tmp.distanceTo(card.getWorldPosition(new THREE.Vector3()).setY(tmp.y)) || 5;
    const e = texFor(view, d, light);
    if (shownKey !== e.key) { shownKey = e.key; mat.map = e.tex; proxy.material.uniforms.map.value = e.tex; mat.emissiveMap = e.tex; mat.needsUpdate = true; }
    card.scale.x = mirror ? -1 : 1;
    place(e.out, mirror);
    lay.updateMatrixWorld(true);
  };

  // head box, hand anchor and seat from the drawing (design units -> metres)
  const X = (x, m) => (m ? -1 : 1) * (x - 300) * SU, Y = y => (975 - y) * SU;
  function place(out, mirror) {
    if (!out || !out.head) return;
    anchors = out;
    const [hx, hy, ha, hb] = out.head;
    head.position.set(X(hx, mirror), Y(hy), 0); head.scale.set(ha * SU, hb * SU, ha * SU * 0.8);
    handR.position.set(X(out.hand[0], mirror), Y(out.hand[1]), 0.02);
  }
  // first guess before anything is drawn, so a head exists for framing from frame one
  place({ head: [300, 309, 118, 111], hand: [380, 600] }, false);

  function setExpr(name) { cur = EXPR[name] ? name : 'neutral'; }

  function pose(p = {}) {
    const w = p.walk || 0, walking = w !== 0, t = p.t;
    const ph = walking ? (((w / (Math.PI * 2)) % 1) + 1) % 1 : 0;
    st.mode = walking ? ((p.lean || 0) > 0.15 ? 'march' : 'stroll') : 'stand';
    st.phase = Math.round(ph * 12) / 12 % 1;
    st.lid = t !== undefined ? lidAt(t, seed * 7 + 3) : 0;
    let open = Math.min(1, Math.max(0, p.talk || 0));
    if (t !== undefined && open) open *= 0.25 + 0.75 * Math.abs(Math.sin(t * 11 + 1.3 * Math.sin(t * 5.3)));
    st.talk = open < 0.12 ? 0 : open < 0.4 ? 1 : open < 0.7 ? 2 : 3;
    // arms: named poses drawn by cardtoon (null = the natural hang / walk swing)
    const g = p.gesture && (p.g ?? 1) > 0.25 ? p.gesture : null;
    let arms = null;
    if ((p.armsUp || 0) > 0.5 || g === 'wave') arms = { L: 'up', R: 'up' };
    else if (g === 'point') arms = { L: 'hang', R: 'out' };
    else if (g === 'beckon') arms = { L: 'hang', R: t !== undefined && Math.sin(t * 7) > 0 ? 'knock' : 'out' };
    else if (g === 'hands_mouth') arms = { L: 'cheek', R: 'cheek' };
    else if (g === 'shrug') arms = { L: 'shrug', R: 'shrug' };
    else if (g === 'knock' || typeof p.wag === 'number') arms = { L: 'hang', R: 'knock' };
    else if ((p.lantern || 0) > 0) arms = { L: 'hang', R: 'lantern' };
    else if (p.carry || p.hold) arms = { L: 'fwd', R: 'fwd' };
    if (arms && walking) for (const s of ['L', 'R']) if (arms[s] === 'hang') arms[s] = null;
    st.arms = arms && { L: arms.L || 'hang', R: arms.R || 'hang' };
    st.lie = p.lie || p.sleep >= 1 ? 1 : 0;
    lay.rotation.set(0, 0, 0); lay.scale.setScalar(1); lay.position.set(0, 0, 0);
    st.sit = !!p.sit;
    // body life without redrawing: squash and stretch, a small sway
    const b = Math.min(1, Math.max(0, p.bounce || 0)), v = 2.1 * b * b - 1.1 * b;
    root.scale.set(1 - 0.08 * v, 1 + 0.14 * v, 1);
    root.position.set(0, 0.1 * Math.max(0, v), 0);
    root.userData.sway = 0.25 * (p.headTilt || 0) + (p.tilt || 0) * 0.3;
    bill.position.set(0, 0, 0);
    blob.scale.set(st.lie ? 2.6 : 0.95, st.lie ? 1.2 : 0.62, 1);
    if (st.lie) seatOn(lastSeat); // a first placement for framing; the render re-measures the bed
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
    blob.visible = !seat;
    group.updateMatrixWorld(true);
  }
  function sit() { st.sit = true; }

  setExpr(o.expr || 'neutral'); pose({});
  const api = {
    group, head, setExpr, pose, sit, handR, kind, card: true, setBackwardFeet() {}, parts,
    get expr() { return cur; },
  };
  // pose() resets the seat; sit() is called after pose() each frame
  const pose0 = api.pose;
  api.pose = p => { bill.position.set(0, 0, 0); blob.visible = true; pose0(p); };
  return api;
}
