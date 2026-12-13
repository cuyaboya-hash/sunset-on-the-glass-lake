# Sunset on the Glass Lake

*Sunset on the Glass Lake*

A relaxed lakeside sunset fishing game built with plain HTML5 Canvas and vanilla JavaScript (zero external dependencies, zero network requests) for the make.fun competition.

![Cover](screenshots/1-cover.jpg)

## How to Play

1. **Cast** – Hold Left Click or `Space` to draw back your rod and charge cast power, then release to cast the barbed hook and bait into the lake. Hold briefly while waiting to lift the bait toward cruising fish.
2. **Strike** – Each spot has its own bite window. When the bobber dives and the **STRIKE** ring appears, click or press `Space` in time to set the hook.
3. **Reel & Read Tier Safe Zones** – Watch the fish's mood and tier difficulty (`★☆☆☆☆ EASY` to `★★★★★ EXTREME`) on the tension meter. Common fish have wide, forgiving safe zones, while rarer fish have narrower safe zones, sharper tension surges, and escape dashes. Reel inside the green Safe Zone while the fish is **CALM**, and release when it **THRASHES** or **SURGES** so the line never snaps.
4. **Sell, Upgrade & Travel** – Reach your daily coin goal, sell your basket at the Pier Tackle Shop, and upgrade Rods, Bait, and Boats to unlock new habitats.

## Sunset Clock & Day Pacing

- Every day starts at **15:00** and ends at **19:00** (`240` in-game minutes across 4 hours).
- The clock runs at a relaxed **1 in-game minute per 1.75 real-time seconds** (`420` real seconds / **7 minutes** for a full uninterrupted day; daily coin goal starts at `180` Coins on Day 1 and scales by `+95` Coins/day). You may also end the day early at any time from the Shop.
- Sky, water, and sun reflections evolve smoothly across three phases:
  - **Bright Afternoon** (`15:00 – 16:40`) – crisp blue-amber sky and sparkling sun path.
  - **Golden Dusk** (`16:40 – 18:05`) – warm amber-crimson sunset as the sun sinks behind the mountain ridge and its water reflection tapers away.
  - **Purple Twilight** (`18:05 – 19:00`) – sun below the horizon (no direct sun glare), glowing lanterns, stars, fireflies, and peak rare/legendary activity.

## Fishing Spots & Travel Cooldown

Travelling between unlocked spots advances the clock by **+12 in-game minutes** and triggers an **8-second real-time mooring cooldown** (shown live in the top HUD and bottom dock) while preserving recent fish schools to prevent spot-reset exploits.

| Spot | Max Depth | Scenery & Water | Habitat & Fish Behavior |
| --- | --- | --- | --- |
| **Wooden Pier** | `7 m` | Timber pier, pilings, lantern, boathouse & moored skiff | Calm sheltered cove; generous strike window; Common–Rare pool |
| **Lily Pad Bay** | `10 m` | Shallow emerald marsh, blooming lotuses, lily pads, cattails & dragonflies | Slower bait sink; burst-stalking ambush predators; Common–Epic pool |
| **Glass Trench** | `18 m` | Sheer basalt cliffs, deep chasm rocks, crystal spires & glowing coral reef | Fast bait sink; deep vertical dives & sharpest strikes; Common/Rare–Legendary pool |

## Species Catalog (10 Original English Species)

- **Common (`★☆☆☆☆ EASY`)**: *Silver Dart Minnow*, *Amber Sunbream*, *Glasswater Perch*
- **Uncommon (`★★☆☆☆ MILD`)**: *Velvet Mossbass*, *Honeyfin Bream*
- **Rare (`★★★☆☆ HARD`)**: *Bronze Whiskercat*, *Moonspot Knifefish*
- **Epic (`★★★★☆ FIERCE`)**: *Prismfin Catshark*, *Emberjaw Pike*
- **Legendary (`★★★★★ EXTREME`)**: *Glasslake Dragonfish*

## Controls

| Action | Control |
| --- | --- |
| Cast / Strike / Reel | Left Click (hold) or `Space` |
| Choose bait | `1`, `2`, `3` |
| Switch spot (with cooldown) | `←` `→` or `A` `D` |
| Pier Tackle Shop | `S` |
| Catch Log | `L` |
| Help / Tutorial | `H` |
| Mute / Unmute Audio | `M` |
| Close Panel | `Esc` |

## Running & Building

```sh
node serve.ts --port 8080   # Open http://127.0.0.1:8080
```

Screenshot mode: append `?shot=cover|fight|log|shop&seed=1` to the URL.

Build the deterministic submission dossier (`Node 22+`):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

Released under the MIT license, see [LICENSE](LICENSE).

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/cuyaboya-hash/sunset-on-the-glass-lake/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/cuyaboya-hash/sunset-on-the-glass-lake/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
