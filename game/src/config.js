// Top Bins Futsal: every shared number the match, the AI and the HUD agree on.
// The entry title quotes several of these constants, so they live here and only here.

export const STEP = 1 / 60;
export const CANVAS = { width: 1280, height: 720 };

// The court sits below the scoreboard strip and above the commentary ticker.
export const COURT = { x: 96, y: 124, width: 1088, height: 530 };
export const GOAL = { mouth: 152, depth: 30, postRadius: 5, barHeight: 1.0 };

// Match format: two halves of ninety seconds, first to five goals ends it early,
// and a level score at full-time goes to a thirty-second golden goal.
export const SQUAD_SIZE = 5;
export const HALVES = 2;
export const HALF_SECONDS = 90;
export const MATCH_SECONDS = HALVES * HALF_SECONDS;
export const WIN_GOALS = 5;
export const GOLDEN_SECONDS = 30;
// The broadcast minute compresses the match onto a forty-minute futsal clock.
export const BROADCAST_MINUTES = 40;

export const HOOK_LINE = 'First to 5 goals, or lead at full-time. Level scores go to golden goal.';

// Six places a shot can be aimed, measured across the goal mouth from one post
// to the other. Height is how high the ball peaks on its way there: the top
// bins are hardest for a keeper to reach and easiest to put over the bar.
export const SHOT_ZONES = [
  { label: 'top bins', across: -0.40, height: 0.88 },
  { label: 'far post', across: -0.24, height: 0.50 },
  { label: 'placed far post', across: -0.08, height: 0.26 },
  { label: 'placed near post', across: 0.08, height: 0.26 },
  { label: 'near post', across: 0.24, height: 0.50 },
  { label: 'top bins', across: 0.40, height: 0.88 },
];

// Holding shoot charges power. The green band is the sweet spot: placed and
// firm. Past the sky line the shot rises over the bar.
export const POWER = { chargeSeconds: 0.85, sweetLo: 0.55, sweetHi: 0.82, skyAt: 0.95 };
export const FIRST_TIME_WINDOW = 0.45;

// Three named futsal shapes. Spots are normalised: x runs from a team's own
// goal (0) to the goal it attacks (1), y runs across the court (0 top, 1 bottom).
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
];

// Three difficulty tiers. They move the opponent's legs, its reaction time,
// how often it presses, and how well its keeper reads a shot.
export const DIFFICULTIES = [
  { name: 'Amateur', aiSpeed: 0.80, reaction: 0.36, keeperSkill: 0.50, press: 0.35, shotError: 0.16 },
  { name: 'Pro', aiSpeed: 0.95, reaction: 0.24, keeperSkill: 0.70, press: 0.65, shotError: 0.10 },
  { name: 'Legend', aiSpeed: 1.08, reaction: 0.15, keeperSkill: 0.85, press: 0.92, shotError: 0.06 },
];

// Two original clubs. Harbour City is the player's team; Northfield is the AI.
export const TEAMS = [
  {
    name: 'Harbour City',
    short: 'HAR',
    shirt: '#e8483f',
    trim: '#ffffff',
    shorts: '#ffffff',
    keeperShirt: '#f2b134',
    formationIndex: 0,
    players: [
      { name: 'T. Okafor', number: 1 },
      { name: 'R. Mensah', number: 4 },
      { name: 'J. Alvarez', number: 7 },
      { name: 'K. Boateng', number: 10 },
      { name: 'A. Mensah', number: 9 },
    ],
  },
  {
    name: 'Northfield',
    short: 'NOR',
    shirt: '#2456c8',
    trim: '#ffd94d',
    shorts: '#14264d',
    keeperShirt: '#2fae6e',
    formationIndex: 1,
    players: [
      { name: 'P. Novak', number: 1 },
      { name: 'D. Silva', number: 3 },
      { name: 'M. Petrov', number: 6 },
      { name: 'L. Haddad', number: 8 },
      { name: 'S. Wright', number: 11 },
    ],
  },
];

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;
export const RUN_SPEED = 215;
export const SPRINT_SPEED = 300;
export const KEEPER_SPEED = 235;
export const PASS_SPEED = 450;
export const THROUGH_SPEED = 540;
export const BALL_FRICTION = 0.55;
export const TACKLE_RANGE = 30;
export const STAMINA_MAX = 100;
