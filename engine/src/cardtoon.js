// Flat 2D cartoon characters drawn on a canvas (bean heads, plum ink, painted crescent shading, 14 expressions).
// Ported from the cartoon-3d-short skill (toon.ts). Design space 600 x 1000 units, soles at y = 975.
// Original code: Copyright (c) 2026 Mr omi, MIT License (see THIRD_PARTY.md). Changes: kameez, drape, beard, pagri, topi, dupatta,
// talking mouths and named arm poses.
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
const INK = "#241726";
const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
const SH_SKIN = [0.96, 0.86, 0.84];
const SH_CLOTH = [0.64, 0.66, 0.74];
const SH_FELT = [0.62, 0.62, 0.7];
const rad = (d) => d * Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mul = (c, m) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v, k) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch(n >> 16 & 255, m[0])}${ch(n >> 8 & 255, m[1])}${ch(n & 255, m[2])}`;
};
const shade = (c, k) => mul(c, [k, k, k]);
const mix = (a, b, t) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round((A >> s & 255) * (1 - t) + (B >> s & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
const rnd = (seed, k) => {
  const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const rotPts = (pts, a, cx, cy) => pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q, a, c) => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const curve = (a, k, b, n = 10) => {
  const c = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};
const RIFLEMAN = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
const OFFICER = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
const KID = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
const PARENT = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];
const soldier = (v = 0, extra = {}) => {
  const o = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};
const townsfolk = (v = 0) => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};
class Pen {
  constructor(g) {
    __publicField(this, "g");
    __publicField(this, "ol", 12);
    /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
    __publicField(this, "rot", null);
    this.g = g;
  }
  P(x, y) {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts, close) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => {
      const [x, y] = this.P(p[0], p[1]);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts, fill, ol) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = INK;
      g.lineJoin = "round";
      g.stroke();
    }
  }
  ell(cx, cy, rx, ry, fill, ol, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts, fill, w, ink = true) {
    const g = this.g;
    g.lineCap = "round";
    g.lineJoin = "round";
    if (ink) {
      this.path(pts, false);
      g.strokeStyle = INK;
      g.lineWidth = w + 2 * this.ol * 0.9;
      g.stroke();
    }
    this.path(pts, false);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke();
  }
  stroke(pts, w, fill = INK) {
    const g = this.g;
    g.lineCap = "round";
    g.lineJoin = "round";
    this.path(pts, false);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke();
  }
  arc(cx, cy, rx, ry, a0, a1, w, fill = INK) {
    const pts = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + (a1 - a0) * i / 24)), cy + ry * Math.sin(rad(a0 + (a1 - a0) * i / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx, cy, r, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath();
    this.g.arc(x, y, r, 0, Math.PI * 2);
    this.g.fillStyle = fill;
    this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts, fn) {
    const g = this.g;
    g.save();
    this.path(pts, true);
    g.clip();
    fn();
    g.restore();
  }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts, base, shadow, light, R, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
    }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base);
    gr.addColorStop(r0 / r1, base);
    gr.addColorStop(1, shadow);
    this.path(pts, true);
    g.fillStyle = gr;
    g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts, base, shadow, light, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
      const d = x * dx + y * dy;
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
    }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base);
    gr.addColorStop(flat, base);
    gr.addColorStop(1, shadow);
    this.path(pts, true);
    g.fillStyle = gr;
    g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts, w0, thick, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
    }
    const out = [], inn = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0];
      const l = Math.hypot(nx, ny) || 1;
      nx /= l;
      ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]);
      inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r) => {
      r.forEach(([x0, y0], i) => {
        const [x, y] = this.P(x0, y0);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
      g.closePath();
    };
    g.beginPath();
    trace(out);
    trace(inn.reverse());
    g.fillStyle = col;
    g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts, fill, w, rim, cap = "butt") {
    const g = this.g;
    g.lineCap = cap;
    g.lineJoin = "round";
    this.path(pts, false);
    g.strokeStyle = INK;
    g.lineWidth = w + 2 * rim;
    g.stroke();
    this.path(pts, false);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke();
    g.lineCap = "round";
  }
}
const ellPts = (cx, cy, rx, ry, a0 = 0, a1 = 360, rot = 0, n = 48) => {
  const r = rad(rot), pts = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + (a1 - a0) * i / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};
const rrect = (x0, y0, x1, y1, r, n = 8) => {
  const pts = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + 90 * i / n)), cy + r * Math.sin(rad(a + 90 * i / n))]);
  return pts;
};
const taper = (p, a, b, wa, wb, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([
    [a[0] + nx * wa / 2, a[1] + ny * wa / 2],
    [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2],
    [a[0] - nx * wa / 2, a[1] - ny * wa / 2]
  ], col, 0);
  p.dot(a[0], a[1], wa / 2, col);
  p.dot(b[0], b[1], wb / 2, col);
};
const blobPts = (cx, cy, B, n = 72) => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};
const headBlob = (seed, a = 118, facing = 0) => ({
  a,
  b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5),
  nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)),
  noise: 8e-3,
  seed
});
const thickAngle = (light) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);
const FACE = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  // story moods (brow: [inner, outer], + = down; brow2 = the other side when they differ)
  happy: { eye: ["happy", "happy"], brow: [-4, -3], mouth: "grin" },
  angry: { eye: ["angry", "angry"], brow: [9, -5], mouth: "gritted" },
  furious: { eye: ["angry", "angry"], brow: [10, -6], mouth: "yell" },
  scared: { eye: ["wide", "wide"], brow: [-9, 1], mouth: "wave" },
  worried: { eye: ["dot", "dot"], brow: [-8, 3], mouth: "frown" },
  crying: { eye: ["squeeze", "squeeze"], brow: [-9, 3], mouth: "wail" },
  sleep: { eye: ["shut", "shut"], brow: [-1, 0], mouth: "talk1" },
  yawn: { eye: ["squeeze", "squeeze"], brow: [-7, -3], mouth: "yawn" },
  evil: { eye: ["lid", "lid"], brow: [8, -7], mouth: "evil" },
  surprised: { eye: ["wide", "wide"], brow: [-8, -8], mouth: "O" },
  confused: { eye: ["dot", "small"], brow: [-8, -8], brow2: [3, 0], mouth: "smirk" },
  relieved: { eye: ["shut", "shut"], brow: [-5, 0], mouth: "smileWide" }
};
const halfLid = (k) => k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k;
const eyeKind = (k, lid) => lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" && k !== "shut" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b) => b === true ? 1 : Number(b) || 0;
const eye = (p, kind, x, ey, u, side, look, skin) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot":
      p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0);
      break;
    case "small":
      p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0);
      break;
    case "lid":
      p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180);
      p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw);
      break;
    case "slit":
      p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180);
      p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw);
      break;
    case "happy":
      p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw);
      break;
    case "shut":
      p.arc(x, ey - 3 * u, 8 * u, 5 * u, 25, 155, lw);
      break;
    case "angry": // half disc under a lid that slants down toward the nose
      p.poly([[lx - 7 * u, ey - u - side * 2.6 * u], [lx + 7 * u, ey - u + side * 2.6 * u], [lx + 4.5 * u, ey + 4.2 * u], [lx, ey + 5.6 * u], [lx - 4.5 * u, ey + 4.2 * u]], INK, 0);
      p.stroke([[x - 9 * u, ey - u - side * 3.4 * u], [x + 9 * u, ey - u + side * 3.4 * u]], lw);
      break;
    case "wide":
      p.ell(x, ey, 8.6 * u, 9.6 * u, WHITE, 2.6 * u);
      p.dot(lx - side * u, ey + u, 2.6 * u);
      break;
    case "dash":
      p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw);
      break;
    case "squeeze":
      p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw);
      break;
    case "shock":
    case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u);
      p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") {
        p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360);
        p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u);
      }
      break;
    default: {
      const s = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};
const dmouth = (p, mx, y, rx, ry, u, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};
const mouth = (p, kind, mx, my, u, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash":
      p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw);
      break;
    case "frown":
      p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw);
      break;
    case "smirk":
      p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw);
      break;
    case "smile":
      p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw);
      break;
    case "smileWide":
      p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw);
      break;
    case "grin":
      dmouth(p, mx, my - u, 12 * u * k, 8 * u, u);
      break;
    case "laugh":
      dmouth(p, mx, my, 16 * u * k, 11 * u, u, true);
      break;
    case "gritted": // teeth clenched, corners pulled down
      p.poly([[mx - 11 * u * k, my - 3 * u], [mx, my - 5 * u], [mx + 11 * u * k, my - 3 * u], [mx + 13 * u * k, my + 5 * u], [mx, my + 3 * u], [mx - 13 * u * k, my + 5 * u]], WHITE, 3 * u);
      p.stroke([[mx - 11.5 * u * k, my + u], [mx, my - u], [mx + 11.5 * u * k, my + u]], 1.6 * u);
      break;
    case "yell":
      p.ell(mx, my + 3 * u, 11 * u * k, 10 * u, MOUTH, 3.2 * u);
      p.ell(mx, my + 9 * u, 6 * u * k, 3 * u, TONGUE, 0);
      p.poly([[mx - 7 * u * k, my - 5.5 * u], [mx + 7 * u * k, my - 5.5 * u], [mx + 7 * u * k, my - 2.5 * u], [mx - 7 * u * k, my - 2.5 * u]], WHITE, 0);
      break;
    case "wail":
      p.poly([[mx - 13 * u * k, my + 7 * u], [mx - 9 * u * k, my - u], [mx, my - 4 * u], [mx + 9 * u * k, my - u], [mx + 13 * u * k, my + 7 * u], [mx, my + 4.5 * u]], MOUTH, 3 * u);
      break;
    case "yawn":
      p.ell(mx, my + 3 * u, 8 * u * k, 12 * u, MOUTH, 3.2 * u);
      p.ell(mx, my + 10 * u, 4.5 * u * k, 3 * u, TONGUE, 0);
      break;
    case "evil": // a wide, sharp grin
      p.poly([[mx - 17 * u * k, my - 6 * u], [mx, my - 1.5 * u], [mx + 17 * u * k, my - 6 * u], [mx + 9 * u * k, my + 6 * u], [mx, my + 8 * u], [mx - 9 * u * k, my + 6 * u]], MOUTH, 3 * u);
      p.poly([[mx - 12 * u * k, my - 3.6 * u], [mx, my - 0.4 * u], [mx + 12 * u * k, my - 3.6 * u], [mx + 8 * u * k, my + 0.8 * u], [mx, my + 2.6 * u], [mx - 8 * u * k, my + 0.8 * u]], WHITE, 0);
      break;
    case "talk1":
      p.ell(mx, my + u, 6 * u * k, 4 * u, MOUTH, 3 * u);
      break;
    case "talk2":
      p.ell(mx, my + 2 * u, 8 * u * k, 7 * u, MOUTH, 3.2 * u);
      break;
    case "o":
      p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u);
      break;
    case "O":
      p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u);
      break;
    case "wave": {
      const s = [];
      for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]);
      p.stroke(s, 3 * u);
      break;
    }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick":
      p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw);
      p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u);
      break;
  }
};
const TALK = [null, "talk1", "talk2", "O"];
/** a sweat drop: a small white teardrop with a thin ink edge (a pale blue dot read as an earring at night) */
const sweat = (p, x, y, u) => p.poly([[x, y - 7 * u], [x + 3.6 * u, y + 1 * u], [x + 2.6 * u, y + 4.6 * u], [x, y + 5.8 * u], [x - 2.6 * u, y + 4.6 * u], [x - 3.6 * u, y + 1 * u]], "#f4fbff", 1.6 * u);
const faceFront = (p, cx, cy, W, expr, facing, look, lid, brim, skin, moustache, stout = false, talk = 0) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = side > 0 && F.brow2 ? F.brow2 : F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, talk ? TALK[talk] : F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") sweat(p, cx + 34 * u * (facing || 1), cy - 20 * u, u); // on the forehead, inside the head
  if (expr === "crying") for (const s of [-1, 1]) { // two streams and a drop at the chin
    const x = fx + s * 15 * u;
    p.stroke([[x, ey + 6 * u], [x + s * 4 * u, ey + 18 * u], [x + s * 6 * u, ey + 32 * u]], 6.5 * u, "#8fd0ff");
    p.dot(x + s * 6 * u, ey + 33 * u, 4.6 * u, "#8fd0ff");
  }
};
const faceSide = (p, hx, hy, W, expr, lid, brim, skin, moustache, stout = false, talk = 0) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, talk ? TALK[talk] : F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") sweat(p, hx + 8 * u, hy - 20 * u, u);
};
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
const hatBehind = (p, o, H, cx, hc, light, thick, ow, side) => {
  if (o.hat === "dupatta") {
    // a hood that frames the face and falls to the shoulders
    const db = blobPts(cx - (side ? 16 : 0) * (H.a / 50), hc + 0.2 * H.b, { ...H, a: H.a * 1.2, b: H.b * 1.3, asym: 0, egg: 0.16, nBot: 1.8, seed: H.seed + 4 });
    p.shadedFill(db, o.dupatta, mul(o.dupatta, SH_CLOTH), light, H.a * 1.2);
    p.inkRing(db, ow * 0.85, thick);
    return;
  }
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};
const hatOn = (p, o, hp, H, cx, hc, light, seed, facing, side) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5));
  const R = (pts) => rotPts(pts, a, cx, hc);
  const sag = (yb, wb) => {
    const base = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]);
    }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = a * 180 / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg);
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg);
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    }
  } else if (o.hat === "dupatta") {
    // centre-parted hair framing the face under the cloth, then the cloth over the crown
    const capPoly = (cutAt, k) => {
      const n = hp.length, keep = ([x, y]) => y < cutAt(x);
      const s0 = Math.max(0, hp.findIndex((q, i) => keep(q) && !keep(hp[(i + n - 1) % n])));
      const arc = [...hp.slice(s0), ...hp.slice(0, s0)].filter(keep).map(([x, y]) => [cx + (x - cx) * k, hc + (y - hc) * k]);
      if (arc.length < 3) return null;
      const [x0] = arc[arc.length - 1], [x1] = arc[0];
      for (let i = 1; i < 16; i++) { const x = x0 + (x1 - x0) * i / 16; arc.push([x, cutAt(x)]); }
      return arc;
    };
    const ax = (x) => Math.min(1, Math.abs(x - cx - (side ? 10 * u : 0)) / (0.8 * H.a));
    const hair = capPoly((x) => crown + (0.2 + 0.24 * ax(x) ** 2.2) * HH, 1.03);
    if (hair) {
      p.shadedFill(hair, o.hair ?? "#2a1a16", mul(o.hair ?? "#2a1a16", SH_FELT), light, H.a, 0.35);
      p.poly(hair, null, ow * 0.8);

    }
    const cloth = capPoly((x) => crown + (0.165 + 0.1 * ax(x) ** 2) * HH, 1.1);
    if (cloth) {
      p.shadedFill(cloth, o.dupatta, mul(o.dupatta, SH_CLOTH), light, H.a, 0.35);
      p.poly(cloth, null, ow);
    }
  } else if (o.hat === "pagri") {
    // wrapped turban: a dome wider than the head, three wrap lines and a knot at the front
    const col = o.pagri ?? "#f3f1ea", yb = crown + 0.24 * HH, wb = 0.56 * W, sx = side ? 6 * u : 0;
    const body = R([...ellPts(cx + sx, yb, wb, 0.5 * HH, 180, 360), ...sag(yb, wb).map(([x, y]) => [x + sx, y]).reverse()]);
    p.shadedFill(body, col, mul(col, SH_CLOTH), light, wb, 0.4);
    p.clip(body, () => {
      for (let k = 0; k < 3; k++) {
        const y0 = yb - (0.08 + 0.13 * k) * HH;
        p.stroke(R(curve([cx + sx - wb, y0 + 0.04 * HH], [cx + sx, y0 - 0.1 * HH], [cx + sx + wb, y0 - 0.08 * HH])), 2.6 * u, shade(col, 0.72));
      }
    });
    p.poly(body, null, ow);
  } else if (o.hat === "topi") {
    // prayer cap: short flat-topped band with an embroidered stripe
    const col = o.topi ?? "#f1ead6", yb = crown + 0.17 * HH, ht = 0.2 * HH, wb = 0.43 * W, wt = 0.39 * W;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_CLOTH), light, wt, 0.4);
    p.clip(body, () => {
      p.band(R([[cx - wb - 4 * u, yb - 0.09 * HH], [cx + wb + 4 * u, yb - 0.09 * HH]]), o.topiBand ?? "#c9a640", 0.06 * HH, 0.8 * u);
      for (let i = -4; i <= 4; i++) p.dot(...R([[cx + i * 0.09 * W, yb - 0.09 * HH]])[0], 1.6 * u, INK);
    });
    p.poly(body, null, ow);
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : o.hairCut ?? 0.42) * HH;
    const keep = (x, y) => y < cut || side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b;
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y)).map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03]);
    if (arc.length < 3) return;
    if (o.hat === "hair") {
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap : o.hair;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = a * 180 / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "fedora") {
    const yb = crown + 0.27 * HH, ht = 0.42 * HH, col = o.cap ?? "#6d5139", deg = a * 180 / Math.PI;
    const body = R([[cx - 40 * u, yb], [cx - 33 * u, yb - ht], [cx, yb - ht + 8 * u], [cx + 33 * u, yb - ht], [cx + 40 * u, yb]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, H.a, 0.4);
    p.clip(body, () => p.band(R([[cx - 48 * u, yb - 0.09 * HH], [cx + 48 * u, yb - 0.09 * HH]]), shade(col, 0.55), 0.1 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 62 * u, 0.055 * HH, shade(col, 0.85), ow, 0, 360, deg);
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, a * 180 / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};
const BUILD = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1, tw: 0.72 }
};
// a shoe: rounded upper with an ink rim and a small highlight
const footStroke = (p, a, b, w, col) => {
  p.stroke([a, b], w + 7, INK);
  p.stroke([a, b], w, col);
  const dx = b[0] - a[0], dy = b[1] - a[1];
  p.stroke([[a[0] + dx * 0.3, a[1] + dy * 0.3 - w * 0.2], [a[0] + dx * 0.72, a[1] + dy * 0.72 - w * 0.2]], w * 0.16, mix(col, WHITE, 0.45));
};
// hands: an ink dot at rest (the look), a small skin mitten when the hand does something
const hand = (p, at, kind, ang, skin, u) => {
  const [x, y] = at;
  if (!kind || kind === "dot") { p.dot(x, y, 5.8 * u); return; }
  const c = Math.cos(ang), s = Math.sin(ang), P = (f, g) => [x + (f * c - g * s) * u, y + (f * s + g * c) * u];
  const digit = (a, b, w) => { p.stroke([a, b], (w + 3.6) * u, INK); p.stroke([a, b], w * u, skin); };
  if (kind === "open") {
    for (const [g, len, spread] of [[-5.4, 13, -5], [-1.8, 15, -1.5], [1.8, 14.5, 1.5], [5.4, 12, 5]]) digit(P(1, g), P(len, g + spread), 3.6);
    digit(P(-1, -5), P(4, -13), 4);
    p.ell(x, y, 8 * u, 8 * u, skin, 2.2 * u);
  } else if (kind === "point") {
    digit(P(2, -3), P(20, -3), 4.4);
    p.ell(x, y, 7.6 * u, 7.6 * u, skin, 2.2 * u);
    for (const g of [1, 4.6]) p.stroke([P(1, g), P(7, g)], 1.5 * u);
    digit(P(-1, -1), P(5, 2), 3.4);
  } else { // fist
    p.ell(x, y, 8.4 * u, 7.8 * u, skin, 2.4 * u);
    for (const g of [-3, 0.6, 4.2]) p.stroke([P(3, g), P(7.6, g)], 1.5 * u);
  }
};
const bodyFront = (p, o, opts) => {
  const {
    phase = 0,
    expr = "neutral",
    mode = "march",
    look = 0,
    blink = false,
    lift = 60,
    prop = null,
    tilt = 0,
    headTilt = 0,
    wave,
    light = DEF_LIGHT,
    facing = 0,
    seed = 1,
    talk = 0,
    arms: armSet = null,
    out = null,
    armK = 1,
    breath = 0,
    back = false,
    down = 0,
    feetBack = false
  } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH - breath * 3.2 * u, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h = [300 + side * 15 * u, hipY], k = [300 + side * 36 * u, hipY + 0.2 * HH], f = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]]
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]]) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * (feetBack ? -12 : 13) * u, fy + 0.5 * u], footW, footCol);
    }
  }
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T = {
    a: Bd.tw / 2 * W / 1.06,
    b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
    nTop: 2.2,
    nBot: 2.6,
    egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing,
    rot: 0,
    noise: 6e-3,
    seed: seed + 7
  };
  // kameez: the tunic runs on to the knee, a little flared, with a square-ish hem
  const hem = o.kameez && mode !== "fall" ? Math.min(torsoBot + o.kameez * Bd.legs * HH, sole - 0.12 * HH) : torsoBot;
  if (hem > torsoBot) { T.b = 0.5 * (hem - (chin - 0.25 * HH)); T.nBot = 3.4; T.egg = 0.2; }
  const tcx = 300 + 3 * u * facing, tcy = hem - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side, fwd) => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  const R0 = [300 + 47 * u, torsoBot + 0.12 * HH], R1 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  const arms = [];
  if (mode === "sit" && !armSet) for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else if (armSet) {
    // named arm poses (cards.js). armK 0..1 raises the arm from the hang into the pose
    const pose1 = (side, k) => {
      const S = sh(side), X = (f, d = 0) => tcx + side * (f * T.a + d * u);
      const A = (e, h, hk = "dot", front = false, late = false) => {
        const h0 = hang(side, side * sw), dirA = Math.atan2(h[1] - e[1], h[0] - e[0]);
        return { pts: [S, lerp2(h0[1], e, armK), lerp2(h0[2], h, armK)], front, late: late && armK > 0.6, hand: hk, ang: dirA };
      };
      switch (k) {
        case "up": return A([X(1.1, 10), S[1] - 0.22 * HH], [X(1.18, 28), S[1] - 0.6 * HH], "open");
        case "wave1": return A([X(1.1, 16), S[1] - 0.12 * HH], [X(1.1, 24), S[1] - 0.62 * HH], "open");
        case "wave2": return A([X(1.1, 18), S[1] - 0.06 * HH], [X(1.3, 44), S[1] - 0.48 * HH], "open");
        case "out": return A([X(1.1) + side * 0.3 * HH, S[1] - 0.02 * HH], [X(1.1) + side * 0.62 * HH, S[1] - 0.08 * HH], "open");
        case "point": return A([X(1.1) + side * 0.3 * HH, S[1] + 0.02 * HH], [X(1.1) + side * 0.58 * HH, S[1] - 0.1 * HH], "point");
        case "cheek": return A([X(1.15, 8), S[1] + 0.3 * HH], [300 + side * 0.72 * H.a, hc + 0.52 * H.b], "open", true, true);
        case "eyes": return A([X(1.2, 10), S[1] + 0.3 * HH], [300 + side * 0.5 * H.a, hc + 0.28 * H.b], "fist", true, true);
        case "shrug": return A([X(1.2, 10), S[1] + 0.32 * HH], [X(1.35, 24), S[1] - 0.04 * HH], "open");
        case "fwd": return A([X(1.12, 4), S[1] + 0.42 * HH], [X(0.35), S[1] + 0.5 * HH], "fist", true);
        case "hold": return A([X(1.2, 8), S[1] + 0.42 * HH], [X(1.02, 6), S[1] + 0.16 * HH], "fist", true);
        case "lantern": return A([X(1.12, 8), S[1] + 0.3 * HH], [X(1.25, 22), S[1] + 0.22 * HH], "fist");
        case "knock": return A([X(1.1, 14), S[1] + 0.05 * HH], [X(1.05, 10), S[1] - 0.32 * HH], "fist");
        case "knock2": return A([X(1.15, 20), S[1] + 0.1 * HH], [X(1.35, 30), S[1] - 0.2 * HH], "fist");
        case "beckon": return A([X(1.15, 10), S[1] + 0.3 * HH], [X(1.3, 30), S[1] - 0.16 * HH], "open");
        case "beckon2": return A([X(1.15, 10), S[1] + 0.3 * HH], [X(0.9, 14), S[1] - 0.2 * HH], "open");
        case "hips": return A([X(1.35, 18), S[1] + 0.3 * HH], [X(0.92, 0), S[1] + 0.56 * HH], "fist", true);
        case "chest": return A([X(1.18, 6), S[1] + 0.4 * HH], [X(0.16), S[1] + 0.22 * HH], "fist", true);
        case "flail": return A([X(1.2, 18), S[1] - 0.02 * HH], [X(1.45, 34), S[1] - 0.34 * HH], "open");
        default: return { pts: hang(side, side * sw), front: false };
      }
    };
    arms.push(pose1(-1, armSet.L), pose1(1, armSet.R));
  } else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== void 0) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const drawArm = (a) => {
    // a short outlined sleeve from the shoulder, then the thin arm and the hand
    const line = curve(a.pts[0], a.pts[1], a.pts[2], 20);
    p.stroke(line, 5.4 * u, armCol);
    p.stroke(line.slice(0, 7), 12.6 * u, INK);
    p.stroke(line.slice(0, 7), 9 * u, mul(o.jacket, [0.86, 0.87, 0.92]));
    hand(p, a.pts[2], a.hand, a.ang ?? Math.PI / 2, skin, u);
  };
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * (sole - 0.35 * HH - (chin - 0.2 * HH)), nTop: 2, nBot: 3, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 6e-3, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress, mul(o.dress, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 6e-3, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.kameez && !o.vest) { // side slits and a hem line
        for (const s of [-1, 1]) p.stroke([[tcx + s * 0.98 * T.a, hem + 0.02 * HH], [tcx + s * 0.9 * T.a, hem - 0.3 * HH]], 2.2 * u);
        p.stroke([[tcx - 1.3 * T.a, hem - 0.06 * HH], [tcx + 1.3 * T.a, hem - 0.06 * HH]], 1.6 * u, shade(o.jacket, 0.75));
      }
      if (o.vest) for (const s of [-1, 1]) {
        const panel = [[tcx + s * 1.5 * T.a, chin - 0.3 * HH], [tcx + s * 0.2 * T.a, chin - 0.04 * HH], [tcx + s * 0.28 * T.a, torsoBot + 0.04 * HH], [tcx + s * 1.5 * T.a, torsoBot + 0.04 * HH]];
        p.gradFill(panel, o.vest, mul(o.vest, SH_CLOTH), light);
        p.stroke([panel[1], panel[2], [tcx + s * 1.5 * T.a, torsoBot + 0.04 * HH]], 2.6 * u);
      }
      if (o.drape) p.band([[tcx - 1.2 * T.a, chin + 0.02 * HH], [tcx + 1.2 * T.a, chin + 0.6 * HH]], o.drape, 0.17 * HH, 1.8 * u);
      if (!back && o.kameez && !o.vest && !o.drape) { // placket and breast pocket
        const xc = tcx + 2 * u * facing, seam = mul(o.jacket, [0.66, 0.68, 0.76]);
        p.stroke([[xc - 6 * u, chin], [xc - 6 * u, chin + 0.56 * HH], [xc + 6 * u, chin + 0.56 * HH], [xc + 6 * u, chin]], 1.7 * u, seam);
        p.stroke([[tcx + 0.3 * T.a, chin + 0.42 * HH], [tcx + 0.34 * T.a, chin + 0.6 * HH], [tcx + 0.66 * T.a, chin + 0.58 * HH], [tcx + 0.68 * T.a, chin + 0.4 * HH]], 1.7 * u, seam);
      }
      if (o.drape) { // trim along the drape
        const trim = o.trim ?? mix(o.drape, "#f4c95d", 0.55);
        for (const d of [-0.062, 0.062]) p.stroke([[tcx - 1.2 * T.a, chin + (0.02 + d) * HH], [tcx + 1.2 * T.a, chin + (0.6 + d) * HH]], 1.8 * u, trim);
      }
      if (o.dupatta && o.kameez) p.stroke([[tcx - 1.3 * T.a, hem - 0.13 * HH], [tcx + 1.3 * T.a, hem - 0.13 * HH]], 3.4 * u, o.trim ?? mix(o.dupatta, "#f4c95d", 0.55));
      for (let i = 0; i < (o.kameez ? 3 : 4); i++) {
        if (o.vest || o.drape || back) break;
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK);
        p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) {
      const s = facing || 1;
      p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u);
    }
    p.inkRing(tp, ow, thick);
  }
  for (const a of arms) if (a.front && !a.late) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") {
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah || down ? [rad(Ah), 300, chin, cpx - 300, cpy - chin + down * 16 * u] : null;
  if (back) { // seen from behind: the head covering or the hair fills the head, no face
    hatBehind(p, o, H, 300, hc, light, thick, ow, false);
    const cover = o.dupatta ?? (o.hat === "pagri" ? skin : o.hair ?? "#2a1a16"), bp = blobPts(300, hc, H);
    p.shadedFill(bp, skin, mul(skin, SH_SKIN), light, H.a);
    const lowY = o.dupatta ? hc + 2 * H.b : hc + 0.45 * H.b;
    p.clip(bp, () => p.poly([[300 - 2 * H.a, hc - 2 * H.b], [300 + 2 * H.a, hc - 2 * H.b], [300 + 2 * H.a, lowY - 10 * u], [300, lowY + 8 * u], [300 - 2 * H.a, lowY - 10 * u]], cover, 3 * u));
    p.inkRing(bp, ow, thick);
    if (o.hat !== "hair" && o.hat !== "dupatta") hatOn(p, o, bp, H, 300, hc, light, seed, 0, false);
    for (const a of arms) if (a.late) drawArm(a);
    if (out) { out.hand = arms[1].pts[2]; out.head = [300, hc, H.a, H.b]; out.sole = sole; out.seat = torsoBot; }
    p.rot = null;
    return;
  }
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  if (o.beard) { // full beard from cheek to below the chin; the mouth is drawn on top of it
    const bx = 300 + 3 * u * facing, bp = [...ellPts(bx, hc + 0.12 * H.b, 0.98 * H.a, 1.12 * H.b, 0, 180), ...curve([bx - 0.98 * H.a, hc + 0.12 * H.b], [bx, hc + 0.34 * H.b], [bx + 0.98 * H.a, hc + 0.12 * H.b], 16).slice(1, -1)];
    p.shadedFill(bp, o.beard, mul(o.beard, SH_CLOTH), light, H.a);
    p.inkRing(bp, ow * 0.8, thick);
  }
  const brim = !!o.hat && !["hair", "bonnet", "cap", "dupatta", "topi"].includes(o.hat);
  faceFront(p, 300, hc + down * 9 * u, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout", talk);
  if (o.glasses) {
    for (const k of [-1, 1]) p.arc(300 + k * 20 * u + 4 * u * facing, hc + 4 * u, 15 * u, 14 * u, 0, 360, 2.6 * u, "#2a2430");
    p.stroke([[300 - 5 * u + 4 * u * facing, hc + 2 * u], [300 + 5 * u + 4 * u * facing, hc + 2 * u]], 2.6 * u, "#2a2430");
  }
  p.rot = A ? [rad(A), 300, hipY] : null;
  for (const a of arms) if (a.late) drawArm(a);
  if (out) { out.hand = arms.length > 1 ? arms[1].pts[2] : [300, hipY]; out.head = [300, hc, H.a, H.b]; out.sole = sole; out.seat = torsoBot; }
  p.rot = null;
};
const ik = (hip, ank, l1, l2) => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};
const SWING_HIP = 733;
const bodySide = (p, o, opts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1, talk = 0, out = null } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  const legs = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  const feetBack = !!opts.feetBack;
  if (mode === "run") { // short contact, long flying swing, hard forward lean
    const st = (ph) => {
      const c = ((phase + ph) % 1 + 1) % 1;
      if (c < 0.36) return { x: 0.5 - c / 0.36, h: 0, pitch: 0 };
      const s = (c - 0.36) / 0.64;
      return { x: -0.5 + (1 - Math.cos(Math.PI * s)) / 2, h: Math.sin(Math.PI * s) * (1.25 - 0.6 * s), pitch: rad(70 * Math.sin(Math.PI * s) * (1 - 1.5 * s)) };
    };
    const nL = st(0), fL = st(0.5);
    hipY = ankY - legLen * (0.9 + 0.08 * Math.abs(Math.sin(two * phase)));
    for (const [L, near2] of [[fL, false], [nL, true]])
      legs.push({ ank: [300 + L.x * 0.85 * legLen, ankY - L.h * 0.42 * legLen], pitch: L.pitch, near: near2 });
    lean = 15;
    nearFwd = nL.x * 2;
  } else if (mode === "march") {
    const S2 = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph) => {
      const c = ((phase + ph) % 1 + 1) % 1;
      if (c < 0.5) {
        const s2 = c / 0.5;
        return { x: S2 / 2 - S2 * s2, h: 0, stance: true, s: s2 };
      }
      const s = (c - 0.5) / 0.5;
      return { x: -S2 / 2 + S2 * s - S2 / Math.PI * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near2] of [[fL, false], [nL, true]])
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near: near2 });
    lean = 4 + 3 * Math.cos(2 * two * phase);
    nearFwd = nL.x / (S2 / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near2] of [[-6, false], [0, true]]) {
      const knee = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near: near2 });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH - (opts.breath || 0) * 3.2 * u, hc = chin - H.b, crown = hc - H.b, hip = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? [300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] : ik(hip, L.ank, l1, l2);
    const hp0 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch), d = feetBack ? -1 : 1;
    footStroke(
      p,
      [L.ank[0] - 3 * u * c * d, L.ank[1] - 3 * u * s],
      [L.ank[0] + 13 * u * c * d, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u,
      L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82)
    );
  }
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T = {
    a: (o.build === "stout" ? 0.36 : 0.31) * W,
    b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
    nTop: 2.2,
    nBot: 2.5,
    egg: 0.1,
    asym: 0.06,
    rot: 0,
    noise: 6e-3,
    seed: seed + 7
  };
  const hem = o.kameez ? Math.min(torsoBot + o.kameez * Bd.legs * HH, sole - 0.12 * HH) : torsoBot;
  if (hem > torsoBot) { T.b = 0.5 * (hem - (chin - 0.25 * HH)); T.nBot = 3.2; T.egg = 0.18; }
  const tcx = 300 + 2 * u, tcy = hem - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang) => {
    const e = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near, far;
  if (mode === "swing") {
    near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]];
    far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]];
  } else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) {
    near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0];
    far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0);
  } else if (mode === "run") { // bent elbows pumping
    const pump = (ang) => {
      const e = [S[0] + Math.sin(ang) * aLen * 0.46, S[1] + Math.cos(ang) * aLen * 0.46];
      return [S, e, [e[0] + Math.sin(ang + rad(95)) * aLen * 0.42, e[1] + Math.cos(ang + rad(95)) * aLen * 0.42]];
    };
    near = pump(rad(-55) * nearFwd);
    far = pump(rad(55) * nearFwd);
  } else {
    near = swingArm(rad(-30) * nearFwd);
    far = mode === "march" ? swingArm(rad(30) * nearFwd) : null;
  }
  const sideArm = (a, col, sleeve) => {
    const line = curve(a[0], a[1], a[2], 20);
    p.stroke(line, 5.4 * u, col);
    p.stroke(line.slice(0, 7), 12 * u, INK);
    p.stroke(line.slice(0, 7), 8.6 * u, sleeve);
    p.dot(a[2][0], a[2][1], 5.8 * u);
  };
  if (far) sideArm(far, farArm, mul(o.jacket, [0.62, 0.64, 0.72]));
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (o.vest) p.gradFill([[tcx - 1.2 * T.a, chin - 0.3 * HH], [tcx + 0.55 * T.a, chin - 0.3 * HH], [tcx + 0.45 * T.a, torsoBot + 0.04 * HH], [tcx - 1.2 * T.a, torsoBot + 0.04 * HH]], o.vest, mul(o.vest, SH_CLOTH), light);
    if (o.drape) p.band([[tcx - 1.2 * T.a, chin + 0.02 * HH], [tcx + 1.2 * T.a, chin + 0.5 * HH]], o.drape, 0.17 * HH, 1.8 * u);
    if (!o.dress && !o.vest && !o.drape) for (let i = 0; i < 3; i++) {
      const y = chin + 0.16 * HH + i * 0.24 * HH;
      p.dot(tcx + 0.8 * T.a, y, 3 * u, INK);
      p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
    }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  sideArm(near, armCol, mul(o.jacket, [0.86, 0.87, 0.92]));
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  if (o.beard) {
    const bx = hx + 0.3 * H.a, bp = [...ellPts(bx, hc + 0.12 * H.b, 0.72 * H.a, 1.1 * H.b, 0, 180), ...curve([bx - 0.72 * H.a, hc + 0.12 * H.b], [bx + 0.1 * H.a, hc + 0.3 * H.b], [bx + 0.72 * H.a, hc + 0.12 * H.b], 16).slice(1, -1)];
    p.shadedFill(bp, o.beard, mul(o.beard, SH_CLOTH), light, H.a);
    p.inkRing(bp, ow * 0.8, thick);
  }
  const brim = !!o.hat && !["hair", "bonnet", "cap", "dupatta", "topi"].includes(o.hat);
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout", talk);
  p.rot = null;
  if (out) { out.hand = near[2]; out.head = [hx, hc, H.a, H.b]; out.sole = sole; out.seat = torsoBot; }
};
const swingKid = (p, o, kick, expr, light = DEF_LIGHT, blink = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};
const fxNote = (p, kind, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};
const fxBurst = (p, t, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad(i * 360 / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([
      [c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)],
      [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]
    ], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};
const fxSplash = (p, t) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + 660 * i / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};
const fxPuff = (p, t) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};
const fxStars = (p, t) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + i * Math.PI / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts = [];
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90);
      pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]);
    }
    p.poly(pts, "#ffd84a", 6);
  }
};
const fxCreak = (p, t) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([
      [150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)],
      [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]
    ], 10);
  }
};
const fxRing = (p, t) => {
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath();
    g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa";
    g.lineWidth = 9 * (1 - u) + 3;
    g.stroke();
  }
};
const fxSign = (p) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath();
  g.moveTo(112, 470);
  g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK;
  g.lineWidth = 16;
  g.lineCap = "round";
  g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};
const fxCloud = (p, seed) => {
  const blobs = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + seed * 37 % 20 - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};
const fxShadow = (p, col) => {
  const g = p.g;
  g.fillStyle = WHITE;
  g.fillRect(0, 0, 128, 256);
  g.save();
  g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08));
  lg.addColorStop(0.55, mix(col, WHITE, 0.3));
  lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath();
  g.moveTo(40, 205);
  g.bezierCurveTo(36, 120, 46, 50, 64, 30);
  g.bezierCurveTo(82, 50, 92, 120, 88, 205);
  g.closePath();
  g.fill();
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
};
const fxContact = (p, col) => {
  const g = p.g;
  g.fillStyle = WHITE;
  g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]]) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
};
const fxPlank = (p) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK);
  p.dot(284, 54, 5, INK);
};
const fxDrum = (p) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};
const fxBlob = (p, col) => {
  const g = p.g;
  g.fillStyle = WHITE;
  g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]]) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
};
const drop = (p, x, y, r, col = "#d5f0ff") => p.poly([[x, y - 2.1 * r], [x + 0.75 * r, y - 0.7 * r], [x + r, y + 0.2 * r], [x + 0.7 * r, y + 0.82 * r], [x, y + r], [x - 0.7 * r, y + 0.82 * r], [x - r, y + 0.2 * r], [x - 0.75 * r, y - 0.7 * r]], col, 6);
const star4 = (p, x, y, r, col) => p.poly([[x, y - r], [x + 0.24 * r, y - 0.24 * r], [x + r, y], [x + 0.24 * r, y + 0.24 * r], [x, y + r], [x - 0.24 * r, y + 0.24 * r], [x - r, y], [x - 0.24 * r, y - 0.24 * r]], col, 5);
const glyph = (p, pts, w, col) => { p.stroke(pts, w + 12, INK); p.stroke(pts, w, col); };
/** comic marks around a head [hx, hy, a, b]. kinds: list of names, u = loop phase 0..1, s = side (+1 right) */
const fxMood = (p, kinds, [hx, hy, a, b], u, s = 1) => {
  const at = (deg, k) => [hx + Math.cos(rad(deg)) * a * k, hy + Math.sin(rad(deg)) * b * k];
  const two = Math.PI * 2;
  for (const kind of kinds) {
    if (kind === "sweat") for (const [side, o] of [[s, 0], [-s, 0.5]]) {
      const q = (u + o) % 1;
      if (q < 0.85) drop(p, hx + side * (a * 1.16 + 14 * q), hy - b * 0.55 + q * b * 0.7, 17 * (1 - 0.35 * q));
    } else if (kind === "shock") { // radiating strokes over the crown, jumping every few frames
      const j = Math.floor(u * 6) % 2 ? 1.07 : 1;
      for (const d of [-160, -130, -100, -80, -50, -20]) glyph(p, [at(d, 1.26 * j), at(d, (d === -100 || d === -80 ? 1.52 : 1.62) * j)], 7, "#fff6c8");
    } else if (kind === "exclaim") {
      const [x, y] = at(s > 0 ? -38 : -142, 1.55), k = 1 + 0.12 * Math.sin(two * u);
      p.poly([[x - 15 * k, y - 62 * k], [x + 15 * k, y - 62 * k], [x + 7 * k, y + 4], [x - 7 * k, y + 4]], "#ffd23e", 9);
      p.ell(x, y + 28, 11 * k, 11 * k, "#ffd23e", 9);
    } else if (kind === "question") for (const [d, k, o, size] of [[s > 0 ? -45 : -135, 1.5, 0, 1], [s > 0 ? -12 : -168, 1.55, 0.4, 0.7]]) {
      const [x, y0] = at(d, k), y = y0 + 8 * Math.sin(two * (u + o)), hook = [];
      for (let i = 0; i <= 12; i++) { const t = rad(180 + 250 * i / 12); hook.push([x + 22 * size * Math.cos(t), y - 30 * size + 20 * size * Math.sin(t)]); }
      hook.push([x, y + 4 * size]);
      glyph(p, hook, 13 * size, "#ffffff");
      p.ell(x, y + 30 * size, 9 * size, 9 * size, "#ffffff", 7);
    } else if (kind === "anger") {
      const [x, y] = at(s > 0 ? -42 : -138, 1.12), k = 1 + 0.18 * Math.max(0, Math.sin(two * u * 2));
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) glyph(p, curve([x + dx * 8 * k, y + dy * 30 * k], [x + dx * 9 * k, y + dy * 9 * k], [x + dx * 30 * k, y + dy * 8 * k], 8), 9, "#f0453a");
    } else if (kind === "steam") for (const side of [-1, 1]) for (const o of [0, 0.5]) {
      const q = (u + o) % 1;
      if (q < 0.8) p.ell(hx + side * (a * 1.12 + 44 * q), hy + b * 0.1 - 46 * q, 10 + 18 * q, 9 + 15 * q, "#f4f2f6", 5);
    } else if (kind === "tears") for (const side of [-1, 1]) {
      const q = (u + (side > 0 ? 0.37 : 0)) % 1;
      drop(p, hx + side * (a * 0.72 + 70 * q), hy + b * 0.3 - 70 * q + 190 * q * q, 13 * (1 - 0.4 * q), "#8fd0ff");
    } else if (kind === "zzz") for (let i = 0; i < 3; i++) {
      const q = (u + i / 3) % 1, k = 9 + 20 * q, x = hx + s * (a * 0.8 + 70 * q), y = hy - b * 0.7 - 110 * q;
      if (q < 0.9) glyph(p, [[x - k, y - k], [x + k, y - k], [x - k, y + k], [x + k, y + k]], 6, "#dfe8ff");
    } else if (kind === "sparkle") for (const [d, k, o] of [[-148, 1.45, 0], [-28, 1.5, 0.4], [-200, 1.35, 0.7]]) {
      const q = (u + o) % 1, r = 26 * Math.sin(Math.PI * q);
      if (r > 8) star4(p, ...at(d, k), r, "#fff1a0");
    } else if (kind === "stars") for (let i = 0; i < 4; i++) {
      const t = two * (u + i / 4);
      star4(p, hx + a * 1.05 * Math.cos(t), hy - b * 1.12 + 26 * Math.sin(t), 24, "#ffd84a");
    } else if (kind === "notes") for (const o of [0, 0.5]) {
      const q = (u + o) % 1, x = hx + s * (a * 1.05 + 55 * q), y = hy - 20 - 120 * q;
      if (q < 0.85) { p.ell(x, y, 15, 11, "#ffffff", 7, 0, 360, -20); glyph(p, [[x + 13, y - 3], [x + 13, y - 46], [x + 32, y - 34]], 6, "#ffffff"); }
    } else if (kind === "relief") {
      const q = u % 1;
      if (q < 0.7) p.ell(hx + s * (a * 0.95 + 50 * q), hy + b * 0.62 + 8 * q, 12 + 26 * q, 9 + 18 * q, "#eef6ff", 5);
    } else if (kind === "knock") {
      const x = hx + s * a * 1.55, y = hy + b * 0.55, j = Math.floor(u * 4) % 2 ? 8 : 0;
      for (const d of [-35, 0, 35]) glyph(p, [[x + s * Math.cos(rad(d)) * (8 + j), y + Math.sin(rad(d)) * (16 + j)], [x + s * Math.cos(rad(d)) * (38 + j), y + Math.sin(rad(d)) * (52 + j)]], 7, "#ffffff");
    } else if (kind === "dust") for (let i = 0; i < 4; i++) { // kicked up behind running feet (ground at y 975)
      const q = (u * 2 + i / 4) % 1, x = 300 - s * (60 + 170 * q), r = 14 + 34 * q * (1 - 0.3 * q);
      if (q < 0.82) p.ell(x, 958 - 30 * q - (i % 2) * 14, r, r * 0.8, "#e9ddc8", 6);
    }
  }
};
export {
  fxMood,
  INK,
  KID,
  OFFICER,
  PARENT,
  Pen,
  RIFLEMAN,
  SKIN,
  SKINS,
  blobPts,
  bodyFront,
  bodySide,
  fxBlob,
  fxBurst,
  fxCloud,
  fxContact,
  fxCreak,
  fxDrum,
  fxNote,
  fxPlank,
  fxPuff,
  fxRing,
  fxShadow,
  fxSign,
  fxSplash,
  fxStars,
  headBlob,
  mix,
  mul,
  shade,
  soldier,
  swingKid,
  thickAngle,
  townsfolk
};
