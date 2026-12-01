# Emberfall — Survive the Long Night

[![Competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/diboyy/best-survival-game-20261130-2200-entry/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/diboyy/best-survival-game-20261130-2200-entry/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original top-down survival game for the [best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200): **Ash**, a lone forager stranded on the island of **Cinderwild**, must gather wood, stone and berries by day, build a campfire and an Ember Spear, and hold off the **Gloomwolves** through the night. Survive 3 days to win.

## How to play

Open `game/index.html` in desktop Chrome — no build step, no network, everything is static files under `game/`.

- **Move:** WASD / Arrow keys · **E:** gather (chop wood, mine stone, pick berries, feed the fire with wood)
- **1:** build a Campfire (5 Wood + 3 Stone) — its light holds the wolves back
- **2:** craft an Ember Spear (3 Wood + 2 Fiber) — **Space:** swing it (3 hits drives a wolf off)
- **3:** cook a Roast Berry Meal by a lit campfire (3 Berries, +60 hunger, +10 health)
- **F:** eat berries (+25 hunger) · **C:** eat a meal · **Tab:** crafting menu · **P:** pause · **M:** mute

## What's in the game

- A living day/night rhythm: 90 seconds of daylight to gather and build, 60 seconds of night when the Gloomwolves hunt — the same world is safe by day and dangerous after dark.
- Gathering → crafting → answers a danger: wood either feeds the fire, becomes a spear, or is spent — never all three at once.
- Health and hunger readouts, a small six-slot inventory, a day dial with a sun/moon tracker, and an objective chain that teaches the loop (gather → campfire → spear → survive the night).
- Gloomwolves with glowing eyes that circle the firelight's edge looking for a gap, and a campfire you must keep fed or the dark closes in.
- Starving drains health; eating berries or a cooked meal restores it; surviving a dawn regrows part of the island for the next day.

## Layout

- `game/index.html` — the page; `game/src/main.js` — boot and 60fps loop
- `game/src/config.js` — all tuning in one place; `game/src/random.js` — seeded RNG
- `game/src/world.js` — the island, gatherables, campfires, day/night clock, objectives
- `game/src/player.js` — movement, hunger/health, inventory, crafting, eating, spear swing
- `game/src/creatures.js` — Gloomwolf spawning, hunting, and firelight avoidance
- `game/src/craft.js` — recipes shared by the rules and the HUD
- `game/src/render.js` — terrain, creatures, and the day/night lighting pass
- `game/src/hud.js` — health/hunger, day dial, inventory, recipes, title/pause/end screens
- `game/src/audio.js` — synthesised sound effects (WebAudio, no files)
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=title|day|night|craft`)
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
