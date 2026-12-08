// The brains: where every player the human is not steering wants to
// be, and what they want to do when they get there. The world
// executes the intents returned here; this file only decides. Both
// teams run the same carrier cadence (a minimum hold before passing,
// a pause between passes, a team shot cooldown), so possession and
// pass counts stay honest whichever side has the ball. Formation
// homes slide with the ball, the nearest opponent presses on
// triggers, the second defender screens the shooting lane, runners
// attack the far post, and the keeper holds an arc, rushes a lone
// attacker and dives at shots.

import {
  CARRIER_HOLD_SECONDS,
  COURT,
  DIFFICULTIES,
  FORMATIONS,
  GOAL,
  PASS_COOLDOWN_SECONDS,
  TACKLE_RANGE,
} from './config.js';

export function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

export function courtCentre() {
  return { x: COURT.x + COURT.width / 2, y: COURT.y + COURT.height / 2 };
}

// The goal a team attacks this half, and the goal it defends.
export function attackGoalX(state, teamIndex) {
  const attacksRight = state.attackDir[teamIndex] > 0;
  return attacksRight ? COURT.x + COURT.width : COURT.x;
}

export function defendGoalX(state, teamIndex) {
  const attacksRight = state.attackDir[teamIndex] > 0;
  return attacksRight ? COURT.x : COURT.x + COURT.width;
}

export function goalCentreY() {
  return COURT.y + COURT.height / 2;
}

// A player's formation spot in court pixels, slid toward the ball so
// the whole shape breathes up and down the court instead of standing
// still.
export function formationHome(state, player) {
  const formation = FORMATIONS[state.formationIndex[player.team]];
  const spot = formation.spots[player.slot];
  const centre = courtCentre();
  const ball = state.ball || centre;
  const ownGoalX = defendGoalX(state, player.team);
  const attackX = attackGoalX(state, player.team);
  const baseX = ownGoalX + (attackX - ownGoalX) * spot.x;
  const baseY = COURT.y + COURT.height * spot.y;
  const ballPull = (ball.x - centre.x) * 0.16 * state.attackDir[player.team];
  const teamHasBall = ball.owner && ball.owner.team === player.team;
  const push = teamHasBall ? 34 * state.attackDir[player.team] : -18 * state.attackDir[player.team];
  return {
    x: clamp(baseX + ballPull + push, COURT.x + 18, COURT.x + COURT.width - 18),
    y: clamp(baseY + (ball.y - centre.y) * 0.10, COURT.y + 18, COURT.y + COURT.height - 18),
  };
}

export function nearestPlayer(players, point, filter) {
  let best = null;
  let bestDist = Infinity;
  for (const player of players) {
    if (filter && !filter(player)) continue;
    const d = distance(player, point);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

export function teammatesOf(state, player) {
  return state.players.filter((p) => p.team === player.team && p !== player);
}

export function opponentsOf(state, player) {
  return state.players.filter((p) => p.team !== player.team);
}

// How open a passing lane is: the closest opponent to the straight
// line between passer and receiver. A lane under 26 pixels is a
// risky ball.
export function laneClearance(state, from, to) {
  let clearance = Infinity;
  for (const opponent of opponentsOf(state, from)) {
    const t = clamp(
      ((opponent.x - from.x) * (to.x - from.x) + (opponent.y - from.y) * (to.y - from.y)) /
        Math.max(1, (to.x - from.x) ** 2 + (to.y - from.y) ** 2),
      0,
      1,
    );
    const px = from.x + (to.x - from.x) * t;
    const py = from.y + (to.y - from.y) * t;
    clearance = Math.min(clearance, Math.hypot(opponent.x - px, opponent.y - py));
  }
  return clearance;
}

// The best receiver for a pass: forward, in a clear lane, and not the
// keeper unless every other lane is shut.
export function choosePassTarget(state, passer, preferThrough) {
  const attackX = attackGoalX(state, passer.team);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammatesOf(state, passer)) {
    if (mate.slot === 0) continue;
    const forward = (mate.x - passer.x) * state.attackDir[passer.team];
    const clearance = laneClearance(state, passer, mate);
    const nearGoal = -Math.abs(attackX - mate.x) * 0.15;
    // The return ball of a one-two outranks a fresh option while the
    // defence is still turned toward the first pass.
    const last = state.lastPassBy;
    const returnBonus = last && last.to === passer && last.from === mate && state.clock - last.at < 2 ? 130 : 0;
    const score = forward * 0.6 + clearance * 1.4 + nearGoal + returnBonus + (preferThrough && forward > 60 ? 40 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// One AI carrier decision: shoot in range once the move has earned
// it, pass out of pressure, thread a through ball to a runner, or
// carry it. Decisions are throttled by the difficulty's reaction
// time, and the shared cadence (minimum hold, pass pause, team shot
// cooldown) keeps both teams' passing and shooting honest.
function carrierIntent(state, carrier, random) {
  const difficulty = DIFFICULTIES[state.difficultyIndex];
  const goalX = attackGoalX(state, carrier.team);
  const centreY = goalCentreY();
  const distToGoal = Math.hypot(goalX - carrier.x, centreY - carrier.y);
  const pressure = nearestPlayer(opponentsOf(state, carrier), carrier);
  const pressureDist = pressure ? distance(pressure, carrier) : Infinity;
  const heldFor = state.clock - carrier.gainedAt;
  const mayPass = carrier.passCd <= 0 && (heldFor >= CARRIER_HOLD_SECONDS || pressureDist < 52);

  if (state.aiDecisionT[carrier.team] <= 0) {
    state.aiDecisionT[carrier.team] = difficulty.reaction;
    // The return ball of a one-two: play it back to the passer who
    // has spun into space, while the defence is still turned around.
    const last = state.lastPassBy;
    if (last && last.to === carrier && state.clock - last.at < 1.4 && carrier.passCd <= 0 && random.chance(0.5)) {
      state.eventLog.push('RETURN_PASS');
      return { tx: carrier.x, ty: carrier.y, sprint: false, action: 'pass', target: last.from };
    }
    // Shoot from a believable range and angle, in space or on a
    // clear chance, and only once the team cooldown has run down:
    // attacks are built, not spammed, so matches reach full-time.
    const inRange = distToGoal < 310 && Math.abs(carrier.y - centreY) < 175;
    const clearChance = distToGoal < 170 && Math.abs(carrier.y - centreY) < 185;
    if ((inRange && (pressureDist > 42 || clearChance)) && state.shotCd[carrier.team] <= 0) {
      const keeper = state.players.find((p) => p.team !== carrier.team && p.slot === 0);
      const aimSide = keeper && keeper.y > centreY ? -1 : 1;
      // Placement mix: the top bins tempt (treble style), the far
      // post is the percentage ball, the near post keeps the keeper
      // honest. The counter risk prices the gamble in world.js.
      const roll = random.next();
      const across = roll < 0.38 ? 0.40 : roll < 0.72 ? 0.24 : 0.08;
      return {
        tx: carrier.x,
        ty: carrier.y,
        sprint: false,
        action: 'shoot',
        aimY: centreY + aimSide * GOAL.mouth * across,
        // Mostly struck cleanly; now and then snatched and overhit,
        // the way a hurried futsal effort flies over the bar.
        power: random.chance(0.07) ? random.range(0.90, 0.99) : random.range(0.56, 0.86),
      };
    }
    if (pressureDist < 85 && mayPass) {
      const target = choosePassTarget(state, carrier, false);
      if (target) return { tx: carrier.x, ty: carrier.y, sprint: false, action: 'pass', target };
    }
    const runner = teammatesOf(state, carrier).find(
      (mate) => mate.slot > 0 && (mate.x - carrier.x) * state.attackDir[carrier.team] > 70 && laneClearance(state, carrier, mate) > 38,
    );
    if (runner && mayPass && heldFor >= 0.4 && random.chance(0.5)) {
      return { tx: carrier.x, ty: carrier.y, sprint: false, action: 'through', target: runner };
    }
    // Recycle the ball when the carrier has held it long enough that
    // the move needs a fresh angle: possession first, at the same
    // cadence for both teams.
    if (mayPass && heldFor > 1.6 && pressureDist < 150) {
      const target = choosePassTarget(state, carrier, false);
      if (target) return { tx: carrier.x, ty: carrier.y, sprint: false, action: 'pass', target };
    }
  }

  // Carry it: head for goal, bending away from the closest presser.
  let tx = goalX - state.attackDir[carrier.team] * 60;
  let ty = centreY + clamp(carrier.y - centreY, -120, 120) * 0.4;
  if (pressure && pressureDist < 110) {
    ty += (carrier.y < pressure.y ? -70 : 70);
  }
  return { tx, ty: clamp(ty, COURT.y + 30, COURT.y + COURT.height - 30), sprint: pressureDist > 90, action: null };
}

// Off-the-ball intent: hold the shifted formation home, but a runner
// attacks the far post when a teammate carries wide, the nearest
// defender presses the carrier when a trigger fires, and the second
// defender screens the shooting lane instead of chasing the ball.
function offBallIntent(state, player, random) {
  const difficulty = DIFFICULTIES[state.difficultyIndex];
  const owner = state.ball.owner;
  const home = formationHome(state, player);
  const countering = state.counter.team === player.team && state.counter.t > 0;

  if (owner && owner.team !== player.team) {
    const outfield = state.players.filter((p) => p.team === player.team && p.slot > 0);
    const ranked = [...outfield].sort((a, b) => distance(a, owner) - distance(b, owner));
    const isNearest = ranked[0] === player;
    const isSecond = ranked[1] === player;
    const carrierInOurHalf = (owner.x - courtCentre().x) * state.attackDir[player.team] < 40;
    if (isNearest && (carrierInOurHalf || countering || random.chance(difficulty.press * 0.02))) {
      const dist = distance(player, owner);
      return {
        tx: owner.x,
        ty: owner.y,
        sprint: dist > 60,
        action: dist < TACKLE_RANGE + 8 ? 'tackle' : null,
      };
    }
    if (isSecond) {
      // Screen the lane between the carrier and goal, shading the
      // far-post side: one lane covered, the other left for the
      // keeper, the way a real second defender plays it.
      const goalX = defendGoalX(state, player.team);
      const centreY = goalCentreY();
      const screenX = owner.x + (goalX - owner.x) * 0.54;
      const screenY = owner.y + (centreY - owner.y) * 0.54 + (owner.y < centreY ? 26 : -26);
      const dist = distance(player, owner);
      return {
        tx: screenX,
        ty: screenY,
        sprint: dist > 120,
        action: dist < TACKLE_RANGE ? 'tackle' : null,
      };
    }
    return { tx: home.x, ty: home.y, sprint: false, action: null };
  }

  if (owner && owner.team === player.team && player.slot === 4) {
    // The pivot attacks the far post for the cutback when the carrier
    // is wide or already in the final third.
    const goalX = attackGoalX(state, player.team);
    const carrierWide = Math.abs(owner.y - goalCentreY()) > 130;
    const carrierAdvanced = Math.abs(goalX - owner.x) < 340;
    if (carrierWide || carrierAdvanced) {
      const farY = goalCentreY() + (owner.y < goalCentreY() ? GOAL.mouth * 0.34 : -GOAL.mouth * 0.34);
      return { tx: goalX - state.attackDir[player.team] * 95, ty: farY, sprint: true, action: null };
    }
    return { tx: home.x, ty: home.y, sprint: false, action: null };
  }

  if (!owner) {
    // The named receiver comes to meet the pass; anyone else nearest
    // chases.
    if (state.ball.pass && state.ball.pass.to === player) {
      return { tx: state.ball.x + state.ball.vx * 0.12, ty: state.ball.y + state.ball.vy * 0.12, sprint: true, action: null };
    }
    const isNearest = nearestPlayer(
      state.players.filter((p) => p.team === player.team && p.slot > 0),
      state.ball,
    ) === player;
    if (isNearest) return { tx: state.ball.x, ty: state.ball.y, sprint: true, action: null };
  }

  return { tx: home.x, ty: home.y, sprint: false, action: null };
}

// The keeper's intent: hold the arc in front of goal tracking the
// ball, rush a lone attacker who has beaten the defence, and dive
// when a shot is on its way (the world sets diveTargetY when the
// shot is struck).
export function keeperIntent(state, keeper) {
  const ownGoalX = defendGoalX(state, keeper.team);
  const inward = state.attackDir[keeper.team];
  const centreY = goalCentreY();
  const ball = state.ball;

  if (ball.shot && ball.shot.team !== keeper.team) {
    // Hold the set position through the reaction delay, then dive.
    if (keeper.diveT > (keeper.diveDelay || 0)) {
      return { tx: ownGoalX + inward * 14, ty: keeper.diveTargetY, sprint: true, action: null, diving: true };
    }
    return { tx: ownGoalX + inward * 20, ty: keeper.y, sprint: false, action: null };
  }

  const owner = ball.owner;
  if (owner && owner.team !== keeper.team) {
    const dist = distance(keeper, owner);
    const beaten = opponentsOf(state, keeper).every((p) => p.slot === 0 || distance(p, owner) > 100);
    if (dist < 180 && beaten) {
      return { tx: owner.x, ty: owner.y, sprint: true, action: null, rushing: true };
    }
  }

  const trackY = centreY + clamp(ball.y - centreY, -GOAL.mouth * 0.40, GOAL.mouth * 0.40);
  return { tx: ownGoalX + inward * 24, ty: trackY, sprint: false, action: null };
}

// Intents for every AI-steered player of one team. The human's
// active player is skipped unless the match is AI against AI (the
// balance harness and the cup's played-match checks run that way).
export function decideTeam(state, teamIndex, random) {
  const intents = new Map();
  for (const player of state.players) {
    if (player.team !== teamIndex) continue;
    if (!state.bothAI && teamIndex === 0 && player.slot === state.activeSlot && state.phase === 'play') continue;
    if (player.slot === 0) {
      intents.set(player, keeperIntent(state, player));
    } else if (state.ball.owner === player) {
      intents.set(player, carrierIntent(state, player, random));
    } else {
      intents.set(player, offBallIntent(state, player, random));
    }
  }
  return intents;
}
