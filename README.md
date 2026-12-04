# Letter Forge — build words in 90 seconds

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/chocolatos72/letter-forge-word-builder/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/chocolatos72/letter-forge-word-builder/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Letter Forge — Built for the $100 make.fun bounty: a 90-second word-builder game. Seven letters, one rack, how many words can you forge before the clock runs out?

Play it here: https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01

## How to run

No install, no network. Serve `game/` with any static server and open `game/index.html` in a desktop browser, or run:

```sh
node serve.ts
```

then open http://localhost:8080.

The game: seven letters sit on a wheel — one in the centre, six in a ring. Tap the letters one by one, or swipe across them to spell a word (a swipe submits when you lift your finger), then press Guess. You can also type a word. Longer words score more (3 letters 30, 4 letters 60, 5 letters 100, 6 letters 150, 7 letters 220; using all 7 tiles adds 100). Valid words in a row build a combo up to x3 points — one wrong word, or a shuffle, drops it back to x1. Hunt target: find a 7-letter word for a +150 bonus. Clear every word on a rack and a fresh rack is dealt — the clock keeps running, your score and combo carry over. Hint reveals a word you have not found yet (-50 points, 2 per round). You have 90 seconds; when time runs out you see your final score, words found, longest word and best combo.

## How it is built

- `main.ts` (Node 22, standard library only) hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`.
- `game/src/world.js` holds the rules with no browser in it; `game/src/letters.js` picks each round's rack and finds its words; `game/src/words.js` is the hand-curated word list; `game/src/render.js` paints the three screens; `game/src/sound.js` synthesizes every sound with the Web Audio API (no audio files); `game/src/input.js` reads the keyboard; `game/src/shots.js` stages the screenshot scenes.
