[![Competition](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/Jaka1603/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/Jaka1603/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# Gobble or Be Gobbled!

A turkey escape game for the make.fun bounty `turkey-run-game-01`.

**Thanksgiving dinner is coming. Run, Gobbler, run!** You are a turkey
escaping becoming Thanksgiving dinner. Outrun Farmer Bram through the
farmyard, the cornfield and the kitchen — jump the fences, hide in the hay
when he searches for you, dodge his carving knives and the great oven —
and reach the freedom gate before the dinner bell rings.

## How to play

- **← → / A D** — run
- **SPACE / W / ↑** — jump (press twice mid-air to flap over a second hazard)
- **S / ↓** — hide in the hay (when beside a bale)
- **P** — pause, **R** — run again, **M** — mute
- Mouse: click the on-screen buttons

3 hearts. Corn is +10 (golden corn +50 and a pumpkin shield). Every metre
run is a point. When the dinner bell rings, Bram gets furious — and faster.

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome. No network request, no build step:

```sh
node serve.ts   # http://localhost:8080
```

## Screenshots

Staged by the game's own demo mode (`?shot=cover|title|cornfield|caught`),
which plays the real rules forward from a fixed seed — every shot is a real
render of the game's own code.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
kit's vendored library.

## License

MIT — see `LICENSE`.
