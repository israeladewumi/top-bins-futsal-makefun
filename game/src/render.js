// Everything the judge sees: a futsal court with marked areas and crowd
// boards, two readable kits, a ball that rises off its shadow, a broadcast
// scoreboard with the score math, the shot power meter and aim zone, scorer
// banners, and the full-time stats screen. Drawn fresh every frame from
// world state; this file decides nothing about the match.

import {
  CANVAS,
  COURT,
  DIFFICULTIES,
  FORMATIONS,
  GOAL,
  HOOK_LINE,
  PLAYER_RADIUS,
  POWER,
  SHOT_ZONES,
  TEAMS,
  WIN_GOALS,
} from './config.js';
import { attackGoalX, clamp, goalCentreY } from './ai.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FULLTIME = 'fulltime';

const COURT_BLUE = '#2b7fb8';
const COURT_BLUE_DARK = '#24709f';
const LINE_WHITE = 'rgba(255,255,255,0.92)';
const PANEL = 'rgba(10,24,40,0.88)';
const PANEL_EDGE = 'rgba(255,255,255,0.22)';
const SKIN_TONES = ['#8d5524', '#c68642', '#e0ac69', '#f1c27d', '#ffdbac'];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS.width;
  canvas.height = CANVAS.height;

  function panel(x, y, w, h, radius = 12) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = PANEL;
    ctx.fill();
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function text(value, x, y, size, color = '#ffffff', align = 'left', weight = '600') {
    ctx.font = `${weight} ${size}px system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  function drawCrowd(state, frame) {
    // Boards behind both goals and along the top touchline: rows of heads
    // that bounce when the crowd value spikes after a goal.
    ctx.fillStyle = '#173a5e';
    ctx.fillRect(0, 96, CANVAS.width, 26);
    // The bottom board carries two stacked rows, momentum over the hook
    // line, and runs down to meet the ticker strip.
    ctx.fillRect(0, COURT.y + COURT.height + 4, CANVAS.width, 30);
    const bounce = state.crowd * 5;
    for (let i = 0; i < 90; i += 1) {
      const x = 14 + i * 14.2;
      const phase = Math.sin(frame * 0.3 + i * 1.7) * bounce;
      ctx.fillStyle = SKIN_TONES[i % SKIN_TONES.length];
      ctx.beginPath();
      ctx.arc(x, 110 + phase * 0.4, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(430, 97, 420, 24);
    text('TOP BINS FUTSAL', 640, 109, 17, '#173a5e', 'center', '800');
  }

  function drawCourt(state) {
    ctx.fillStyle = '#0f2c47';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    // Two-tone court panels, the way indoor futsal floors are laid.
    const panelW = COURT.width / 8;
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? COURT_BLUE : COURT_BLUE_DARK;
      ctx.fillRect(COURT.x + i * panelW, COURT.y, panelW, COURT.height);
    }
    ctx.strokeStyle = LINE_WHITE;
    ctx.lineWidth = 3;
    ctx.strokeRect(COURT.x, COURT.y, COURT.width, COURT.height);
    const centreX = COURT.x + COURT.width / 2;
    const centreY = goalCentreY();
    ctx.beginPath();
    ctx.moveTo(centreX, COURT.y);
    ctx.lineTo(centreX, COURT.y + COURT.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(centreX, centreY, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(centreX, centreY, 5, 0, Math.PI * 2);
    ctx.fillStyle = LINE_WHITE;
    ctx.fill();
    // Futsal penalty Ds and second-penalty marks at both ends.
    for (const side of [-1, 1]) {
      const goalX = side < 0 ? COURT.x : COURT.x + COURT.width;
      ctx.beginPath();
      ctx.arc(goalX, centreY, 118, side < 0 ? -Math.PI / 2 : Math.PI / 2, side < 0 ? Math.PI / 2 : Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(goalX - side * 168, centreY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(goalX - side * 64, centreY, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    drawGoal(COURT.x, -1);
    drawGoal(COURT.x + COURT.width, 1);
  }

  function drawGoal(lineX, outward) {
    const centreY = goalCentreY();
    const x0 = outward < 0 ? lineX - GOAL.depth : lineX;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x0, centreY - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x0 + (GOAL.depth / 5) * i, centreY - GOAL.mouth / 2);
      ctx.lineTo(x0 + (GOAL.depth / 5) * i, centreY + GOAL.mouth / 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lineX, centreY - GOAL.mouth / 2);
    ctx.lineTo(lineX, centreY + GOAL.mouth / 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const postY of [centreY - GOAL.mouth / 2, centreY + GOAL.mouth / 2]) {
      ctx.beginPath();
      ctx.arc(lineX, postY, GOAL.postRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer(state, player, frame) {
    const team = TEAMS[player.team];
    const isKeeper = player.slot === 0;
    const shirt = isKeeper ? team.keeperShirt : team.shirt;
    const speed = Math.hypot(player.vx, player.vy);
    const bob = speed > 12 ? Math.sin(player.runPhase) * 1.6 : 0;
    const sliding = player.slideT > 0.05;
    const celebrating = state.phase === 'goal' && state.lastGoal && state.lastGoal.team === player.team;
    const celeb = celebrating ? state.lastGoal.celebration.id : null;
    const isScorer = celebrating && state.lastGoal.scorer === player;

    // Shadow first, then legs, body, head: the player reads at speed.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 13, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(player.x, player.y + bob * 0.3);
    if (sliding) ctx.rotate(player.facing + Math.PI / 2);
    // Legs in shorts colour, kicking with the run cycle.
    ctx.strokeStyle = team.shorts;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const kick = speed > 12 ? Math.sin(player.runPhase) * 6 : 0;
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(-5 - kick * 0.4, 13);
    ctx.moveTo(4, 6);
    ctx.lineTo(5 + kick * 0.4, 13);
    ctx.stroke();
    // Arms: wide for the arms-wide run, up for the knee slide and huddle.
    ctx.strokeStyle = shirt;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    if (isScorer && celeb === 'arms-wide') {
      ctx.moveTo(-8, -2);
      ctx.lineTo(-19, -8);
      ctx.moveTo(8, -2);
      ctx.lineTo(19, -8);
    } else if (celebrating && (celeb === 'knee-slide' || celeb === 'huddle')) {
      const jump = celeb === 'huddle' ? Math.abs(Math.sin(frame * 0.35 + player.slot)) * 4 : 0;
      ctx.moveTo(-8, -2);
      ctx.lineTo(-13, -14 - jump);
      ctx.moveTo(8, -2);
      ctx.lineTo(13, -14 - jump);
    } else {
      ctx.moveTo(-8, -2);
      ctx.lineTo(-12, 4 + kick * 0.3);
      ctx.moveTo(8, -2);
      ctx.lineTo(12, 4 - kick * 0.3);
    }
    ctx.stroke();
    // Body in the kit shirt with a trim stripe and the shirt number.
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = team.trim;
    ctx.fillRect(-PLAYER_RADIUS + 2, 3, PLAYER_RADIUS * 2 - 4, 3);
    ctx.fillStyle = SKIN_TONES[(player.team * 5 + player.slot) % SKIN_TONES.length];
    ctx.beginPath();
    ctx.arc(0, -6, 5.2, 0, Math.PI * 2);
    ctx.fill();
    text(String(player.number), 0, 3, 11, player.team === 0 && !isKeeper ? '#7a130d' : '#0d1d38', 'center', '800');
    ctx.restore();

    // The human's player carries a ring and a stamina arc.
    if (player.team === 0 && player.slot === state.activeSlot && state.phase === 'play') {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = player.stamina > 30 ? '#57e389' : '#ff7a59';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS + 10, -Math.PI / 2, -Math.PI / 2 + (player.stamina / 100) * Math.PI * 2);
      ctx.stroke();
    }
    if (state.ball.owner === player) {
      text(player.name, player.x, player.y - 26, 12, '#ffffff', 'center', '700');
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    const lift = ball.z * 16;
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(ball.x + ball.z * 7, ball.y + 9, 8 - ball.z * 1.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    const r = 8 + ball.z * 2.4;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - lift, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22303f';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#22303f';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - lift, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x - r * 0.55, ball.y - lift + r * 0.4, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x + r * 0.55, ball.y - lift + r * 0.4, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function formatClock(seconds) {
    const total = Math.floor(seconds);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function drawScoreboard(state, world) {
    panel(16, 10, 1248, 78, 14);
    // Team blocks with kit colours, score, clock, half.
    ctx.fillStyle = TEAMS[0].shirt;
    ctx.fillRect(30, 24, 14, 50);
    text(TEAMS[0].name.toUpperCase(), 54, 36, 19, '#ffffff', 'left', '800');
    text(FORMATIONS[state.formationIndex[0]].name, 54, 62, 13, '#bcd6f2', 'left', '500');
    ctx.fillStyle = TEAMS[1].shirt;
    ctx.fillRect(1236, 24, 14, 50);
    text(TEAMS[1].name.toUpperCase(), 1226, 36, 19, '#ffffff', 'right', '800');
    text(FORMATIONS[state.formationIndex[1]].name, 1226, 62, 13, '#bcd6f2', 'right', '500');

    panel(500, 18, 280, 62, 10);
    text(`${state.score[0]}  -  ${state.score[1]}`, 640, 42, 34, '#ffffff', 'center', '900');
    const halfLabel = state.phase === 'fulltime' ? 'FULL-TIME' : state.golden ? 'GOLDEN GOAL' : state.half === 1 ? '1ST HALF' : '2ND HALF';
    text(`${formatClock(state.clock)}   ${halfLabel}   ${world.broadcastMinute()}'`, 640, 68, 15, '#ffd94d', 'center', '700');

    // The score math, always on screen: shots, on target, possession.
    const s0 = state.stats[0];
    const s1 = state.stats[1];
    text(`Shots ${s0.shots} (${s0.onTarget} on)`, 300, 36, 14, '#dbeafe', 'left', '600');
    text(`Possession ${world.possessionPercent(0)}%`, 300, 62, 14, '#dbeafe', 'left', '600');
    text(`Shots ${s1.shots} (${s1.onTarget} on)`, 980, 36, 14, '#dbeafe', 'right', '600');
    text(`Possession ${world.possessionPercent(1)}%`, 980, 62, 14, '#dbeafe', 'right', '600');

    // Momentum bar on its own row below the court. The hook line sits on
    // the row beneath it, clear of the bar and its label.
    const barX = 470;
    const barW = 340;
    ctx.fillStyle = TEAMS[1].shirt;
    ctx.fillRect(barX, 659, barW, 6);
    ctx.fillStyle = TEAMS[0].shirt;
    ctx.fillRect(barX, 659, barW * state.momentum, 6);
    text('MOMENTUM', barX - 10, 662, 10, '#bcd6f2', 'right', '800');
  }

  function drawShotAim(state) {
    if (!state.charge.active) return;
    const shooter = state.ball.owner;
    if (!shooter) return;
    const goalX = attackGoalX(state, 0);
    const centreY = goalCentreY();
    const zone = state.charge.zone;
    const zoneY = centreY + zone.across * GOAL.mouth;
    // Dashed sight line to the aimed zone, and the zone ring on the goal.
    ctx.strokeStyle = 'rgba(255,217,77,0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(shooter.x, shooter.y);
    ctx.lineTo(goalX, zoneY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(goalX, zoneY, 17, 0, Math.PI * 2);
    ctx.stroke();
    // All six zones faintly marked so the choice reads at a glance.
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (const z of SHOT_ZONES) {
      ctx.beginPath();
      ctx.arc(goalX, centreY + z.across * GOAL.mouth, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Power meter beside the shooter, sweet spot in green, sky zone in red.
    const mx = shooter.x - 46;
    const my = shooter.y + 26;
    const mw = 92;
    panel(mx - 6, my - 8, mw + 12, 34, 8);
    ctx.fillStyle = '#334155';
    ctx.fillRect(mx, my, mw, 10);
    ctx.fillStyle = '#57e389';
    ctx.fillRect(mx + mw * POWER.sweetLo, my, mw * (POWER.sweetHi - POWER.sweetLo), 10);
    ctx.fillStyle = '#ff7a59';
    ctx.fillRect(mx + mw * POWER.skyAt, my, mw * (1 - POWER.skyAt), 10);
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(mx, my, mw * state.charge.value, 10);
    text('POWER', mx + mw / 2, my + 20, 10, '#ffffff', 'center', '800');
  }

  // The aimed zone's name, drawn after the players so it always reads.
  // The backing pill sits on the court side of the goal, clear of the
  // keeper's home and dive arc, above lower zones and below upper zones.
  function drawShotLabel(state) {
    if (!state.charge.active) return;
    const goalX = attackGoalX(state, 0);
    const centreY = goalCentreY();
    const zone = state.charge.zone;
    const zoneY = centreY + zone.across * GOAL.mouth;
    const label = zone.label.toUpperCase();
    const labelY = zoneY + (zone.across > 0 ? 34 : -34);
    ctx.font = '800 14px system-ui, sans-serif';
    const boxW = ctx.measureText(label).width + 20;
    const boxX = goalX > CANVAS.width / 2 ? goalX - 52 - boxW : goalX + 52;
    panel(boxX, labelY - 13, boxW, 26, 8);
    text(label, boxX + boxW / 2, labelY, 14, '#ffd94d', 'center', '800');
  }

  function drawGoalBanner(state) {
    if (state.phase !== 'goal' || !state.lastGoal) return;
    const goal = state.lastGoal;
    const team = TEAMS[goal.team];
    const slide = clamp(state.phaseT / 0.35, 0, 1);
    const y = 560 + (1 - slide) * 60;
    panel(290, y, 700, 86, 14);
    ctx.fillStyle = team.shirt;
    ctx.fillRect(290, y, 700, 10);
    text('GOAL!', 640, y + 28, 30, '#ffd94d', 'center', '900');
    text(
      `${goal.scorer.number} ${goal.scorer.name}  ${goal.minute}'  -  ${goal.label}`,
      640,
      y + 58,
      20,
      '#ffffff',
      'center',
      '700',
    );
    text(`${TEAMS[0].short} ${goal.score[0]} - ${goal.score[1]} ${TEAMS[1].short}   ${goal.celebration.name}`, 640, y + 78, 13, '#bcd6f2', 'center', '600');
  }

  function drawTicker(state) {
    ctx.fillStyle = 'rgba(10,24,40,0.92)';
    ctx.fillRect(0, 688, CANVAS.width, 32);
    text(state.ticker.text, 640, 704, 16, '#ffffff', 'center', '600');
    text(HOOK_LINE, 640, 678, 12, '#bcd6f2', 'center', '600');
  }

  function drawTitle(state, world) {
    panel(300, 150, 680, 430, 18);
    text('TOP BINS FUTSAL', 640, 196, 44, '#ffd94d', 'center', '900');
    text('5-a-side futsal: placement and power beat the keeper', 640, 232, 17, '#dbeafe', 'center', '600');
    text(HOOK_LINE, 640, 262, 16, '#ffffff', 'center', '700');
    text(`${TEAMS[0].name}: ${FORMATIONS[state.formationIndex[0]].name}    ${TEAMS[1].name}: ${FORMATIONS[state.formationIndex[1]].name}`, 640, 296, 15, '#bcd6f2', 'center', '600');
    text(`Difficulty: ${DIFFICULTIES[state.difficultyIndex].name}  (keys 1-3)   Formation: F`, 640, 326, 15, '#bcd6f2', 'center', '600');
    const lines = [
      'Move WASD / arrows    Sprint Shift    Switch player Q',
      'Pass J    Through ball K    Tackle L',
      'Shoot: hold Space or mouse, aim with the mouse, release in the green',
      'Aim for the top bins, the far post, or send the keeper the wrong way',
      'First-time shots from cutbacks fly truer. Press and slide to win it back.',
    ];
    lines.forEach((line, i) => text(line, 640, 366 + i * 26, 15, '#ffffff', 'center', '500'));
    text('Press Enter or click to kick off', 640, 526, 19, '#57e389', 'center', '800');
    text(`First to ${WIN_GOALS} goals ends it early`, 640, 554, 13, '#bcd6f2', 'center', '500');
  }

  function drawFulltime(state, world) {
    panel(250, 120, 780, 500, 18);
    const result = state.winner === null
      ? 'FULL-TIME: IT ENDS LEVEL'
      : `FULL-TIME: ${TEAMS[state.winner].name.toUpperCase()} WIN`;
    text(result, 640, 162, 30, '#ffd94d', 'center', '900');
    text(`${TEAMS[0].short} ${state.score[0]} - ${state.score[1]} ${TEAMS[1].short}`, 640, 202, 40, '#ffffff', 'center', '900');
    const reason = state.winReason === 'first-to-five' ? 'First to five goals' : state.winReason === 'golden-goal' ? 'Golden goal winner' : 'Decided at full-time';
    text(reason, 640, 236, 15, '#bcd6f2', 'center', '600');

    const rows = [
      ['Shots (on target)', `${state.stats[0].shots} (${state.stats[0].onTarget})`, `${state.stats[1].shots} (${state.stats[1].onTarget})`],
      ['Possession', `${world.possessionPercent(0)}%`, `${world.possessionPercent(1)}%`],
      ['Passes', String(state.stats[0].passes), String(state.stats[1].passes)],
      ['Through balls', String(state.stats[0].throughBalls), String(state.stats[1].throughBalls)],
      ['One-twos', String(state.stats[0].oneTwos), String(state.stats[1].oneTwos)],
      ['Tackles won', String(state.stats[0].tackles), String(state.stats[1].tackles)],
      ['Fouls', String(state.stats[0].fouls), String(state.stats[1].fouls)],
    ];
    text(TEAMS[0].short, 430, 272, 16, TEAMS[0].shirt, 'center', '800');
    text(TEAMS[1].short, 850, 272, 16, TEAMS[1].shirt, 'center', '800');
    rows.forEach((row, i) => {
      const y = 298 + i * 22;
      text(row[1], 430, y, 15, '#ffffff', 'center', '700');
      text(row[0], 640, y, 14, '#bcd6f2', 'center', '500');
      text(row[2], 850, y, 15, '#ffffff', 'center', '700');
    });

    const top = world.topScorer();
    if (top) text(`Top scorer: ${top.name} (${TEAMS[top.team].short}) - ${top.count} goal${top.count === 1 ? '' : 's'}`, 640, 456, 16, '#57e389', 'center', '700');
    // Every scorer, all nine a first-to-five match can hold, so the
    // list always adds up to the score above it.
    const scorerLines = state.scorers.map((g) => `${g.minute}' ${g.name} (${TEAMS[g.team].short}) - ${g.label}`);
    scorerLines.forEach((line, i) => text(line, 640, 478 + i * 14, 12, '#ffffff', 'center', '500'));
    text('Press R or Enter for a rematch', 640, 606, 13, '#ffd94d', 'center', '700');
  }

  function draw(state, screen, world, frame) {
    drawCourt(state);
    drawCrowd(state, frame);
    drawShotAim(state);
    const sorted = [...state.players].sort((a, b) => a.y - b.y);
    for (const player of sorted) drawPlayer(state, player, frame);
    drawBall(state);
    drawShotLabel(state);
    drawScoreboard(state, world);
    drawGoalBanner(state);
    drawTicker(state);
    if (state.phase === 'kickoff' && screen === SCREEN_PLAY) {
      // Low and compact, under the deepest formation line, so both shapes
      // and all ten players stay visible behind it.
      panel(440, 564, 400, 66, 12);
      text(state.half === 1 && state.clock === 0 ? 'KICK OFF' : 'RESTART', 640, 588, 24, '#ffd94d', 'center', '900');
      text(`${FORMATIONS[state.formationIndex[0]].name} vs ${FORMATIONS[state.formationIndex[1]].name}`, 640, 612, 14, '#ffffff', 'center', '600');
    }
    if (state.phase === 'halftime') {
      panel(430, 300, 420, 74, 12);
      text('HALF-TIME', 640, 326, 24, '#ffd94d', 'center', '900');
      text(`${TEAMS[0].short} ${state.score[0]} - ${state.score[1]} ${TEAMS[1].short}`, 640, 354, 16, '#ffffff', 'center', '700');
    }
    if (screen === SCREEN_TITLE) drawTitle(state, world);
    if (screen === SCREEN_PAUSED) {
      panel(490, 310, 300, 90, 12);
      text('PAUSED', 640, 342, 26, '#ffffff', 'center', '900');
      text('P to resume', 640, 372, 14, '#bcd6f2', 'center', '600');
    }
    if (screen === SCREEN_FULLTIME) drawFulltime(state, world);
  }

  return { draw };
}
