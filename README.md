# Pebblecarve — Sunlit Nordic Granite Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/NaufalDzz/curlwright-curling-20261228/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/NaufalDzz/curlwright-curling-20261228/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard)

**Core Rule:** *"Sweep melts a live track — every broom stroke bends the next stone's line."*

Pebblecarve is a sunlit, offline, zero-dependency HTML5 Canvas curling game built with authentic top-down granite physics, a persistent live ice-melt grid, 6 distinct club rinks, 3 Skip AI personalities, mid-end tactical Decision Cards, and post-end melt-track telemetry.

## Features
- **Persistent Ice-Melt Physics (`game/src/pebble-melt-grid.js`):** Every broom stroke heats and carves glassy melt grooves into the pebbled ice that persist for the rest of the end, lowering friction and bending the curl line of subsequent stones.
- **Real Curling Mechanics:** Late angular curl (In-Turn / Out-Turn), elastic granite-on-granite collisions (take-outs, raises, wicks, double take-outs, freezes), Free Guard Zone protection, Hammer advantage, Power Play lane, and 4-end matches with sudden-death Extra End.
- **6 Club Rinks & Ice Conditions:** Morning Club Sheet, Alpine Outdoor Tarn, Fresh Heavy Pebble, Warm Afternoon Frost, Championship Glass, and Blizzard Draft.
- **3 AI Skip Personalities:** Guarder (Astrid Lind), Hitter (Callum Reid), and Precision Drawer (Henrik Sol).
- **Procedural Web Audio Foley:** Granite slide hiss, broom swoosh, collision clacks, and end horns (safely gated for mute & headless browsers).

## Controls
- **Aim:** Drag on the sheet or press `ArrowLeft`/`A` and `ArrowRight`
- **Weight:** Drag further right or press `W`/`S` (`ArrowUp`/`ArrowDown`)
- **Spin Handle:** `Q` (Out-Turn) / `E` (In-Turn)
- **Throw & Sweep:** `Space` or Click to throw; hold `Space` or scrub mouse vigorously while sliding to sweep and carve a melt track
- **Power Play:** `P`
- **Skip's Call Choices:** `1` / `2` / `3`
- **Views & Utility:** `B` (Bonspiel Atlas), `D` (Telemetry Debrief), `M` (Mute), `R` (Restart)

## Local Run & Build Verification
```bash
node serve.ts
# Open http://localhost:8080

MAKEFUN_OUTPUT_DIR=/tmp/curl_out node main.ts
```

Deterministic screenshot queries: `?shot=cover&seed=1`, `?shot=tactic&seed=2`, `?shot=bonspiel&seed=1`, `?shot=debrief&seed=1`.
