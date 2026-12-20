# python research.py [horror folk history] [--lang en|hinglish|both] [--out DIR] [--data research.json]
# Finds what people actually watch: searches YouTube for short videos per niche with yt-dlp (metadata only,
# nothing is downloaded), then writes research.json and a dashboard.html. --data only rebuilds the dashboard.
import argparse, html, json, re, shutil, statistics, subprocess, sys, datetime
from pathlib import Path

QUERIES = {
    'horror': {'en': ['horror story shorts', 'rules horror story shorts', 'two sentence horror stories shorts', 'true scary story shorts'],
               'hinglish': ['horror story hindi shorts', 'bhoot ki kahani shorts', 'urdu horror story shorts']},
    'folk': {'en': ['folklore legend shorts', 'urban legend explained shorts', 'mythical creature story shorts'],
             'hinglish': ['churail ki kahani shorts', 'lok kahani shorts', 'jinn story urdu shorts']},
    'history': {'en': ['history story shorts', 'dark history facts shorts', 'history mystery shorts'],
                'hinglish': ['history in hindi shorts', 'tareekh ki kahani shorts', 'itihas ki rahasya shorts']},
}
# a search also returns promos, vlogs and lessons: keep a video only if its title belongs to the niche
TOPIC = {'horror': r'horror|scary|creepy|ghost|haunt|bhoot|churail|chudail|jinn|witch|demon|daravni|khauf|rules?\b',
         'folk': r'folk|legend|myth|churail|chudail|jinn|lok ?kahani|creature|wendigo|pichal',
         'history': r'histor|ancient|empire|king|queen|war\b|mughal|roman|egypt|itihas|tareekh|sultan|archaeolog|medieval'}
SKIP = r'promo|serial|episode|vlog|nursery|kids|dangal|trailer|#song'
# rough shape of a title, to see which hooks recur among the most viewed
SHAPES = [('rule / warning', r"\b(never|don'?t|do not|rule|rules|mat|kabhi)\b"), ('question', r'\?|\b(why|how|what if|kya|kyun|kaise)\b'),
          ('true / real claim', r'\b(true|real|sach|sachi|asli|caught)\b'), ('a creature or legend', r'\b(ghost|churail|chudail|jinn|bhoot|demon|witch|legend|monster)\b'),
          ('a number or list', r'\b\d+\b'), ('mystery / secret', r'\b(mystery|secret|rahasya|raaz|unsolved|hidden)\b')]

def search(query, n):
    r = subprocess.run([*YTDLP, f'ytsearch{n}:{query}', '--flat-playlist', '--dump-json', '--no-warnings'],
                       capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=240)
    return [json.loads(l) for l in r.stdout.splitlines() if l.startswith('{')]

def collect(niches, langs, n):
    seen, out = set(), []
    for niche in niches:
        for lang in langs:
            for q in QUERIES[niche][lang]:
                for v in search(q, n):
                    d, views = v.get('duration'), v.get('view_count')
                    title = v.get('title') or ''
                    if v.get('id') in seen or not views or not d or d > 90 or not re.search(TOPIC[niche], title, re.I) or re.search(SKIP, title, re.I):
                        continue
                    seen.add(v['id'])
                    out.append({'niche': niche, 'lang': lang, 'title': v.get('title') or '', 'views': views, 'seconds': int(d),
                                'url': f"https://www.youtube.com/shorts/{v['id']}", 'query': q})
                print(f'{niche}/{lang}: {q}: {len(out)} videos so far', flush=True)
    return out

def page(data):
    e = html.escape
    vids, parts = data['videos'], []
    for niche in dict.fromkeys(v['niche'] for v in vids):
        rows = sorted((v for v in vids if v['niche'] == niche), key=lambda v: -v['views'])
        med = int(statistics.median(v['views'] for v in rows))
        shapes = []
        for name, rx in SHAPES:
            hit = [v['views'] for v in rows if re.search(rx, v['title'], re.I)]
            if hit:
                shapes.append((int(statistics.median(hit)), name, len(hit)))
        shapes.sort(reverse=True)
        top = shapes[0][0] if shapes else 1
        bars = ''.join(f'<div class="bar"><span>{e(n)} <i>({c})</i></span><b style="width:{max(2, m * 100 // top)}%"></b><em>{m:,}</em></div>' for m, n, c in shapes)
        table = ''.join(f'<tr><td><a href="{e(v["url"])}" target="_blank">{e(v["title"][:90])}</a></td><td>{e(v.get("lang", ""))}</td>'
                        f'<td class="n">{v["views"]:,}</td><td class="n">{v.get("seconds", "")}</td></tr>' for v in rows[:15])
        parts.append(f'<section><h2>{e(niche.title())}</h2><p>{len(rows)} videos, median {med:,} views</p>'
                     f'<h3>Median views by title shape</h3>{bars}<h3>Most viewed</h3><table><tr><th>Title</th><th>Lang</th><th>Views</th><th>Sec</th></tr>{table}</table></section>')
    return ('<!doctype html><meta charset="utf-8"><title>Story research</title><style>body{font:15px system-ui;background:#111318;color:#eee;max-width:900px;margin:24px auto;padding:0 16px}'
            'a{color:#8ec7ff;text-decoration:none}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #333;padding:6px;text-align:left}.n{text-align:right}'
            '.bar{display:flex;align-items:center;gap:8px;margin:4px 0}.bar span{width:210px}.bar b{height:14px;background:#e5484d;border-radius:3px;max-width:52%}.bar em{font-style:normal}i{color:#999}</style>'
            f'<h1>What people watch</h1><p>YouTube short videos found by search on {e(data["checked_on"])}. Views are all-time totals, search results are a sample, '
            'and TikTok and Instagram are not included. Title shapes show what goes together with views, not what causes them.</p>' + ''.join(parts))

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('niches', nargs='*', help='horror folk history (default all)')
    ap.add_argument('--lang', default='both', choices=['en', 'hinglish', 'both'])
    ap.add_argument('--n', type=int, default=40)
    ap.add_argument('--out', default='research')
    ap.add_argument('--data')
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    if a.data:
        data = json.loads(Path(a.data).read_text(encoding='utf-8'))
    else:
        YTDLP = [shutil.which('yt-dlp')] if shutil.which('yt-dlp') else [sys.executable, '-m', 'yt_dlp']
        if subprocess.run([*YTDLP, '--version'], capture_output=True).returncode:
            sys.exit('yt-dlp is not installed: research with web search instead (references/lean.md, "Topic research")')
        niches = a.niches or list(QUERIES)
        bad = [x for x in niches if x not in QUERIES]
        if bad:
            sys.exit(f'unknown niche {bad}: use horror folk history')
        data = {'checked_on': datetime.date.today().isoformat(),
                'videos': collect(niches, ['en', 'hinglish'] if a.lang == 'both' else [a.lang], a.n)}
        if not data['videos']:
            sys.exit('no videos found: check the connection or update yt-dlp')
        (out / 'research.json').write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
    (out / 'dashboard.html').write_text(page(data), encoding='utf-8')
    print(f'{len(data["videos"])} videos -> {out / "dashboard.html"}')
