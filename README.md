# Thornwood Hollow — Survive the Hollow

[![Competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/diboyy/best-survival-game-20261130-2200-entry/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/diboyy/best-survival-game-20261130-2200-entry/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original top-down survival game for the [best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200): a lone forager must survive **four nights** in the Thornwood Hollow — gathering wood, stone, fiber, berries, mushrooms, herbs and flint by day, building a camp that can hold the night, and facing the **Hollow Stag** on night 3.

## How to play

Open `game/index.html` in desktop Chrome — no build step, no network, everything is static files under `game/`.

- **Move:** WASD / Arrow keys · **Shift:** sprint (costs hunger) · **E:** gather (hold near a node)
- **Space / Click:** swing the Ember Spear / Thorn Lance toward the mouse
- **Tab:** crafting menu (16 recipes in 3 tiers) · **F:** eat a berry · **C:** eat a cooked meal
- **X:** drink (pond, collector, or waterskin) · **G:** feed the campfire with wood
- **R:** relight a dead torch with fiber · **Z:** sleep beside a lean-to (skips the night) · **P:** pause · **M:** mute

## What's in the game

- **Four pressures, not two:** health, hunger, **thirst** and **warmth**. Warmth drains at night and in bad weather; a cold, thirsty forager dies even with a full belly.
- **Weather that changes what is safe:** clear, rain, fog and storm, rolled fresh each phase and forecast in the HUD. Rain burns fires twice as fast but fills the Rain Collector; fog shrinks your sight and lets wisps drift in unseen; storms throw lightning that can strike you in the open — or set a tree ablaze into a new fire.
- **Water with a real choice:** drink murky pond water free (and risk sickness) or boil it — collect rain in a Rain Collector, carry it in a Waterskin, brew a Herbal Tonic when the pond bites back.
- **Gathering → crafting → answers a danger, 16 recipes in 3 tiers:** wood either feeds the fire, becomes a palisade, or becomes a spear — never all three. Thorn Lance upgrades the spear; palisades block wolves and boars (the Stag breaks them); spike traps impale chargers; snares catch the next wolf.
- **Six creatures you can tell apart at a glance:** Thornback Boars that charge by day, Gloomwolves that circle the firelight's edge, Mire Wisps that spit hunger-draining spores but flee torchlight, Dusk Bats that swoop in the half-light, Mire Croakers guarding the pond with slowing slime, and the rare Golden Hare that pays off if you catch it — plus the **Hollow Stag** boss on night 3, which charges, breaks palisades and calls wolves to it.
- **Base building:** campfire, lean-to, snare, rain collector, palisade walls and spike traps — a camp you can see growing on the map.
- Health, hunger, thirst and warmth readouts, a sun/moon day dial with a countdown and weather forecast, a live minimap, off-screen threat arrows so the camera shows danger before it arrives, and an objective chain that teaches the loop.
- Feel: instant pickup floats and hit flashes, a visible spear arc, a camera that looks ahead toward the mouse, fire embers, rain, fog, lightning, and synthesised WebAudio sound (no audio files).

## Layout

- `game/index.html` — the page; `game/src/main.js` — boot and 60fps loop
- `game/src/config.js` — all tuning in one place; `game/src/random.js` — seeded RNG
- `game/src/world.js` — the Hollow, gatherables, the pond, day/night clock, weather
- `game/src/player.js` — movement, the four vitals, gathering, crafting, eating, drinking, building
- `game/src/creatures.js` — six creatures + the Hollow Stag boss, spawning, spore/slime bolts, snares, spikes
- `game/src/craft.js` — the 16-recipe book in three tiers
- `game/src/render.js` — terrain, creatures, fire/torch lighting pass, weather, threat arrows
- `game/src/hud.js` — vitals, day dial, weather + forecast, inventory, craft menu, minimap, screens
- `game/src/audio.js` — synthesised sound effects (WebAudio, no files)
- `game/src/input.js` — keyboard + mouse, edge-triggered presses
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=storm|day|base|title`)
