# Sprout Hollow: A Little Garden Game

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Joppy26/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Joppy26/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An entry for the [Make the best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200) on make.fun.

## What it is

Sprout Hollow is a small original gardening game that runs as plain static files, with no
build step and no network request. You tend twelve garden beds across four seasons, 28 days
in all. Plant seeds, water them before nightfall so they grow overnight, and harvest when
ripe. Crops picked in their own season pay double, so the choice is always what to plant
now and what the season rewards. Reach 400 coins by the end of Winter to beat the goal.

Four invented crops grow in the garden:

- Sunroot, quick and sunny, 2 days, Spring pays double
- Moonberry, sweet night berries, 3 days, Summer pays double
- Ember Pepper, warm with a kick, 4 days, Autumn pays double
- Cloud Melon, big, slow and precious, 5 days, Winter pays double

Each crop shows five growth stages, from seed dots to sprout, growing plant, buds and ripe
fruit. Rain sometimes falls overnight and soaks every bed for free. A thirsty crop stays
small, so watering is the daily puzzle.

## How to play

1. Serve the `game/` folder with any static server, for example `node serve.ts`, then open
   http://localhost:8080 in desktop Chrome.
2. Press Space or click to start.
3. Pick a seed in the Seed Pouch on the left, or press 1 to 4, then click an empty bed
   to plant it. Click Buy on a seed row to buy more seeds with coins.
4. Pick the watering can, or press 5 or Q, then click a bed to water it. The can holds
   six waters; press R or click the can again to refill it at the well.
5. Click a ripe crop, ringed in gold, to harvest it for coins.
6. Press E or click End Day to sleep. Crops that were watered grow overnight, and the
   morning report tells you what grew, what ripened and what stayed thirsty.
7. The season calendar at the top shows all four seasons and the 28 days. After day 28
   the season ends and your coins are tallied.

## Controls

- Mouse: walk the gardener by moving the pointer, click beds and buttons to act
- Arrow keys or WASD: walk the gardener
- 1 to 4: pick a seed, 5 or Q: pick the watering can
- Space or Enter: start, dismiss the morning report, play again
- E: end the day, R: refill the watering can, P or Esc: pause, M: mute sound

## Files

- `game/` holds the whole game: `index.html` and the ES modules under `game/src/`
- `game/src/config.js` holds the tuning numbers and colours
- `game/src/plants.js` holds the crops and the seasons
- `game/src/world.js` holds the rules: beds, water, days, coins, harvests
- `game/src/render.js` holds all the drawing
- `game/src/input.js` holds keyboard and pointer input
- `game/src/audio.js` synthesises every sound live with WebAudio
- `game/src/shots.js` stages the screenshot scenes from the real rules
- `game/src/main.js` boots the game and runs the loop
- `main.ts` copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `screenshots/` holds four renders of the game running in a browser

## License

MIT. See LICENSE.
