# Football reels (sub-skill)

Use for any football topic: a player, a transfer, a match, a rivalry, a record, a manager or president story.
Everything in [lean.md](lean.md) applies (opening question, one reel.json). This file only adds the football parts.

## Cast
Put the folder name straight into `"who"`; no `cast` block needed. These keep their own drawn faces:
they talk, move and gesture, but `expr` does not change their face.

- Current: fb-messi fb-ronaldo fb-mbappe fb-haaland fb-neymar fb-salah fb-debruyne fb-bellingham fb-vinicius fb-yamal fb-kane fb-lewandowski fb-modric fb-rodri fb-pedri fb-vandijk fb-son fb-griezmann
- Legends: fb-pele fb-maradona fb-cruyff fb-beckenbauer fb-distefano fb-puskas fb-yashin fb-zidane fb-ronaldonazario
- 1990s-2000s: fb-ronaldinho fb-beckham fb-henry fb-kaka fb-iniesta fb-xavi fb-zlatan fb-maldini fb-buffon
- Coaches and presidents: fb-mourinho fb-flick fb-guardiola fb-klopp fb-luisenrique fb-deschamps fb-kompany fb-laporta fb-florentino

Never swap in a different person for a missing one; tell the user and offer a sheet prompt (characters.md).
Kit colours are fixed in each drawing (mostly national team), so do not claim a club shirt on screen.

## Sets and props
`"set": "stadium"` for pitch scenes (`night` for big matches, `day` for training or old matches), `office` for
boardroom and transfer scenes. Props: `football`, `trophy`, `goal`, plus `sign` for scores, fees and years
("2-6", "€222M", "2009") and `money` for transfers.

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
Hook with the biggest number or reversal in the first line, then year by year cause and effect, ending on a twist
or a question for the comments. At most 3 things in a shot, so show a duel as two players and the ball.
Only heads, crests and flags are kept inside the frame, so use `wide` when a ball or trophy must be seen.

## Adding more players
`python lean/lineup.py <sheet.png> characters --keepface 148 fb-name1 ... fb-name9` (names in reading order).
148 is the mouth height above the feet in sheet pixels on a 1024 px 3x3 sheet; add `--sleeves 14` for suits and
jackets. Paint over any name labels with magenta first.
