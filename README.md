# Glacier Hall Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/wwwaang3/makefun-curling-glacier-hall/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/wwwaang3/makefun-curling-glacier-hall/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

An original offline 3D WebGL Olympic curling game (v3) built with Three.js and procedural PBR textures inside a Nordic alpine timber pavilion for [make.fun · best-curling-game-20261228-2125](https://make.fun/bounty/best-curling-game-20261228-2125).

## v3 Features
- **Living Ice-Wear Groove Memory (`game/src/iceWear.js`, `game/src/physics.js`)**: deterministic 2D pebble-polish field across throws within each end (carved by sliding stones, amplified by sweeping, and re-pebbled cleanly on a new end). Stones gliding in worn lanes experience lower drag and tighter curl, rendered as delicate pearlescent curved tracks on the sheet while the delivery aim ribbon dynamically bends and shifts cyan across worn ice.
- **Directional Dual-Sweeper Steering (`game/src/broomFX.js`, `game/src/curlerModel.js`, `game/src/input.js`)**: hold `Space` to sweep both sides, or press `A`/`D` (`←`/`→`) while sweeping to bias `LEFT STEER` / `RIGHT STEER` — asymmetrically deepening the biased sweeper's crouch, shifting the frost spray & golden thermal heat disc, skewing the brush ribbon, and subtly carving the stone's line.
- **5-Rock Free Guard Zone & Competitive Modes (`game/src/matchState.js`, `game/src/aiPlanner.js`, `game/src/drills.js`, `game/src/hud.js`)**: authentic WCF 5-rock FGZ enforcement with pulsing hexagonal gold shield rings on protected guards and automatic respawn warning on early peels. A compact collapsible `MODES` drawer offers **4 / 8-End matches**, **2P Local Hotseat**, **4 AI Skip Personalities** (*Tactician*, *Takeout Aggressor*, *Guard Builder*, *Precision Draw*), and **6 Set-Shot Drills** (*Button Freeze*, *Double Takeout*, *Around Guard*, *Angle Raise*, *In-Off Tap*, *Last-Rock Hammer*).
- **Articulated 3D Curlers & Nordic Arena (`game/src/arenaScene.js`, `game/src/iceSheet.js`, `game/src/stoneModel.js`, `game/src/textures.js`)**: 2-bone IK sweepers, delivering curler sliding out of the hack, standing skip behind the back line beneath unobstructed raised banners and live jumbotron, tiered stadium seating with aisles & knit-cap crowd, clearcoat pebbled ice, scoring caliper rings, and synthesized Web Audio granite clacks/pebble rumble/broom hiss/FGZ alert.

## Controls
- **Aim**: `A` / `D` or `←` / `→`, or click-drag on the ice
- **Weight**: `W` / `S`, `↑` / `↓`, mouse wheel, slider, or presets (`GUARD` / `DRAW` / `BACK 8` / `TAKEOUT` / `PEEL`)
- **Spin (Curl)**: `Q` (Out-turn ↺) / `E` (In-turn ↻)
- **Deliver**: `R`, `Enter`, or `DELIVER` button
- **Sweep & Steer**: Hold `Space`, left mouse, or sweep button while sliding; add `A`/`D` (`←`/`→`) for `LEFT STEER` / `RIGHT STEER`
- **Cameras**: `1` Delivery · `2` Sweep · `3` Overhead · `4` House
- **Modes Drawer**: `MODES` (4/8 Ends · VS AI / 2P Hotseat · 4 AI Skips · 6 Drills · Re-Pebble)
- **Mute**: `M` · **Next End / Retry**: `N`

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
