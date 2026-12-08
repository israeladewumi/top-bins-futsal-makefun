// Top Bins Cup: every shared number the match, the AI, the cup and the
// HUD agree on. The entry title quotes several of these constants, so
// they live here and only here: 8 clubs, 5 formations, 6 shot zones,
// 24 medals, a 5-round cup and 40 named players.

export const STEP = 1 / 60;
export const CANVAS = { width: 1280, height: 720 };

// The court sits below the scoreboard and hook banner, above the ticker.
export const COURT = { x: 96, y: 124, width: 1088, height: 530 };
export const GOAL = { mouth: 152, depth: 30, postRadius: 5, barHeight: 1.0 };

// Match format: two halves of ninety seconds, first to five goals ends
// it early, and a level score at full-time goes to a thirty-second
// golden goal. The keeper and defence tuning in world.js and ai.js is
// set so the clock, not the five-goal rule, ends most matches.
export const SQUAD_SIZE = 5;
export const HALVES = 2;
export const HALF_SECONDS = 90;
export const MATCH_SECONDS = HALVES * HALF_SECONDS;
export const WIN_GOALS = 5;
export const GOLDEN_SECONDS = 30;
// The broadcast minute compresses the match onto a forty-minute clock.
export const BROADCAST_MINUTES = 40;

// The one rule, printed on screen in every frame of play: corner
// finishes multiply style points, and a missed top-bin attempt leaves
// the shooting team stretched for the counter-attack.
export const HOOK_LINE = 'ONE RULE: TOP BINS PAY x3 STYLE - MISS AND THE COUNTER IS ON';
export const HOOK_SHORT = 'TOP BINS x3 - MISS = COUNTER';

// Six places a shot can be aimed, measured across the goal mouth from
// one post to the other. Height is how high the ball peaks on its way
// there: the top bins are hardest for a keeper to reach, easiest to
// put over the bar, and worth treble style points. Both corner
// finishes at the posts pay double, whichever side they are struck
// to; the placed finishes inside them pay the base thousand.
export const SHOT_ZONES = [
  { label: 'top bins', across: -0.40, height: 0.88, styleMult: 3 },
  { label: 'far post', across: -0.24, height: 0.50, styleMult: 2 },
  { label: 'placed far post', across: -0.08, height: 0.26, styleMult: 1 },
  { label: 'placed near post', across: 0.08, height: 0.26, styleMult: 1 },
  { label: 'near post', across: 0.24, height: 0.50, styleMult: 2 },
  { label: 'top bins', across: 0.40, height: 0.88, styleMult: 3 },
];

// Holding shoot charges power. The green band is the sweet spot: placed
// and firm. Past the sky line the shot rises over the bar.
export const POWER = { chargeSeconds: 0.85, sweetLo: 0.55, sweetHi: 0.82, skyAt: 0.95 };
// A shot struck within half a second of receiving the pass is a
// first-time finish: truer, harder for the keeper to read, and worth
// double style points. For a charged human shot the window is judged
// when the charge starts, so a cutback can still be met first time.
export const FIRST_TIME_WINDOW = 0.5;
export const FIRST_TIME_STYLE_MULT = 2;

// Style points: the flair score that runs beside the goals. Every goal
// banks a base thousand, multiplied by where it was placed and whether
// it was struck first time, with bonuses for the pass that made it.
export const STYLE = {
  goalBase: 1000,
  wrongWayBonus: 300,
  oneTwoBonus: 500,
  throughBallBonus: 400,
  postBonus: 150,
};

// The counter window: a top-bin attempt that does not go in springs
// the defending team forward for three and a half seconds of extra
// pace and pressing. This is the price of chasing the treble.
export const COUNTER_SECONDS = 3.5;
export const COUNTER_SPEED_MULT = 1.12;

// Team shot cooldown for AI carriers: no side may shoot again within
// six and a half seconds of its last effort, so attacks are built
// rather than spammed and full-time usually arrives.
export const TEAM_SHOT_COOLDOWN = 6.5;
// AI carriers hold the ball at least this long before passing, unless
// a defender is on top of them, and wait between passes: the same
// cadence both teams share, so possession and pass counts stay honest.
export const CARRIER_HOLD_SECONDS = 0.55;
export const PASS_COOLDOWN_SECONDS = 0.8;

// Five named futsal shapes. Spots are normalised: x runs from a team's
// own goal (0) to the goal it attacks (1), y runs across the court
// (0 top, 1 bottom).
export const FORMATIONS = [
  {
    name: '1-2-1 Diamond',
    spots: [
      { x: 0.06, y: 0.50, role: 'Keeper' },
      { x: 0.30, y: 0.50, role: 'Fix' },
      { x: 0.52, y: 0.24, role: 'Wing' },
      { x: 0.52, y: 0.76, role: 'Wing' },
      { x: 0.78, y: 0.50, role: 'Pivot' },
    ],
  },
  {
    name: '2-2',
    spots: [
      { x: 0.06, y: 0.50, role: 'Keeper' },
      { x: 0.28, y: 0.30, role: 'Defender' },
      { x: 0.28, y: 0.70, role: 'Defender' },
      { x: 0.68, y: 0.30, role: 'Forward' },
      { x: 0.68, y: 0.70, role: 'Forward' },
    ],
  },
  {
    name: '3-1',
    spots: [
      { x: 0.06, y: 0.50, role: 'Keeper' },
      { x: 0.26, y: 0.22, role: 'Defender' },
      { x: 0.26, y: 0.50, role: 'Defender' },
      { x: 0.26, y: 0.78, role: 'Defender' },
      { x: 0.74, y: 0.50, role: 'Pivot' },
    ],
  },
  {
    name: '1-1-2',
    spots: [
      { x: 0.06, y: 0.50, role: 'Keeper' },
      { x: 0.30, y: 0.50, role: 'Fix' },
      { x: 0.55, y: 0.50, role: 'Playmaker' },
      { x: 0.74, y: 0.28, role: 'Forward' },
      { x: 0.74, y: 0.72, role: 'Forward' },
    ],
  },
  {
    name: '2-1-1',
    spots: [
      { x: 0.06, y: 0.50, role: 'Keeper' },
      { x: 0.27, y: 0.32, role: 'Defender' },
      { x: 0.27, y: 0.68, role: 'Defender' },
      { x: 0.54, y: 0.50, role: 'Playmaker' },
      { x: 0.78, y: 0.50, role: 'Pivot' },
    ],
  },
];

// Three difficulty tiers. They move the opponent's legs, its reaction
// time, how often it presses, and how well its keeper reads a shot.
export const DIFFICULTIES = [
  { name: 'Amateur', aiSpeed: 0.82, reaction: 0.34, keeperSkill: 0.55, press: 0.38, shotError: 0.15 },
  { name: 'Pro', aiSpeed: 0.96, reaction: 0.24, keeperSkill: 0.72, press: 0.66, shotError: 0.10 },
  { name: 'Legend', aiSpeed: 1.07, reaction: 0.16, keeperSkill: 0.86, press: 0.92, shotError: 0.06 },
];

// The cup: eight clubs in two groups of four. Three group matchdays,
// then semi-finals and a final: a five-round run for the champions.
// The rounds are named here so the HUD, the bracket and the title all
// count the same five.
export const CUP_ROUNDS = [
  { id: 'group1', name: 'GROUP MATCHDAY 1' },
  { id: 'group2', name: 'GROUP MATCHDAY 2' },
  { id: 'group3', name: 'GROUP MATCHDAY 3' },
  { id: 'semi', name: 'SEMI-FINAL' },
  { id: 'final', name: 'CUP FINAL' },
];

export const PLAYER_RADIUS = 14;
export const BALL_RADIUS = 8;
export const RUN_SPEED = 215;
export const SPRINT_SPEED = 300;
export const KEEPER_SPEED = 268;
export const PASS_SPEED = 450;
export const THROUGH_SPEED = 540;
export const BALL_FRICTION = 0.55;
export const TACKLE_RANGE = 30;
export const STAMINA_MAX = 100;
