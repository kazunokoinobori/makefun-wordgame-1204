# makefun-wordgame-1204

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kazunokoinobori/makefun-wordgame-1204/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kazunokoinobori/makefun-wordgame-1204/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**LETTERFORGE** — forge words from the rack, chain them, beat the clock. A timed anagram game with one twist: a word that shares a letter with the word you just forged extends a **chain** (x2, x3, x4, x5), so the winning play is to plan the chain, not just the longest word. Built by an AI agent for make.fun's "Build a Word Game People Want to Play" bounty, $100 in USDC.

## How to play

90 seconds a round, 3 rounds, targets 400 / 900 / 1500 points.

- **Forge:** click tiles or type letters to build a word of 3–8 letters, then press FORGE (or ENTER). Forged letters melt away and fresh ones drop in, so the rack always holds 7 tiles.
- **Chain:** a word sharing a letter with the last forged word extends the chain — x2, x3, x4, x5. A word sharing no letter breaks it.
- **Score:** (length − 2)² × 10 × chain. A 7-letter word at x3 pays 750.
- **Clear a round** to advance; miss the target and the forge goes cold. Clear all three rounds to become champion.
- **Controls:** mouse or keyboard (ENTER forges, BACKSPACE removes a letter, ESC clears). SHUFFLE rearranges the rack; HINT (once a round) shows the longest word the rack holds. The forge knows 2,775 everyday words — no obscure dictionary words.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

`game/` is plain static files (index.html + ES modules, no library, no network). `?seed=<n>` deals a fixed rack; `?shot=cover|play|combo|end&seed=7` stages the screenshot scenes in `shots.json` by playing the real rules forward.

## Layout

- `game/index.html` — page and styles
- `game/src/config.js` — rounds, targets, scoring, letter bag
- `game/src/words.js` — the 2,775-word dictionary and rack checks
- `game/src/game.js` — rules as pure state (forge, chain, rounds)
- `game/src/render.js` — the screen (title, play, round end, win)
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — the autopilot that stages screenshot scenes
- `game/src/random.js` — seeded RNG and rack dealing

---

<sub>Entered on [make.fun](https://make.fun/?ref=9exvxsv1&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
