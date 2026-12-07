// Boot and the one loop. The world advances in fixed 1/60 second steps,
// input is read every frame, and the renderer paints the result. Screens:
// title (formations, hook and controls over the kickoff), play, paused and
// the full-time stats screen. With ?shot=<scene>&seed=1 the page stages a
// screenshot scene instead and raises window.__shotReady when painted.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_PAUSE, ACTION_RESTART, ACTION_START, createInput } from './input.js';
import { createRenderer, SCREEN_FULLTIME, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const SHOT_FRAME = 24;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
window.__world = world;

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world, SHOT_FRAME);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  renderer.draw(world.state, scene.screen, world, SHOT_FRAME);
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let difficultyIndex = 1;
  let accumulator = 0;
  let last = performance.now();
  let frame = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    world.reset({ difficultyIndex });
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Kick off. Harbour City against Northfield.');
  }

  function handleActions() {
    const actions = input.takeActions();
    const pick = input.takeDifficultyPick();
    if (pick >= 0 && screen === SCREEN_TITLE) {
      difficultyIndex = pick;
      world.reset({ difficultyIndex });
    }
    if (screen === SCREEN_TITLE && (actions & ACTION_START)) startMatch();
    else if (screen === SCREEN_PLAY && (actions & ACTION_PAUSE)) screen = SCREEN_PAUSED;
    else if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_START))) screen = SCREEN_PLAY;
    else if (screen === SCREEN_FULLTIME && (actions & (ACTION_RESTART | ACTION_START))) startMatch();
  }

  function frameLoop(now) {
    requestAnimationFrame(frameLoop);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    frame += 1;
    handleActions();
    if (screen === SCREEN_PLAY) {
      let frameInput = input.read();
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        world.step(STEP, frameInput);
        accumulator -= STEP;
        // Edge-triggered buttons fire once, however many steps the frame runs.
        frameInput = {
          ...frameInput,
          pass: false,
          through: false,
          tackle: false,
          switchPlayer: false,
          shootReleased: false,
          formationCycle: false,
        };
        if (world.state.phase === 'fulltime') {
          screen = SCREEN_FULLTIME;
          announce(`Full-time. Harbour City ${world.state.score[0]}, Northfield ${world.state.score[1]}.`);
        }
      }
    } else {
      accumulator = 0;
      input.read();
    }
    renderer.draw(world.state, screen, world, frame);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });

  announce('Top Bins Futsal. Press Enter to kick off.');
  requestAnimationFrame(frameLoop);
}

if (shot) runShot(shot);
else runGame();
