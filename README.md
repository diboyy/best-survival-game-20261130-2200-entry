# Ashen Vale — Survive the Long Night

[![Competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/diboyy/best-survival-game-20261130-2200-entry-v2/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/diboyy/best-survival-game-20261130-2200-entry-v2/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original top-down survival game for the [best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200): **Asha**, a lone forager stranded in the **Vale of Ashen**, must gather wood, stone, fiber, berries, mushrooms and flint by day, craft tools, fire and shelter, and hold off the **Gloomwolves** and **Mire Wisps** through the night — while the **Thornback Boars** charge by day and the rain tries to drown her fire. Survive 3 nights to win.

## How to play

Open `game/index.html` in desktop Chrome — no build step, no network, everything is static files under `game/`.

- **Move:** WASD / Arrow keys · **Shift:** sprint (costs hunger) · **E:** gather (chop, mine, pick)
- **Space / Click:** swing the Ember Spear toward the mouse · **Tab:** crafting menu
- **1:** Stone Axe (gather 2× faster) · **2:** Pine Torch (portable light, wisps keep away)
- **3:** Campfire (wolves will not cross its glow — feed it with **Q**) · **4:** Lean-to Shelter (**Z** beside it sleeps through the night: −30 hunger, +25 health)
- **5:** Ember Spear · **6:** Roast Meal (cook at a fire) · **7:** Boar Stew (cook at a fire) · **8:** Moss Bandage (+30 health) · **9:** Snare Trap (catches the next wolf)
- **F:** eat a berry · **C:** eat a meal/stew · **R:** relight a dead torch with fiber · **P:** pause · **M:** mute

## What's in the game

- A living day/night rhythm that changes what is safe: 75 seconds of daylight to gather and build, a dusk warning, 60 seconds of night when wolves hunt and wisps fire hunger-draining spore bolts — the same clearing is safe at noon and hunted at midnight. Rain (day 2+) doubles how fast fires burn; fog rolls in at dawn.
- Gathering → crafting → answers a danger, nine recipes deep: wood either feeds the fire, becomes a spear, a snare or a shelter — never all four at once. Flint from rocks arms the spear; boar meat becomes stew; mushrooms become meals and bandages.
- Three creatures you can tell apart at a glance: Gloomwolves that circle the firelight's edge looking for a gap, Mire Wisps that drift in and spit spores but flee torchlight, and Thornback Boars that charge anyone who wanders too close by day.
- Health and hunger readouts, an eight-slot inventory, a sun/moon day dial with a countdown, a live minimap, off-screen threat arrows so the camera shows danger before it arrives, and an objective chain that teaches the loop.
- Feel: instant pickup floats and hit flashes, a spear arc you can see, a camera that looks ahead toward the mouse, fire embers, rain, fog, and synthesised WebAudio sound (no audio files).

## Layout

- `game/index.html` — the page; `game/src/main.js` — boot and 60fps loop
- `game/src/config.js` — all tuning in one place; `game/src/random.js` — seeded RNG
- `game/src/world.js` — the Vale, gatherables, structures, day/night clock, weather
- `game/src/player.js` — movement, hunger/health, inventory, gathering, crafting, eating, spear
- `game/src/creatures.js` — wolf, wisp and boar AI, spawning, spore bolts, snares
- `game/src/craft.js` — the nine recipes shared by the rules and the HUD
- `game/src/render.js` — terrain, creatures, fire/torch lighting pass, weather, threat arrows
- `game/src/hud.js` — vitals, day dial, inventory, craft menu, minimap, title/pause/end screens
- `game/src/audio.js` — synthesised sound effects (WebAudio, no files)
- `game/src/input.js` — keyboard + mouse, edge-triggered presses
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=night|day|craft|title`)
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
