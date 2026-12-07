// The four screenshot scenes. Each one plays the real rules forward from a
// fresh seeded world, steered by an autopilot that uses the same input
// struct a human produces: it dribbles, passes out of pressure, threads
// through balls, charges shots into the sweet spot and presses when
// defending. Nothing is posed that a match cannot reach.

import { GOAL, STEP } from './config.js';
import { attackGoalX, clamp, distance, goalCentreY, laneClearance, nearestPlayer, opponentsOf } from './ai.js';
import { NEUTRAL_INPUT } from './world.js';
import { SCREEN_FULLTIME, SCREEN_PLAY } from './render.js';

// A competent Harbour City player: carries toward goal, passes when the
// press arrives, shoots top bins from range, and hunts the ball back.
export function createAutopilot() {
  let charging = false;
  let passCooldown = 0;
  let aimY = goalCentreY();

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

    if (ball.owner && ball.owner.team === 0 && ball.owner.slot > 0) {
      const carrier = ball.owner;
      const keeper = state.players.find((p) => p.team === 1 && p.slot === 0);
      const distToGoal = Math.hypot(goalX - carrier.x, centreY - carrier.y);
      const pressure = nearestPlayer(opponentsOf(state, carrier), carrier);
      const pressureDist = pressure ? distance(pressure, carrier) : Infinity;

      if (charging) {
        result.shootHeld = true;
        result.aimY = aimY;
        if (state.charge.value >= 0.68) {
          result.shootHeld = false;
          result.shootReleased = true;
          charging = false;
        }
        return result;
      }

      if (distToGoal < 345 && Math.abs(carrier.y - centreY) < 205) {
        // Mostly top bins, sometimes the far post, so scorer banners vary.
        const across = state.stats[0].shots % 3 === 1 ? 0.24 : 0.40;
        aimY = centreY + (keeper.y > centreY ? -1 : 1) * GOAL.mouth * across;
        charging = true;
        result.shootHeld = true;
        result.aimY = aimY;
        return result;
      }

      // Play the return ball of a one-two while the press is committed.
      const last = state.lastPassBy;
      if (last && last.to === carrier && state.clock - last.at < 1.2 && passCooldown <= 0 && pressureDist < 130) {
        result.pass = true;
        passCooldown = 0.6;
        return result;
      }

      if (pressureDist < 78 && passCooldown <= 0) {
        const runner = state.players.find(
          (p) => p.team === 0 && p.slot > 0 && p !== carrier
            && (p.x - carrier.x) * state.attackDir[0] > 85
            && laneClearance(state, carrier, p) > 36,
        );
        if (runner) result.through = true;
        else result.pass = true;
        passCooldown = 0.6;
        return result;
      }

      let targetY = centreY + clamp(carrier.y - centreY, -130, 130) * 0.35;
      if (pressure && pressureDist < 120) targetY += carrier.y < pressure.y ? -80 : 80;
      result.moveX = goalX - carrier.x;
      result.moveY = clamp(targetY, 160, 620) - carrier.y;
      result.sprint = pressureDist > 95;
      result.aimY = centreY;
      return result;
    }

    charging = false;
    if (ball.owner && ball.owner.team === 1) {
      result.moveX = ball.owner.x - active.x;
      result.moveY = ball.owner.y - active.y;
      result.sprint = distance(active, ball.owner) > 55;
      if (distance(active, ball.owner) < 34) result.tackle = true;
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
    world.reset({ difficultyIndex: 1 });
    runSteps(world, autopilot, 120, (state) => (
      state.charge.active
      && state.charge.value >= 0.60
      && state.charge.value <= 0.78
      && state.stats[0].passes >= 2
      && state.stats[0].shots + state.stats[1].shots >= 1
      && state.clock > 10
    ));
    return { screen: SCREEN_PLAY };
  }

  if (name === 'goal') {
    // Amateur is a real menu choice, and a good striker beats that keeper:
    // the autopilot plays until a goal celebration is under way.
    world.reset({ difficultyIndex: 0 });
    runSteps(world, autopilot, 300, (state) => state.phase === 'goal' && state.phaseT >= 0.95);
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
