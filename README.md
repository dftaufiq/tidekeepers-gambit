# Tidekeeper's Gambit — 36 cards, 12 relics, 11 foe kinds, 3 acts

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/dftaufiq/tidekeepers-gambit/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/dftaufiq/tidekeepers-gambit/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Entered in the make.fun bounty: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

A roguelike deckbuilder about keeping the last lighthouse on a haunted coast.
Ghost ships ride the tide in; you read their telegraphed intents and answer
with currents, gales and lantern-light.

## How to play

- Serve the game: `node serve.ts`, then open http://localhost:8080
  (or open `game/index.html` through any static server). No network, no build step.
- Each run is seeded — the seed word is shown in the top bar, and the same
  seed deals the same sea.
- Chart the branching map: battles, elites, rests, shops and events, ending
  each of the 3 acts at a boss.
- In battle you draw 5 cards with 3 Energy. Click a card to play it; click a
  foe first to aim attack previews (keys 1–9 play cards, E ends the turn).
- Keywords: **CHAIN** pays when a card is not your first this turn, **SURGE**
  when it is your 3rd or later, **WARD** block grows with block held, and
  **LANTERN** feeds LIT (+damage). Statuses: SALTED, DRENCHED, GUSTED, LIT.
- Win battles to draft 1 of 3 cards; elites and bosses drop relics (12 in all).

## Layout

- `game/` — the static game (ES modules split by job: cards, enemies,
  relics, map, combat, render, audio, rng, shots, main).
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to the
  output folder and writes the dossier.
- `screenshots/` — 4 renders of the game (cover first).

## License

MIT — see `LICENSE`.
