# ECHO ARENA v2

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/quick-gecko-11-5515/best-two-player-fighting-game-20261129/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/quick-gecko-11-5515/best-two-player-fighting-game-20261129/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

Original 2D two-player arcade fighting game built with vanilla JavaScript, HTML5 Canvas, and procedural WebAudio (zero external libraries or network requests) for the [make.fun "Make the best two-player fighting game" bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

## Features (v2)
- **4 Original Fighters** with distinct silhouettes, palettes, frame data, and playstyles:
  - **RUKA** (*Magma Colossus*) — Heavy bruiser with long stone-fist reach, devastating overhead heavy, and Magma Echo Bolt.
  - **SERA** (*Gale Duelist*) — High-speed rushdown with rapid chain cancels, longest dash, high jump, and Gale Echo Bolt.
  - **BRAM** (*Iron Juggernaut*) — Armored grappler with the highest HP, super armor on heavy wind-ups, **Shoulder Charge** (25% meter), and unblockable **Iron Grasp** command grab slam (50% meter).
  - **LIRA** (*Astral Weaver*) — Starlight zoner with double jump / air float, long-reach staff pokes, **Star Lance** (25% meter), **Orbit Trap** (50% meter), and **Starfall** super volley (100% meter).
- **3 Distinct Stages**: **Echo Cliffs** (twilight cliffside with braziers & crowd), **Ember Foundry** (molten furnace grates & turning gears), and **Frostspire Garden** (moonlit glacial terrace with falling snow & ice lanterns).
- **3 Game Modes**:
  - **Versus 2P** — Local best-of-3 two-player matches on one keyboard.
  - **Arcade Ladder** — 3-stage CPU gauntlet (Easy → Medium → Champion) with reactive AI.
  - **Training Lab** — Configurable dummy (Stand / Block / Move), live move list with frame data, auto-meter, and quick reset.
- **Combat Polish**: 8-frame input buffer, double-tap dash with afterimages, hitstop freeze frames, screen shake, hexagonal block shields with chip damage, combo scaling, KO slow-motion, and WebAudio SFX.

## Controls
- **Player 1**: `A`/`D` Move • `W` Jump • `S` Block • `F` Jab • `G` Sweep • `H` Heavy • `J` Skill (supports `Fwd+J` / `Back+J` variants) • Double-tap `A`/`D` Dash
- **Player 2**: `←`/`→` Move • `↑` Jump • `↓` Block • `,` Jab • `.` Sweep • `/` Heavy • `Right Shift` Skill • Double-tap `←`/`→` Dash
- **System**: `Enter` Confirm • `R` Rematch / Reset • `M` Mute Audio • `Esc` Main Menu

## Running Locally
```bash
node serve.ts
# Open http://127.0.0.1:8080 in desktop Chrome
```

## Packaging
```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```
