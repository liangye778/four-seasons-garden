# four-seasons-garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/liangye778/four-seasons-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/liangye778/four-seasons-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Four Seasons Garden （四季花园） — an original 2D canvas gardening game. Plant seeds, water them with the can in hand, watch crops grow through five stages across four seasons, harvest, and sell when your crop's own season pays 1.5×. Earn 200 coins before the 20-day year ends.

Beds with crops at several stages of growth, a watering can in hand, a seed and harvest inventory, and the season's calendar are all on screen at once. No libraries, no network requests, no image or audio files — all art is drawn in code and all sounds are synthesized with WebAudio.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Click a seed row to plant, the watering can to water, the hand to harvest. Keys: 1–4 seeds, W can, H hand, Space end day, M sound.

## How it plays

- Four original crops, one per season: Sweet Pea (spring), Ruby Tomato (summer), Amber Pumpkin (autumn), Frost Kale (winter).
- A crop grows one step per watered day in its own season, half a step outside it — so the real choice is what to plant now versus what the coming season rewards.
- Watered soil stays moist into the next day. Weeds sprout overnight and block a bed until pulled.
- Harvest goes to the basket; selling in the crop's own season pays a 1.5× premium.

## Layout

- `game/` — the playable game as static files (`index.html` + `src/*.js`)
- `screenshots/` — real renders of the game's own code
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=0b7be4kx&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
