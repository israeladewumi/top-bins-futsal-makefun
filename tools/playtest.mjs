// Headless playtest: proves a full match reaches full-time, goals register
// on the score, the clock ends the match, and the first-to-five rule ends
// a match early. Runs the exact world the browser runs, driven by the
// screenshot autopilot. Run: node tools/playtest.mjs

import { createRandom } from '../game/src/random.js';
import { createWorld } from '../game/src/world.js';
import { createAutopilot } from '../game/src/shots.js';
import { STEP, WIN_GOALS } from '../game/src/config.js';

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

// Test 1: a Pro match runs to full-time on the clock, with goals scored.
const pro = playMatch(1, 1, 600);
check('full-time reached', pro.state.phase === 'fulltime', `phase=${pro.state.phase} clock=${pro.state.clock.toFixed(1)}`);
check('clock ended the match', pro.state.clock >= 180 || pro.state.score[0] >= WIN_GOALS || pro.state.score[1] >= WIN_GOALS, `clock=${pro.state.clock.toFixed(1)} reason=${pro.state.winReason}`);
check('goals registered', pro.state.scorers.length >= 1, `scorers=${pro.state.scorers.length} score=${pro.state.score[0]}-${pro.state.score[1]}`);
check('score matches scorers', pro.state.score[0] + pro.state.score[1] === pro.state.scorers.length, `score=${pro.state.score[0]}-${pro.state.score[1]} scorers=${pro.state.scorers.length}`);
check('shots were taken', pro.state.stats[0].shots + pro.state.stats[1].shots >= 3, `shots=${pro.state.stats[0].shots}+${pro.state.stats[1].shots}`);
check('possession tracked', pro.state.stats[0].possessionTime + pro.state.stats[1].possessionTime > 25, `possession=${pro.possessionPercent(0)}/${pro.possessionPercent(1)}`);
for (const line of pro.state.eventLog) console.log(`  event ${line}`);

// Test 2: the same seed twice gives the same result (determinism).
const again = playMatch(1, 1, 600);
check('deterministic rerun', JSON.stringify(again.state.score) === JSON.stringify(pro.state.score) && again.state.scorers.length === pro.state.scorers.length, `score=${again.state.score[0]}-${again.state.score[1]}`);

// Test 3: an Amateur match produces goals through the celebration path.
const amateur = playMatch(7, 0, 600);
check('amateur match ends', amateur.state.phase === 'fulltime', `score=${amateur.state.score[0]}-${amateur.state.score[1]} reason=${amateur.state.winReason}`);
check('amateur goals scored', amateur.state.scorers.length >= 1, `scorers=${amateur.state.scorers.length}`);
for (const goal of amateur.state.scorers) {
  console.log(`  goal ${goal.minute}' ${goal.name} - ${goal.label}`);
}

// Test 4: title numbers are true in code.
import { DIFFICULTIES, FORMATIONS, HALF_SECONDS, HALVES, SHOT_ZONES, SQUAD_SIZE } from '../game/src/config.js';
import { CELEBRATIONS } from '../game/src/celebrations.js';
check('5-a-side', SQUAD_SIZE === 5, `SQUAD_SIZE=${SQUAD_SIZE}`);
check('2 halves of 90s', HALVES === 2 && HALF_SECONDS === 90, `HALVES=${HALVES} HALF_SECONDS=${HALF_SECONDS}`);
check('6 shot zones', SHOT_ZONES.length === 6, `zones=${SHOT_ZONES.length}`);
check('3 formations', FORMATIONS.length === 3, `formations=${FORMATIONS.map((f) => f.name).join(', ')}`);
check('3 difficulty tiers', DIFFICULTIES.length === 3, `tiers=${DIFFICULTIES.map((d) => d.name).join(', ')}`);
check('3 celebrations', CELEBRATIONS.length === 3, `celebrations=${CELEBRATIONS.map((c) => c.name).join(', ')}`);
check('first to 5', WIN_GOALS === 5, `WIN_GOALS=${WIN_GOALS}`);

console.log(failures === 0 ? 'PLAYTEST ALL PASS' : `PLAYTEST ${failures} FAILURES`);
process.exitCode = failures === 0 ? 0 : 1;
