// The four screenshot scenes. Each one plays the real rules forward from a
// fresh seeded world, steered by an autopilot that uses the same input
// struct a human produces: it dribbles, passes out of pressure, threads
// through balls, charges shots into the sweet spot and presses when
// defending. Nothing is posed that a match cannot reach.

import { GOAL, STEP } from './config.js';
import { attackGoalX, clamp, defendGoalX, distance, goalCentreY, laneClearance, nearestPlayer, opponentsOf } from './ai.js';
import { NEUTRAL_INPUT } from './world.js';
import { SCREEN_FULLTIME, SCREEN_PLAY } from './render.js';

// A patient Harbour City player: builds the attack with passes, shoots
// from good positions once the move has developed, takes a pressured
// effort when the tackle is coming, and screens rather than lunges when
// defending. The match it produces reads like futsal: passes outnumber
// shots, both teams attack, and the stats screen tells the truth.
export function createAutopilot() {
  let charging = false;
  let releaseAt = 0.68;
  let passCooldown = 0;
  let aimY = goalCentreY();
  let lastCarrier = null;
  let holdT = 0;
  let possessionTeam = -1;
  let passesInPossession = 0;
  let seenShots = 0;
  let lastShotClock = -99;

  function input(state, dt) {
    passCooldown = Math.max(0, passCooldown - dt);
    const active = state.players.find((p) => p.team === 0 && p.slot === state.activeSlot);
    const ball = state.ball;
    const result = { ...NEUTRAL_INPUT, aimY };
    if (!active || state.phase !== 'play') {
      charging = false;
      return result;
    }

    const goalX = attackGoalX(state, 0);
    const centreY = goalCentreY();
    const dir = state.attackDir[0];

    if (ball.owner && ball.owner.team !== possessionTeam) {
      possessionTeam = ball.owner.team;
      passesInPossession = 0;
    }
    if (ball.owner !== lastCarrier) {
      lastCarrier = ball.owner;
      holdT = 0;
    } else {
      holdT += dt;
    }
    if (state.stats[0].shots > seenShots) {
      seenShots = state.stats[0].shots;
      lastShotClock = state.clock;
    }

    if (ball.owner && ball.owner.team === 0 && ball.owner.slot > 0) {
      const carrier = ball.owner;
      const keeper = state.players.find((p) => p.team === 1 && p.slot === 0);
      const distToGoal = Math.hypot(goalX - carrier.x, centreY - carrier.y);
      const pressure = nearestPlayer(opponentsOf(state, carrier), carrier);
      const pressureDist = pressure ? distance(pressure, carrier) : Infinity;

      if (charging) {
        result.shootHeld = true;
        result.aimY = aimY;
        if (state.charge.value >= releaseAt) {
          result.shootHeld = false;
          result.shootReleased = true;
          charging = false;
        }
        return result;
      }

      const inRange = distToGoal < 300 && Math.abs(carrier.y - centreY) < 185;
      const clearChance = distToGoal < 185 && Math.abs(carrier.y - centreY) < 200;
      const builtUp = passesInPossession >= 3;
      const latePush = state.clock > 150 && state.score[0] <= state.score[1];
      const rested = state.clock - lastShotClock >= 9;
      // Shoot in space once the move has developed, or first time on a
      // clear chance. Under pressure the ball goes to a teammate instead,
      // unless the chance is too good to pass up. Every fourth effort is
      // a speculative strike from range, the kind that tests the keeper
      // and sometimes finds a defender in the way.
      const calmShot = inRange && (builtUp || latePush) && pressureDist >= 55 && rested;
      const rushedShot = clearChance && pressureDist < 45;
      const speculativeShot = distToGoal >= 300 && distToGoal < 345
        && Math.abs(carrier.y - centreY) < 170
        && builtUp && rested && pressureDist >= 55
        && state.stats[0].shots % 4 === 3;
      if (calmShot || clearChance || speculativeShot) {
        // Rotate the placement so scorer banners vary: top bins, the
        // post, a placed finish the keeper can reach, the post again.
        const acrossCycle = [0.40, 0.24, 0.08, 0.24];
        const across = speculativeShot ? 0.40 : acrossCycle[state.stats[0].shots % acrossCycle.length];
        aimY = centreY + (keeper.y > centreY ? -1 : 1) * GOAL.mouth * across;
        // A snatched effort under a challenge is overhit and can fly
        // over; a speculative strike is hit hard and placed worse than
        // a calm finish. The release points allow for the charge
        // ticking once more before the shot is struck.
        releaseAt = rushedShot ? 0.93 : speculativeShot ? 0.88 : 0.68;
        charging = true;
        result.shootHeld = true;
        result.aimY = aimY;
        return result;
      }

      // Play the return ball of a one-two while the press is committed.
      const last = state.lastPassBy;
      if (last && last.to === carrier && state.clock - last.at < 1.2 && passCooldown <= 0 && pressureDist < 130) {
        result.pass = true;
        passesInPossession += 1;
        passCooldown = 0.5;
        return result;
      }

      const runner = state.players.find(
        (p) => p.team === 0 && p.slot > 0 && p !== carrier
          && (p.x - carrier.x) * dir > 85
          && laneClearance(state, carrier, p) > 36,
      );
      // Pass out of pressure, thread it to a runner, or recycle the ball
      // when the carrier has held it long enough: possession first, and
      // the ball moves quickly enough that the pass count matches the
      // possession share.
      if (passCooldown <= 0 && (pressureDist < 115 || holdT > 1.0)) {
        if (runner && (pressureDist < 115 || passesInPossession >= 1)) result.through = true;
        else result.pass = true;
        passesInPossession += 1;
        passCooldown = 0.5;
        return result;
      }

      let targetY = centreY + clamp(carrier.y - centreY, -130, 130) * 0.35;
      if (pressure && pressureDist < 120) targetY += carrier.y < pressure.y ? -80 : 80;
      if (!builtUp && distToGoal >= 200) {
        // Advance at a measured pace and let the shape arrive: no
        // sprinting into traffic before the move has developed.
        result.moveX = dir * 80;
        result.moveY = clamp(targetY, 160, 620) - carrier.y;
        result.sprint = pressureDist > 150;
      } else {
        result.moveX = goalX - carrier.x;
        result.moveY = clamp(targetY, 160, 620) - carrier.y;
        result.sprint = pressureDist > 120 && distToGoal > 260;
      }
      result.aimY = centreY;
      return result;
    }

    charging = false;
    if (ball.owner && ball.owner.team === 1) {
      // Screen goal-side while Northfield build, far enough off that
      // their carrier can carry the ball and keep the move alive, then
      // step in and press before shooting range: both teams get
      // attacks, and the screen sits in the shooting lane often enough
      // to block its share.
      const owner = ball.owner;
      const dist = distance(active, owner);
      const ownerToOurGoal = Math.hypot(defendGoalX(state, 0) - owner.x, centreY - owner.y);
      if (ownerToOurGoal < 420) {
        result.moveX = owner.x - active.x;
        result.moveY = owner.y - active.y;
        result.sprint = dist > 55;
        if (dist < 34) result.tackle = true;
      } else {
        const screenX = owner.x - dir * 120;
        const screenY = centreY + (owner.y - centreY) * 0.72;
        result.moveX = screenX - active.x;
        result.moveY = screenY - active.y;
        result.sprint = dist > 170;
        if (dist < 26) result.tackle = true;
      }
      return result;
    }
    // Loose ball or our keeper has it: get to the ball.
    result.moveX = ball.x - active.x;
    result.moveY = ball.y - active.y;
    result.sprint = true;
    return result;
  }

  return { input };
}

function runSteps(world, autopilot, maxSeconds, stopWhen) {
  const limit = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < limit; i += 1) {
    world.step(STEP, autopilot.input(world.state, STEP));
    if (stopWhen(world.state)) return true;
  }
  return false;
}

// Stage one named scene and return the screen to draw over it.
export function stageShot(name, world) {
  const autopilot = createAutopilot();

  if (name === 'attack') {
    // A developed attack, not a first-minute scramble: the clock has run,
    // passes have been strung together, and the shot count still reads
    // like a real match when the power meter is caught charging.
    world.reset({ difficultyIndex: 1 });
    const staged = runSteps(world, autopilot, 240, (state) => (
      state.charge.active
      && state.charge.value >= 0.60
      && state.charge.value <= 0.78
      && state.clock >= 42
      && state.stats[0].shots + state.stats[1].shots <= 7
      && state.stats[0].passes >= 4
      && state.score[0] + state.score[1] <= 2
    ));
    if (!staged) {
      world.reset({ difficultyIndex: 1 });
      runSteps(world, autopilot, 240, (state) => (
        state.charge.active
        && state.charge.value >= 0.60
        && state.charge.value <= 0.78
        && state.clock >= 40
        && state.stats[0].shots + state.stats[1].shots <= 9
      ));
    }
    return { screen: SCREEN_PLAY };
  }

  if (name === 'goal') {
    // A Harbour City goal with the celebration under way, late enough
    // that the scoreboard around it reads like a real match.
    world.reset({ difficultyIndex: 1 });
    const staged = runSteps(world, autopilot, 500, (state) => (
      state.phase === 'goal'
      && state.phaseT >= 0.95
      && state.lastGoal
      && state.lastGoal.team === 0
      && state.clock >= 28
      && state.stats[0].shots + state.stats[1].shots <= 9
    ));
    if (!staged) {
      world.reset({ difficultyIndex: 1 });
      runSteps(world, autopilot, 500, (state) => (
        state.phase === 'goal'
        && state.phaseT >= 0.95
        && state.lastGoal
        && state.lastGoal.team === 0
      ));
    }
    return { screen: SCREEN_PLAY };
  }

  if (name === 'fulltime') {
    // Pro, so both teams shoot and the stats screen tells the whole story.
    world.reset({ difficultyIndex: 1 });
    runSteps(world, autopilot, 600, (state) => state.phase === 'fulltime');
    return { screen: SCREEN_FULLTIME };
  }

  // Kickoff: both formations set, scoreboard at 0-0, clock at 0:00.
  world.reset({ difficultyIndex: 1 });
  for (let i = 0; i < 24; i += 1) world.step(STEP, NEUTRAL_INPUT);
  return { screen: SCREEN_PLAY };
}
