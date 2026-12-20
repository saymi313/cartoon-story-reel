// Spacing: nothing may pass through anything else. Each shot's actors and props get a free spot on the floor,
// found once per shot (so nothing slides during it). The framed subject is placed first and keeps its spot.
import * as THREE from 'three';
import { makeProp } from './sets.js';

const AIR = ['sun', 'moon', 'bulb']; // hang above everyone
const WALL = { village: 2.1, tree: 4, room: 2.8 }; // how far sideways a set allows; others 4
const FACE = { cam: 0, right: Math.PI / 2, left: -Math.PI / 2, away: Math.PI, halfright: 0.6, halfleft: -0.6 };
const sizes = {};
export function propSize(name, text) {
  return (sizes[name] ||= (() => {
    const b = new THREE.Box3().setFromObject(makeProp(name, text));
    return { hx: Math.max(-b.min.x, b.max.x), hz: Math.max(-b.min.z, b.max.z), h: b.max.y };
  })());
}

export function layout(sh, solids = []) {
  if (sh.laid) return;
  sh.laid = true;
  const dur = sh.t1 - sh.t0, items = [];
  const onActor = (sh.actors || []).some(a => a.who === sh.on), onProp = (sh.props || []).some(p => p.p === sh.on);
  (sh.actors || []).forEach((a, i) => {
    const does = a.do || [], it = { e: a, x: a.x || 0, z: a.z || 0, hx: ['armsUp', 'point', 'beckon'].some(x => does.includes(x)) ? 0.95 : 0.66, hz: 0.5, rank: a.who === sh.on || (!onActor && !onProp && i === 0) ? 0 : 1 };
    if (does.includes('walk') || does.includes('run')) { // the whole walking path must be clear
      const half = (does.includes('run') ? 2.6 : 1.1) * dur / 2, ry = FACE[a.face || 'cam'];
      a.sweep = Math.abs(Math.sin(ry)) * half; it.hx += a.sweep; it.hz += Math.abs(Math.cos(ry)) * half;
    }
    items.push(it);
  });
  const sitter = items.find(it => (it.e.do || []).includes('sit') || it.e.expr === 'sleep'); // a sleeper lies on the bed
  const under = [];
  for (const q of sh.props || []) {
    const z = propSize(q.p, q.text), s = q.s || 1;
    if (AIR.includes(q.p)) { q.lx = q.x || 0; q.lz = q.z || 0; continue; }
    if (sitter && (q.p === 'chair' || q.p === 'bed')) { under.push(q); continue; } // sitting on it is the point
    items.push({ e: q, x: q.x || 0, z: q.z || 0, hx: z.hx * s + (q.move === 'tip' ? z.h * s * 0.5 : 0), hz: z.hz * s, rank: q.p === sh.on ? 0 : 2 });
  }
  items.sort((a, b) => a.rank - b.rank);
  const placed = [...solids], lim = WALL[sh.set] ?? 4;
  const main = items[0];
  const free = (it, x, z) => placed.every(p => Math.abs(x - p.x) >= it.hx + p.hx || Math.abs(z - p.z) >= it.hz + p.hz)
    // and nothing stands between the camera and the framed subject
    && !(main && it !== main && z > main.z + 0.3 && Math.abs(x - main.x) < it.hx + 0.45);
  for (const it of items) {
    let spot = null;
    const side = it.x < 0 ? -1 : 1;
    search: for (let back = 0; back <= 5.6; back += 0.5) {
      for (let k = 0; k <= 40; k++) {
        const x = it.x + (k % 2 ? 1 : -1) * side * Math.ceil(k / 2) * 0.2, z = it.z - back;
        if (Math.abs(x) <= Math.max(lim, Math.abs(it.x)) && free(it, x, z)) { spot = [x, z]; break search; }
      }
    }
    [it.x, it.z] = spot || [it.x, it.z - 6];
    placed.push(it);
    it.e.lx = it.x; it.e.lz = it.z; it.e.hw = it.hx;
  }
  for (const q of under) { q.lx = sitter.e.lx; q.lz = sitter.e.lz; q.ry = FACE[sitter.e.face || 'cam']; }
}
