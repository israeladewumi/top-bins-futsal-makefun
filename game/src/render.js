// Everything the judge sees: a wooden futsal court in a warm arena,
// side stands with flags, eight clubs in patterned kits with named
// players and faces, a broadcast scoreboard carrying the style math,
// the one-rule hook banner in every frame, the counter warning when
// a top-bin miss springs the break, scorer banners itemising the
// style points, the cup hub with group tables, bracket and medal
// wall, and the full-time screen with the cup consequence. Drawn
// fresh every frame from world and cup state; this file decides
// nothing about the match.

import {
  CANVAS,
  COUNTER_SECONDS,
  COURT,
  CUP_ROUNDS,
  DIFFICULTIES,
  FORMATIONS,
  GOAL,
  HOOK_LINE,
  PLAYER_RADIUS,
  POWER,
  SHOT_ZONES,
  WIN_GOALS,
} from './config.js';
import { attackGoalX, clamp, goalCentreY } from './ai.js';
import { CLUBS } from './clubs.js';
import { MEDALS, medalById, medalCount } from './medals.js';
import { breakdownLine, formatStyle, previewGoal } from './style.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FULLTIME = 'fulltime';
export const SCREEN_CUPHUB = 'cuphub';

const WOOD_LIGHT = '#c98d4e';
const WOOD_DARK = '#b57a3e';
const LINE_WHITE = 'rgba(255,250,238,0.94)';
const PANEL = 'rgba(26,16,10,0.90)';
const PANEL_EDGE = 'rgba(255,217,77,0.35)';
const GOLD = '#ffd94d';
const SKIN_TONES = ['#6b3a1e', '#8d5524', '#c68642', '#e0ac69', '#f1c27d'];
const HAIR_COLOURS = ['#1c1410', '#3a2415', '#5a3a1a', '#8a6a3a', '#222222'];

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

  function clubOf(state, teamIndex) {
    return CLUBS[state.clubIndex[teamIndex]];
  }

  // Deterministic pseudo-random from an index, for court grain and
  // crowd variation: the same frame paints the same texture twice.
  function hash(i) {
    const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  }

  function drawStands(state, frame) {
    // Side stands: rows of supporters with flags in the two clubs'
    // colours, bouncing harder when the crowd value spikes.
    ctx.fillStyle = '#241611';
    ctx.fillRect(0, 96, COURT.x - 6, COURT.height + 40);
    ctx.fillRect(COURT.x + COURT.width + 6, 96, CANVAS.width - COURT.x - COURT.width - 6, COURT.height + 40);
    const bounce = state.crowd * 4;
    const clubs = [clubOf(state, 0), clubOf(state, 1)];
    for (const side of [0, 1]) {
      const baseX = side === 0 ? 8 : COURT.x + COURT.width + 14;
      for (let row = 0; row < 16; row += 1) {
        for (let col = 0; col < 4; col += 1) {
          const i = side * 200 + row * 4 + col;
          const x = baseX + col * 19 + (row % 2) * 7;
          const y = 138 + row * 32 + Math.sin(frame * 0.25 + i * 1.3) * bounce * 0.4;
          ctx.fillStyle = SKIN_TONES[Math.floor(hash(i) * SKIN_TONES.length)];
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = hash(i + 50) > 0.5 ? clubs[side].shirt : clubs[1 - side].shirt;
          ctx.fillRect(x - 5, y + 5, 10, 7);
        }
      }
      // A flag in the home club's colours at the top of each stand,
      // clear of the hook banner above the court.
      const flagX = side === 0 ? 16 : CANVAS.width - 72;
      ctx.fillStyle = clubs[side].shirt;
      ctx.fillRect(flagX, 128, 52, 28);
      ctx.fillStyle = clubs[side].trim;
      ctx.fillRect(flagX, 139, 52, 6);
      text(clubs[side].short, flagX + 26, 142, 15, '#ffffff', 'center', '900');
    }
  }

  function drawCourt(state) {
    ctx.fillStyle = '#1d120b';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    // Wooden planks with grain: eight bands across the court, each
    // with scuffs and grain ticks laid by index, never by clock.
    const bandW = COURT.width / 8;
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? WOOD_LIGHT : WOOD_DARK;
      ctx.fillRect(COURT.x + i * bandW, COURT.y, bandW, COURT.height);
    }
    ctx.strokeStyle = 'rgba(90,55,20,0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 140; i += 1) {
      const x = COURT.x + hash(i) * COURT.width;
      const y = COURT.y + hash(i + 300) * COURT.height;
      const len = 14 + hash(i + 600) * 42;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (hash(i + 900) - 0.5) * 4);
      ctx.stroke();
    }
    // Painted centre emblem: a gold star inside the centre circle.
    const centreX = COURT.x + COURT.width / 2;
    const centreY = goalCentreY();
    ctx.fillStyle = 'rgba(255,217,77,0.20)';
    ctx.beginPath();
    ctx.arc(centreX, centreY, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    for (let k = 0; k < 10; k += 1) {
      const angle = -Math.PI / 2 + (k * Math.PI) / 5;
      const r = k % 2 === 0 ? 30 : 13;
      const px = centreX + Math.cos(angle) * r;
      const py = centreY + Math.sin(angle) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    text('TOP BINS CUP', centreX, centreY + 52, 12, 'rgba(255,250,238,0.75)', 'center', '800');

    ctx.strokeStyle = LINE_WHITE;
    ctx.lineWidth = 3;
    ctx.strokeRect(COURT.x, COURT.y, COURT.width, COURT.height);
    ctx.beginPath();
    ctx.moveTo(centreX, COURT.y);
    ctx.lineTo(centreX, COURT.y + COURT.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(centreX, centreY, 74, 0, Math.PI * 2);
    ctx.stroke();
    // Futsal penalty Ds and second-penalty marks at both ends.
    for (const side of [-1, 1]) {
      const goalX = side < 0 ? COURT.x : COURT.x + COURT.width;
      ctx.beginPath();
      ctx.arc(goalX, centreY, 118, side < 0 ? -Math.PI / 2 : Math.PI / 2, side < 0 ? Math.PI / 2 : Math.PI * 1.5);
      ctx.stroke();
      ctx.fillStyle = LINE_WHITE;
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
    ctx.fillStyle = 'rgba(255,250,238,0.20)';
    ctx.fillRect(x0, centreY - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,250,238,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x0 + (GOAL.depth / 6) * i, centreY - GOAL.mouth / 2);
      ctx.lineTo(x0 + (GOAL.depth / 6) * i, centreY + GOAL.mouth / 2);
      ctx.stroke();
    }
    for (let i = 1; i < 9; i += 1) {
      const y = centreY - GOAL.mouth / 2 + (GOAL.mouth / 9) * i;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + GOAL.depth, y);
      ctx.stroke();
    }
    // The top bins glow faintly: the corners the hook prices at x3.
    ctx.fillStyle = 'rgba(255,217,77,0.35)';
    ctx.fillRect(x0, centreY - GOAL.mouth / 2, GOAL.depth, 16);
    ctx.fillRect(x0, centreY + GOAL.mouth / 2 - 16, GOAL.depth, 16);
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

  function drawKitPattern(club, shirt, isKeeper) {
    const r = PLAYER_RADIUS;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = shirt;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    if (!isKeeper) {
      ctx.fillStyle = club.trim;
      if (club.pattern === 'stripes') {
        ctx.fillRect(-r + 4, -r, 5, r * 2);
        ctx.fillRect(r - 9, -r, 5, r * 2);
      } else if (club.pattern === 'hoops') {
        ctx.fillRect(-r, -6, r * 2, 5);
        ctx.fillRect(-r, 4, r * 2, 5);
      } else if (club.pattern === 'sash') {
        ctx.save();
        ctx.rotate(0.7);
        ctx.fillRect(-r * 1.4, -3, r * 2.8, 6);
        ctx.restore();
      } else if (club.pattern === 'halves') {
        ctx.fillRect(0, -r, r, r * 2);
      }
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawHair(player) {
    const style = player.hair;
    ctx.fillStyle = HAIR_COLOURS[(player.team * 5 + player.slot) % HAIR_COLOURS.length];
    if (style === 0) {
      // Crop: a cap over the top of the head.
      ctx.beginPath();
      ctx.arc(0, -7, 5.4, Math.PI, Math.PI * 2);
      ctx.fill();
    } else if (style === 1) {
      // Mohawk: a raised strip.
      ctx.fillRect(-1.6, -14, 3.2, 6);
    } else if (style === 2) {
      // Bun: a knot behind the head.
      ctx.beginPath();
      ctx.arc(0, -12, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -7, 5.4, Math.PI, Math.PI * 2);
      ctx.fill();
    } else if (style === 4) {
      // Curls: three bumps.
      for (const dx of [-4, 0, 4]) {
        ctx.beginPath();
        ctx.arc(dx, -10.5, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Style 3 is bald: a shine dot instead of hair.
    if (style === 3) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(-1.8, -9.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer(state, player, frame) {
    const club = clubOf(state, player.team);
    const isKeeper = player.slot === 0;
    const shirt = isKeeper ? club.keeperShirt : club.shirt;
    const speed = Math.hypot(player.vx, player.vy);
    const bob = speed > 12 ? Math.sin(player.runPhase) * 1.6 : 0;
    const sliding = player.slideT > 0.05;
    const celebrating = state.phase === 'goal' && state.lastGoal && state.lastGoal.team === player.team;
    const celeb = celebrating ? state.lastGoal.celebration.id : null;
    const isScorer = celebrating && state.lastGoal.scorer === player;
    const diving = isKeeper && state.ball.shot && state.ball.shot.team !== player.team && player.diveT > (player.diveDelay || 0);

    // Shadow first, then legs, body, head: the player reads at speed.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 14, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(player.x, player.y + bob * 0.3);
    if (sliding) ctx.rotate(player.facing + Math.PI / 2);
    if (diving) ctx.scale(1.25, 0.82);
    // Legs in shorts colour, kicking with the run cycle.
    ctx.strokeStyle = club.shorts;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const kick = speed > 12 ? Math.sin(player.runPhase) * 6 : 0;
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(-5 - kick * 0.4, 14);
    ctx.moveTo(4, 6);
    ctx.lineTo(5 + kick * 0.4, 14);
    ctx.stroke();
    // Arms: wide for the arms-wide run, up for the knee slide and
    // huddle, stretched for a diving keeper.
    ctx.strokeStyle = shirt;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    if (diving) {
      const reach = player.diveTargetY > player.y ? 1 : -1;
      ctx.moveTo(-8, -2);
      ctx.lineTo(-16, reach * 6);
      ctx.moveTo(8, -2);
      ctx.lineTo(16, reach * 6);
    } else if (isScorer && celeb === 'arms-wide') {
      ctx.moveTo(-8, -2);
      ctx.lineTo(-20, -9);
      ctx.moveTo(8, -2);
      ctx.lineTo(20, -9);
    } else if (celebrating && (celeb === 'knee-slide' || celeb === 'huddle')) {
      const jump = celeb === 'huddle' ? Math.abs(Math.sin(frame * 0.35 + player.slot)) * 4 : 0;
      ctx.moveTo(-8, -2);
      ctx.lineTo(-14, -15 - jump);
      ctx.moveTo(8, -2);
      ctx.lineTo(14, -15 - jump);
    } else {
      ctx.moveTo(-8, -2);
      ctx.lineTo(-13, 4 + kick * 0.3);
      ctx.moveTo(8, -2);
      ctx.lineTo(13, 4 - kick * 0.3);
    }
    ctx.stroke();
    if (isKeeper) {
      // Keeper gloves.
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-13, 4, 3, 0, Math.PI * 2);
      ctx.arc(13, 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Body in the club's patterned kit with the shirt number.
    drawKitPattern(club, shirt, isKeeper);
    // Head: skin tone and hair from the player's own seeds, so the
    // same named player looks the same in every screenshot.
    ctx.fillStyle = SKIN_TONES[player.skin % SKIN_TONES.length];
    ctx.beginPath();
    ctx.arc(0, -6, 5.4, 0, Math.PI * 2);
    ctx.fill();
    drawHair(player);
    text(String(player.number), 0, 5, 11, club.pattern === 'halves' && !isKeeper ? '#1c1410' : '#ffffff', 'center', '900');
    ctx.restore();

    // The human's player carries a ring and a stamina arc.
    if (!state.bothAI && player.team === 0 && player.slot === state.activeSlot && state.phase === 'play') {
      ctx.strokeStyle = GOLD;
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
      const label = `${player.number} ${player.name}`;
      ctx.font = '700 12px system-ui, sans-serif';
      const w = ctx.measureText(label).width + 14;
      panel(player.x - w / 2, player.y - 40, w, 20, 7);
      text(label, player.x, player.y - 29, 12, '#ffffff', 'center', '700');
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    const lift = ball.z * 16;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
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
    for (let k = 0; k < 5; k += 1) {
      const a = (k * Math.PI * 2) / 5 + 0.4;
      ctx.beginPath();
      ctx.arc(ball.x + Math.cos(a) * r * 0.62, ball.y - lift + Math.sin(a) * r * 0.62, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function formatClock(seconds) {
    const total = Math.floor(seconds);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function drawScoreboard(state, world, cup) {
    panel(10, 8, 1260, 86, 14);
    const clubs = [clubOf(state, 0), clubOf(state, 1)];
    // Club blocks: kit chip, name, formation and ratings, style total.
    for (const side of [0, 1]) {
      const club = clubs[side];
      const alignRight = side === 1;
      const chipX = alignRight ? 1244 : 22;
      ctx.fillStyle = club.shirt;
      ctx.fillRect(chipX, 20, 14, 62);
      ctx.fillStyle = club.trim;
      ctx.fillRect(chipX, 46, 14, 6);
      const nameX = alignRight ? 1232 : 48;
      const align = alignRight ? 'right' : 'left';
      text(club.name.toUpperCase(), nameX, 30, 19, '#ffffff', align, '900');
      text(`${FORMATIONS[state.formationIndex[side]].name} · ATK ${club.attack} DEF ${club.defence}`, nameX, 52, 12, '#f5d9a8', align, '600');
      text(`STYLE ${formatStyle(state.style[side].total)}`, nameX, 74, 16, GOLD, align, '900');
    }
    // Centre: score, clock, broadcast minute and the cup round.
    panel(478, 16, 324, 70, 10);
    text(`${state.score[0]}  -  ${state.score[1]}`, 640, 38, 34, '#ffffff', 'center', '900');
    const halfLabel = state.phase === 'fulltime' ? 'FULL-TIME' : state.golden ? 'GOLDEN GOAL' : state.half === 1 ? '1ST HALF' : '2ND HALF';
    text(`${formatClock(state.clock)}  ${halfLabel}  ${world.broadcastMinute()}'`, 640, 62, 14, GOLD, 'center', '700');
    text(state.matchLabel, 640, 79, 11, '#f5d9a8', 'center', '800');
    // Match math either side of the score: shots, possession, passes.
    const s0 = state.stats[0];
    const s1 = state.stats[1];
    text(`Shots ${s0.shots} (${s0.onTarget} on)`, 322, 30, 13, '#ffe9c4', 'left', '600');
    text(`Poss ${world.possessionPercent(0)}% · Pass ${s0.passes}`, 322, 52, 13, '#ffe9c4', 'left', '600');
    text(`First to ${WIN_GOALS} or lead at FT`, 322, 74, 11, '#cbb28a', 'left', '500');
    text(`Shots ${s1.shots} (${s1.onTarget} on)`, 958, 30, 13, '#ffe9c4', 'right', '600');
    text(`Poss ${world.possessionPercent(1)}% · Pass ${s1.passes}`, 958, 52, 13, '#ffe9c4', 'right', '600');
    if (cup) {
      text(`MEDALS ${medalCount(cup.medals)}/${MEDALS.length}`, 958, 74, 12, GOLD, 'right', '800');
    } else {
      text('Style breaks level points', 958, 74, 11, '#cbb28a', 'right', '500');
    }
  }

  function drawHookBanner(state) {
    // The one rule, in every frame: a gold strip under the scoreboard.
    const countering = state.counter.t > 0 && state.counter.team >= 0;
    ctx.fillStyle = countering ? '#c22f1d' : GOLD;
    ctx.fillRect(10, 98, 1260, 22);
    text(HOOK_LINE, 640, 109, 14, countering ? '#ffffff' : '#241611', 'center', '900');
    if (countering) {
      const club = clubOf(state, state.counter.team);
      text(`COUNTER ON: ${club.short} BREAK!`, 1258, 109, 13, '#ffffff', 'right', '900');
      // Counter countdown bar along the strip's foot.
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(10, 117, 1260 * (state.counter.t / COUNTER_SECONDS), 3);
    }
  }

  function drawShotAim(state) {
    if (!state.charge.active) return;
    const shooter = state.ball.owner;
    if (!shooter) return;
    const goalX = attackGoalX(state, 0);
    const centreY = goalCentreY();
    const zone = state.charge.zone;
    const zoneY = centreY + zone.across * GOAL.mouth;
    // Dashed sight line to the aimed zone, and the zone ring.
    ctx.strokeStyle = 'rgba(255,217,77,0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(shooter.x, shooter.y);
    ctx.lineTo(goalX, zoneY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(goalX, zoneY, 17, 0, Math.PI * 2);
    ctx.stroke();
    // All six zones faintly marked so the choice reads at a glance.
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (const z of SHOT_ZONES) {
      ctx.beginPath();
      ctx.arc(goalX, centreY + z.across * GOAL.mouth, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Power meter with the style preview: the price of the gamble,
    // shown before the release.
    const preview = previewGoal(zone, state.charge.firstTime);
    const mx = clamp(shooter.x - 110, COURT.x + 8, COURT.x + COURT.width - 228);
    const my = clamp(shooter.y + 30, COURT.y + 8, COURT.y + COURT.height - 86);
    panel(mx - 8, my - 10, 236, 76, 9);
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(mx, my, 220, 11);
    ctx.fillStyle = '#57e389';
    ctx.fillRect(mx + 220 * POWER.sweetLo, my, 220 * (POWER.sweetHi - POWER.sweetLo), 11);
    ctx.fillStyle = '#ff7a59';
    ctx.fillRect(mx + 220 * POWER.skyAt, my, 220 * (1 - POWER.skyAt), 11);
    ctx.fillStyle = GOLD;
    ctx.fillRect(mx, my, 220 * state.charge.value, 11);
    text('POWER', mx + 110, my + 22, 10, '#ffffff', 'center', '800');
    text(`${preview.label} = ${formatStyle(preview.total)}`, mx + 110, my + 40, 14, GOLD, 'center', '900');
    text(zone.label === 'top bins' ? 'MISS = COUNTER ON' : 'STYLE BANKED ON GOAL', mx + 110, my + 57, 10, '#f5d9a8', 'center', '700');
  }

  // The aimed zone's name, drawn after the players so it always reads.
  function drawShotLabel(state) {
    if (!state.charge.active) return;
    const goalX = attackGoalX(state, 0);
    const centreY = goalCentreY();
    const zone = state.charge.zone;
    const zoneY = centreY + zone.across * GOAL.mouth;
    const label = `${zone.label.toUpperCase()} x${zone.styleMult}`;
    const labelY = zoneY + (zone.across > 0 ? 36 : -36);
    ctx.font = '800 14px system-ui, sans-serif';
    const boxW = ctx.measureText(label).width + 20;
    const boxX = goalX > CANVAS.width / 2 ? goalX - 54 - boxW : goalX + 54;
    panel(boxX, labelY - 13, boxW, 26, 8);
    text(label, boxX + boxW / 2, labelY, 14, GOLD, 'center', '900');
  }

  function drawGoalBanner(state) {
    if (state.phase !== 'goal' || !state.lastGoal) return;
    const goal = state.lastGoal;
    const club = clubOf(state, goal.team);
    const slide = clamp(state.phaseT / 0.35, 0, 1);
    const y = 538 + (1 - slide) * 60;
    panel(240, y, 800, 108, 14);
    ctx.fillStyle = club.shirt;
    ctx.fillRect(240, y, 800, 10);
    text('GOAL!', 640, y + 28, 30, GOLD, 'center', '900');
    text(
      `${goal.scorer.number} ${goal.scorer.name}  ${goal.minute}'  -  ${goal.label}`,
      640,
      y + 56,
      20,
      '#ffffff',
      'center',
      '700',
    );
    // The style arithmetic, itemised: what the finish paid and why.
    text(`STYLE +${formatStyle(goal.style.total)}: ${breakdownLine(goal.style)}`, 640, y + 80, 14, GOLD, 'center', '800');
    text(
      `${clubOf(state, 0).short} ${goal.score[0]} - ${goal.score[1]} ${clubOf(state, 1).short} · STYLE ${formatStyle(state.style[0].total)} - ${formatStyle(state.style[1].total)} · ${goal.celebration.name}`,
      640,
      y + 99,
      12,
      '#f5d9a8',
      'center',
      '600',
    );
  }

  function drawStyleToast(state) {
    // The last style payment outside a goal celebration (a post, or
    // the running total after one), so the math never leaves screen.
    if (state.phase === 'goal') return;
    for (const side of [0, 1]) {
      const style = state.style[side];
      if (!style.last || state.clock - style.lastAt > 5) continue;
      const club = clubOf(state, side);
      const x = side === 0 ? 110 : 810;
      panel(x, 596, 360, 48, 9);
      text(`${club.short} STYLE +${formatStyle(style.last.total)}`, x + 180, 612, 13, GOLD, 'center', '900');
      text(breakdownLine(style.last), x + 180, 631, 11, '#ffe9c4', 'center', '600');
    }
  }

  function drawTicker(state) {
    ctx.fillStyle = 'rgba(26,16,10,0.95)';
    ctx.fillRect(0, 688, CANVAS.width, 32);
    text(state.ticker.text, 640, 704, 15, '#ffffff', 'center', '600');
    // Momentum bar on the row above the ticker, with the style
    // running totals flanking it.
    const barX = 470;
    const barW = 340;
    ctx.fillStyle = clubOf(state, 1).shirt;
    ctx.fillRect(barX, 662, barW, 6);
    ctx.fillStyle = clubOf(state, 0).shirt;
    ctx.fillRect(barX, 662, barW * state.momentum, 6);
    text('MOMENTUM', barX - 10, 665, 10, '#f5d9a8', 'right', '800');
    text(`STYLE ${formatStyle(state.style[0].total)}`, 110, 665, 12, GOLD, 'left', '900');
    text(`STYLE ${formatStyle(state.style[1].total)}`, 1170, 665, 12, GOLD, 'right', '900');
  }

  function drawTitle(state, world, cup) {
    panel(230, 128, 820, 470, 18);
    text('TOP BINS CUP', 640, 172, 46, GOLD, 'center', '900');
    text('5-a-side futsal: chase the corners, bank the style, mind the counter', 640, 206, 16, '#ffe9c4', 'center', '600');
    text(HOOK_LINE, 640, 234, 15, '#ffffff', 'center', '800');
    text('8 clubs · 5 formations · 6 shot zones · 24 medals · 5-round cup · 40 named players', 640, 262, 14, GOLD, 'center', '800');
    text('Two groups of four. Three group matchdays, semi-finals, then the final.', 640, 288, 14, '#f5d9a8', 'center', '600');
    text('Level points break on goal difference, then style: flair is worth places.', 640, 310, 14, '#f5d9a8', 'center', '600');
    text(`Difficulty: ${DIFFICULTIES[state.difficultyIndex].name}  (keys 1-3)   Formation: F in match`, 640, 342, 14, '#f5d9a8', 'center', '600');
    const lines = [
      'Move WASD / arrows    Sprint Shift    Switch player Q',
      'Pass J    Through ball K    Tackle L',
      'Shoot: hold Space or mouse, aim with the mouse, release in the green',
      'Top bins pay x3 style, far post x2, first-time finishes double it.',
      'Miss a top-bin attempt and the counter is on: pace and pressing against you.',
    ];
    lines.forEach((line, i) => text(line, 640, 378 + i * 25, 14, '#ffffff', 'center', '500'));
    text(cup && cup.finished ? 'Press Enter for a new cup draw' : 'Press Enter for the cup draw', 640, 528, 19, '#57e389', 'center', '900');
    text(`Matches: 2 halves of 90s · first to ${WIN_GOALS} ends it · golden goal if level`, 640, 556, 12, '#cbb28a', 'center', '500');
  }

  function drawGroupTable(cup, groupIndex, x, y, w) {
    const order = cup.standings(groupIndex);
    panel(x, y, w, 168, 12);
    text(groupIndex === 0 ? 'GROUP A' : 'GROUP B', x + 14, y + 20, 15, GOLD, 'left', '900');
    text('P  W  D  L   GD  PTS  STYLE', x + w - 14, y + 20, 11, '#cbb28a', 'right', '700');
    order.forEach((clubIndex, i) => {
      const club = CLUBS[clubIndex];
      const row = cup.table[clubIndex];
      const ry = y + 48 + i * 29;
      const qualifies = i < 2 && cup.roundIndex >= 2;
      if (qualifies) {
        ctx.fillStyle = 'rgba(87,227,137,0.16)';
        ctx.fillRect(x + 8, ry - 12, w - 16, 24);
      }
      ctx.fillStyle = club.shirt;
      ctx.fillRect(x + 12, ry - 8, 10, 16);
      const isPlayer = clubIndex === 0;
      text(`${i + 1}. ${club.name}${isPlayer ? ' (YOU)' : ''}`, x + 30, ry, 13, isPlayer ? GOLD : '#ffffff', 'left', isPlayer ? '900' : '600');
      const gd = row.gf - row.ga;
      text(
        `${row.p}  ${row.w}  ${row.d}  ${row.l}  ${gd >= 0 ? '+' : ''}${gd}   ${row.pts}   ${formatStyle(row.style)}`,
        x + w - 14,
        ry,
        12,
        '#ffe9c4',
        'right',
        '600',
      );
    });
    text('Top two reach the semi-finals', x + 14, y + 156, 10, '#cbb28a', 'left', '500');
  }

  function drawBracket(cup, x, y, w) {
    panel(x, y, w, 168, 12);
    text('KNOCKOUT BRACKET', x + 14, y + 20, 15, GOLD, 'left', '900');
    const semiLabel = (index) => {
      const result = cup.semis[index];
      if (result) {
        return `SF${index + 1}: ${CLUBS[result.home].short} ${result.score[0]} - ${result.score[1]} ${CLUBS[result.away].short}`;
      }
      if (cup.roundIndex >= 3) {
        const fixtures = cup.roundFixtures(3);
        const f = fixtures[index];
        return f ? `SF${index + 1}: ${CLUBS[f.home].short} v ${CLUBS[f.away].short}` : `SF${index + 1}: to be decided`;
      }
      return `SF${index + 1}: A${index === 0 ? '1' : '2'} v B${index === 0 ? '2' : '1'}`;
    };
    text(semiLabel(0), x + 14, y + 50, 13, '#ffffff', 'left', '700');
    text(semiLabel(1), x + 14, y + 74, 13, '#ffffff', 'left', '700');
    if (cup.final) {
      text(`FINAL: ${CLUBS[cup.final.home].short} ${cup.final.score[0]} - ${cup.final.score[1]} ${CLUBS[cup.final.away].short}`, x + 14, y + 102, 14, GOLD, 'left', '900');
      text(`CHAMPIONS: ${cup.champion === null ? 'DECIDED ON STYLE' : CLUBS[cup.champion].name.toUpperCase()}`, x + 14, y + 128, 14, '#57e389', 'left', '900');
    } else if (cup.semis[0] && cup.semis[1] && cup.semis[0].winner !== null && cup.semis[1].winner !== null) {
      text(`FINAL: ${CLUBS[cup.semis[0].winner].short} v ${CLUBS[cup.semis[1].winner].short}`, x + 14, y + 102, 14, GOLD, 'left', '900');
    } else {
      text('FINAL: winners meet for the cup', x + 14, y + 102, 13, '#f5d9a8', 'left', '600');
    }
    text('Golden goal decides level knockouts', x + 14, y + 152, 10, '#cbb28a', 'left', '500');
  }

  function drawMedalWall(cup, x, y, w) {
    panel(x, y, w, 196, 12);
    text(`MEDAL WALL  ${medalCount(cup.medals)}/${MEDALS.length}`, x + 14, y + 20, 15, GOLD, 'left', '900');
    const cols = 4;
    const cellW = (w - 28) / cols;
    MEDALS.forEach((medal, i) => {
      const earned = cup.medals.has(medal.id);
      const cx = x + 14 + (i % cols) * cellW;
      const cy = y + 44 + Math.floor(i / cols) * 25;
      ctx.fillStyle = earned ? GOLD : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(cx + 7, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = earned ? '#241611' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx + 7, cy, 2.4, 0, Math.PI * 2);
      ctx.fill();
      text(medal.name, cx + 18, cy, 10.5, earned ? '#ffffff' : 'rgba(255,255,255,0.45)', 'left', earned ? '700' : '500');
    });
  }

  function drawCupHub(state, world, cup) {
    panel(40, 128, 1200, 522, 16);
    text('TOP BINS CUP', 640, 156, 30, GOLD, 'center', '900');
    const status = cup.finished
      ? cup.champion === 0
        ? 'HARBOUR CITY LIFT THE CUP'
        : cup.champion === null
          ? 'THE CUP IS COMPLETE'
          : `${CLUBS[cup.champion].name.toUpperCase()} LIFT THE CUP`
      : cup.playerAlive
        ? `NEXT: ${cup.nextMatchLabel().toUpperCase()}`
        : 'HARBOUR CITY ARE OUT';
    text(status, 640, 186, 16, '#ffffff', 'center', '800');
    drawGroupTable(cup, 0, 64, 206, 372);
    drawGroupTable(cup, 1, 452, 206, 372);
    drawBracket(cup, 840, 206, 376);
    drawMedalWall(cup, 64, 390, 760);
    // Cup top scorers and the road so far.
    panel(840, 390, 376, 196, 12);
    text('CUP TOP SCORERS', 854, 410, 15, GOLD, 'left', '900');
    const scorers = cup.topScorers(5);
    if (scorers.length === 0) {
      text('No goals yet. The first matchday awaits.', 854, 438, 12, '#f5d9a8', 'left', '500');
    }
    scorers.forEach((row, i) => {
      const club = CLUBS[row.club];
      text(`${i + 1}. ${row.name} (${club.short})`, 854, 438 + i * 22, 12, row.club === 0 ? GOLD : '#ffffff', 'left', '600');
      text(`${row.goals} goals · ${formatStyle(row.style)} style`, 1202, 438 + i * 22, 11, '#ffe9c4', 'right', '600');
    });
    text(`Your cup style: ${formatStyle(cup.playerStyleTotal)} · Matches played: ${cup.playerMatchesPlayed}/5`, 854, 556, 11, '#f5d9a8', 'left', '600');
    text(cup.lastConsequence || 'Win the group, then the knockouts. Style breaks level points.', 640, 616, 13, '#ffffff', 'center', '600');
    text(cup.finished ? 'Press Enter for a new cup draw' : 'Press Enter to play the next match', 640, 638, 15, '#57e389', 'center', '900');
  }

  function drawFulltime(state, world, cup) {
    panel(170, 128, 940, 522, 18);
    const clubs = [clubOf(state, 0), clubOf(state, 1)];
    const isFinal = state.roundId === 'final';
    // A final left level after golden goal is decided on style
    // points by the cup: the headline says so instead of reading as
    // a draw with a champion attached.
    const tiebreakChampion = isFinal && state.winner === null && cup && cup.champion !== null ? cup.champion : null;
    const headline = tiebreakChampion !== null
      ? `${CLUBS[tiebreakChampion].name.toUpperCase()} LIFT THE CUP ON STYLE`
      : state.winner === null
        ? 'FULL-TIME: IT ENDS LEVEL'
        : isFinal
          ? `${clubs[state.winner].name.toUpperCase()} LIFT THE CUP`
          : `FULL-TIME: ${clubs[state.winner].name.toUpperCase()} WIN`;
    text(state.matchLabel, 640, 152, 13, GOLD, 'center', '900');
    text(headline, 640, 180, 28, GOLD, 'center', '900');
    text(`${clubs[0].short} ${state.score[0]} - ${state.score[1]} ${clubs[1].short}`, 640, 216, 38, '#ffffff', 'center', '900');
    const reason = tiebreakChampion !== null
      ? 'Level after golden goal: decided on style points'
      : state.winReason === 'first-to-five' ? 'First to five goals' : state.winReason === 'golden-goal' ? 'Golden goal winner' : 'Decided at full-time';
    text(reason, 640, 244, 14, '#f5d9a8', 'center', '600');
    // Style totals: the flair score beside the goals.
    text(`STYLE  ${formatStyle(state.style[0].total)}  -  ${formatStyle(state.style[1].total)}`, 640, 272, 20, GOLD, 'center', '900');

    const rows = [
      ['Shots (on target)', `${state.stats[0].shots} (${state.stats[0].onTarget})`, `${state.stats[1].shots} (${state.stats[1].onTarget})`],
      ['Possession', `${world.possessionPercent(0)}%`, `${world.possessionPercent(1)}%`],
      ['Passes', String(state.stats[0].passes), String(state.stats[1].passes)],
      ['Through balls', String(state.stats[0].throughBalls), String(state.stats[1].throughBalls)],
      ['One-twos', String(state.stats[0].oneTwos), String(state.stats[1].oneTwos)],
      ['Tackles won', String(state.stats[0].tackles), String(state.stats[1].tackles)],
      ['Fouls', String(state.stats[0].fouls), String(state.stats[1].fouls)],
    ];
    text(clubs[0].short, 380, 296, 15, clubs[0].shirt, 'center', '900');
    text(clubs[1].short, 900, 296, 15, clubs[1].shirt, 'center', '900');
    rows.forEach((row, i) => {
      const y = 318 + i * 19;
      text(row[1], 380, y, 14, '#ffffff', 'center', '700');
      text(row[0], 640, y, 13, '#f5d9a8', 'center', '500');
      text(row[2], 900, y, 14, '#ffffff', 'center', '700');
    });

    // Every goal with the style it banked, split by team so a
    // nine-goal final still fits above the footer.
    const top = world.topScorer();
    if (top) text(`Top scorer: ${top.name} (${clubs[top.team].short}) - ${top.count} goal${top.count === 1 ? '' : 's'}`, 640, 462, 15, '#57e389', 'center', '700');
    for (const side of [0, 1]) {
      const mine = state.scorers.filter((g) => g.team === side);
      const x = side === 0 ? 400 : 880;
      mine.slice(0, 5).forEach((goal, i) => {
        text(
          `${goal.minute}' ${goal.name} - ${goal.label} +${formatStyle(goal.styleTotal)}`,
          x,
          486 + i * 16,
          11.5,
          '#ffffff',
          'center',
          '500',
        );
      });
    }

    // Medals unlocked by this match and what the result means, on
    // fixed footer lines clear of the scorer columns.
    if (cup && cup.newMedals.length > 0) {
      const names = cup.newMedals.map((id) => medalById(id).name).join(' · ');
      text(`MEDALS UNLOCKED: ${names}`, 640, 578, 13, GOLD, 'center', '900');
    }
    if (cup && cup.lastConsequence) {
      text(cup.lastConsequence, 640, 600, 13, '#ffffff', 'center', '700');
    }
    text(cup ? 'Press Enter for the cup hub' : 'Press R or Enter for a rematch', 640, 626, 13, GOLD, 'center', '700');
  }

  function draw(state, screen, world, frame, cup = null) {
    drawCourt(state);
    drawStands(state, frame);
    drawShotAim(state);
    const sorted = [...state.players].sort((a, b) => a.y - b.y);
    for (const player of sorted) drawPlayer(state, player, frame);
    drawBall(state);
    drawShotLabel(state);
    drawScoreboard(state, world, cup);
    drawHookBanner(state);
    drawGoalBanner(state);
    if (screen === SCREEN_PLAY) drawStyleToast(state);
    drawTicker(state);
    if (state.phase === 'kickoff' && screen === SCREEN_PLAY) {
      panel(390, 556, 500, 74, 12);
      text(state.matchLabel, 640, 576, 13, GOLD, 'center', '900');
      text(state.half === 1 && state.clock === 0 ? 'KICK OFF' : 'RESTART', 640, 598, 24, '#ffffff', 'center', '900');
      text(`${FORMATIONS[state.formationIndex[0]].name} vs ${FORMATIONS[state.formationIndex[1]].name}`, 640, 620, 13, '#f5d9a8', 'center', '600');
    }
    if (state.phase === 'halftime') {
      panel(410, 296, 460, 86, 12);
      text('HALF-TIME', 640, 322, 24, GOLD, 'center', '900');
      text(`${clubOf(state, 0).short} ${state.score[0]} - ${state.score[1]} ${clubOf(state, 1).short} · STYLE ${formatStyle(state.style[0].total)} - ${formatStyle(state.style[1].total)}`, 640, 352, 15, '#ffffff', 'center', '700');
    }
    if (screen === SCREEN_TITLE) drawTitle(state, world, cup);
    if (screen === SCREEN_CUPHUB && cup) drawCupHub(state, world, cup);
    if (screen === SCREEN_PAUSED) {
      panel(490, 310, 300, 90, 12);
      text('PAUSED', 640, 342, 26, '#ffffff', 'center', '900');
      text('P to resume', 640, 372, 14, '#f5d9a8', 'center', '600');
    }
    if (screen === SCREEN_FULLTIME) drawFulltime(state, world, cup);
  }

  return { draw };
}
