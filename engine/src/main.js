// Lead: renderer, post (ink outlines from depth + normals, depth of field, bloom haze, grade, grain, vignette),
// 6-frame cross-dissolves between shots, and hard-switch captions. Deterministic: everything is a function of t.
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { SHOTS } from './shots.js';
import { CAPTIONS as CAPS0, DURATION, retime } from './timing.js';
// once the real voiceover exists, build.sh writes its word times; captions follow them
let CAPTIONS = CAPS0;
try { const r = await fetch('audio/vo.words.json'); if (r.ok) CAPTIONS = retime(await r.json()); } catch (e) {}
// story time (the shot plan) -> real time (the voiceover): shots render at story time so each shot change lands on its word
let WARP = null;
try { const r = await fetch('audio/vo.words.json'); if (r.ok) { const w = await fetch('audio/warp.json'); if (w.ok) WARP = (await w.json()).anchors; } } catch (e) {}
function storyTime(T) {
  if (!WARP) return T;
  for (let i = 1; i < WARP.length; i++) { const [s0, r0] = WARP[i - 1], [s1, r1] = WARP[i]; if (T <= r1) return s0 + (s1 - s0) * (T - r0) / (r1 - r0); }
  return T;
}

// The page is laid out at 1080x1920; ?scale=1.3333 renders the picture at 2K (1440x2560). Every pixel-sized
// post parameter (ink width, blur radius, bloom reach) is multiplied by S, so the look is identical at any size.
const S = Number(new URLSearchParams(location.search).get('scale')) || 1;
const W = Math.round(1080 * S), H = Math.round(1920 * S), FPS = 30, DISSOLVE = 0.1; // half-length: 3 frames either side = 6 frames
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(S);
renderer.setSize(1080, 1920);
renderer.autoClear = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('gl').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const world = buildWorld(scene);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 400);

const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const rtScene = new THREE.WebGLRenderTarget(W, H, { ...rtOpts, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) });
const rtNormal = new THREE.WebGLRenderTarget(W, H, { ...rtOpts, depthBuffer: true });
const rtInk = new THREE.WebGLRenderTarget(W, H, rtOpts);
const rtShot = [new THREE.WebGLRenderTarget(W, H, rtOpts), new THREE.WebGLRenderTarget(W, H, rtOpts)];
const normalMat = new THREE.MeshNormalMaterial();

const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadScene = new THREE.Scene();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
quadScene.add(quad);
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const COMMON = `
  uniform vec2 res; uniform float near, far;
  float linDepth(sampler2D d, vec2 uv){ float z = texture2D(d, uv).r; return near * far / (far - z * (far - near)); }
`;

// 1. ink: dark lines wherever depth jumps or the surface normal turns (silhouettes and creases, like the reference)
const inkMat = new THREE.ShaderMaterial({
  vertexShader: VS,
  uniforms: { tColor: { value: null }, tDepth: { value: null }, tNormal: { value: null }, res: { value: new THREE.Vector2(W, H) },
    near: { value: 0.05 }, far: { value: 400 }, ink: { value: new THREE.Color('#0d0b10').convertSRGBToLinear() }, width: { value: 3.6 * S } },
  fragmentShader: COMMON + `
    uniform sampler2D tColor, tDepth, tNormal; uniform vec3 ink; uniform float width; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tColor, vUv).rgb;
      float z0 = linDepth(tDepth, vUv);
      vec4 nc = texture2D(tNormal, vUv);
      // flat cartoon cards mark themselves with normal alpha 0.5: they carry their own plum outline, so the world ink
      // neither draws over them nor rings them (a second line along thin legs and arms)
      if (abs(nc.a - 0.5) < 0.2) { gl_FragColor = vec4(c, 1.); return; }
      vec3 n0 = nc.xyz * 2. - 1.;
      // two rings of 12 taps: silhouettes (depth steps) ink at full width, creases (normal turns) a bit thinner.
      // Each tap's response is smoothed, so the line edge is anti-aliased instead of stair-stepped.
      float e = 0.;
      float w = width * clamp(2.6 / pow(z0, 0.3), 0.75, 1.5);
      for (int ring = 0; ring < 2; ring++) {
        float rw = ring == 0 ? w : w * 0.5;
        for (int i = 0; i < 12; i++) {
          float a = float(i) * 0.5236 + float(ring) * 0.26;
          vec2 o = vec2(cos(a), sin(a)) * rw / res;
          vec4 nt = texture2D(tNormal, vUv + o);
          if (abs(nt.a - 0.5) < 0.2) continue;
          float z = linDepth(tDepth, vUv + o);
          vec3 n = nt.xyz * 2. - 1.;
          float dz = (z - z0) / min(z, z0);
          e = max(e, smoothstep(0.02, 0.06, dz));
          float crease = smoothstep(0.16, 0.36, 1. - dot(n, n0)) * step(length(n), 1.5) * step(0.2, length(n0));
          e = max(e, crease * (ring == 0 ? 0.75 : 1.));
        }
      }
      e *= smoothstep(260., 60., z0);                // the sky dome and far horizon do not get lines
      gl_FragColor = vec4(mix(c, ink, e), 1.);
    }`,
});

// 2. depth of field + bloom haze + grade, per shot
const dofMat = new THREE.ShaderMaterial({
  vertexShader: VS,
  uniforms: { tInk: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2(W, H) }, near: { value: 0.05 }, far: { value: 400 },
    focus: { value: 5 }, aperture: { value: 0.5 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) },
    sat: { value: 1.1 }, bloom: { value: 0.35 } },
  fragmentShader: COMMON + `
    uniform sampler2D tInk, tDepth; uniform float focus, aperture, sat, bloom; uniform vec3 lift, gain; varying vec2 vUv;
    const float PX = ${S.toFixed(4)};
    float coc(vec2 uv){ float z = linDepth(tDepth, uv); return clamp(aperture * 24. * PX * abs(z - focus) / max(z, 0.05), 0., 18. * PX); }
    void main(){
      float c0 = coc(vUv);
      float z0 = linDepth(tDepth, vUv);
      vec3 acc = texture2D(tInk, vUv).rgb; float wsum = 1.;
      // 48-tap golden-angle spiral gather (scatter-as-gather): a tap counts if its blur disc reaches us.
      // Nearer taps spread with their own blur (blurred foreground bleeds over sharp background);
      // farther taps are capped by ours (no background halo over a sharp subject).
      for (int i = 1; i < 48; i++) {
        float fi = float(i); float r = sqrt(fi / 48.); float a = fi * 2.39996;
        float rr = r * 18. * PX;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * rr / res;
        float cs = coc(uv);
        float zs = linDepth(tDepth, uv);
        float reach = zs < z0 ? cs : min(cs, c0);
        float w = smoothstep(rr - 1.5, rr + 1.5, reach);
        acc += texture2D(tInk, uv).rgb * w; wsum += w;
      }
      vec3 col = acc / wsum;
      // soft bloom haze from bright areas (lantern, moon, windows)
      vec3 b = vec3(0.);
      for (int i = 0; i < 16; i++) {
        float fi = float(i); float r = sqrt((fi + .5) / 16.); float a = fi * 2.39996;
        vec3 s = texture2D(tInk, vUv + vec2(cos(a), sin(a)) * r * 70. * PX / res).rgb;
        b += max(s - 0.92, 0.);
      }
      col += b / 16. * bloom * 2.2;
      // grade
            col = pow(col, vec3(0.9));                        // lift the mid-tones: night scenes stay readable on a phone
      col = col * gain + lift * (1. - col) * smoothstep(0., 0.08, col);
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, sat);
      gl_FragColor = vec4(col, 1.);
    }`,
});

// 3. final: dissolve, vignette, paper texture, grain, to sRGB
const finalMat = new THREE.ShaderMaterial({
  vertexShader: VS,
  uniforms: { tA: { value: null }, tB: { value: null }, mixAB: { value: 0 }, frame: { value: 0 }, res: { value: new THREE.Vector2(W, H) } },
  fragmentShader: `
    uniform sampler2D tA, tB; uniform float mixAB, frame; uniform vec2 res; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    vec3 toSRGB(vec3 c){ c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1./2.4)) - 0.055, step(0.0031308, c)); }
    void main(){
      vec3 c = mix(texture2D(tA, vUv).rgb, texture2D(tB, vUv).rgb, mixAB);
      vec2 p = vUv - 0.5; p.x *= res.x / res.y;
      c *= mix(1., smoothstep(0.95, 0.25, length(p * vec2(1.15, 0.92))), 0.15);      // light vignette
      vec3 s = toSRGB(c);
      // clean picture: no paper mottling and no film grain (the clean-3D reference measures none; grain bloats 2K files)
      gl_FragColor = vec4(s, 1.);
    }`,
});

function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }

// Grades: clean and readable (no crushed blacks, saturation near natural). Night stays a bright, readable blue, as in
// the clean-3D reference: the mood comes from the colour and the light, not from darkness.
const GRADES = {
  day:      { lift: [0.020, 0.020, 0.040], gain: [1.05, 1.05, 1.05], sat: 1.08, bloom: 0.10 },
  golden:   { lift: [0.030, 0.020, 0.050], gain: [1.12, 1.04, 0.96], sat: 1.10, bloom: 0.16 },
  room:     { lift: [0.020, 0.018, 0.050], gain: [1.14, 1.08, 1.06], sat: 1.15, bloom: 0.14 },
  room_red: { lift: [0.035, 0.010, 0.025], gain: [1.12, 0.84, 0.92], sat: 1.12, bloom: 0.16 },
  night:    { lift: [0.020, 0.035, 0.085], gain: [1.16, 1.20, 1.30], sat: 1.18, bloom: 0.16 },
  // spooky shots: the same worlds, but properly dark
  night_dark: { lift: [0.008, 0.016, 0.050], gain: [0.66, 0.74, 0.98], sat: 1.05, bloom: 0.20 },
  room_dark:  { lift: [0.008, 0.010, 0.035], gain: [0.74, 0.68, 0.76], sat: 1.02, bloom: 0.18 },
  red:      { lift: [0.035, 0.010, 0.020], gain: [1.10, 0.82, 0.86], sat: 1.10, bloom: 0.15 },
  morning:  { lift: [0.020, 0.024, 0.036], gain: [1.12, 1.11, 1.08], sat: 1.10, bloom: 0.12 },
};

const v3 = a => new THREE.Vector3(a[0], a[1], a[2]);

// Safety framing: no character's head may leave the vertical frame, whatever the shot asked for.
// The camera slides sideways / up and, only if that is not enough, steps back.
const headBox = new THREE.Box3(), headAt = new THREE.Vector3(), headSize = new THREE.Vector3();
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function keepInFrame(focus) {
  const kv = Math.tan(camera.fov * Math.PI / 360) * 0.93, kh = kv / 0.93 * camera.aspect * 0.93;
  let lo = -Infinity, hi = Infinity, loX = -Infinity, hiX = Infinity, top = -Infinity, n = 0;
  const pts = [];
  scene.traverse(o => {
    if (!o.name.startsWith('char_') || !shown(o) || o.userData.free) return;
    // measure the real head, so turbans, hats and tall hair count
    const head = o.getObjectByName('charHead');
    if (!head) return;
    headBox.setFromObject(head);
    if (headBox.isEmpty()) return;
    headBox.getCenter(headAt); headBox.getSize(headSize);
    headAt.applyMatrix4(camera.matrixWorldInverse);
    const z = -headAt.z, r = Math.max(headSize.x, headSize.z) / 2, up = headSize.y / 2;
    // skip what is behind, a deliberate foreground shoulder, far background, or someone clearly outside the shot
    if (z < Math.max(0.6, focus * 0.45) || z > focus * 1.9 || Math.abs(headAt.x) > kh * z * 2.2) return;
    pts.push({ x: headAt.x, y: headAt.y, z, r, up });
  });
  if (!pts.length) return;
  let back = 0;
  for (const p of pts) { loX = Math.max(loX, p.x + p.r - kh * p.z); hiX = Math.min(hiX, p.x - p.r + kh * p.z); }
  if (loX > hiX) back = Math.min(7, (loX - hiX) / (2 * kh));
  lo = loX - kh * back; hi = hiX + kh * back;
  const dx = lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, 0));
  for (const p of pts) top = Math.max(top, p.y + p.up - kv * (p.z + back));
  camera.translateX(dx); camera.translateY(Math.max(0, top)); camera.translateZ(back);
  camera.updateMatrixWorld();
}
function renderShot(shot, t, target) {
  const u = (t - shot.t0) / (shot.t1 - shot.t0);
  const cam = shot.apply(world, t, u);
  camera.fov = cam.fov ?? 50; camera.near = 0.05; camera.far = 400; camera.updateProjectionMatrix();
  camera.position.copy(v3(cam.pos)); camera.up.set(0, 1, 0); camera.lookAt(v3(cam.target));
  camera.rotateZ(cam.roll || 0);
  camera.updateMatrixWorld();
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  keepInFrame(cam.focus ?? 5);

  camera.layers.set(0); camera.layers.enable(1);
  renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
  camera.layers.set(0);
  const bg = scene.background, fog = scene.fog; scene.background = null; scene.fog = null; scene.overrideMaterial = normalMat;
  renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(rtNormal); renderer.render(scene, camera);
  scene.overrideMaterial = null;
  // cut-out characters (layer 3) add their own shape to the outline data, on top of what is behind them
  scene.background = null; scene.fog = null; renderer.autoClear = false; camera.layers.set(3);
  renderer.render(scene, camera);
  renderer.autoClear = true; camera.layers.set(0);
  scene.background = bg; scene.fog = fog;

  inkMat.uniforms.tColor.value = rtScene.texture; inkMat.uniforms.tDepth.value = rtScene.depthTexture; inkMat.uniforms.tNormal.value = rtNormal.texture;
  pass(inkMat, rtInk);
  const g = GRADES[cam.grade || shot.mode] || GRADES.night;
  const U = dofMat.uniforms;
  U.tInk.value = rtInk.texture; U.tDepth.value = rtScene.depthTexture;
  U.focus.value = cam.focus ?? 5; U.aperture.value = cam.aperture ?? 0.4;
  U.lift.value.set(...g.lift); U.gain.value.set(...g.gain); U.sat.value = g.sat; U.bloom.value = g.bloom;
  pass(dofMat, target);
}

const capS = document.querySelector('#cap .s'), capF = document.querySelector('#cap .f');
function caption(t) {
  let txt = '';
  for (const c of CAPTIONS) if (c.t <= t + 1e-6) txt = c.text;
  if (capF.textContent !== txt) { capF.textContent = txt; capS.textContent = txt; }
}

function shotAt(t) { let i = SHOTS.findIndex(s => t >= s.t0 && t < s.t1); return i < 0 ? SHOTS.length - 1 : i; }

window.renderAt = T => {
  const t = storyTime(T);
  const i = shotAt(t);
  let a = i, b = i, k = 0;
  const s = SHOTS[i];
  if (i > 0 && t - s.t0 < DISSOLVE) { a = i - 1; b = i; k = (t - (s.t0 - DISSOLVE)) / (2 * DISSOLVE); }
  else if (i < SHOTS.length - 1 && s.t1 - t <= DISSOLVE) { a = i; b = i + 1; k = (t - (s.t1 - DISSOLVE)) / (2 * DISSOLVE); }
  renderShot(SHOTS[a], t, rtShot[0]);
  if (b !== a) renderShot(SHOTS[b], t, rtShot[1]);
  finalMat.uniforms.tA.value = rtShot[0].texture; finalMat.uniforms.tB.value = (b !== a ? rtShot[1] : rtShot[0]).texture;
  finalMat.uniforms.mixAB.value = b !== a ? THREE.MathUtils.smoothstep(k, 0, 1) : 0;
  finalMat.uniforms.frame.value = Math.round(T * FPS);
  pass(finalMat, null);
  caption(T);
};

window.DURATION = DURATION;
await document.fonts.ready;
window.renderAt(0);
window.ready = true;

// live preview when opened without ?render=1
if (!location.search.includes('render=1')) {
  const t0 = performance.now();
  const loop = () => { window.renderAt(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
