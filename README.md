# Glacier Hall Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/wwwaang3/makefun-curling-glacier-hall/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/wwwaang3/makefun-curling-glacier-hall/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

An original offline 3D WebGL Olympic curling game built with Three.js and procedural PBR textures inside a Nordic alpine timber pavilion for [make.fun · best-curling-game-20261228-2125](https://make.fun/bounty/best-curling-game-20261228-2125).

## Features
- **Realistic curling physics (`game/src/physics.js`)**: pebbled-ice drag, velocity-dependent curl ("finish"), sweeping thermal drag reduction & curl straightening, elastic granite-to-granite collisions with spin transfer, hog/back/side-board rules, and Free Guard Zone enforcement.
- **Tactical multi-end match & AI (`game/src/matchState.js`, `game/src/aiPlanner.js`)**: 4-end match (+ extra end on tie) with authentic Olympic hammer rotation, linescore tracking, and an AI shot planner evaluating draws, guards, hit-and-rolls, and takeouts using the exact simulation predictor.
- **3D Arena & Sculpted Stones (`game/src/arenaScene.js`, `game/src/iceSheet.js`, `game/src/stoneModel.js`, `game/src/textures.js`)**: procedural mottled Ailsa Craig granite `LatheGeometry` stones, pebbled ice albedo/bump/roughness maps, Olympic house rings, honey-spruce glulam timber framing, alpine twilight mountain backdrop, tiered spectator stands, and live overhead jumbotron.
- **Interactive sweeping & cameras (`game/src/broomFX.js`, `game/src/cameraRig.js`, `game/src/audio.js`)**: curved brush trail ribbon, dual animated curling brooms with frost-sparkle particles, solid aim preview curve, house scoring caliper rings, synthesized Web Audio granite clacks/pebble rumble/broom hiss, and 4 broadcast camera views.

## Controls
- **Aim**: `A` / `D` or `←` / `→`, or click-drag on the ice
- **Weight**: `W` / `S`, `↑` / `↓`, mouse wheel, slider, or preset buttons (`GUARD` / `DRAW` / `BACK 8` / `TAKEOUT` / `PEEL`)
- **Spin (Curl)**: `Q` (Out-turn ↺) / `E` (In-turn ↻)
- **Deliver**: `R`, `Enter`, or `DELIVER` button
- **Sweep**: Hold `Space`, hold left mouse button, or press `HOLD TO SWEEP` while the stone slides
- **Cameras**: `1` Delivery · `2` Sweep · `3` Overhead · `4` House
- **Mute**: `M` · **Next End / Rematch**: `N`

## Run Locally
```bash
node serve.ts
# Open http://127.0.0.1:8080/
```

## Build Dossier
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Licensed under the MIT License.
