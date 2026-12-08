// Balance harness: the swap-gate evidence for the v2 tuning.
// AI against AI (mirror formations, Pro) measures whether the two
// sides share possession and passing honestly and whether matches
// reach full-time with believable scorelines; autopilot against AI
// measures the screenshot driver's matches the same way.
// Run: node tools/balance.mjs [aiMatches] [autoMatches]

import { createRandom } from '../game/src/random.js';
import { createWorld } from '../game/src/world.js';
import { createAutopilot } from '../game/src/shots.js';
import { STEP } from '../game/src/config.js';

function playAiVsAi(seed) {
  const world = createWorld(createRandom(seed));
  world.reset({ difficultyIndex: 1, bothAI: true, clubHome: 0, clubAway: 1, homeFormation: 0, awayFormation: 0 });
  const limit = Math.floor(600 / STEP);
  let steps = 0;
  while (world.state.phase !== 'fulltime' && steps < limit) { world.step(STEP); steps += 1; }
  return summarise(world, seed);
}

function playAutopilotVsAi(seed) {
  const world = createWorld(createRandom(seed));
  world.reset({ difficultyIndex: 1 });
  const autopilot = createAutopilot();
  const limit = Math.floor(600 / STEP);
  let steps = 0;
  while (world.state.phase !== 'fulltime' && steps < limit) {
    world.step(STEP, autopilot.input(world.state, STEP));
    steps += 1;
  }
  return summarise(world, seed);
}

function summarise(world, seed) {
  const s = world.state;
  return {
    seed,
    score: [...s.score],
    clock: Math.round(s.clock * 10) / 10,
    reason: s.winReason,
    poss: [world.possessionPercent(0), world.possessionPercent(1)],
    passes: [s.stats[0].passes, s.stats[1].passes],
    shots: [s.stats[0].shots, s.stats[1].shots],
    style: [s.style[0].total, s.style[1].total],
    goals: s.score[0] + s.score[1],
  };
}

function report(label, rows) {
  const mean = (f) => rows.reduce((a, r) => a + f(r), 0) / rows.length;
  const firstTo5 = rows.filter((r) => r.reason === 'first-to-five').length;
  const fullTime = rows.filter((r) => r.clock >= 180).length;
  console.log(`--- ${label} (${rows.length} matches) ---`);
  for (const r of rows) console.log(JSON.stringify(r));
  console.log(`mean possession ${mean((r) => r.poss[0]).toFixed(1)}% / ${mean((r) => r.poss[1]).toFixed(1)}%`);
  console.log(`mean passes ${mean((r) => r.passes[0]).toFixed(1)} / ${mean((r) => r.passes[1]).toFixed(1)} ratio ${(mean((r) => r.passes[1]) / mean((r) => r.passes[0])).toFixed(2)}`);
  console.log(`passes per possession-point ${(mean((r) => r.passes[0]) / mean((r) => r.poss[0])).toFixed(2)} / ${(mean((r) => r.passes[1]) / mean((r) => r.poss[1])).toFixed(2)}`);
  console.log(`mean goals/match ${mean((r) => r.goals).toFixed(2)} dist ${rows.map((r) => r.goals).sort((a, b) => a - b).join(',')}`);
  console.log(`mean clock ${mean((r) => r.clock).toFixed(1)}s first-to-5 ${firstTo5}/${rows.length} reached 180s ${fullTime}/${rows.length}`);
  console.log(`mean style ${mean((r) => r.style[0]).toFixed(0)} / ${mean((r) => r.style[1]).toFixed(0)}`);
  console.log(`scorelines ${rows.map((r) => r.score.join('-')).join(' ')}`);
  return { poss: mean((r) => r.poss[0]), goals: mean((r) => r.goals), firstTo5, fullTime };
}

const aiCount = Number(process.argv[2] || 40);
const autoCount = Number(process.argv[3] || 20);
const aiRows = [];
for (let seed = 1; seed <= aiCount; seed += 1) aiRows.push(playAiVsAi(seed));
report('V2 AI-vs-AI, Pro, mirror 1-2-1', aiRows);
const autoRows = [];
for (let seed = 1; seed <= autoCount; seed += 1) autoRows.push(playAutopilotVsAi(seed));
report('V2 autopilot HAR vs AI NOR, Pro', autoRows);
