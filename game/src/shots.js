// The four screenshot scenes. Each one plays a real cup run forward
// from a seeded draw: group matches and a semi-final are played by
// the autopilot through the same rules a human faces, the other
// fixtures are simulated by the cup engine, and the staged moment is
// caught inside the final or on the cup hub. The autopilot uses the
// same input struct a human produces and the same passing cadence
// the AI uses, so the stats around every staged moment read like a
// real match. Nothing is posed that a cup run cannot reach.

import { CUP_ROUNDS, GOAL, STEP } from './config.js';
import { attackGoalX, clamp, defendGoalX, distance, goalCentreY, laneClearance, nearestPlayer, opponentsOf } from './ai.js';
import { CLUBS, PLAYER_CLUB_INDEX } from './clubs.js';
import { createCup } from './cup.js';
import { createRandom } from './random.js';
import { NEUTRAL_INPUT } from './world.js';
import { SCREEN_CUPHUB, SCREEN_FULLTIME, SCREEN_PLAY } from './render.js';

// A patient Harbour City player: builds the attack with passes at
// the shared cadence, cuts the ball back for first-time finishes,
// chases the top bins when the move has earned the gamble, and
// presses or screens the way the AI does when defending.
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
  let cutbackArmed = false;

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
      cutbackArmed = false;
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
      const mayShoot = state.shotCd[0] <= 0;

      if (charging) {
        // Keep closing on goal while the shot charges, the way a
        // human holds shoot on the move: the keeper must keep
        // shuffling and the screen cannot settle.
        result.shootHeld = true;
        result.aimY = aimY;
        result.moveX = (goalX - carrier.x) * 0.4;
        result.moveY = (centreY + (keeper.y > centreY ? -80 : 80) - carrier.y) * 0.4;
        if (state.charge.value >= releaseAt) {
          result.shootHeld = false;
          result.shootReleased = true;
          charging = false;
        }
        return result;
      }

      const inRange = distToGoal < 310 && Math.abs(carrier.y - centreY) < 180;
      const clearChance = distToGoal < 175 && Math.abs(carrier.y - centreY) < 195;
      const builtUp = passesInPossession >= 2;
      const latePush = state.clock > 140 && state.score[0] <= state.score[1];
      const rested = state.clock - lastShotClock >= 6;
      // The lane to the far corner: a screen defender standing in it
      // turns a shot into a block, so the ball moves instead.
      const aimSidePre = keeper.y > centreY ? -1 : 1;
      const laneToGoal = laneClearance(state, carrier, { x: goalX, y: centreY + aimSidePre * GOAL.mouth * 0.24 });
      const laneOpen = laneToGoal > 22;
      // Meet a cutback first time: the charge starts inside the
      // first-time window, so the finish pays double style.
      const firstTimeChance = cutbackArmed && state.clock - carrier.gainedAt < 0.35 && inRange;
      const calmShot = inRange && distToGoal < 280 && (builtUp || latePush) && pressureDist >= 50 && rested && laneOpen;
      // A long possession still ends with an effort: five passes
      // without a shot means the move shoots from where it stands.
      const possessionShot = inRange && passesInPossession >= 5 && rested;
      const rushedShot = clearChance && pressureDist < 45;
      if (mayShoot && (firstTimeChance || calmShot || possessionShot || (clearChance && laneOpen))) {
        // Placement prices the gamble the way the AI prices it:
        // the top bins often, the posts as the percentage balls, a
        // placed finish now and then to keep the keeper honest.
        const acrossCycle = [0.40, 0.24, 0.24, 0.08];
        let across = acrossCycle[state.stats[0].shots % acrossCycle.length];
        if (across === 0.40 && pressureDist < 40 && !firstTimeChance) across = 0.24;
        if (firstTimeChance) across = 0.40;
        aimY = centreY + (keeper.y > centreY ? -1 : 1) * GOAL.mouth * across;
        releaseAt = rushedShot ? 0.88 : 0.68;
        charging = true;
        cutbackArmed = false;
        result.shootHeld = true;
        result.aimY = aimY;
        return result;
      }

      // The return ball of a one-two while the press is committed.
      const last = state.lastPassBy;
      if (last && last.to === carrier && state.clock - last.at < 1.2 && passCooldown <= 0 && pressureDist < 130) {
        result.pass = true;
        passesInPossession += 1;
        passCooldown = 0.8;
        return result;
      }

      // Cut it back: a wide carrier in the final third plays the
      // ball inside for the pivot arriving centrally.
      const wide = Math.abs(carrier.y - centreY) > 120;
      const pivot = state.players.find((p) => p.team === 0 && p.slot === 4 && p !== carrier);
      if (wide && distToGoal < 300 && pivot && Math.abs(pivot.y - centreY) < 120 && passCooldown <= 0 && holdT > 0.3) {
        result.pass = true;
        cutbackArmed = true;
        passesInPossession += 1;
        passCooldown = 0.8;
        return result;
      }

      const runner = state.players.find(
        (p) => p.team === 0 && p.slot > 0 && p !== carrier
          && (p.x - carrier.x) * dir > 85
          && laneClearance(state, carrier, p) > 38,
      );
      // Pass out of pressure, thread it to a runner, or recycle the
      // ball: the shared cadence, a minimum hold and a pause between
      // passes, the same honesty the AI plays by.
      const mayPass = passCooldown <= 0 && (holdT >= 0.55 || pressureDist < 52);
      if (mayPass && (pressureDist < 115 || holdT > 1.6)) {
        if (runner && (pressureDist < 115 || passesInPossession >= 1)) result.through = true;
        else result.pass = true;
        passesInPossession += 1;
        passCooldown = 0.8;
        return result;
      }

      let targetY = centreY + clamp(carrier.y - centreY, -130, 130) * 0.35;
      if (pressure && pressureDist < 120) targetY += carrier.y < pressure.y ? -80 : 80;
      // Attack the far-post channel: drift to the side opposite the
      // keeper's set position so the finish opens across goal.
      if (distToGoal < 400) targetY = centreY + (keeper.y > centreY ? -95 : 95);
      if (!builtUp && distToGoal >= 200) {
        result.moveX = dir * 95;
        result.moveY = clamp(targetY, 160, 620) - carrier.y;
        result.sprint = pressureDist > 130;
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
      // Press when the carrier enters shooting country or the
      // counter is on; otherwise screen goal-side and let the move
      // develop, so both teams get their attacks.
      const owner = ball.owner;
      const dist = distance(active, owner);
      const ownerToOurGoal = Math.hypot(defendGoalX(state, 0) - owner.x, centreY - owner.y);
      const countering = state.counter.team === 0 && state.counter.t > 0;
      if (ownerToOurGoal < 520 || countering) {
        result.moveX = owner.x - active.x;
        result.moveY = owner.y - active.y;
        result.sprint = dist > 55;
        if (dist < 38) result.tackle = true;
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

// The cup result of a played match. The world always puts the
// player's club on team 0; the fixture may list it as the away
// side, so scores, style and scorers are mapped onto the fixture's
// sides. A knockout left level after golden goal is decided on
// style points, then shots on target, then the home club: the
// bracket always produces a winner.
export function resultForFixture(world, fixture, knockout = false) {
  const state = world.state;
  const playerHome = fixture.home === PLAYER_CLUB_INDEX;
  const goals = state.scorers.map((goal) => ({
    club: goal.team === 0 ? PLAYER_CLUB_INDEX : playerHome ? fixture.away : fixture.home,
    name: goal.name,
    number: goal.number,
    minute: goal.minute,
    label: goal.label,
    style: goal.styleTotal || 0,
  }));
  let winnerClub = state.winner === null
    ? null
    : state.winner === 0
      ? PLAYER_CLUB_INDEX
      : playerHome
        ? fixture.away
        : fixture.home;
  if (winnerClub === null && knockout) {
    const style0 = state.style[0].total;
    const style1 = state.style[1].total;
    if (style0 !== style1) {
      winnerClub = style0 > style1 ? PLAYER_CLUB_INDEX : playerHome ? fixture.away : fixture.home;
    } else if (state.stats[0].onTarget !== state.stats[1].onTarget) {
      winnerClub = state.stats[0].onTarget > state.stats[1].onTarget ? PLAYER_CLUB_INDEX : playerHome ? fixture.away : fixture.home;
    } else {
      winnerClub = fixture.home;
    }
  }
  return {
    score: playerHome ? [...state.score] : [state.score[1], state.score[0]],
    style: playerHome ? [state.style[0].total, state.style[1].total] : [state.style[1].total, state.style[0].total],
    goals,
    golden: state.winReason === 'golden-goal',
    winner: winnerClub,
  };
}

// Set the world up for the player's next cup fixture.
export function startFixture(world, cup, difficultyIndex = 1) {
  const fixture = cup.playerFixture();
  if (!fixture) return null;
  const opponent = fixture.home === PLAYER_CLUB_INDEX ? fixture.away : fixture.home;
  world.reset({
    difficultyIndex,
    clubHome: PLAYER_CLUB_INDEX,
    clubAway: opponent,
    matchLabel: CUP_ROUNDS[cup.roundIndex].name,
    roundId: CUP_ROUNDS[cup.roundIndex].id,
  });
  return fixture;
}

// Play the player's current fixture to full-time (or until the watch
// condition fires), then record the round. Returns true when the
// watch condition stopped the match mid-play for staging.
function playFixture(world, cup, cupRandom, autopilot, watch) {
  const fixture = startFixture(world, cup);
  if (!fixture) return false;
  const watched = watch ? runSteps(world, autopilot, 700, watch) : false;
  if (watched) return true;
  runSteps(world, autopilot, 700, (state) => state.phase === 'fulltime');
  cup.completeRound(cupRandom, resultForFixture(world, fixture, cup.roundIndex >= 3), world.matchFacts(0));
  return false;
}

// Play a whole cup run attempt: group rounds, semi, final. The
// watch condition is offered the semi-final and final; staging
// stops inside whichever match satisfies it.
function runCupAttempt(world, baseSeed, attempt, watch, stopAfterGroup) {
  const cupRandom = createRandom((baseSeed * 7919 + attempt * 104729 + 13) >>> 0);
  const cup = createCup(createRandom((baseSeed * 31 + attempt * 1013 + 7) >>> 0));
  const autopilot = createAutopilot();
  // Re-seed the world stream per attempt so matches differ by seed.
  world.reset({ difficultyIndex: 1 });
  while (!cup.finished && cup.playerAlive) {
    const roundIndex = cup.roundIndex;
    const useWatch = watch && (roundIndex === 3 || roundIndex === 4);
    const watched = playFixture(world, cup, cupRandom, autopilot, useWatch ? watch : null);
    if (watched) return { cup, staged: true };
    if (stopAfterGroup && roundIndex === 2) break;
    if (roundIndex > 4) break;
  }
  return { cup, staged: false };
}

// Stage one named scene and return the screen and cup to draw.
export function stageShot(name, world, seed = 1) {
  if (name === 'cuphub') {
    // The catalog shot: group stage complete, semi-finals set, the
    // medal wall part-filled, top scorers charted. The world behind
    // the hub is set to the semi-final kickoff, so the scoreboard
    // reads as the next fixture rather than the last result.
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const { cup } = runCupAttempt(world, seed, attempt, null, true);
      const qualified = cup.playerAlive && cup.roundIndex === 3;
      if (qualified && cup.medals.size >= 4) {
        startFixture(world, cup);
        for (let i = 0; i < 24; i += 1) world.step(STEP, NEUTRAL_INPUT);
        return { screen: SCREEN_CUPHUB, cup };
      }
      if (attempt === 23) return { screen: SCREEN_CUPHUB, cup };
    }
  }

  if (name === 'cover') {
    // The cover: the cup final, late in the second half, a top-bin
    // shot charging with the style price on screen. The shooter
    // stands off the keeper so the sight line and zone ring read.
    const shooterClear = (state) => {
      const owner = state.ball.owner;
      if (!owner) return false;
      const dist = Math.hypot(attackGoalX(state, 0) - owner.x, goalCentreY() - owner.y);
      return dist >= 150 && dist <= 360;
    };
    const strict = (state) => (
      state.roundId === 'final'
      && state.phase === 'play'
      && shooterClear(state)
      && state.charge.active
      && state.charge.value >= 0.5
      && state.charge.value <= 0.85
      && state.charge.zone.label === 'top bins'
      && state.clock >= 122
      && state.score[0] + state.score[1] >= 4
      && state.score[0] >= 2
      && state.stats[0].shots >= 6
      && state.style[0].total >= 3500
    );
    const relaxed = (state) => (
      state.roundId === 'final'
      && state.phase === 'play'
      && shooterClear(state)
      && state.charge.active
      && state.charge.value >= 0.5
      && state.charge.value <= 0.88
      && state.charge.zone.label === 'top bins'
      && state.clock >= 85
      && state.score[0] + state.score[1] >= 3
      && state.style[0].total >= 2500
    );
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const { cup, staged } = runCupAttempt(world, seed, attempt, strict, false);
      if (staged) return { screen: SCREEN_PLAY, cup };
    }
    for (let attempt = 24; attempt < 56; attempt += 1) {
      const { cup, staged } = runCupAttempt(world, seed, attempt, relaxed, false);
      if (staged) return { screen: SCREEN_PLAY, cup };
    }
  }

  if (name === 'stylegoal') {
    // A goal worth real style: the banner itemises a top-bin or
    // first-time finish while the celebration runs.
    const watch = (state) => (
      state.phase === 'goal'
      && state.phaseT >= 0.9
      && state.phaseT <= 2.0
      && state.lastGoal
      && state.lastGoal.team === 0
      && state.lastGoal.style.total >= 3000
      && state.clock >= 45
    );
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const { cup, staged } = runCupAttempt(world, seed, attempt, watch, false);
      if (staged) return { screen: SCREEN_PLAY, cup };
    }
  }

  if (name === 'finalfulltime') {
    // The final's full-time screen: Harbour City lift the cup with
    // an outright win, style totals, medals and the cup consequence
    // on show. A style-tiebreak win is the fallback.
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const { cup } = runCupAttempt(world, seed, attempt, null, false);
      const wonCup = cup.champion === PLAYER_CLUB_INDEX;
      const outright = world.state.winner === 0;
      const totalGoals = world.state.score[0] + world.state.score[1];
      const styleSum = world.state.style[0].total + world.state.style[1].total;
      if (wonCup && outright && totalGoals >= 3 && totalGoals <= 8 && styleSum >= 8000) {
        return { screen: SCREEN_FULLTIME, cup };
      }
      if (attempt === 23 && wonCup) return { screen: SCREEN_FULLTIME, cup };
    }
  }

  // Fallback: a group match in play, so the scene still renders.
  const cup = createCup(createRandom(seed * 31 + 7));
  const autopilot = createAutopilot();
  startFixture(world, cup);
  runSteps(world, autopilot, 120, (state) => state.clock >= 60);
  return { screen: SCREEN_PLAY, cup };
}

export { CLUBS };
