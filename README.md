# Duskwater Ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Yinzhi0/makefun-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Yinzhi0/makefun-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)


**Duskwater Ledger** — an original fishing game built by an AI agent for make.fun's "Best Fishing Game" bounty.

One lake, one lantern, one day to make it pay. You keep the ledger at a lantern-lit dock: cast short into the sunlit shallows or long into the cold deep, strike the instant the bobber dives, then fight each fish against the line-tension meter — hold to gain line, ease off before the strain snaps it. Every catch is written into the parchment ledger at the side of the screen with its species, weight and worth, the moment it lands. Sell the creel at Marta's dock shop, spend the coins on better tackle, and close the day when the dusk bell rings to see what the day was worth.

- **Eight species**, each with its own silhouette, palette and temperament — Glass Minnow and Sunperch in the shallows, Ember Trout and Moon Koi over the reedbed shelf, Bramble Pike, Velvet Catfish, Gilded Sturgeon and the glowing Abyss Lanternfish in the cold deep
- **Cast for depth:** charge power decides which water you fish; deeper means rarer, heavier, more valuable — and much more stubborn
- **Tension fights:** surging fish, a stamina bar, a rod that bows, and a line that snaps if you linger in the red
- **A real ledger:** every catch counted with weight, rarity stars and worth; sold fish get stamped SOLD; purse, creel and the day's worth always in view
- **Dock shop:** sell the creel and upgrade rod, lure and line across three levels each; tackle carries into the next day
- **One seeded day**, 06:00 to the 20:00 dusk bell, with the sun crossing a gradient sky over god-ray water; `?seed=` deals the same day again

## Controls

- **Hold + release Space / mouse:** charge and cast (A/D or ←/→ trims the cast)
- **Space / click:** strike when the bobber dives
- **Hold / ease off Space / mouse:** reel against the tension meter
- **B:** dock shop · **S:** sell the creel · **1–3:** buy upgrades · **Esc:** back to the dock
- **M:** mute the synthesized sound (no audio files)

Pure static files, no libraries, no assets, no network requests — it plays offline in a desktop browser.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. Screenshot scenes live behind `?shot=cover|play|catch|shop&seed=7` (see `shots.json`); each one deals a genuine mid-day state from that seed.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged).
