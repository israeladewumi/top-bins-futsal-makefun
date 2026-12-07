// Screenshot capture: real headless Chromium renders of game/index.html.
// Usage: node capture.mjs <output-dir>
// Each scene waits for window.__shotReady (the page raises it after the
// staged scene has painted twice), then captures the 1280x720 viewport.

import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.argv[2];
if (!outDir) {
  console.error('usage: node capture.mjs <output-dir>');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

// One seed per scene: each seed plays a real match whose staged moment
// reads like football (a developed attack, a believable goal, a
// full-time stat line inside plausible bands).
const scenes = [
  ['1-kickoff.png', 'kickoff', 1],
  ['2-attack.png', 'attack', 29],
  ['3-goal.png', 'goal', 32],
  ['4-fulltime.png', 'fulltime', 3],
];

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (err) => console.error(`pageerror: ${err.message}`));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.error(`console: ${msg.text()}`);
});

for (const [file, scene, seed] of scenes) {
  await page.goto(`http://127.0.0.1:8123/?shot=${scene}&seed=${seed}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 60000 });
  const state = await page.evaluate(() => {
    const s = window.__world.state;
    return {
      phase: s.phase,
      clock: Math.round(s.clock * 10) / 10,
      score: s.score.join('-'),
      charge: s.charge.active ? Math.round(s.charge.value * 100) / 100 : null,
      zone: s.charge.zone ? s.charge.zone.label : null,
      lastGoal: s.lastGoal ? `${s.lastGoal.scorer.name} ${s.lastGoal.label} ${s.lastGoal.celebration.name}` : null,
    };
  });
  await page.screenshot({ path: join(outDir, file), type: 'png' });
  console.log(`captured ${file} ${JSON.stringify(state)}`);
}

await browser.close();
console.log('CAPTURE DONE');
