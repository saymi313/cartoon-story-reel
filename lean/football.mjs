// Football reels are checked here, so that any agent has to use the real faces, crests and emotions.
import fs from 'node:fs';

// words in the script -> the library character, crest or nation they call for
const PLAYERS = { messi: 'messi', ronaldo: 'ronaldo', mbappe: 'mbappe', haaland: 'haaland', neymar: 'neymar', salah: 'salah', 'de bruyne': 'debruyne', bellingham: 'bellingham', vinicius: 'vinicius', yamal: 'yamal', 'harry kane': 'kane', lewandowski: 'lewandowski', modric: 'modric', rodri: 'rodri', pedri: 'pedri', 'van dijk': 'vandijk', 'heung min': 'son', griezmann: 'griezmann', raphinha: 'raphinha', olise: 'olise', pele: 'pele', maradona: 'maradona', cruyff: 'cruyff', beckenbauer: 'beckenbauer', 'di stefano': 'distefano', puskas: 'puskas', yashin: 'yashin', zidane: 'zidane', 'ronaldo nazario': 'ronaldonazario', ronaldinho: 'ronaldinho', beckham: 'beckham', 'thierry henry': 'henry', kaka: 'kaka', iniesta: 'iniesta', xavi: 'xavi', zlatan: 'zlatan', ibrahimovic: 'zlatan', maldini: 'maldini', buffon: 'buffon', mourinho: 'mourinho', 'hansi flick': 'flick', guardiola: 'guardiola', klopp: 'klopp', 'luis enrique': 'luisenrique', laporta: 'laporta', 'florentino': 'florentino', deschamps: 'deschamps', kompany: 'kompany' };
const CLUBS = { 'real madrid': 'real-madrid', barcelona: 'barcelona', barca: 'barcelona', 'manchester united': 'man-united', 'man united': 'man-united', liverpool: 'liverpool', bayern: 'bayern', psg: 'psg', 'paris saint germain': 'psg', juventus: 'juventus', 'ac milan': 'ac-milan', chelsea: 'chelsea', arsenal: 'arsenal', 'manchester city': 'man-city', 'man city': 'man-city', 'inter milan': 'inter', dortmund: 'dortmund', tottenham: 'tottenham', ajax: 'ajax', atletico: 'atletico', 'boca juniors': 'boca', 'river plate': 'river' };
const NATIONS = ['argentina', 'brazil', 'france', 'spain', 'england', 'germany', 'portugal', 'netherlands', 'italy', 'belgium', 'croatia', 'uruguay', 'colombia', 'mexico', 'japan', 'morocco', 'senegal', 'usa'];
const WORDS = /\b(football|footballer|fifa|uefa|champions league|world cup|ballon d or|la liga|premier league|el clasico|messi|ronaldo|mbappe|neymar|maradona|zidane|barcelona|real madrid)\b/;
const SETS = 'stadium pitch training lockerroom tunnel pressroom boardroom podium fans city street';

const clean = t => ` ${String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;

export function footballErrors(reel) {
  const shots = (reel.lines || []).flatMap((l, i) => (l.shots || []).map((s, j) => ({ ...s, at: `line ${i + 1} shot ${j + 1}` })));
  let text = clean([reel.title, ...(reel.lines || []).map(l => l.text)].join(' '));
  if (reel.football === false) return [];
  if (reel.football !== true)
    return WORDS.test(text) ? ['this looks like a football reel. Ask the user "Is this a football reel?", then set "football": true or false in reel.json (and read references/football.md)'] : [];

  const errs = [], name = a => reel.cast?.[a.who] || a.who;
  const actors = new Set(shots.flatMap(s => (s.actors || []).map(name)));
  const props = shots.flatMap(s => s.props || []);
  const has = (p, t) => props.some(q => q.p === p && q.text === t);
  for (const [word, id] of Object.entries(PLAYERS).sort((a, b) => b[0].length - a[0].length)) { // longest first
    if (!text.includes(` ${word} `)) continue;
    if (!actors.has(`fb-${id}`)) errs.push(`football: the script names "${word}" but "fb-${id}" never appears; use "who": "fb-${id}"`);
    if (word === 'ronaldo nazario') text = text.replaceAll(` ${word} `, ' ');
  }
  for (const [word, id] of Object.entries(CLUBS))
    if (text.includes(` ${word} `) && !has('crest', id)) errs.push(`football: the script names "${word}"; show it once with { "p": "crest", "text": "${id}" }`);
  for (const n of NATIONS)
    if (text.includes(` ${n} `) && !has('crest', n) && !has('flag', n)) errs.push(`football: the script names "${n}"; show it once with { "p": "flag", "text": "${n}" }`);
  for (const s of shots) {
    if (s.set && !SETS.split(' ').includes(s.set)) errs.push(`${s.at}: set "${s.set}" is not a football set; use one of ${SETS}`);
    for (const a of s.actors || []) {
      if (['ali', 'elder', 'churail'].includes(name(a))) errs.push(`${s.at}: "${a.who}" is a generic story character; use the real person ("fb-...")`);
      const drawn = fs.existsSync(`characters/${name(a)}/x_happy.png`);
      const rig = `characters/${name(a)}/rig.json`;
      if (fs.existsSync(rig)) {
        const r = JSON.parse(fs.readFileSync(rig, 'utf8'));
        if (r.keepFace && !r.cleanTorso) errs.push(`${name(a)}: chin still on the shirt; run  python <skill>/lean/torso.py characters/${name(a)}`);
        if (r.exprs && !r.talkFaces) errs.push(`${name(a)}: no talking mouths; re-run lean/faces.py for this character`);
      }
      if (drawn && !a.expr) errs.push(`${s.at}: ${name(a)} needs "expr" (neutral happy angry shocked crying) to match the line`);
    }
  }
  return [...new Set(errs)];
}
