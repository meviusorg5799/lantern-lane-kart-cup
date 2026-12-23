# Lantern Lane — Night Market Kart Cup

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/meviusorg5799/lantern-lane-kart-cup/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/meviusorg5799/lantern-lane-kart-cup/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

A top-down kart racer through a lantern-lit night market at dusk. Eight karts
on the grid under the chequered LANTERN LANE arch, three laps of S-curves
between food stalls and string lights, glowing item boxes to grab, rivals to
drift past — and a finish line to cross **first**.

![Mid-race drift past the item row](screenshots/1-cover.jpg)

## How to play

You start 5th on the grid. Fight to the front over 3 laps: drift the bends
to charge a mini-boost, hit the blue boost pads, grab `?` item boxes, dodge
the oil slicks, and don't let Mango, Mint and the rest of the pack bully you
off the kerbs. The HUD shows your position (POS x/8), lap (LAP x/3), race
timer, held item, speedometer and a live minimap. Wrong-way and final-lap
banners keep you honest; the results podium lists all 8 racers with times.

Three difficulties on the title screen: **CRUISE**, **MARKET**, **TURBO**.

## Controls

| Action | Keys |
| --- | --- |
| Accelerate | ↑ or W |
| Brake / reverse | ↓ or S |
| Steer | ← → or A / D |
| Drift (release for mini-boost) | hold SHIFT while turning |
| Use item | SPACE or E |
| Pause | P or Esc |
| Restart race | R |
| Mute | M |
| Touch | on-screen steer / GAS / DRIFT / ITEM buttons |

## Items (from the glowing ? boxes)

- 🌶 **Chili Boost** — flame trail and a burst of speed.
- 🥥 **Coconut Shell** — dropped behind you; spins any rival who hits it.
- 🏮 **Lantern Shield** — orbiting lanterns block one hit.
- 🥭 **Mango Bomb** — lobbed ahead; area blast spins everyone in the ring.
- ⭐ **Starfruit Star** — brief invincibility + speed; contact spins rivals.

Leaders draw defensive items, trailers draw the big comebacks. Rivals pick up
and use items too, with mild rubber-banding so first place is always
contested but winnable.

## Systems

Plain static files, no network, no build step. Source split by job:

- `game/src/track.js` — circuit geometry (Catmull-Rom centreline, kerbs,
  start/finish arch) and night-market scenery: stalls with striped awnings,
  lantern poles, string lights, crowd, trees, crates.
- `game/src/karts.js` — the 8-racer roster, chunky kart/driver rendering,
  rival AI (lookahead steering, personal lanes, rubber-banding).
- `game/src/items.js` — item-box rows, boost pads, oil slicks, the five
  power-ups and their icons, projectiles.
- `game/src/main.js` — race state machine (title → countdown → race → pause →
  results), kart physics (grip/drift model, off-track slowdown, wall bounce,
  kart-kart bumps), lap/position tracking from centreline progress, camera.
- `game/src/hud.js` — position/lap/timer, item slot, minimap, speedometer,
  banners. `game/src/screens.js` — title, countdown, pause, podium.
- `game/src/input.js` — keyboard + touch buttons.
  `game/src/audio.js` — WebAudio engine hum, drift/boost/item sounds, jingles.
  `game/src/particles.js` — drift sparks, boost flames, bursts, confetti.

Deterministic demo states for screenshots: `?shot=cover|grid|item|finish&seed=7`
(real game states, action frozen for the frame).

## Run it

```sh
node serve.ts          # http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in bundle + dossier.json
```

## License

MIT — see [LICENSE](LICENSE).
