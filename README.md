# skyleradi/lastlight

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/skyleradi/lastlight/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/skyleradi/lastlight/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

LASTLIGHT — a 3D word game where every letter you spell is fuel. Chain five words across five stages before the dark takes the board.

## Run it

```sh
node main.ts
```

The game itself is `game/`, plain static files that load in a desktop Chrome with no install and no network. `main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` beside them, which is what the gate rebuilds and scores.

## Playing

Type a word to burn it into the chain. Each stage asks for a new letter: every word you play has to carry it. Longer words buy more light, dead letters cost you a stage, and the solar wind takes a letter off the board every few turns. Five stages, one chain, no second run.

---

<sub>Entered on [make.fun](https://make.fun/?ref=skyleradi&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
