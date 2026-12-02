# Letter Ladder: Chain Words, Climb Rungs

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Avapage/makefun-word-game-20261202/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Avapage/makefun-word-game-20261202/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

<sub>Entered on [make.fun](https://make.fun/?ref=khyfqhy8&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>

**Letter Ladder** is an original word game with one twist that changes every
decision: the chain rule. You spell words from a rack of seven letters, but
every word after the first must start with the **last letter** of the word
before it. TRAIN leads to NASTIER, which leads to RETAINS, which leads to
STAINER. A great rack is not enough: you have to see the chain two words
ahead, because a word that ends on a dead letter strands you.

Longer words climb more rungs (letters minus two), and twelve rungs clear the
level: a fresh rack, a new theme, +25 seconds and a new golden letter. Chains
multiply your points, and any word that uses the golden letter pays +25. The
clock gives you 120 seconds. Stuck on a letter? A hint (20 points) reveals a
word that fits the chain, and Break Chain (40 points) ends the chain so any
letter goes again.

## Run it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

No build step, no network, no account. The whole game is static files under
`game/`: open `game/index.html` from any static server and play.

## Controls

Type letters, Enter to submit, Backspace to undo a letter, Esc to clear the
word. Mouse: click tiles to spell, click the buttons for Submit, Clear,
Shuffle rack, Hint and Break chain.

## Scoring

| Word length | Base points |
| --- | --- |
| 3 | 30 |
| 4 | 50 |
| 5 | 80 |
| 6 | 120 |
| 7 | 180 |

Chain multiplier: 1.0 plus 0.1 per link in the current chain, capped at 2.0.
Golden letter: +25 per word that uses it. Rungs climbed: word length minus 2.

## Levels

Eight themed racks cycle as you clear levels: Forest Trail, Ocean Breeze,
Silent Night, City Lights, Mountain Air, Golden Grain, River Bend and Star
Orbit. Each rack has its own golden letter and 60 to 100 playable words from
the built-in list of over 5,000 common English words. Your best score is kept
in the browser.

## Files

- `game/index.html` — the page: title screen, play screen, game over screen
- `game/styles.css` — warm paper, ink and gold styling
- `game/src/game.js` — rules, chain scoring, ladder, timer, input, rendering
- `game/src/words.js` — the built-in word list and the eight letter racks
- `game/src/sounds.js` — synthesised WebAudio effects, no audio files
- `game/src/shots.js` — the four screenshot scenes, played through the real game
- `main.ts` — hands `game/` and `screenshots/` in as the entry dossier
