# skyleradi/lastlight

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/skyleradi/lastlight/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/skyleradi/lastlight/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

LASTLIGHT — a 3D word game where every letter you spell is fuel. Chain words across five stages before the dark takes the board.

## Run it

```sh
node main.ts
```

The game itself is `game/`, plain static files that load in a desktop Chrome with no install and no network. `main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` beside them, which is what the gate rebuilds and scores.

## Playing

One alphabet is all the fuel there is. The first word is free; after that every word must open with
the last letter of the word before it. Every letter you spell burns to ash for good — except the last,
which stays lit to carry the chain. Each stage sets a floor: three letters, then four, then five.

The solar wind never stops. A word buys its stage's seconds back, and a long word buys more. When no
word can start on the letter you ended with, the comet relights: you may start anywhere, three
letters come back out of the ash, and the clock pays eight seconds — four more for each relight
already spent. A streak of words no shorter than the last multiplies the score, and stars come from
the letters still unburned when a stage closes.

Five stages are one run. Each stage asks for a longer chain and pays more, and the five stages' scores
and stars add up to one run total, which the last sheet shows and the browser remembers as your best.
Close the fifth and the run is over; a new one starts from First Light.

---

<sub>Entered on [make.fun](https://make.fun/?ref=skyleradi&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
