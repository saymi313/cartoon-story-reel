// Cut-out puppet made from a character sheet (characters/<name>/, cut by character.py). Same interface as makeChar.
// Flat drawings turned to face the camera; arms and legs are drawn here so elbows and knees can bend.
import * as THREE from 'three';
import { groundShadow, moodMarks } from './cards.js';

const INK = '#1e1320';
const PX = 2.6 / 997; // world units per pixel of the reference body sheet: the character is 2.6 tall
const HEAD_W = 473 * PX, HEAD_H = 487 * PX, TORSO_W = 238 * PX, TORSO_H = 262 * PX;
const HIP_Y = 265 * PX, NECK_Y = 505 * PX, UPPER = 0.3, FORE = 0.3, THIGH = 0.33, SHIN = 0.33, LINE = 0.026;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = x => Math.min(1, Math.max(0, x));
const sstep = k => { k = clamp01(k); return k * k * (3 - 2 * k); };

const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('missing ' + src)); i.src = src; });

export async function loadPuppet(name) {
  const base = `characters/${name}/`;
  const rig = await (await fetch(base + 'rig.json')).json();
  const names = ['head_front', 'head_three', 'head_side', 'head_back', 'torso_front', 'torso_three', 'torso_side',
    'hand_relaxed', 'hand_point', 'hand_fist', 'hand_open', 'hand_hold', 'shoe_l', 'shoe_r',
    ...Object.keys(rig.faces), ...(rig.exprs || []).map(e => 'x_' + e), ...(rig.talkFaces ? ['x_neutral_talk1', 'x_neutral_talk2', 'x_happy_talk1', 'x_happy_talk2'] : []), ...Array.from({ length: rig.talk }, (_, i) => `talk_${i}`)];
  const img = {};
  await Promise.all(names.map(async n => { img[n] = await loadImg(base + n + '.png'); }));
  return { name, rig, img };
}

const SU = 0.0034; // metres per design unit of the marks card (as cards.js)
const MARKS = {
  terrified: ['shock', 'sweat'], shocked: ['shock'], scared: ['sweat'], angry: ['anger'], crying: ['tears'],
  sleep: ['zzz'], dazed: ['stars'], relieved: ['relief'],
};

// the outline pass needs to know where each drawing is, or lines from behind would show through it
const normalProxy = map => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } }, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5, 0.5, 1., 1.); }',
});

export function makePuppet(data) {
  const { rig, img } = data;
  const tinted = [];
  // characters imported from a line-up carry their own sizes
  const geo = rig.geo || {};
  // a line-up head is shrunk to fit its body: at most about half the character's height, and not much wider than the shirt
  const fit = geo.headH ? Math.min(1, (rig.keepFace ? 1.25 : 1.4) / geo.headH, 1.15 / geo.headW) : 1;
  const headW = (geo.headW || HEAD_W) * fit, torsoW = geo.torsoW || TORSO_W, torsoH = geo.torsoH || TORSO_H;
  const hipY = geo.hip || HIP_Y, neckY = geo.neck || NECK_Y;
  const texture = src => { const t = new THREE.CanvasTexture(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const card = (src, w, h) => {
    const map = texture(src);
    const mat = new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, transparent: false });
    const geo = new THREE.PlaneGeometry(1, 1);
    const m = new THREE.Mesh(geo, mat); m.scale.set(w, h, 1); m.castShadow = true;
    const p = new THREE.Mesh(geo, normalProxy(map)); p.layers.set(3); m.add(p);
    m.layers.set(1); m.userData.proxy = p; tinted.push(mat); // layer 1: the outline pass must not see the bare rectangle
    m.userData.set = (tex, nw, nh) => { mat.map = tex; p.material.uniforms.map.value = tex; if (nw) m.scale.set(nw, nh, 1); };
    return m;
  };
  const ink = new THREE.MeshBasicMaterial({ color: INK });
  const stick = len => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(LINE, len, 4, 8), ink); m.position.y = -len / 2; m.castShadow = true; return m; };
  const size = (n, s) => [img[n].width * s, img[n].height * s];

  const group = new THREE.Group(), root = new THREE.Group(), body = new THREE.Group(); group.add(root); root.add(body);
  group.name = 'char_' + data.name;
  // grounding and comic marks, as on the built-in cards
  const shadow = groundShadow(group), marks = moodMarks(root);
  root.add(marks.mesh); marks.mesh.position.z = 0.12;
  body.position.y = hipY;

  // torso
  const torsoTex = Object.fromEntries(['front', 'three', 'side'].map(v => [v, texture(img['torso_' + v])]));
  const torso = card(img.torso_front, torsoW, torsoH); torso.position.y = torsoH / 2 - 0.03; body.add(torso);

  // legs: hip -> knee -> shoe
  const HANDS = 0.15 / img.hand_relaxed.height;
  const leg = s => {
    const hip = new THREE.Group(); hip.position.set(s * 0.13, hipY + 0.04, -0.03); root.add(hip);
    hip.add(stick(THIGH));
    const knee = new THREE.Group(); knee.position.y = -THIGH; hip.add(knee); knee.add(stick(SHIN));
    const ankle = new THREE.Group(); ankle.position.y = -SHIN; knee.add(ankle);
    const foot = new THREE.Group(); ankle.add(foot);
    const n = s < 0 ? 'shoe_l' : 'shoe_r', shoe = card(img[n], 0.21, 0.21 * img[n].height / img[n].width);
    shoe.position.set(s * 0.03, -0.02, 0.02); foot.add(shoe);
    return { hip, knee, ankle, foot, s };
  };
  const legL = leg(-1), legR = leg(1);

  // arms: shoulder -> elbow -> hand
  const handTex = Object.fromEntries(['relaxed', 'point', 'fist', 'open', 'hold'].map(n => [n, texture(img['hand_' + n])]));
  const arm = s => {
    const sh = new THREE.Group(); sh.position.set(s * torsoW * 0.33, torsoH * 0.78, -0.02); body.add(sh); sh.add(stick(UPPER));
    const el = new THREE.Group(); el.position.y = -UPPER; sh.add(el); el.add(stick(FORE));
    const hand = new THREE.Group(); hand.position.y = -FORE; el.add(hand);
    const pic = card(img.hand_relaxed, ...size('hand_relaxed', HANDS)); pic.position.z = 0.01; hand.add(pic);
    const shape = n => { pic.userData.set(handTex[n], ...size('hand_' + n, HANDS)); };
    return { sh, el, hand, pic, s, shape };
  };
  const armL = arm(-1), armR = arm(1);
  const handR = new THREE.Group(); armR.hand.add(handR);

  // head: blank head drawing + a face painted on a canvas
  const head = new THREE.Group(); head.name = 'charHead'; head.position.y = neckY - hipY + 0.0; body.add(head);
  const headTex = {}, canvases = {};
  for (const v of ['front', 'three', 'side', 'back']) {
    const c = document.createElement('canvas'); c.width = img['head_' + v].width; c.height = img['head_' + v].height;
    canvases[v] = c; headTex[v] = texture(c);
  }
  const headH = (geo.headH && geo.headH * fit) || headW * img.head_front.height / img.head_front.width; // tall hair or a turban keeps its shape
  const skull = card(canvases.front, headW, headH); skull.position.set(0, headH / 2 - (rig.cleanTorso ? 0.12 : 0.07), 0.04); head.add(skull);

  let cur = 'neutral', mouthLv = 0, view = 'front', flip = false, shown = '';
  const EXPR = { angry: 'angry', shocked: 'shocked', crying: 'sad', neutral: 'neutral', happy: 'happy', grin: 'grin', smile_evil: 'smug', terrified: 'shocked', scared: 'scared', worried: 'sad', stern: 'angry', blank: 'neutral', sleep: 'happy', relieved: 'happy' };
  const OWN = { happy: 'happy', grin: 'happy', relieved: 'happy', smile_evil: 'happy', stern: 'angry', angry: 'angry', scared: 'shocked', terrified: 'shocked', shocked: 'shocked', crying: 'crying', worried: 'crying' };
  function paint() {
    const key = cur + mouthLv + view;
    if (key === shown) return;
    shown = key;
    const c = canvases[view], g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const own = rig.exprs && (OWN[cur] || 'neutral'); // a drawn head per expression
    const talking = own && mouthLv && rig.talkFaces && (own === 'neutral' || own === 'happy');
    g.drawImage(img[talking ? `x_${own}_talk${Math.min(mouthLv, 2)}` : own ? 'x_' + own : 'head_' + view], 0, 0);
    if (rig.keepFace) { // a likeness keeps its own face: nothing generic is ever pasted over it
    } else if (view !== 'back') {
      const hw = img.head_front.width, sep = rig.face ? rig.face.sep : 0.446 * hw, k = sep / rig.browSep;   // face sheet -> head drawing
      const browY = (rig.face ? rig.face.y : img.head_front.height - 0.415 * hw) - 0.37 * sep; // measured up from the chin
      const cx = rig.face ? rig.face.x : c.width * { front: 0.5, three: 0.6, side: 0.74 }[view], sx = { front: 1, three: 0.86, side: 0.5 }[view];
      const e = EXPR[cur] || 'neutral';
      const draw = (n, off) => { if (img[n] && off) g.drawImage(img[n], cx + off[0] * k * sx, browY + off[1] * k, img[n].width * k * sx, img[n].height * k); };
      draw(e + '_eyes', rig.faces[e + '_eyes']);
      if (rig.noMouth) { /* covered by a mask */ } else if (mouthLv) { // talking mouths are centred under the eyes
        const n = `talk_${Math.min(mouthLv, 3)}`, t = img[n];
        g.drawImage(t, cx - t.width * k * sx * 0.4, browY + sep * 0.66, t.width * k * sx * 0.8, t.height * k * 0.8);
      } else draw(e + '_mouth', rig.faces[e + '_mouth']);
    }
    headTex[view].needsUpdate = true;
    skull.userData.set(headTex[view]);
  }
  const setExpr = n => { cur = n || 'neutral'; paint(); };

  // turn the drawing toward the camera and pick the view that shows which way the character is facing
  function look(camPos, facing) {
    const yaw = Math.atan2(camPos[0] - group.position.x, camPos[2] - group.position.z);
    const rel = Math.atan2(Math.sin(facing - yaw), Math.cos(facing - yaw)), a = Math.abs(rel);
    view = a < 0.4 ? 'front' : a < 1.15 ? 'three' : a < 2.4 ? 'side' : 'back';
    if (rig.frontOnly) view = 'front';
    flip = rel < 0 && view !== 'front' && view !== 'back';
    group.rotation.y = yaw;
    skull.scale.x = (flip ? -1 : 1) * headW;
    const tv = view === 'back' ? 'front' : view;
    torso.userData.set(torsoTex[tv]); torso.scale.x = (flip ? -1 : 1) * torsoW * { front: 1, three: 0.94, side: 0.82 }[tv];
    paint();
  }

  // angles from straight down; positive opens away from the body
  const setArm = (A, shA, elA, z = -0.02) => { A.sh.rotation.z = A.s * shA; A.el.rotation.z = A.s * elA; A.sh.position.z = z; };
  function pose(p = {}) {
    const w = p.walk || 0, walking = w !== 0, t = p.t ?? 0, up = clamp01(p.armsUp || 0), lean = p.lean || 0;
    const side = view === 'side' || view === 'three', dir = flip ? -1 : 1;
    for (const L of [legL, legR]) {
      const s = walking ? Math.sin(w + (L.s > 0 ? Math.PI : 0)) : 0;
      const bend = walking ? Math.max(0, Math.cos(w + (L.s > 0 ? Math.PI : 0))) : 0;
      L.hip.rotation.set(0, 0, walking ? (side ? dir * 0.45 * s : L.s * 0.09 * Math.max(0, s)) : L.s * 0.04);
      L.knee.rotation.set(0, 0, walking && side ? -dir * 0.7 * bend : 0);
      L.ankle.rotation.set(0, 0, -(L.hip.rotation.z + L.knee.rotation.z));
      L.hip.position.set(L.s * 0.13, hipY + 0.04, -0.03);
    }
    const b = clamp01(p.bounce || 0), v = 2.1 * b * b - 1.1 * b, breath = Math.sin(t * 2.2);
    root.scale.set(1 - 0.08 * v, 1 + 0.14 * v, 1);
    root.position.y = (walking ? 0.03 * Math.abs(Math.sin(w)) : 0) + 0.1 * Math.max(0, v);
    body.rotation.z = (side ? -dir * lean : 0) + (walking ? 0.03 * Math.sin(w) : 0.012 * Math.sin(t * 0.9));
    torso.scale.y = torsoH * (1 + 0.012 * breath);
    for (const A of [armL, armR]) {
      A.shape('relaxed');
      const swing = walking ? (side ? dir * A.s * 0.5 : 0.18) * Math.sin(w) * A.s : 0;
      setArm(A, lerp(0.36 + 0.02 * breath, 2.55, up) + swing, lerp(-0.12, 0.45, up), up > 0.5 ? 0.02 : -0.02);
      if (up > 0.5) A.shape('open');
    }
    const g = p.gesture, k = sstep(p.g ?? 1);
    if (g === 'point') { setArm(armL, lerp(0.36, 1.55, k), lerp(-0.12, 0.05, k), 0.06); armL.shape('point'); }
    else if (g === 'beckon') { setArm(armL, lerp(0.36, 0.95, k), lerp(-0.12, 1.35 + 0.5 * Math.sin(t * 7), k), 0.06); armL.shape('open'); }
    else if (g === 'hands_mouth') for (const A of [armL, armR]) { setArm(A, lerp(0.36, 1.9, k), lerp(-0.12, 1.9, k), 0.12); A.shape('open'); } // hands to the cheeks, elbows out
    else if (g === 'shrug') for (const A of [armL, armR]) { setArm(A, lerp(0.36, 0.85, k), lerp(-0.12, 1.2, k), 0.04); A.shape('open'); }
    else if (g === 'knock') { setArm(armL, lerp(0.36, 1.1, k), lerp(-0.12, 1.3 + 0.25 * Math.abs(Math.sin(t * Math.PI * 2)), k), 0.06); armL.shape('fist'); }
    // the hand picture stays upright whatever the arm does (pointing hands follow the arm)
    for (const A of [armL, armR]) {
      A.pic.rotation.z = g === 'point' && A === armL ? 0 : -(A.sh.rotation.z + A.el.rotation.z + body.rotation.z) * (g === 'point' ? 0 : 0.6);
      A.pic.scale.x = Math.abs(A.pic.scale.x) * ((A === armL && g === 'point') ? -1 : A.s);
    }
    if (g === 'point') armL.pic.rotation.z = -(armL.sh.rotation.z + armL.el.rotation.z) - Math.PI * 0 ;
    if ((p.lantern || 0) > 0 && !g) setArm(armR, 1.15, 0.35, 0.06);
    head.rotation.z = (p.headTilt || 0) + (g === 'shrug' ? 0.15 * k : 0) + 0.012 * Math.sin(t * 0.7);
    head.position.y = neckY - hipY + 0.008 * breath - 0.06 * clamp01(p.lookDown || 0);
    group.updateMatrixWorld(true);
    const q = new THREE.Quaternion();
    for (let o = armR.hand; o && o !== group; o = o.parent) q.premultiply(o.quaternion);
    handR.quaternion.copy(q).invert(); handR.position.z = 0.04;
    let open = clamp01(p.talk || 0);
    if (open) open *= 0.3 + 0.7 * Math.abs(Math.sin(t * 11 + 1.3 * Math.sin(t * 5.3)));
    mouthLv = open < 0.14 ? 0 : open < 0.4 ? 1 : open < 0.7 ? 2 : 3;
    // marks around the head, from the feeling and the action (the face itself is never drawn over)
    const m = [...(MARKS[cur] || [])];
    if (b > 0.02) m.push('exclaim');
    if (g === 'shrug' && k > 0.5) m.splice(0, m.length, ...m.filter(x => x !== 'shock'), 'question');
    if (g === 'knock' && k > 0.5) m.push('knock');
    if (walking && lean > 0.15) m.push('dust');
    const hh2 = headH / 2, hx = head.position.x, hy = body.position.y + head.position.y + skull.position.y;
    // head centre and half size in the marks' design units (600 x 1000, soles at 975)
    marks.show(m, [300 + hx / SU, 975 - hy / SU, headW * 0.45 / SU, hh2 * 0.9 / SU], t, group.position.x > 0.3 ? -1 : 1);
    shadow.update(false);
    paint();
  }

  // sitting, seen from the front: thighs out to the sides, shins straight down
  function sit() {
    const side = view === 'side' || view === 'three', dir = flip ? -1 : 1;
    for (const L of [legL, legR]) {
      const a = side ? dir * 1.45 + L.s * 0.08 : L.s * 1.05;
      L.hip.rotation.z = a; L.knee.rotation.z = -a; L.ankle.rotation.z = 0;
      L.hip.position.z = 0.6; // in front of the seat
    }
  }

  // the drawings are unlit, so night scenes tint them
  const tint = mode => { const c = { night: '#9fabdc', red: '#e8a0a8', warm: '#ffedd6' }[mode] || '#f2f0ec'; for (const m of tinted) m.color.set(c); ink.color.set(INK); };

  setExpr('neutral'); pose({});
  return { group, head, setExpr, pose, look, sit, tint, handR, kind: data.name, setBackwardFeet() {}, parts: { torso, skull, armL, armR, legL, legR, root } };
}
