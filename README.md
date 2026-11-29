[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/quick-gecko-11-5515/best-two-player-fighting-game-20261129/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/quick-gecko-11-5515/best-two-player-fighting-game-20261129/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# ECHO ARENA

An original two-player local fighting game built for the [make.fun "Make the best two-player fighting game" bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). Runs completely offline in desktop Chrome from static HTML5 Canvas + vanilla ES modules and WebAudio synthesis.

## Fighters

- **RUKA** — Stone & magma colossus. Heavy build, devastating reach, high damage, armored silhouette with molten core cracks, lower jump arc.
- **SERA** — Wind duelist. Sleek silhouette with flowing twin scarf, blistering walk/dash speed, rapid short-range combos, high jump agility.

## Moves & Mechanics

- **Jab** — Fast startup, short reach, quick recovery for close-range pressure.
- **Sweep Kick** — Mid-range low strike that trips and knocks the opponent down.
- **Heavy Overhead** — Readable wind-up, long reach, heavy damage, screen shake, punishable on whiff or block.
- **Echo Bolt** — Long-range energy projectile costing 50% Echo Meter; blockable with chip damage and guard sparks.
- **Block** — Mitigates damage, builds Echo Meter on successful guard, triggers metallic clang and guard barrier flash.
- **Double-Tap Dash** — Burst forward or back with translucent afterimages.
- **Feel** — Hitstop freeze frames, directional hit sparks, trailing damage bars, KO slow-motion, best-of-3 rounds with a 60-second timer.

## Controls

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Move | `A` / `D` | `←` / `→` |
| Dash | Double-tap `A` / `D` | Double-tap `←` / `→` |
| Jump | `W` | `↑` |
| Block | `S` | `↓` |
| Jab | `F` | `,` |
| Sweep Kick | `G` | `.` |
| Heavy Overhead | `H` | `/` |
| Echo Bolt (50% Meter) | `J` | `Right Shift` |

Menu shortcuts: `Enter` Start, `R` Rematch, `Esc` Main Menu, `M` Mute audio.

## Run Locally

```bash
node serve.ts
```

Open `http://localhost:8080` in desktop Chrome.

## Package Entry

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
