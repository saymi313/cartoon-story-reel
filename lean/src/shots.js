// Lean interpreter: turns TIMELINE (compiled from reel.json) into the SHOTS list main.js renders. No per-reel code.
import * as THREE from 'three';
import { TIMELINE } from './timeline.js';
import { makeChar } from './toon.js';
import { buildSet, makeProp, loadLogos, loadBackdrops, makeAtmos, makeShaft } from './sets.js';
import { layout, propSize } from './layout.js';
import { loadPuppet, makePuppet } from './puppet.js';

// "cast": {"ali": "hero"} draws that role with the character cut from characters/hero/
const CAST = TIMELINE.cast || {};
const sheets = {};
await Promise.all([...new Set(Object.values(CAST))].map(async n => { sheets[n] = await loadPuppet(n); }));
await loadBackdrops(TIMELINE.shots.map(s => s.set));
await loadLogos(TIMELINE.shots.flatMap(s => (s.props || []).filter(q => ['crest', 'flag', 'item'].includes(q.p)).map(q => `${q.p}-${q.text}`)));

const lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const L3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const pop = (t, t0, d = 0.45) => (t < t0 || t > t0 + d ? 0 : Math.sin(Math.PI * (t - t0) / d));
const DEG = Math.PI / 180;
const FACE = { cam: 0, right: Math.PI / 2, left: -Math.PI / 2, away: Math.PI, halfright: 0.6, halfleft: -0.6 };
// village spots and the room live in world.js; every other set is built on demand far to the side
const ORIGIN = { village: [0, 0, 2], tree: [0, 0, -10.8], room: [60, 0, -1.2] };
const extra = {}, atmos = {};
let shaft;

// camera presets: [distance, camera height, target height, fov, yaw degrees]. 'head'-relative heights use h.
const CAMS = {
  close: [4.1, 2.2, 1.9, 36, 6], medium: [7.3, 2.5, 1.7, 40, -10], wide: [8.8, 3.0, 1.8, 44, 8], low: [6.2, 0.8, 1.7, 42, -14],
  high: [7.6, 4.6, 1.3, 42, 16], feet: [2.9, 0.8, 0.25, 36, 0], side: [7.0, 2.2, 1.6, 42, 70], orbit: [7.0, 2.5, 1.65, 40, -28],
  push: [9.5, 2.6, 1.7, 40, 4], over: [6.0, 2.8, 1.8, 40, 24], prop: [3.6, 2.0, 1.2, 38, -8],
};

function placeAll(world, sh, t) {
  world.hideAll();
  for (const h of Object.values(held)) h.visible = false;
  const mode = sh.mode;
  world.setMode(mode === 'day' ? 'morning' : mode === 'warm' || (mode === 'golden' && sh.set === 'room') ? 'room' : mode, 1);
  world.moonBeam.visible = sh.set === 'tree';
  for (const s of Object.values(extra)) s.visible = false;
  for (const a of Object.values(atmos)) a.obj.visible = false;
  let O = ORIGIN[sh.set];
  if (sh.set === 'room') { world.room.group.visible = true; world.room.clock.group.visible = true; }
  if (!O) {
    O = [120, 0, 0];
    if (!extra[sh.set]) { extra[sh.set] = buildSet(sh.set); extra[sh.set].position.set(...O); world.root.add(extra[sh.set]); }
    extra[sh.set].visible = true;
  }
  if (sh.atmos) {
    const a = (atmos[sh.atmos] ||= makeAtmos(sh.atmos));
    if (!a.obj.parent) world.root.add(a.obj);
    a.obj.position.set(O[0], 0, O[2]); a.obj.visible = true; a.update(t);
  }
  const sun = world.root.children.find(o => o.isDirectionalLight && o.castShadow);
  if (mode === 'day') world.dim(0.68, 0.5);
  if (sun && !ORIGIN[sh.set]) { sun.position.set(O[0] - 7, 14, O[2] + 8); sun.target.position.set(O[0], 0, O[2]); sun.target.updateMatrixWorld(); }
  else if (sun) { sun.target.position.set(0, 0, -2); sun.target.updateMatrixWorld(); }
  shaft ||= makeShaft(); if (!shaft.parent) world.root.add(shaft);
  shaft.visible = !!sh.shaft; shaft.position.set(O[0] - 1.6, 4, O[2] - 1.2);
  return O;
}

function actor(world, a, O, t, sh) {
  const c = (world.chars[CAST[a.who] ? 'cast_' + a.who : a.who] ||= (() => { const n = CAST[a.who] ? makePuppet(sheets[CAST[a.who]]) : makeChar(a.who); world.root.add(n.group); return n; })());
  const does = a.do || [], u = (t - sh.t0) / (sh.t1 - sh.t0);
  const moving = does.includes('walk') || does.includes('run'), ry = FACE[a.face || 'cam'];
  const speed = does.includes('run') ? 2.6 : 1.1, d = moving ? speed * (t - sh.t0) - speed * (sh.t1 - sh.t0) / 2 : 0;
  c.group.visible = true;
  c.group.position.set(O[0] + a.lx + Math.sin(ry) * d, 0, O[2] + a.lz + Math.cos(ry) * d);
  if (!c.look) c.group.rotation.set(0, ry, 0);
  const ex = a.expr || 'neutral'; // the three drawn-face moods have near equivalents on the built-in faces
  c.setExpr(CAST[a.who] || c.card ? ex : { angry: 'stern', shocked: 'scared', crying: 'worried' }[ex] || ex);
  const gesture = does.find(x => ['point', 'beckon', 'hands_mouth', 'shrug', 'knock'].includes(x));
  const pose = { t, headTilt: 0.06 * Math.sin(t * 1.3 + (a.x || 0)) };
  if (moving) { pose.walk = (speed * (t - sh.t0) / 1.3) * Math.PI * 2 + 0.001; pose.lean = does.includes('run') ? 0.22 : 0.04; c.group.position.y = Math.abs(Math.sin(pose.walk)) * 0.06; }
  if (gesture) { pose.gesture = gesture; pose.g = ss(0.05, 0.35, u); }
  if (does.includes('talk')) pose.talk = 0.5 + 0.5 * Math.sin(t * 17) * Math.sin(t * 5.3);
  if (does.includes('react')) pose.bounce = pop(t, sh.t0 + 0.25);
  if (does.includes('armsUp')) pose.armsUp = 1;
  if (does.includes('lookDown')) pose.lookDown = ss(0, 0.6, u);
  if (does.includes('lantern')) pose.lantern = 0.85;
  if (does.includes('leanin')) pose.lean = 0.28 * ss(0.1, 0.6, u);
  if (ex === 'sleep' && c.card) pose.lie = 1; // a flat card lies down (in bed when the shot has one)
  c.pose(pose);
  c.tint?.(sh.mode);
  if (does.includes('sit') && c.sit) c.sit();
  else if (does.includes('sit')) {
    c.group.position.y -= 0.22;
    for (const leg of [c.parts.legL, c.parts.legR]) { leg.hip.rotation.x = -1.5; leg.knee.rotation.x = 1.5; }
  }
  if (a.hold) {
    const key = a.who + a.hold, h = (held[key] ||= makeProp(a.hold));
    // the hand grips the prop's middle: props are built standing on the ground (a phone's screen sits at y 1.3),
    // so measure the centre once, before the prop is attached, and offset by it
    if (!h.userData.mid) { h.parent?.remove(h); h.scale.setScalar(1); h.position.set(0, 0, 0); h.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(h); h.userData.mid = b.isEmpty() ? new THREE.Vector3() : b.getCenter(new THREE.Vector3()); }
    const k = Math.min(0.32, 0.45 / Math.max(0.01, propSize(a.hold).h)), m = h.userData.mid;
    c.handR.add(h); h.visible = true; h.scale.setScalar(k); h.position.set(-m.x * k, -m.y * k, (c.sit ? 0.08 : 0.22) - m.z * k);
  }
  move(c.group, a, t, sh.t0);
  c.group.userData.free = !!a.move; // someone flying or falling out of shot is meant to leave it
  if (does.includes('turn')) c.head.rotation.y = a.face === 'away' ? lerp(0, 2.4, ss(0.25, 0.65, u)) : lerp(-1.2, 0, ss(0.25, 0.65, u));
  if (does.includes('lantern')) { const L = world.lantern; c.handR.add(L.group); L.group.position.set(0, -(L.grip ?? 0.47), 0); L.group.visible = true; L.setLit(0.55 - 0.1 * Math.sin(t * 19)); }
  if (does.includes('backfeet')) { // read side-on: face 'right' or 'left', feet point the other way
    c.setBackwardFeet?.(true);
    for (const [leg, s] of [[c.parts.legL, -0.3], [c.parts.legR, 0.24]]) {
      leg.hip.rotation.x = s; leg.ankle.rotation.x = -s; leg.foot.scale.setScalar(1.5);
      for (const f of leg.foot.children) if (f.type === 'Group') f.rotation.y = Math.PI;
    }
  } else if (c.parts) { c.parts.legL.foot.scale.setScalar(1); c.parts.legR.foot.scale.setScalar(1); if (a.who === 'churail' || a.who === 'ammi') c.setBackwardFeet?.(false); }
  return c;
}

// an event: moves a prop or an actor, starting at its "at" time (compiled from the word it happens on)
function move(obj, e, t, t0) {
  if (!e.move) return;
  const at = e.at ?? t0 + 0.15, k = Math.min(1, Math.max(0, (t - at) / 0.7)), s = k * k * (3 - 2 * k), p = obj.position;
  const M = {
    fly: () => { p.y += 7 * k * k; p.x += 1.5 * k * k; obj.rotation.z += 2.5 * k; },
    fall: () => { p.y += 5 * (1 - k * k) + 0.25 * Math.abs(Math.sin(Math.max(0, t - at - 0.7) * 14)) * Math.exp(-6 * Math.max(0, t - at - 0.7)); },
    rise: () => { p.y -= 2.4 * (1 - s); },
    left: () => { p.x -= 5 * k * k; }, right: () => { p.x += 5 * k * k; }, enter: () => { p.x += 4.5 * (1 - s) * ((e.lx ?? 0) < 0 ? -1 : 1); },
    tip: () => { obj.rotation.z -= 1.5 * k * k; },
    spin: () => { obj.rotation.y += Math.max(0, t - at) * 5; },
    shake: () => { if (t > at) p.x += 0.09 * Math.sin(t * 47); },
    pop: () => { obj.scale.multiplyScalar(t < at ? 0.001 : 1 + 0.35 * Math.sin(Math.min(1, k * 1.4) * Math.PI) - (1 - Math.min(1, k * 2.5))); },
    vanish: () => { obj.scale.multiplyScalar(Math.max(0.001, 1 - s)); p.y += s; },
    grow: () => { obj.scale.multiplyScalar(1 + 1.3 * s); },
    open: () => {},
  };
  M[e.move]();
  obj.userData.open?.(e.move === 'open' ? s : 0);
}

const held = {};
const props = {};
function placeProps(world, sh, O, t) {
  for (const p of Object.values(props)) p.visible = false;
  for (const q of sh.props || []) {
    const key = q.p + (q.text || '') + (q.x || 0) + (q.z || 0);
    const g = (props[key] ||= makeProp(q.p, q.text));
    if (!g.parent) world.root.add(g);
    g.visible = true; g.position.set(O[0] + q.lx, q.y || 0, O[2] + q.lz);
    g.rotation.set(0, q.ry || 0, 0); g.userData.open?.(0);
    g.scale.setScalar((q.s || 1) * (1 + 0.25 * pop(t, sh.t0 + 0.1, 0.35)));
    move(g, q, t, sh.t0);
  }
}

let flashEl;
function flash(t) {
  if (!flashEl) { flashEl = document.createElement('div'); flashEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen'; document.querySelector('#gl').after(flashEl); }
  const hit = TIMELINE.flashes.find(f => t >= f.t && t < f.t + 0.3);
  flashEl.style.background = hit ? hit.color : 'transparent';
  flashEl.style.opacity = hit ? String(0.85 * (1 - (t - hit.t) / 0.3)) : '0';
}

// the headline sits over the first 2.5 s, fully visible from frame one (it is the cover too)
let headEl;
function headline(t) {
  if (!TIMELINE.headline) return;
  if (!headEl) {
    headEl = document.createElement('div');
    headEl.textContent = TIMELINE.headline.toUpperCase();
    headEl.style.cssText = 'position:absolute;left:6%;right:6%;top:9%;z-index:5;pointer-events:none;text-align:center;font:900 8.5vmin/1.1 Montserrat,Arial,sans-serif;color:#ffe14d;-webkit-text-stroke:1.4vmin #000;paint-order:stroke fill';
    document.querySelector('#gl').parentElement.appendChild(headEl);
  }
  headEl.style.display = t < 2.5 ? 'block' : 'none';
}

export const SHOTS = TIMELINE.shots.map(sh => ({
  name: sh.name, t0: sh.t0, t1: sh.t1, mode: sh.mode,
  apply(world, t, u) {
    const O = placeAll(world, sh, t);
    layout(sh, extra[sh.set]?.userData.solids);
    const who = (sh.actors || []).map(a => actor(world, a, O, t, sh));
    placeProps(world, sh, O, t);
    flash(t);
    headline(t);
    const fi = Math.max(0, (sh.actors || []).findIndex(a => a.who === sh.on));
    const prop = (sh.props || []).find(q => q.p === sh.on);
    const focusObj = prop ? [O[0] + prop.lx, 0, O[2] + prop.lz] : who[fi] ? who[fi].group.position.toArray() : [O[0], 0, O[2]];
    let [d, cy, ty, fov, yaw] = CAMS[sh.cam];
    if (prop) { const z = prop.s || 1; cy += 0.1; ty = (sh.cam === 'high' ? 0.9 : prop.p === 'sign' ? 1.6 : 0.95) * z; d = Math.max(d, 5.4) * z * 1.1; }
    // group shots: aim at the middle of everyone and step back until all of them fit the narrow 9:16 frame
    let midX = null, crowded = false;
    if (['medium', 'wide', 'high', 'low'].includes(sh.cam)) {
      const xs = [...sh.actors, ...(sh.props || [])].filter(e => e.lx !== undefined && !['sun', 'moon', 'bulb'].includes(e.p)).flatMap(e => [e.lx - (e.hw || 0.6), e.lx + (e.hw || 0.6)]);
      if (xs.length > 1) {
        const half = (Math.max(...xs) - Math.min(...xs)) / 2 + 0.15;
        midX = O[0] + (Math.max(...xs) + Math.min(...xs)) / 2;
        crowded = half > 1.5;
        d = Math.max(d, Math.min(13, half / (Math.tan(fov * DEG / 2) * 0.5625)));
      }
    }
    if (sh.set === 'room' && sh.cam !== 'close') { d = Math.min(d, 5.2); fov = 46; ty = Math.min(ty, 1.55); }
    const dur = sh.t1 - sh.t0, k = 0.35 * ss(0, 1, u) + 0.65 * u;
    // punch-in: a hard cut to a tighter framing inside longer shots keeps something changing every 1-1.5 s
    const punched = !prop && !crowded && dur > 2 && u > 0.55 && !['feet', 'push'].includes(sh.cam);
    const easeOut = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    const arrive = easeOut((t - sh.t0) / 0.33);                       // ~10 frames, fastest on the first
    const punch = punched ? easeOut((t - sh.t0 - 0.55 * dur) / 0.27) : 0; // ~8 frames
    let dist = d * (sh.cam === 'push' ? lerp(1, 0.48, k) : lerp(1.08, 0.9, k) + 0.14 * (1 - arrive));
    dist *= 1 - (['medium', 'wide'].includes(sh.cam) ? 0.12 : 0.26) * punch; yaw *= 1 - 1.6 * punch; ty += 0.12 * punch;
    let yawR = (yaw + 6 * (1 - arrive)) * DEG + (sh.cam === 'orbit' ? 0.9 * k : 0.3 * (k - 0.5));
    const side = sh.cam === 'side' || sh.cam === 'over' ? 1 : 0;
    // a close-up on a cut-out face: step back and aim low, so the face sits above the caption and under the headline
    if (sh.cam === 'close' && !prop && who[fi]?.look) { dist *= 1.25; ty -= 0.5; cy -= 0.5; }
    const target = [midX ?? focusObj[0], ty, focusObj[2]];
    let pos = [target[0] + Math.sin(yawR) * dist, lerp(cy, cy + 0.12, side ? 0 : k), target[2] + Math.cos(yawR) * dist];
    const kf = Math.floor((t - sh.t0) * 30 + 1e-6);
    const shake = (sh.fx || []).some(f => f === 'shake' || f === 'impact') && kf >= 0 && kf < 7 ? (1 - kf / 7) * (kf % 2 ? -1 : 1) : 0;
    pos = [pos[0] + 0.18 * shake, pos[1] + 0.09 * shake, pos[2]];
    // cut-out characters turn to the camera once it is placed, then re-take their pose for that view
    (sh.actors || []).forEach((a, n) => { if (who[n].look) { who[n].look(pos, FACE[a.face || 'cam']); actor(world, a, O, t, sh); who[n].look(pos, FACE[a.face || 'cam']); } });
    const i = TIMELINE.shots.indexOf(sh);
    return { pos, target, fov, roll: ((i % 2 ? 4.5 : -4.5) * (0.8 + 0.2 * k) + 3 * shake) * DEG, focus: Math.hypot(pos[0] - target[0], pos[1] - target[1], pos[2] - target[2]), aperture: sh.cam === 'close' ? 0.75 : ['wide', 'high'].includes(sh.cam) ? 0.12 : 0.5,
      grade: ['dread', 'tension'].includes(sh.mood) && sh.mode === 'night' ? 'night_dark' : ['dread', 'tension'].includes(sh.mood) && sh.mode === 'warm' ? 'room_dark' : sh.mode === 'warm' ? 'room' : sh.mode };
  },
}));
