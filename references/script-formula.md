# The storytelling script formula (from the reference, applied to any topic)

**Read this first.** Where the older notes below disagree (word count, speed, sentence length), this section wins.

## Script style (the default for every reel)
**Pace:** 210-225 words for 60 s, about 3.7 words a second. Hinglish at `"speed": 1.3` is about that pace (measured 3.0 words a second at 1.2 and 3.7 at 1.35); start English at 1.3 and check the length.
Keep `gap` at 0.06, and 0.25 only before the big shock. **Sentences:** about 13 words, flowing with "and / so / then / but" (aur, toh, phir, lekin).
Address the viewer as "you" (tum) throughout, about one time every 3 seconds.

| Time (60 s) | Beat | What it does |
|---|---|---|
| 0-4 | Impossible rule + twist | "You can't X", then "but someone found something worse / stranger" |
| 4-15 | Imagine (Socho) | Put the viewer in one scene full of things to draw: a room, a clock, a second person and what they are doing |
| 14-17 | Someone speaks | An absurd instruction or promise, in quotes |
| 17-21 | Your reaction | The viewer thinks it is great |
| 22-32 | Small bad signs | "Then..." and three or four quick details, each worse |
| 33-43 | You give in | A side character makes it look fine, and you relax. That character is the viewer's future |
| 43-49 | Time jump + shock | "Then one Monday...": the side character is gone, shown by three pieces of evidence |
| 49-57 | "You see..." | Only now the real reason. Never explain it earlier |
| 57-60 | Closing line | Turns the opening idea into a punchline |

Every phrase names something visible, so the picture changes with the words (30-38 shots in 60 s: give most lines two or three shots).

The reference ("The Job Nobody Wants in Japan", 60 s, about 165 words, about 2.7 words per second) runs on one shape.
Use it for every topic, in English or Hinglish. Its transcript is in `ref_transcript.vtt` (study only, never reuse lines).

| Beat | Time in a 60 s reel | What it does | Reference line (shape only) |
|---|---|---|---|
| **1. Paradox hook** | 0–4 s | A surprising rule about a place or thing, then a turn that promises something worse or stranger. Under 16 words. | "It's impossible to get fired in Japan, but companies found something way worse." |
| **2. Put the viewer in it** | 4–12 s | Second person, present tense: "Imagine...", "Socho...". The viewer is the main character from here on. | "Imagine your boss walks you past your desk to a tiny room..." |
| **3. Concrete list** | 12–20 s | Short lists of objects the camera can land on. Every noun is a shot. | "no computer and no work. Just a ticking clock and a guy with his feet up..." |
| **4. False comfort** | 20–28 s | A quote, an inner thought, a moment where it seems fine. | "Wait, I'm getting paid for this?" "At first, it's paradise." |
| **5. Escalation through small signs** | 28–40 s | "Then..." followed by three small wrong details, one per shot. | coworker stares, emails stop, someone else's photos on your desk |
| **6. Twist on a time marker** | 40–48 s | "Then, one Monday..." / "Phir ek raat..." The thing changes, followed by a list of the evidence. | "...you walk in and he's gone. His chair is pushed in, his desk is cleared..." |
| **7. "You see," the explanation** | 48–56 s | The real reason in one or two plain sentences. | "Japanese law makes it almost impossible to fire someone, but..." |
| **8. Looping punchline** | 56–60 s | A last line that echoes the hook and lands on the same image as the opening, so the reel loops. | "...because nobody can do nothing forever." |

For a **15 s** reel, compress to: hook, "imagine", one detail, the twist, and the punchline (see `examples/ulte-pair/SCRIPT.md`).

## Hook lab (always, before the script)

Write 5 different opening lines for the topic, each a different device: paradox rule, forbidden action, "you are already in it",
a specific number or time, a question the viewer cannot answer. Score each out of 20 (curiosity 5, clarity in 2 seconds 5,
pictureable 5, payoff the story can deliver 5). Use the highest; save all five in `HOOKS.md` and tell the user the winner and one runner-up.
The hook's object must return in the last line.

## Length check (measured)

At Kokoro speed 1.1, a Hinglish read of about 150 words lands near 58 s. 193 words ran 74 s. Generate the voice before planning shots,
and cut lines (not speed) if it runs more than a few seconds long.

## Rules

- Sentences of 3 to 12 words, no filler, no "in this video". Aim for 150–170 words a minute (Kokoro at speed 1.0–1.1 lands near this).
- Every line must be drawable: name objects, places, faces and actions, not abstractions.
- Facts must be true. For history, science or news topics, check them first (web search) and keep a `FACTS.md` with the sources.
- Folk tales and legends are told as tales ("log kehte hain...", "the story goes..."), never as fact.
- **English topic:** an English script, English captions, an English Kokoro voice.
- **Hinglish topic** (or when the user writes in Hinglish or Urdu): a Roman Hinglish script for the captions, as people type it
  ("Socho, tum ghar ja rahe ho"), plus the same words in Devanagari for Kokoro's Hindi voice. English words stay English in both.
  Prefer words that a Hindi TTS says cleanly. If a word comes out wrong in the voice, swap it for a simpler synonym
  (the user swapped "lalten" for "aag" for exactly this reason).
- Captions are 1 or 2 words per chunk and keep the punctuation ("roye," "karna." "Ulte.").
