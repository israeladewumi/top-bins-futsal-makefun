# TOP BINS FUTSAL

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/israeladewumi/top-bins-futsal-makefun/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/israeladewumi/top-bins-futsal-makefun/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Entered in the make.fun [best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

A 5-a-side futsal game built around one skill: placing the shot. Harbour
City (you) against Northfield (the AI) over 2 halves of 90 seconds. First
to 5 goals ends it early; a level score at full-time goes to a golden goal.

## The shot

Hold shoot and the power meter charges. Release in the green sweet spot
for a placed, firm strike; overcharge and you sky it over the bar. The
mouse aims across 6 goal zones, from the top bins to the near post, and
the keeper reads your placement and dives. First-time finishes from
cutbacks fly truer and give the keeper less time to set.

## How to play

- **Move** — WASD / arrow keys · **Sprint** — Shift (drains stamina)
- **Pass** — J · **Through ball** — K · **Switch player** — Q
- **Shoot** — hold Space or the mouse, aim with the mouse, release to strike
- **Tackle / press** — L (slide tackles cost stamina; late ones foul)
- **Formation** — F cycles the 1-2-1 Diamond, 2-2 and 3-1
- **Difficulty** — 1 Amateur · 2 Pro · 3 Legend · **Pause** — P

Every goal brings a celebration (knee slide, arms-wide run or team
huddle) and a scorer banner in football language: top bins, first-time
finish, sent the keeper the wrong way. The full-time screen shows shots,
possession, through balls, one-twos, tackles, every scorer and the top
scorer.

## Running it

Static files, no build step: serve `game/` with any static server (for
example `node serve.ts` in the kit starter, or `python3 -m http.server`
inside `game/`) and open `index.html` in desktop Chrome. It makes no
network requests.

## Layout

- `game/src/config.js` — every shared number: match format, shot zones, formations, difficulties, squads
- `game/src/world.js` — the match: ball physics, shooting, goals, clock, stamina, stats
- `game/src/ai.js` — formation shape, pressing triggers, runs, keeper positioning and dives
- `game/src/celebrations.js` — the three goal celebrations, scorer descriptions, commentary lines
- `game/src/render.js` — court, kits, scoreboard, power meter, banners, full-time screen
- `game/src/input.js` — keyboard and mouse into one input struct
- `game/src/shots.js` — screenshot scenes staged by an autopilot playing real matches
- `game/src/main.js` — boot and the fixed-timestep loop
