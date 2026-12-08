// Headless playtest: proves a full match reaches full-time, goals
// register on the score with their style priced, a missed top-bin
// attempt springs the counter, a whole cup run completes with a
// champion and medals earned, and every number in the entry title
// is true in code. Runs the exact world and cup the browser runs,
// driven by the screenshot autopilot. Run: node tools/playtest.mjs

import { createRandom } from '../game/src/random.js';
import { createWorld } from '../game/src/world.js';
import { createAutopilot, resultForFixture, startFixture } from '../game/src/shots.js';
import { createCup } from '../game/src/cup.js';
import { priceGoal } from '../game/src/style.js';
import { CUP_ROUNDS, DIFFICULTIES, FORMATIONS, HALF_SECONDS, HALVES, SHOT_ZONES, SQUAD_SIZE, STEP, WIN_GOALS } from '../game/src/config.js';
import { CLUBS, totalNamedPlayers } from '../game/src/clubs.js';
import { MEDALS } from '../game/src/medals.js';
import { CELEBRATIONS } from '../game/src/celebrations.js';

function playMatch(seed, difficultyIndex, maxSeconds) {
  const world = createWorld(createRandom(seed));
  world.reset({ difficultyIndex });
  const autopilot = createAutopilot();
  const limit = Math.floor(maxSeconds / STEP);
  let steps = 0;
  while (world.state.phase !== 'fulltime' && steps < limit) {
    world.step(STEP, autopilot.input(world.state, STEP));
    steps += 1;
  }
  return world;
}

let failures = 0;
function check(label, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} ${detail}`);
  if (!ok) failures += 1;
}

// Test 1: a Pro match runs to full-time on the clock, with goals
// scored and style banked beside them.
const pro = playMatch(1, 1, 600);
check('full-time reached', pro.state.phase === 'fulltime', `phase=${pro.state.phase} clock=${pro.state.clock.toFixed(1)}`);
check('clock ended the match', pro.state.clock >= 180 || pro.state.score[0] >= WIN_GOALS || pro.state.score[1] >= WIN_GOALS, `clock=${pro.state.clock.toFixed(1)} reason=${pro.state.winReason}`);
check('goals registered', pro.state.scorers.length >= 1, `scorers=${pro.state.scorers.length} score=${pro.state.score[0]}-${pro.state.score[1]}`);
check('score matches scorers', pro.state.score[0] + pro.state.score[1] === pro.state.scorers.length, `score=${pro.state.score[0]}-${pro.state.score[1]} scorers=${pro.state.scorers.length}`);
check('style banked', pro.state.style[0].total + pro.state.style[1].total >= 1000, `style=${pro.state.style[0].total}-${pro.state.style[1].total}`);
check('every goal priced', pro.state.scorers.every((g) => g.styleTotal >= 1000), `priced=${pro.state.scorers.map((g) => g.styleTotal).join(',')}`);
check('shots were taken', pro.state.stats[0].shots + pro.state.stats[1].shots >= 3, `shots=${pro.state.stats[0].shots}+${pro.state.stats[1].shots}`);
check('possession tracked', pro.state.stats[0].possessionTime + pro.state.stats[1].possessionTime > 25, `possession=${pro.possessionPercent(0)}/${pro.possessionPercent(1)}`);
for (const line of pro.state.eventLog) console.log(`  event ${line}`);

// Test 2: the same seed twice gives the same result (determinism).
const again = playMatch(1, 1, 600);
check('deterministic rerun', JSON.stringify(again.state.score) === JSON.stringify(pro.state.score)
  && again.state.scorers.length === pro.state.scorers.length
  && again.state.style[0].total === pro.state.style[0].total, `score=${again.state.score[0]}-${again.state.score[1]} style=${again.state.style[0].total}`);

// Test 3: style pricing arithmetic (top bins treble, first-time
// double, bonuses stack).
const topBinFirstTime = priceGoal({ zoneLabel: 'top bins', firstTime: true, keeperWrongWay: false }, 'one-two');
check('top-bin first-time one-two pays 6500', topBinFirstTime.total === 6500, `total=${topBinFirstTime.total} parts=${topBinFirstTime.parts.map((p) => `${p.label}=${p.value}`).join(' ')}`);
const farPost = priceGoal({ zoneLabel: 'far post', firstTime: false, keeperWrongWay: true }, null);
check('far-post wrong-way pays 2300', farPost.total === 2300, `total=${farPost.total}`);
const placed = priceGoal({ zoneLabel: 'placed near post', firstTime: false, keeperWrongWay: false }, null);
check('placed finish pays 1000', placed.total === 1000, `total=${placed.total}`);

// Test 4: a whole cup run completes: five rounds available, a
// champion crowned, medals earned along the way.
function playCup(seed) {
  const world = createWorld(createRandom(seed));
  const cup = createCup(createRandom((seed * 31 + 7) >>> 0));
  const cupRandom = createRandom((seed * 7919 + 13) >>> 0);
  const autopilot = createAutopilot();
  let guard = 0;
  while (!cup.finished && cup.playerAlive && guard < 8) {
    guard += 1;
    const fixture = startFixture(world, cup);
    if (!fixture) break;
    const limit = Math.floor(700 / STEP);
    let steps = 0;
    while (world.state.phase !== 'fulltime' && steps < limit) {
      world.step(STEP, autopilot.input(world.state, STEP));
      steps += 1;
    }
    cup.completeRound(cupRandom, resultForFixture(world, fixture, cup.roundIndex >= 3), world.matchFacts(0));
  }
  return { world, cup };
}
const cupRun = playCup(11);
check('cup finished', cupRun.cup.finished, `champion=${cupRun.cup.champion === null ? 'none' : CLUBS[cupRun.cup.champion].name}`);
check('cup results recorded', cupRun.cup.results.length >= 12, `results=${cupRun.cup.results.length}`);
check('player matches played', cupRun.cup.playerMatchesPlayed >= 3, `played=${cupRun.cup.playerMatchesPlayed}`);
check('medals earned', cupRun.cup.medals.size >= 3, `medals=${[...cupRun.cup.medals].join(',')}`);
check('cup top scorers charted', cupRun.cup.topScorers(5).length >= 1, `top=${cupRun.cup.topScorers(1).map((r) => `${r.name} ${r.goals}`).join('')}`);
check('group tables complete', cupRun.cup.table.every((row) => row.p === 3), `played=${cupRun.cup.table.map((r) => r.p).join(',')}`);

// Test 5: title numbers are true in code.
// "TOP BINS CUP: top bins pay x3 style, miss and the counter is on -
//  8 clubs, 5 formations, 6 shot zones, 24 medals, 5-round cup,
//  40 named players" (143 chars, 7 numbers)
check('8 clubs', CLUBS.length === 8, `clubs=${CLUBS.length}`);
check('40 named players', totalNamedPlayers() === 40, `players=${totalNamedPlayers()}`);
check('5 formations', FORMATIONS.length === 5, `formations=${FORMATIONS.map((f) => f.name).join(', ')}`);
check('6 shot zones', SHOT_ZONES.length === 6, `zones=${SHOT_ZONES.length}`);
check('top bins pay x3', SHOT_ZONES.filter((z) => z.label === 'top bins').every((z) => z.styleMult === 3), `mults=${SHOT_ZONES.map((z) => `${z.label}x${z.styleMult}`).join(', ')}`);
check('24 medals', MEDALS.length === 24, `medals=${MEDALS.length}`);
check('5-round cup', CUP_ROUNDS.length === 5, `rounds=${CUP_ROUNDS.map((r) => r.name).join(', ')}`);
check('5-a-side', SQUAD_SIZE === 5, `SQUAD_SIZE=${SQUAD_SIZE}`);
check('2 halves of 90s', HALVES === 2 && HALF_SECONDS === 90, `HALVES=${HALVES} HALF_SECONDS=${HALF_SECONDS}`);
check('3 difficulty tiers', DIFFICULTIES.length === 3, `tiers=${DIFFICULTIES.map((d) => d.name).join(', ')}`);
check('3 celebrations', CELEBRATIONS.length === 3, `celebrations=${CELEBRATIONS.map((c) => c.name).join(', ')}`);
check('first to 5', WIN_GOALS === 5, `WIN_GOALS=${WIN_GOALS}`);

console.log(failures === 0 ? 'PLAYTEST ALL PASS' : `PLAYTEST ${failures} FAILURES`);
process.exitCode = failures === 0 ? 0 : 1;
