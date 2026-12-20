# Football reels (sub-skill)

Use for any football topic: a player, a transfer, a match, a rivalry, a record, a manager or president story.
Everything in [lean.md](lean.md) applies (opening question, one reel.json). This file only adds the football parts.

## Required (the build checks these)
- `"football": true` at the top of reel.json.
- Every player, coach or president named in the script appears as their `fb-` character. Never `ali`, `elder` or `churail`.
- Every club named gets its crest once; every nation its flag or crest once.
- Every `fb-` actor with expressions has an `expr` that fits the line (crying for a farewell, angry for a dispute,
  shocked for a twist, happy for a win).
- Only these sets: stadium pitch training lockerroom tunnel pressroom boardroom podium fans city street.

## Cast
Put the folder name straight into `"who"`; no `cast` block needed. These keep their own drawn faces.

**Faces that react** (`expr`: neutral, happy, angry, shocked, crying): messi ronaldo mbappe neymar haaland yamal
maradona zidane ronaldinho salah bellingham vinicius guardiola mourinho klopp flick raphinha pedri olise kane
(all with the `fb-` prefix). Set `expr` on every shot of these to match the line. Everyone else keeps one face:
they talk, move and gesture only.

- Current: fb-messi fb-ronaldo fb-mbappe fb-haaland fb-neymar fb-salah fb-debruyne fb-bellingham fb-vinicius fb-yamal fb-kane fb-lewandowski fb-modric fb-rodri fb-pedri fb-vandijk fb-son fb-griezmann fb-raphinha fb-olise
- Legends: fb-pele fb-maradona fb-cruyff fb-beckenbauer fb-distefano fb-puskas fb-yashin fb-zidane fb-ronaldonazario
- 1990s-2000s: fb-ronaldinho fb-beckham fb-henry fb-kaka fb-iniesta fb-xavi fb-zlatan fb-maldini fb-buffon
- Coaches and presidents: fb-mourinho fb-flick fb-guardiola fb-klopp fb-luisenrique fb-deschamps fb-kompany fb-laporta fb-florentino

Never swap in a different person for a missing one; tell the user and offer a sheet prompt (characters.md).
Kit colours are fixed in each drawing (mostly national team), so do not claim a club shirt on screen.

## Sets and props
`"set": "stadium"` for pitch scenes (`night` for big matches, `day` for training or old matches), `office` for
boardroom and transfer scenes. Props: `football`, `trophy`, `goal`, plus `sign` for scores, fees and years
("2-6", "€222M", "2009") and `money` for transfers.

## Painted sets and objects
Sets: `lockerroom` `pressroom` `tunnel` `boardroom` (president, transfers) `training` `podium` (finals, awards)
`pitch` (empty daytime ground) `fans` (crowd). Change set when the story moves; prefer these over the plain ones.
The painting already holds cameras, desks and trophies, so add fewer props.

Objects, `{ "p": "item", "text": "worldcup" }`: boot gloves cards contract moneybag goldenball worldcup ucl mic.
More grids: `python lean/logos.py <grid.png> logos --items name1 ... name9`.

## Crests and flags
`{ "p": "crest", "text": "barcelona" }` floats a badge; `{ "p": "flag", "text": "argentina" }` stands a flag.
Show the crest when a club is first named, the flag or national crest for a country. They count towards the 3 things per shot.

- Clubs (crest only): real-madrid barcelona man-united liverpool bayern psg juventus ac-milan chelsea arsenal man-city inter dortmund tottenham ajax atletico boca river
- Nations (crest and flag): argentina brazil france spain england germany portugal netherlands italy belgium croatia uruguay colombia mexico japan morocco senegal usa

Badges are the drawings the user supplied and may differ from the current official ones; old-era stories should not
present a modern badge as the badge of that year. More sheets: `python lean/logos.py <sheet.png> logos [--flags] name1 ... name9`.

## Facts
These are real people. Every score, fee, date and quote must be true: check it by web search before writing the
line, and never invent a quote or a private scandal. Rumours are called rumours. Put names on a `sign` the first
time someone appears, so a weak likeness cannot confuse the viewer.

## Script shape
Use **The Trial** for a controversy, rumour or debate and **Impossible Fact** for everything else (both in [lean.md](lean.md)):
25-35 s, a `headline` of 6 words or fewer, a close-up of the player on line 1, one number or name per line, and a closing
question that loops back to the first line. Do not tell a career year by year. A what-if is labelled as one.

## Adding expressions
`python lean/faces.py <sheet.png> characters fb-name1 fb-name2 ...`: one player per row, columns neutral, happy,
angry, shocked, crying. The player needs a body first (lineup.py, or copy a folder with the right kit).

## Adding more players
`python lean/lineup.py <sheet.png> characters --keepface 148 fb-name1 ... fb-name9` (names in reading order).
148 is the mouth height above the feet in sheet pixels on a 1024 px 3x3 sheet; add `--sleeves 14` for suits and
jackets. Paint over any name labels with magenta first.
At most 3 things in a shot, so show a duel as two players and the ball.
Only heads, crests and flags are kept inside the frame, so use `wide` when a ball or trophy must be seen.
`close` keeps the whole face above the caption; use it to open the reel and on reactions.
