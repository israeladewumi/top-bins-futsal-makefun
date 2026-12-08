// Keyboard and mouse, translated into one input struct per frame.
// Movement is WASD or arrows, the mouse aims shots, and every
// button the title screen promises is read here and nowhere else.
// Enter (or a click) advances the cup screens: title to hub, hub
// to the next fixture, full-time back to the hub.

import { CANVAS } from './config.js';
import { goalCentreY } from './ai.js';

export const ACTION_START = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: CANVAS.width * 0.72, y: goalCentreY(), down: false };
  let actions = 0;
  let shootWasHeld = false;
  let difficultyPick = -1;

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * CANVAS.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * CANVAS.height;
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(key)) event.preventDefault();
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
    if (key === 'enter') actions |= ACTION_START;
    if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
    if (key === 'r') actions |= ACTION_RESTART;
    if (key === '1') difficultyPick = 0;
    if (key === '2') difficultyPick = 1;
    if (key === '3') difficultyPick = 2;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('mousemove', toCanvas);
  canvas.addEventListener('mousedown', (event) => {
    toCanvas(event);
    mouse.down = true;
    actions |= ACTION_START;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  function down(...names) {
    return names.some((name) => keys.has(name));
  }

  function tapped(...names) {
    return names.some((name) => pressed.has(name));
  }

  // One frame of intent for the world. Edge-triggered buttons (pass, tackle,
  // switch) fire once per press; shoot reports both held and released so the
  // power meter can charge and then strike.
  function read() {
    const shootHeld = down(' ') || mouse.down;
    const input = {
      moveX: (down('d', 'arrowright') ? 1 : 0) - (down('a', 'arrowleft') ? 1 : 0),
      moveY: (down('s', 'arrowdown') ? 1 : 0) - (down('w', 'arrowup') ? 1 : 0),
      sprint: down('shift'),
      pass: tapped('j', 'z'),
      through: tapped('k', 'x'),
      shootHeld,
      shootReleased: shootWasHeld && !shootHeld,
      tackle: tapped('l', 'c'),
      switchPlayer: tapped('q', 'tab'),
      aimY: mouse.y,
      formationCycle: tapped('f'),
    };
    shootWasHeld = shootHeld;
    pressed.clear();
    return input;
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  function takeDifficultyPick() {
    const pick = difficultyPick;
    difficultyPick = -1;
    return pick;
  }

  return { read, takeActions, takeDifficultyPick, mouse };
}
