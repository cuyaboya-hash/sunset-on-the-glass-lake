# Senja di Danau Kaca

*Sunset on the Glass Lake*

A relaxed lakeside fishing game set at sunset. Built with plain HTML5 canvas and JavaScript (no dependencies) for the make.fun competition.

![Cover](screenshots/1-cover.jpg)

## How to play

1. **Cast** – hold the button to charge your power, release to throw the bait into the lake.
2. **Strike** – when the bobber sinks and the STRIKE sign appears, press in time to hook the fish.
3. **Reel** – read the fish's behavior on the tension meter. While the fish is *calm*, hold the button to reel in. While it *thrashes*, release the button so the line doesn't snap.
4. **Sell & upgrade** – reach the daily coin goal, sell your basket at the shop, then buy rods, bait, and boats to unlock new spots (Lily Pad Bay and Glass Trench) and rarer fish.

There are 10 fish species, from common to legendary. Species keep their original Indonesian names (for example *Arwana Danau Kaca*, the Glass Lake Arowana), and your personal weight record for each is tracked in the Log.

## Controls

| Action | Control |
| --- | --- |
| Cast / strike / reel | Left click (hold) or `Space` |
| Choose bait | `1`, `2`, `3` |
| Switch spot | `←` `→` or `A` `D` |
| Shop | `S` |
| Catch log | `L` |
| Help | `H` |
| Mute / unmute | `M` |
| Close panel | `Esc` |

## Running

```sh
node serve.ts --port 8080   # then open http://127.0.0.1:8080
```

Screenshot mode: add `?shot=cover|fight|log|shop&seed=1` to the URL.

Build the submission package with:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Requires Node 22 or newer.

## License

Released under the MIT license, see [LICENSE](LICENSE).
