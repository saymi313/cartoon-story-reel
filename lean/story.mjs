// Story checks: run before the voice is made, so an unfinished or shapeless script never renders.
// Every line names its beat ("beat": "sign"); the beats must follow the reel's "format" in order.
export const FORMATS = {
  rules:   { min: 25, beats: [['hook', 1], ['sign', 3], ['break', 1], ['twist', 1]] },
  twist:   { min: 15, beats: [['hook', 1], ['setup', 2], ['twist', 1]] },
  legend:  { min: 25, beats: [['hook', 1], ['legend', 1], ['sign', 2], ['reveal', 1], ['twist', 1]] },
  trial:   { min: 25, beats: [['hook', 1], ['evidence', 3], ['facts', 1], ['verdict', 1]] },
  fact:    { min: 25, beats: [['hook', 1], ['why', 3], ['twist', 1], ['question', 1]] },
  whatif:  { min: 25, beats: [['hook', 1], ['step', 3], ['catch', 1], ['question', 1]] },
};
// a line may not stop on a word that needs more after it ("isliye", "kyunki", "because", "and")
const HANGING = /\b(aur|par|magar|lekin|toh|to|kyunki|kyonki|isliye|islie|is liye|ki|ke|jab|agar|ya|jo|ke liye|and|but|so|because|that|if|when|then|or|which|until)\s*[.!?]?$/i;
const words = t => t.split(/\s+/).filter(Boolean).length;

export function storyErrors(reel) {
  if (reel.long) return [];
  const e = [], lines = reel.lines || [];
  const f = FORMATS[reel.format];
  if (!f) e.push(`add "format": one of ${Object.keys(FORMATS).join(' ')} (references/lean.md, "Script style")`);
  lines.forEach((l, i) => {
    const t = (l.text || '').trim(), at = `line ${i + 1}`;
    if (/(—|–|-|…|\.\.\.)$/.test(t)) e.push(`${at}: ends on "${t.slice(-3)}". Finish the sentence; the viewer must hear the whole story`);
    else if (HANGING.test(t)) e.push(`${at}: ends on "${t.split(/\s+/).pop()}", which needs more after it. Finish the thought`);
    else if (i === lines.length - 1 && !/[.!?]$/.test(t)) e.push(`${at}: the last line must end with . ! or ?`);
    if (f && !l.beat) e.push(`${at}: needs "beat" (${f.beats.map(b => b[0]).join(' ')})`);
  });
  if (!f) return e;
  const order = f.beats.map(b => b[0]);
  let pos = 0;
  lines.forEach((l, i) => {
    const k = order.indexOf(l.beat);
    if (l.beat && k < 0) e.push(`line ${i + 1}: beat "${l.beat}" is not in ${reel.format} (${order.join(' ')})`);
    else if (k >= 0 && k < pos) e.push(`line ${i + 1}: "${l.beat}" comes after "${order[pos]}"; ${reel.format} goes ${order.join(' > ')}`);
    else if (k >= 0) pos = k;
  });
  for (const [b, n] of f.beats) {
    const c = lines.filter(l => l.beat === b).length;
    if (c < n) e.push(`${reel.format} needs ${n} "${b}" line${n > 1 ? 's' : ''}, has ${c}`);
  }
  const total = lines.reduce((s, l) => s + words(l.text || ''), 0), need = Math.round(f.min * 2.8);
  if (total < need) e.push(`only ${total} words: a ${reel.format} story needs at least ${need} (${f.min} s). Add build-up, not filler`);
  return e;
}
