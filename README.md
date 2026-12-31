# Glacier Hall Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/wwwaang3/makefun-curling-glacier-hall/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/wwwaang3/makefun-curling-glacier-hall/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

An original offline 3D WebGL Olympic curling game (v2) built with Three.js and procedural PBR textures inside a Nordic alpine timber pavilion for [make.fun · best-curling-game-20261228-2125](https://make.fun/bounty/best-curling-game-20261228-2125).

## Features
- **Realistic curling physics (`game/src/physics.js`)**: pebbled-ice drag, velocity-dependent curl ("finish"), sweeping thermal drag reduction & curl straightening, elastic granite-to-granite collisions with spin transfer, hog/back/side-board rules, and Free Guard Zone enforcement.
- **Articulated 3D curlers with 2-bone IK (`game/src/curlerModel.js`, `game/src/broomFX.js`)**: team-matched athletic crouched sweepers with knit pom-pom toques and gloved hands locked onto grounded broom shafts, a delivering curler sliding out of the hack behind the stone with stabilizer broom, and a standing skip behind the back line calling line — zero floating brooms.
- **Upgraded Nordic arena & spectator crowd (`game/src/arenaScene.js`, `game/src/iceSheet.js`, `game/src/stoneModel.js`, `game/src/textures.js`)**: sculpted tiered stadium seating with seat shells, aisles, brushed-steel handrails, rounded knit-cap & scarf spectators, honey-spruce glulam portal columns with steel gussets and rafters, overhead truss LED banks with soft glow cones, repeating side fascia boards, live jumbotron, and clearcoat pebbled ice with `4 FT` / `8 FT` / `12 FT` rings.
- **Tactical multi-end match & AI (`game/src/matchState.js`, `game/src/aiPlanner.js`)**: 4-end match (+ extra end on tie) with authentic Olympic hammer rotation, linescore tracking, and an AI shot planner evaluating draws, guards, hit-and-rolls, and takeouts using the exact simulation predictor.
- **Compact HUD, frost FX & audio (`game/src/hud.js`, `game/src/cameraRig.js`, `game/src/audio.js`)**: crisp two-row broadcast status bar with zero banner overlap, curved brush trail ribbon, soft radial frost-spray particles, solid aim preview curve, house scoring caliper rings, synthesized Web Audio granite clacks/pebble rumble/broom hiss, and 4 broadcast camera views.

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
