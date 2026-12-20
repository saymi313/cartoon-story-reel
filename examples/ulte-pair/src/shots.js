// src/shots.js (Agent C): the fixed shot list, character staging and cameras.
// Every apply() is a pure function of t: hideAll() first, then place everything it needs, then return a Cam.

const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = x => Math.min(1, Math.max(0, x));
const ss = (e0, e1, x) => { const k = clamp01((x - e0) / (e1 - e0)); return k * k * (3 - 2 * k); };
const L3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// Camera ease that never stops: a smoothstep blended with linear, so the speed at the ends stays at ~40%,
// and u outside 0..1 (the dissolve overlap) keeps moving along the same line.
const glide = u => 0.35 * ss(0, 1, u) + 0.65 * u;
// deterministic value noise
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = x => { const i = Math.floor(x), f = x - i, w = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), w); };
const flicker = (t, depth = 0.35) => 1 - depth * (0.6 * noise(t * 9) + 0.4 * noise(t * 23 + 7));
const DEG = Math.PI / 180;
const cam = (pos, target, fov, roll, focus, aperture) => ({ pos, target, fov, roll, focus, aperture });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const face = (dx, dz) => Math.atan2(dx, dz); // group rotation.y so a character faces (dx, dz)

// lantern placement helpers
function lanternInHand(world, ch) {
  const L = world.lantern;
  ch.handR.add(L.group);
  L.group.position.set(0, -(L.grip ?? 0.47), 0); // hang the lamp below the fist by its hoop handle
  L.group.rotation.set(0, 0, 0);
  L.group.visible = true;
}
function lanternAt(world, L, x, y, z, ry = 0) {
  L.group.position.set(x, y, z); L.group.rotation.set(0, ry, 0); L.group.visible = true;
}

// Ali's walk along the lane (toward -z). Speed ~1.15 m/s, one full stride cycle per 1.3 m.
const STRIDE = 1.3;
function walkAli(world, x, z, distWalked, lantern = 0.85, speedK = 1) {
  const a = world.chars.ali;
  a.group.visible = true;
  a.group.position.set(x, Math.abs(Math.sin((distWalked / STRIDE) * Math.PI * 2)) * 0.04 * speedK, z);
  a.group.rotation.y = Math.PI;
  a.pose({ walk: (distWalked / STRIDE) * Math.PI * 2 * speedK + (speedK > 0 ? 0.0001 : 0), lantern, lean: 0.04 * speedK });
  return a;
}
function placeChurail(world, rotY = Math.PI) {
  const c = world.chars.churail;
  c.group.visible = true;
  c.group.position.set(0, 0, -10.8);
  c.group.rotation.y = rotY;
  c.pose({ walk: 0, lantern: 0, lean: 0, armsUp: 0, lookDown: 0 });
  c.setExpr('blank');
  return c;
}

export const SHOTS = [
  {
    // S1: low push past the lit lantern on the charpai, focus racks to the tiny white figure under the peepal tree.
    name: 'S1', t0: 0.0, t1: 2.0, mode: 'night',
    apply(world, t, u) {
      world.hideAll(); world.setMode('night', 1);
      lanternAt(world, world.lantern, -1.45, 0.55, 8.05, 0.4);
      world.lantern.setLit(0.62 * flicker(t, 0.18));
      const c = placeChurail(world);
      c.pose({ lookDown: 0.15 });
      world.chars.elder.group.visible = false;
      const k = glide(u);
      const pos = L3([-1.55, 0.88, 9.6], [-0.45, 1.4, 7.4], k);
      const target = L3([-0.85, 1.25, -4], [-0.05, 2.4, -14], k);
      const near = dist(pos, [-1.45, 0.78, 8.05]), far = dist(pos, [0, 1.8, -10.8]);
      const focus = lerp(near, far, ss(0.2, 0.6, u));
      return cam(pos, target, 50, lerp(-4, 3, k) * DEG, focus, lerp(1.1, 0.7, k));
    },
  },
  {
    // S1b: the elder in front of his courtyard door under the hanging lamp, stern, wagging his finger at camera.
    name: 'S1b', t0: 2.0, t1: 3.35, mode: 'night',
    apply(world, t, u) {
      world.hideAll(); world.setMode('night', 1);
      const e = world.chars.elder;
      e.group.visible = true;
      e.group.position.set(2.2, 0, 9.0);
      e.group.rotation.y = -Math.PI / 2 + 0.12; // faces the lane (-x), turned a touch toward camera
      e.setExpr('stern');
      e.pose({ wag: t * 13, lean: 0.06 });
      // the charpai lantern still sits behind the camera; keep it lit so its warmth spills
      lanternAt(world, world.lantern, -1.45, 0.55, 8.05, 0.4);
      world.lantern.setLit(0.62 * flicker(t, 0.18));
      const k = glide(u);
      const head = [2.2, 2.05, 9.0];
      const pos = L3([-2.3, 1.7, 10.5], [-0.9, 1.95, 9.35], k);
      const target = L3([2.2, 1.7, 8.85], [2.2, 1.85, 8.95], k);
      return cam(pos, target, 46, lerp(4.5, 3, k) * DEG, dist(pos, head), 0.75);
    },
  },
  {
    // S2: 3/4 side track as Ali walks down the lane with the lantern held up; wall behind him, the moon over the roofs.
    name: 'S2', t0: 3.35, t1: 5.8, mode: 'night',
    apply(world, t, u) {
      world.hideAll(); world.setMode('night', 1);
      const d = (t - 3.35) * 1.15; // metres walked in this shot
      const z = 1.8 - d, x = -0.45;
      const a = walkAli(world, x, z, d + 0.3, 1.0);
      a.setExpr('neutral');
      lanternInHand(world, a);
      world.lantern.setLit(0.55 * flicker(t, 0.15));
      const k = glide(u);
      const pos = [lerp(3.1, 2.8, k), lerp(1.75, 1.95, k), z + lerp(-1.3, -2.0, k)];
      const target = [x + 0.1, 1.7, z - 0.1];
      return cam(pos, target, 52, lerp(3, 5, k) * DEG, dist(pos, [x, 2.0, z]), 0.55);
    },
  },
  {
    // S3: over Ali's shoulder (he is a blurred shape at frame left), pushing toward the churail under the peepal in a moonbeam.
    name: 'S3', t0: 5.8, t1: 7.95, mode: 'night',
    apply(world, t, u) {
      world.hideAll(); world.setMode('night', 1);
      const d = (t - 5.8) * lerp(0.55, 0.25, clamp01(u));
      const z = -3.1 - d, x = -0.15;
      const a = walkAli(world, x, z, d + 1.0, 0.7, 0.7);
      a.setExpr('worried');
      lanternInHand(world, a);
      world.lantern.setLit(flicker(t, 0.2));
      placeChurail(world);
      const k = glide(u);
      const pos = [lerp(0.8, 0.55, k), lerp(2.75, 2.45, k), z + lerp(2.8, 1.0, k)];
      const target = [lerp(0.15, 0.05, k), lerp(1.75, 1.6, k), -10.8];
      return cam(pos, target, lerp(44, 36, k), lerp(2, 5, k) * DEG, dist(pos, [0, 1.6, -10.8]), 0.7);
    },
  },
  {
    // S4: frontal close-up of Ali stopping dead, terrified, lit from below by the lantern.
    name: 'S4', t0: 7.95, t1: 9.0, mode: 'night',
    apply(world, t, u) {
      world.hideAll(); world.setMode('night', 1);
      const stop = ss(-0.1, 0.45, u); // he stops in the first half of the shot
      const d = 0.4 * (1 - Math.pow(1 - clamp01(u / 0.45), 2)) * 0.6;
      const a = walkAli(world, -0.15, -4.25 - d, 2.0 + d, lerp(0.7, 0.5, stop), 1 - stop);
      a.setExpr('terrified');
      a.pose({ walk: lerp(1.2, 0, stop), lantern: lerp(0.7, 0.52, stop), lean: lerp(0.04, -0.1, stop), armsUp: 0.12 * stop });
      lanternInHand(world, a);
      world.lantern.setLit(flicker(t, 0.25));
      placeChurail(world);
      const k = glide(u);
      const az = -4.25 - d;
      const head = [-0.15, 2.15, az];
      const pos = [lerp(0.4, 0.0, k), lerp(1.9, 2.12, k), az - lerp(3.2, 1.95, k)];
      const target = [-0.1, lerp(1.9, 2.0, k), az];
      return cam(pos, target, 44, lerp(-6, -3, k) * DEG, dist(pos, head), 0.6);
    },
  },
  {
    // S5: tilt down her back to the ground in the warm lantern pool: the BACKWARD feet. Night going to red.
    name: 'S5', t0: 9.0, t1: 10.55, mode: 'night',
    apply(world, t, u) {
      world.hideAll();
      world.setMode('red', 0.6 * ss(0.45, 1.0, u));
      const c = placeChurail(world);
      void c;
      // the lantern (Ali's, held just out of frame) comes down to the ground behind her
      const low = ss(0, 0.8, u);
      lanternAt(world, world.lantern, 0.62, lerp(0.95, 0.06, low), lerp(-8.85, -9.2, low), 0.5);
      world.lantern.setLit(flicker(t, 0.3));
      const k = glide(u);
      const pos = L3([0.32, 2.75, -7.55], [0.18, 1.45, -8.05], k);
      const target = L3([0.0, 2.1, -10.8], [0.0, 0.12, -10.45], k);
      const focus = dist(pos, target);
      return cam(pos, target, 46, lerp(2, -3, k) * DEG, focus, 0.75);
    },
  },
  {
    // S5b: the body stays still, her head turns 180 degrees to face camera: evil grin, red eyes. The lantern flickers and dies.
    name: 'S5b', t0: 10.55, t1: 12.0, mode: 'red',
    apply(world, t, u) {
      world.hideAll();
      world.setMode('red', lerp(0.6, 1, ss(0, 0.3, u)));
      const c = placeChurail(world);
      const turn = Math.pow(ss(0.03, 0.42, u), 1.2); // ease in harder than out
      c.head.rotation.y = Math.PI * turn;
      c.setExpr(turn > 0.4 ? 'grin' : 'blank');
      // the lantern sits on the ground behind her in the pool, sputtering out
      lanternAt(world, world.lantern, 0.62, 0.06, -9.2, 0.5);
      const die = 1 - ss(0.7, 0.93, u);
      const stutter = u > 0.55 ? (noise(t * 31) > 0.55 ? 0.25 : 1) : 1;
      world.lantern.setLit(Math.max(0, flicker(t, 0.55) * die * stutter));
      const k = glide(u);
      const head = [0, 2.2, -10.8];
      const pos = L3([0.55, 1.95, -6.7], [0.1, 2.15, -8.4], k);
      const target = L3([0.05, 1.85, -10.8], [0.0, 2.05, -10.8], k);
      return cam(pos, target, 44, lerp(3, 6, k) * DEG, dist(pos, head), 0.8);
    },
  },
  {
    // S6: morning, a slow rotating, descending top-down over the lane by the tree: the dropped lantern, a trail of
    // BACKWARD footprints to the tree, two villagers at the frame edge staring down. The last 0.6 s pushes into the lantern.
    name: 'S6', t0: 12.0, t1: 15.0, mode: 'morning',
    apply(world, t, u) {
      world.hideAll(); world.setMode('morning', 1);
      const D = world.lanternDropped;
      const lp = [0.45, 0.13, -5.9];
      D.group.visible = true;
      D.group.position.set(lp[0], lp[1], lp[2]);
      D.group.rotation.set(0, 0.6, Math.PI / 2); // lying on its side
      D.setLit(0); D.group.scale.setScalar(1.7);
      world.footprints.visible = true;
      for (const w of world.treeWires) w.visible = false;
      const va = world.chars.villagerA, vb = world.chars.villagerB;
      va.group.visible = vb.group.visible = true;
      va.group.position.set(-1.25, 0, -6.7); va.group.rotation.y = face(1.1, 1.0);
      vb.group.position.set(1.35, 0, -8.0); vb.group.rotation.y = face(-1.1, 1.0);
      va.setExpr('worried'); vb.setExpr('worried');
      va.pose({ lookDown: 1, lean: 0.12, armsUp: 0.0 });
      vb.pose({ lookDown: 1, lean: 0.1, armsUp: 0.15 });

      // near top-down orbit (about 75 degrees down), slowly rotating and descending; the canopy edge hangs at the top
      const k = glide(u);
      const cx = 0.1, cz = -7.3;
      const ang = lerp(-0.45, 0.4, k), h = lerp(5.0, 4.4, k), off = lerp(1.4, 1.1, k);
      // a steep high angle down the trail (faces visible, like the reference's top-down), slowly orbiting and sinking
      void cx; void cz; void ang; void h; void off;
      const topPos = [lerp(-0.9, 0.9, k), lerp(4.9, 4.3, k), lerp(-2.3, -2.9, k)];
      const topTgt = [lerp(0.0, 0.25, k), 0.4, -8.0];
      // final 0.6 s: push into the dropped lantern, ending on S1's opening framing
      // (lamp large in the lower left, looking down the lane, footprints leading to the tree)
      const endPos = [lp[0] - 0.05, lp[1] + 0.62, lp[2] + 1.55];
      const endTgt = [lp[0] + 0.7, lp[1] - 2.2, lp[2] - 13];
      const p = ss(0.55, 0.97, u);
      const pe = 0.5 * p * p * (3 - 2 * p) + 0.5 * p;
      const pos = L3(topPos, endPos, pe);
      const target = L3(topTgt, endTgt, pe);
      const fov = lerp(56, 50, pe);
      const focus = lerp(dist(topPos, [lp[0], 0, lp[2]]), dist(endPos, lp), pe);
      return cam(pos, target, fov, lerp(lerp(-2, 3, k), -2.5, pe) * DEG, focus, lerp(0.5, 0.9, pe));
    },
  },
];
