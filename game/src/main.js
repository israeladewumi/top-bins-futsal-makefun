// Boot and the one loop. The world advances in fixed 1/60 second
// steps, input is read every frame, and the renderer paints the
// result. Screens: title (the cup pitch and controls), the cup hub
// (group tables, bracket and medal wall), play, paused and the
// full-time screen. Enter moves title to hub, hub to the next
// fixture, and full-time back to the hub with the round recorded.
// With ?shot=<scene>&seed=1 the page stages a screenshot scene
// instead and raises window.__shotReady when painted.

import { STEP } from './config.js';
import { CLUBS, PLAYER_CLUB_INDEX } from './clubs.js';
import { createCup } from './cup.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_PAUSE, ACTION_RESTART, ACTION_START, createInput } from './input.js';
import { createRenderer, SCREEN_CUPHUB, SCREEN_FULLTIME, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { resultForFixture, stageShot, startFixture } from './shots.js';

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
  const scene = stageShot(name, world, seed);
  window.__cup = scene.cup;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world, SHOT_FRAME, scene.cup);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  renderer.draw(world.state, scene.screen, world, SHOT_FRAME, scene.cup);
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let difficultyIndex = 1;
  let accumulator = 0;
  let last = performance.now();
  let frame = 0;
  // The cup run: one draw, one simulator stream, one fixture at a
  // time. A fresh draw is dealt when the previous cup finishes.
  let cup = createCup(createRandom((seed * 31 + 7) >>> 0));
  let cupRandom = createRandom((seed * 7919 + 13) >>> 0);
  let currentFixture = null;
  let roundRecorded = false;

  function announce(message) {
    status.textContent = message;
  }

  function newCup() {
    const drawSeed = (seed + frame * 2654435761) >>> 0;
    cup = createCup(createRandom((drawSeed * 31 + 7) >>> 0));
    cupRandom = createRandom((drawSeed * 7919 + 13) >>> 0);
    currentFixture = null;
    roundRecorded = false;
    window.__cup = cup;
  }

  function startMatch() {
    currentFixture = startFixture(world, cup, difficultyIndex);
    if (!currentFixture) {
      screen = SCREEN_CUPHUB;
      return;
    }
    roundRecorded = false;
    accumulator = 0;
    screen = SCREEN_PLAY;
    const opponent = currentFixture.home === PLAYER_CLUB_INDEX ? currentFixture.away : currentFixture.home;
    announce(`${world.state.matchLabel}. ${CLUBS[PLAYER_CLUB_INDEX].name} against ${CLUBS[opponent].name}.`);
  }

  function recordRound() {
    if (roundRecorded || !currentFixture) return;
    roundRecorded = true;
    cup.completeRound(cupRandom, resultForFixture(world, currentFixture, cup.roundIndex >= 3), world.matchFacts(0));
  }

  function handleActions() {
    const actions = input.takeActions();
    const pick = input.takeDifficultyPick();
    if (pick >= 0 && screen === SCREEN_TITLE) {
      difficultyIndex = pick;
    }
    if (screen === SCREEN_TITLE && (actions & ACTION_START)) {
      screen = SCREEN_CUPHUB;
      announce('The cup draw. Harbour City in Group A.');
    } else if (screen === SCREEN_CUPHUB && (actions & ACTION_START)) {
      if (cup.finished) {
        newCup();
        announce('A new cup draw. Harbour City in Group A.');
      } else {
        startMatch();
      }
    } else if (screen === SCREEN_PLAY && (actions & ACTION_PAUSE)) screen = SCREEN_PAUSED;
    else if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_START))) screen = SCREEN_PLAY;
    else if (screen === SCREEN_FULLTIME && (actions & (ACTION_RESTART | ACTION_START))) {
      screen = SCREEN_CUPHUB;
    }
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
        // Edge-triggered buttons fire once, however many steps the
        // frame runs.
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
          recordRound();
          screen = SCREEN_FULLTIME;
          announce(`Full-time. ${CLUBS[PLAYER_CLUB_INDEX].name} ${world.state.score[0]}, ${CLUBS[world.state.clubIndex[1]].name} ${world.state.score[1]}.`);
        }
      }
    } else {
      accumulator = 0;
      input.read();
    }
    renderer.draw(world.state, screen, world, frame, cup);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });

  window.__cup = cup;
  announce('Top Bins Cup. Press Enter for the cup draw.');
  requestAnimationFrame(frameLoop);
}

if (shot) runShot(shot);
else runGame();
