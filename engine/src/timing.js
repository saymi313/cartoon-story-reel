// TEMPLATE: replace DURATION and SCRIPT with the new reel's lines (1-2 word chunks). retime() aligns them to audio/vo.words.json.
// (Example data below is from "Ulte Pair".)
// Owner: Agent A. Pure ES module, deterministic, no DOM.
//
// CAPTIONS are hard switches: each one stays on screen until the next starts,
// and the last one stays to the end. The first caption is at t = 0.
// Placeholder times come from syllable weighting inside each line window
// (see SCRIPT.md). Once audio/vo.wav exists, run a word-level transcriber and
// call retime(words) to get CAPTIONS aligned to the real voice.

export const DURATION = 15;

// Each line: its window, and its caption chunks (1 or 2 words each, punctuation kept).
// A chunk can be [text, t] to pin its start to a picture beat (the sting at 10.55, the final hit at 14.3).
const SCRIPT = [
  { t0: 0.00, t1: 3.30, chunks: ['Pakistan', 'mein raat', 'ko koi', 'aurat roye,', 'toh madad', 'mat karna.'] },
  { t0: 3.40, t1: 5.70, chunks: ['Socho,', 'tum', 'aag liye', 'ghar ja', 'rahe ho.'] },
  { t0: 5.80, t1: 7.90, chunks: ['Peepal', 'ke neeche,', 'woh tumhara', 'naam', 'leti hai.'] },
  { t0: 8.00, t1: 8.90, chunks: ['Tum', 'rukte ho.'] },
  { t0: 9.00, t1: 11.85, chunks: ['Aag neeche', 'jaati hai...', 'aur uske', 'pair...', ['ulte hain.', 10.45]] },
  { t0: 12.00, t1: 14.90, chunks: ['Subah,', 'sirf tumhare', 'qadmon ke', 'nishaan', 'milte hain.', ['Ulte.', 14.30]] },
];

const chunkText = (c) => (Array.isArray(c) ? c[0] : c);
const chunkPin = (c) => (Array.isArray(c) ? c[1] : null);

export const LINES = SCRIPT.map(({ t0, t1, chunks }) => ({ t0, t1, text: chunks.map(chunkText).join(' ') }));

// ---------- syllable weighting ----------

// Rough syllable count for Roman Urdu/Hindi: vowel groups, with a few known diphthong splits.
export function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  const groups = w.match(/[aeiouy]+/g) || [];
  let n = 0;
  for (const g of groups) {
    // "oi", "oye", "iye", "uye" are two syllables (koi, roye, liye); "ai", "au", "ee", "aa", "oo", "ei" are one.
    if (/^(oi|oye|iye|uye|ia|io|ua)$/.test(g)) n += 2;
    else n += 1;
  }
  return Math.max(1, n);
}

// Pause weight after a word, in "syllable units".
function pauseAfter(word, isLastInLine) {
  if (isLastInLine) return 0;
  if (/\.\.\.$/.test(word)) return 2.2; // dramatic "..."
  if (/[.!?]$/.test(word)) return 2.6;  // full stop inside a line (before the final "Ulte.")
  if (/,$/.test(word)) return 0.9;
  return 0;
}

const WORD_BASE = 0.6; // every word costs a little on top of its syllables

// Lay out word start/end times for a list of words inside [t0, t1] by syllable weight.
function layoutWords(words, t0, t1) {
  const parts = words.map((w, i) => ({
    w,
    speak: syllables(w) + WORD_BASE,
    pause: pauseAfter(w, i === words.length - 1),
  }));
  const total = parts.reduce((a, p) => a + p.speak + p.pause, 0);
  const k = (t1 - t0) / total;
  let t = t0;
  return parts.map((p) => {
    const s = t;
    const e = s + p.speak * k;
    t = e + p.pause * k;
    return { w: p.w, s, e };
  });
}

const r2 = (x) => Math.round(x * 100) / 100;

const BREATH = 0.12; // gap left before a pinned chunk

const AUTO_WORDS = []; // flat placeholder word times, used by retime() for words past the end of a transcript

function autoCaptions() {
  const out = [];
  for (const line of SCRIPT) {
    // split the line into segments at pinned chunks, and lay each segment out in its own window
    const segs = [];
    let cur = { t0: line.t0, chunks: [] };
    for (const c of line.chunks) {
      const pin = chunkPin(c);
      if (pin != null && cur.chunks.length) {
        cur.t1 = pin - BREATH;
        segs.push(cur);
        cur = { t0: pin, chunks: [] };
      } else if (pin != null) cur.t0 = pin;
      cur.chunks.push(chunkText(c));
    }
    cur.t1 = line.t1;
    segs.push(cur);
    for (const seg of segs) {
      const words = seg.chunks.flatMap((c) => c.split(' '));
      const times = layoutWords(words, seg.t0, seg.t1);
      AUTO_WORDS.push(...times);
      let wi = 0;
      for (const c of seg.chunks) {
        out.push({ t: r2(times[wi].s), text: c });
        wi += c.split(' ').length;
      }
    }
  }
  out[0].t = 0;
  return out;
}

export const CAPTIONS = autoCaptions();

// ---------- re-timing to the real voiceover ----------

// Normalise spelling so "lalten"/"laaltain"/"lantern-ish" variants compare well.
function norm(word) {
  return String(word)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z]/g, '')
    .replace(/w/g, 'v')
    .replace(/q/g, 'k')
    .replace(/z/g, 'j')
    .replace(/ph/g, 'f')
    .replace(/(.)\1+/g, '$1')      // collapse doubled letters: neeche -> neche, naam -> nam
    .replace(/(ai|ei|ay|ey)/g, 'e')
    .replace(/(au|ow|ou)/g, 'o')
    .replace(/(ee|ie|iy)/g, 'i')
    .replace(/h(?=[^aeiou]|$)/g, ''); // drop silent h: woh -> vo, toh -> to, hain -> hain
}

function lev(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

function similarity(a, b) {
  const x = norm(a), y = norm(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  return 1 - lev(x, y) / Math.max(x.length, y.length);
}

/**
 * Re-time the captions to a whisper-style word list.
 * @param {{w: string, s: number, e: number}[]} words  in order, start/end in seconds
 * @returns {{t: number, text: string}[]} a new CAPTIONS array (same chunks, real times)
 *
 * Script words are matched to transcript words sequentially: first by position
 * (if the next transcript word looks like it), else by a fuzzy search a few words
 * ahead. Script words that find no match are interpolated between their matched
 * neighbours by syllable weight. The first caption is kept at t = 0.
 */
export function retime(words) {
  const heard = (words || []).filter((x) => x && typeof x.s === 'number' && String(x.w || '').trim());
  const script = []; // { w, chunk }
  const chunks = SCRIPT.flatMap((l) => l.chunks.map(chunkText));
  chunks.forEach((c, ci) => c.split(' ').forEach((w) => script.push({ w, chunk: ci, s: null })));
  if (!heard.length) return CAPTIONS.map((c) => ({ ...c }));

  const LOOK = 4;      // how far ahead to search on a miss
  const ACCEPT = 0.5;  // similarity needed for a fuzzy match
  let j = 0;
  for (let i = 0; i < script.length && j < heard.length; i++) {
    const sw = script[i].w;
    // 1) positional: the next heard word is close enough
    if (similarity(sw, heard[j].w) >= ACCEPT - 0.1) {
      script[i].s = heard[j].s;
      j++;
      continue;
    }
    // 2) fuzzy: best match within the next LOOK heard words
    let best = -1, bestSim = ACCEPT;
    for (let k = j + 1; k < Math.min(heard.length, j + 1 + LOOK); k++) {
      const sim = similarity(sw, heard[k].w);
      if (sim > bestSim) { bestSim = sim; best = k; }
    }
    if (best >= 0) {
      script[i].s = heard[best].s;
      j = best + 1;
      continue;
    }
    // 3) a merged/split word: the heard word contains this one (or vice versa) -> share its start, keep j
    const hn = norm(heard[j].w), sn = norm(sw);
    if (hn && sn && (hn.includes(sn) || sn.includes(hn))) {
      script[i].s = heard[j].s;
      if (sn.includes(hn)) j++;
    }
    // else unmatched: interpolated below
  }

  // Words after the last match (a transcript that stops early) keep their placeholder times.
  let lastMatched = -1;
  script.forEach((x, i) => { if (x.s != null) lastMatched = i; });
  const lastEnd = heard[heard.length - 1].e ?? heard[heard.length - 1].s + 0.3;
  for (let i = lastMatched + 1; i < script.length; i++) {
    if (AUTO_WORDS[i].s > lastEnd) script[i].s = AUTO_WORDS[i].s;
  }

  // Interpolate the remaining unmatched words by syllable weight between matched anchors.
  const anchors = [{ idx: -1, s: Math.min(0, heard[0].s) }];
  script.forEach((x, i) => { if (x.s != null) anchors.push({ idx: i, s: x.s }); });
  anchors.push({ idx: script.length, s: Math.max(DURATION, anchors[anchors.length - 1].s) });
  for (let a = 0; a < anchors.length - 1; a++) {
    const A = anchors[a], B = anchors[a + 1];
    const gap = script.slice(A.idx + 1, B.idx);
    if (!gap.length) continue;
    const startW = A.idx >= 0 ? syllables(script[A.idx].w) + WORD_BASE : 0;
    const ws = gap.map((g) => syllables(g.w) + WORD_BASE);
    const tot = startW + ws.reduce((p, q) => p + q, 0);
    let acc = startW;
    gap.forEach((g, gi) => {
      g.s = A.s + ((B.s - A.s) * acc) / tot;
      acc += ws[gi];
    });
  }

  // One caption per chunk, starting at its first word; keep monotonic and inside the video.
  const out = [];
  let prevT = 0;
  chunks.forEach((text, ci) => {
    const first = script.find((x) => x.chunk === ci);
    let t = Math.min(DURATION - 0.05, Math.max(prevT, first.s));
    if (out.length) t = Math.max(t, prevT + 1 / 30); // at least one frame each
    out.push({ t: r2(t), text });
    prevT = t;
  });
  out[0].t = 0;
  return out;
}
