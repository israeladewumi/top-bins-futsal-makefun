# TOP BINS CUP

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/israeladewumi/top-bins-futsal-makefun/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/israeladewumi/top-bins-futsal-makefun/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Entered in the make.fun [best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

**TOP BINS CUP: top bins pay x3 style, miss and the counter is on - 8 clubs, 5 formations, 6 shot zones, 24 medals, 5-round cup, 40 named players**

A 5-a-side futsal cup built around one rule: corner finishes pay
treble style points, but a missed top-bin attempt springs the
counter-attack. Eight clubs in two groups of four play three group
matchdays, semi-finals and a final. You are Harbour City. Level
points in the group break on goal difference, then style: flair is
worth places, so chasing the corners is a real decision, not
decoration.

## The one rule

Every goal banks style points beside the score: a base 1,000,
trebled in the top bins, doubled at either post, doubled again for
a first-time finish, with bonuses for sending the keeper the wrong
way (+300), a one-two assist (+500) and a through-ball assist
(+400). Off the post still pays 150. But a top-bin attempt that
does not go in triggers the counter: the defending team gets three
and a half seconds of extra pace and pressing while your shape is
stretched. The HUD prices every shot before you release it.

## The cup

- **8 clubs, 40 named players** - patterned kits (stripes, hoops,
  sashes, halves), faces and hair per player, attack and defence
  ratings that drive the simulated fixtures.
- **5 formations** - 1-2-1 Diamond, 2-2, 3-1, 1-1-2 and 2-1-1.
- **5-round cup** - Group Matchdays 1-3, Semi-Final, Cup Final.
  The cup hub shows both group tables, the knockout bracket, the
  medal wall and the cup top-scorer chart.
- **24 medals** - First Blood to Golden Boot, each checked against
  real match facts and unlocked on the full-time screen.
- **6 shot zones** - top bins at both corners, both posts, and the
  two placed finishes, aimed with the mouse against a diving
  keeper who reads placement and reacts late to first-time strikes.

Matches run 2 halves of 90 seconds; first to 5 goals ends one
early, and a level score at full-time goes to a 30-second golden
goal. The keeper, the screening second defender and the shared
passing cadence are tuned so the clock ends most matches: in
40 AI-against-AI matches, possession split 50.2/49.8, passes per
possession-point matched at 2.08/2.08, goals averaged 4.58 and
36 of 40 reached full-time (`node tools/balance.mjs`).

## How to play

- **Move** — WASD / arrow keys · **Sprint** — Shift (drains stamina)
- **Pass** — J · **Through ball** — K · **Switch player** — Q
- **Shoot** — hold Space or the mouse, aim with the mouse, release
  in the green; keep moving while it charges
- **Tackle / press** — L (slide tackles cost stamina; late ones foul)
- **Formation** — F cycles the five shapes
- **Difficulty** — 1 Amateur · 2 Pro · 3 Legend · **Pause** — P
- **Enter** — title to cup hub, hub to next fixture, full-time
  back to the hub

Every goal brings a celebration (knee slide, arms-wide run or team
huddle) and a banner itemising the style it banked. The full-time
screen shows the style totals, every scorer with their style,
medals unlocked and what the result means for the cup.

## Running it

Static files, no build step: serve `game/` with any static server
(for example `node serve.ts`, or `python3 -m http.server` inside
`game/`) and open `index.html` in desktop Chrome. It makes no
network requests.

Checks: `node tools/playtest.mjs` (match, style pricing, cup run
and title-number checks) and `node tools/balance.mjs` (AI-against-AI
and autopilot balance evidence).

## Layout

- `game/src/config.js` — every shared number: match format, shot
  zones and their style multipliers, formations, difficulties, cup
  rounds, the counter and cadence tuning
- `game/src/clubs.js` — the 8 clubs: kits, patterns, ratings and
  the 40 named players with their faces
- `game/src/style.js` — style pricing: zone multipliers, first-time
  doubling, assist bonuses and the HUD arithmetic
- `game/src/medals.js` — the 24 medals and the facts that earn them
- `game/src/cup.js` — groups, standings with style tiebreaks, the
  bracket, simulated fixtures and cup top scorers
- `game/src/world.js` — the match: ball physics, shooting, goals,
  style banking, the counter window, clock, stamina, stats
- `game/src/ai.js` — shared carrier cadence, formation shape,
  pressing and screening triggers, runs, keeper positioning and dives
- `game/src/celebrations.js` — the three goal celebrations, scorer
  descriptions, commentary and counter lines
- `game/src/render.js` — wooden court, stands, patterned kits and
  faces, scoreboard with style math, hook banner, cup hub, medal
  wall, full-time screen
- `game/src/input.js` — keyboard and mouse into one input struct
- `game/src/shots.js` — screenshot scenes staged by an autopilot
  playing real cup runs
- `game/src/main.js` — boot, the cup screen flow and the
  fixed-timestep loop
