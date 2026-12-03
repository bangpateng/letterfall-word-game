[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bangpateng/letterfall-word-game/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bangpateng/letterfall-word-game/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Letterfall — Catch letters. Cast words.

An original word game for make.fun's **Build a Word Game People Want to Play** bounty. Letters rain from a dusk sky; you slide a basket to catch them, then spell words from your rack before the 90-second round ends.

## The twist

Catching letters is only half the game — the wordplay is in what you do with them:

- **Catch, then cast.** Caught letters land in a 7-slot rack. Click rack tiles (or type the letters) to build a word, then CAST it. Only words in the game's 2,391-word list score.
- **Combos pay.** Cast again within 6 seconds and the combo multiplier grows (×1.25, ×1.5, …).
- **Golden letters are worth ×3** — but they fall just as fast as the rest.
- **Skull letters clog your rack.** They carry no letter and can't be spelled. The only way to clear them is to cast a word.
- **Longer words pay more per letter**, and rare letters (Q, Z, J, X) are worth up to 10 points each — so a bold 7-letter cast beats three safe 3-letter ones.

## How to play

| Control | What it does |
| --- | --- |
| ← → or A / D, or mouse | Move the basket |
| Click a rack tile, or type its letter | Add it to your spell |
| Click a spell tile, or Backspace | Take it back |
| Enter, or the CAST button | Cast the word |
| Esc | Clear the spell |
| M | Mute / unmute |
| R (on the results screen) | Play again |

One round lasts **90 seconds**. Your results screen shows your score, a grade (S/A/B/C/D), words cast, longest word, best word and best combo.

## Play it

No install, no network. Serve `game/` with any static server and open `index.html`:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Or with Node: `node serve.ts` is not included — any static server works.

## Files

| File | Job |
| --- | --- |
| `game/index.html` | Page shell: canvas, styles, module entry |
| `game/src/main.js` | Bootstrap, game loop, screen state machine |
| `game/src/config.js` | Shared constants (sizes, timing, grades) |
| `game/src/letters.js` | Letter values, spawn weights, golden/skull kinds, seeded RNG, word scoring |
| `game/src/words.js` | The 2,391-word list and lookup |
| `game/src/rack.js` | Rack, spell line, and casting |
| `game/src/render.js` | All canvas drawing (sky, tiles, basket, HUD, screens) |
| `game/src/input.js` | Keyboard and mouse |
| `game/src/audio.js` | Synthesized sound effects (Web Audio, no audio files) |
| `main.ts` | Hand-in program: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `vendor/makefun-game.ts` | The make.fun dossier library, unchanged from the kit |

## Entry

- Competition: [Build a Word Game People Want to Play](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
- License: MIT
