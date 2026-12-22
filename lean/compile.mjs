// reel.json -> script.json (voice)            : node compile.mjs script
// reel.json + audio/*.json -> src/timeline.*  : node compile.mjs timeline
import fs from 'node:fs';
import { footballErrors } from './football.mjs';
import { storyErrors, FORMATS } from './story.mjs';
const reel = JSON.parse(fs.readFileSync('reel.json', 'utf8'));
const SETS = 'village tree room city street office classroom palace fort desert mountains sea space graveyard stadium lockerroom pressroom tunnel boardroom training podium pitch fans'.split(' ');
const CAMS = 'close medium wide low high feet side orbit push over prop'.split(' ');
const WHO = 'ali elder churail villagerA villagerB ammi dadi bhai'.split(' ');
const EXPR = 'neutral happy stern scared terrified grin worried blank sleep smile_evil relieved angry shocked crying surprised confused laugh dazed'.split(' ');
const DO = 'walk run talk point beckon hands_mouth shrug knock react armsUp lookDown lantern turn backfeet sit leanin'.split(' ');
const PROPS = 'sign chest coins crown globe book desk phone clock pillar rock grave crate tree map car house building lift door bed button box bulb sun moon money chair football trophy goal crest flag item'.split(' ');
const MOVES = 'fly fall rise left right enter tip spin shake pop vanish grow open'.split(' ');
const MODES = 'night day red warm golden'.split(' ');
const ATMOS = 'dust fireflies rain snow embers'.split(' ');
const MOODS = 'calm tension chase sad wonder dread triumph'.split(' ');
const errs = [];
// "cast": which built-in roles are drawn with the user's own characters (characters/<name>/, made by character.py)
// a character folder name may be used directly as "who" (any number of them)
for (const l of reel.lines || []) for (const s of l.shots || []) for (const a of s.actors || [])
  if (!WHO.includes(a.who) && fs.existsSync(`characters/${a.who}/rig.json`)) (reel.cast ||= {})[a.who] = a.who;
for (const [role, name] of Object.entries(reel.cast || {})) {
  if (!WHO.includes(role) && role !== name) errs.push(`cast: "${role}" is not one of ${WHO.join(' ')}`);
  if (!fs.existsSync(`characters/${name}/rig.json`)) errs.push(`cast: no character "${name}" (ready: ${fs.existsSync('characters') ? fs.readdirSync('characters').join(' ') : 'none'})`);
}
const chk = (v, list, where) => { if (v !== undefined && !list.includes(v)) errs.push(`${where}: "${v}" is not one of ${list.join(' ')}`); };
reel.lines.forEach((l, i) => {
  if (!l.text) errs.push(`line ${i + 1}: no text`);
  if (!l.shots?.length) errs.push(`line ${i + 1}: needs at least one shot`);
  (l.shots || []).forEach((s, j) => {
    const at = `line ${i + 1} shot ${j + 1}`;
    chk(s.set, SETS, at); chk(s.cam, CAMS, at); chk(s.mode, MODES, at); chk(s.atmos, ATMOS, at); chk(s.mood, MOODS, at);
    (s.actors || []).forEach(a => { chk(a.who, [...WHO, ...Object.keys(reel.cast || {})], at); chk(a.expr, EXPR, at); (a.do || []).forEach(d => chk(d, DO, at)); chk(a.move, MOVES, at); chk(a.hold, PROPS, at); });
    (s.props || []).forEach(p => { chk(p.p, PROPS, at); if (['crest', 'flag', 'item'].includes(p.p) && !fs.existsSync(`logos/${p.p}-${p.text}.png`)) errs.push(`${at}: no logos/${p.p}-${p.text}.png`); chk(p.move, MOVES, at); });
    if (j > 0 && !s.w) errs.push(`${at}: needs "w" (the word it cuts on)`);
    if (j > 0 && s.w && !l.text.toLowerCase().includes(s.w.toLowerCase())) errs.push(`${at}: word "${s.w}" is not in the line`);
  });
});
errs.push(...footballErrors(reel));
errs.push(...storyErrors(reel));
// retention rules (references/lean.md, "Script style"): a headline on frame one and a close-up to open on
const head = (reel.headline || '').trim();
if (!head) errs.push('add "headline": the conflict in 6 words or fewer, shown on the first frame');
else if (head.split(/\s+/).length > 6) errs.push(`headline: "${head}" is over 6 words`);
const first = reel.lines?.[0]?.shots?.[0];
if (first?.cam && first.cam !== 'close') errs.push('line 1 shot 1: the reel opens on a face, use "cam": "close" (or leave cam out)');
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }

if (process.argv[2] === 'script') {
  fs.writeFileSync('script.json', JSON.stringify({ lang: reel.lang || 'en', voice: reel.voice, speed: reel.speed || (reel.lang === 'hinglish' ? 1.2 : 1.15), lines: reel.lines.map(l => ({ text: l.text, tts: l.tts, gap: l.gap ?? 0.06 })) }, null, 1));
  process.exit(0);
}
const vl = JSON.parse(fs.readFileSync('audio/vo.lines.json', 'utf8'));
const vw = JSON.parse(fs.readFileSync('audio/vo.words.json', 'utf8'));
// day or night comes from the script when the reel file does not say; night words win ("din mein raat")
const NIGHT = /\b(raat|night|midnight|tonight|andhera|andhere|andheri|chaand|moonlight|shaam|evening|dark|darkness)\b/i;
const DAY = /\b(subah|dopahar|dhoop|morning|noon|afternoon|sunrise|sunlight|sunny|daytime|din mein|din ke)\b/i;
const GOLD = /\b(sunset|sunsets|golden hour|maghrib|dhalti shaam|suraj doob\w*)\b/i;
const timeOf = text => (GOLD.test(text) ? 'golden' : NIGHT.test(text) ? 'night' : DAY.test(text) ? 'day' : null);
const spooky = reel.lines.some(l => NIGHT.test(l.text) || (l.shots || []).some(s => ['dread', 'tension'].includes(s.mood)));
const captions = [], shots = [], flashes = [];
let prev = { set: 'village', mode: spooky ? 'night' : 'day', cam: 'medium', mood: 'calm' };
reel.lines.forEach((l, i) => {
  const { t0, t1 } = vl[i];
  const heard = vw.filter(w => w.s >= t0 - 0.08 && w.s < t1);
  const words = l.text.split(/\s+/).filter(Boolean), n = words.length;
  const times = words.map((_, k) => heard.length ? heard[Math.min(heard.length - 1, Math.round(k * (heard.length - 1) / Math.max(1, n - 1)))].s : t0 + (t1 - t0) * k / n);
  times[0] = t0;
  for (let k = 1; k < n; k++) if (times[k] <= times[k - 1]) times[k] = times[k - 1] + 0.12;
  for (let k = 0; k < n;) { // 1-2 words, never across punctuation
    const two = k + 1 < n && !/[,.?!]$/.test(words[k]) && (words[k] + words[k + 1]).length <= 11;
    captions.push({ t: +times[k].toFixed(3), text: words.slice(k, k + (two ? 2 : 1)).join(' ') });
    k += two ? 2 : 1;
  }
  l.shots.forEach((s, j) => {
    const wi = s.w ? words.findIndex(w => w.toLowerCase().includes(s.w.toLowerCase().split(' ')[0])) : 0;
    const start = shots.length ? times[Math.max(0, wi)] : 0;
    const sh = { ...s, set: s.set || prev.set, mode: s.mode || timeOf(l.text) || prev.mode, cam: s.cam || (shots.length ? prev.cam : 'close'), mood: s.mood || prev.mood,
      actors: s.actors || [], name: `s${String(shots.length + 1).padStart(2, '0')}`, t0: +start.toFixed(3) };
    // an event happens on its word: {"move": "fly", "w": "ud"}
    const at = e => { const k = e.w ? words.findIndex(w => w.toLowerCase().includes(e.w.toLowerCase())) : -1; return e.move && k >= 0 ? { ...e, at: +times[k].toFixed(3) } : e; };
    sh.actors = sh.actors.map(at); if (sh.props) sh.props = sh.props.map(at);
    prev = sh;
    shots.push(sh);
    if (sh.t0 > 0.3 && s.fx?.includes('flash')) flashes.push({ t: sh.t0, color: '#fff2d8' });
    if (s.fx?.includes('redflash')) flashes.push({ t: sh.t0, color: '#ff1020' });
  });
});
const duration = +(vl.at(-1).t1 + 0.9).toFixed(2);
shots.forEach((s, i) => { s.t1 = i + 1 < shots.length ? shots[i + 1].t0 : duration; if (s.t1 - s.t0 < 0.5) errs.push(`${s.name}: only ${(s.t1 - s.t0).toFixed(2)} s long, remove it or move its word`); });
// an event must have time to play before the cut
for (const s of shots) for (const e of [...s.actors, ...(s.props || [])]) if (e.at !== undefined) e.at = +Math.max(s.t0 + 0.05, Math.min(e.at, s.t1 - 0.75)).toFixed(3);
const minDur = FORMATS[reel.format]?.min;
if (minDur && !reel.long && duration < minDur - 1) errs.push(`too short: ${duration} s. A ${reel.format} story needs ${minDur}-35 s: add build-up lines`);
if (duration > 40 && !reel.long) errs.push(`too long: ${duration} s. Cut to 25-35 s (set "long": true only if the user asked for a longer reel)`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
const tl = { headline: head, duration, shots, flashes, cast: reel.cast || {} };
fs.writeFileSync('src/timeline.json', JSON.stringify(tl));
fs.writeFileSync('src/timeline.js', `export const TIMELINE = ${JSON.stringify(tl)};\n`);
fs.writeFileSync('src/timing.js', `export const DURATION = ${duration};\nexport const CAPTIONS = ${JSON.stringify(captions)};\nexport const retime = () => CAPTIONS;\n`);
const still = shots.filter(s => ![...s.actors, ...(s.props || [])].some(e => e.move || e.do?.length)).map(s => s.name);
if (still.length > shots.length / 4) console.log(`NOTHING HAPPENS in ${still.length} of ${shots.length} shots (add a move or an action): ${still.join(' ')}`);
const wps = reel.lines.reduce((n, l) => n + l.text.split(/\s+/).length, 0) / duration;
if (wps < 2.5 || wps > 3.5) console.log(`pace: ${wps.toFixed(1)} words a second (aim 3)`);
const full = shots.filter(s => s.actors.length + (s.props || []).filter(p => !['sun', 'moon', 'bulb'].includes(p.p)).length > 3).map(s => s.name);
if (full.length) console.log(`TOO CROWDED (over 3 things do not fit a vertical frame): ${full.join(' ')}`);
const long = shots.filter(s => s.t1 - s.t0 > 2.5).map(s => s.name);
console.log(`timeline: ${duration} s, ${shots.length} shots, ${captions.length} captions${long.length ? `; over 2.5 s (add a shot): ${long.join(' ')}` : ''}`);
