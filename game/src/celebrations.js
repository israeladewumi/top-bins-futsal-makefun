// What happens in the seconds after the ball crosses the line: one
// of three celebrations, a broadcast scorer banner in football
// language, and a commentary line for the ticker. The world moves
// the players and prices the style; the renderer draws the poses
// named here and itemises the points beside the scorer.

export const CELEBRATIONS = [
  { id: 'knee-slide', name: 'Knee slide' },
  { id: 'arms-wide', name: 'Arms-wide run' },
  { id: 'huddle', name: 'Team huddle' },
];

// The goal description the banner shows. A first-time finish and a keeper
// sent the wrong way outrank the plain zone label, the way a commentator
// would call it.
export function describeGoal(shot) {
  if (shot.firstTime) return 'first-time finish';
  if (shot.keeperWrongWay) return 'sent the keeper the wrong way';
  if (shot.deflection) return 'deflected in';
  return shot.zoneLabel;
}

// Rotates through the three celebrations so consecutive goals look different.
export function celebrationForGoal(goalIndex) {
  return CELEBRATIONS[goalIndex % CELEBRATIONS.length];
}

// Commentary pools keyed to the shot that was actually taken, so the
// ticker can never call a near-post finish a top-corner strike. Top-corner
// language lives only in the top-bins pools; near-post and far-post pools
// stay low and placed; first-time and wrong-way lines name the skill that
// beat the keeper without inventing a corner the ball never found.
const TOP_BINS_LINES = [
  'That is straight into the top corner!',
  'Top bins! The keeper had no chance!',
  'Into the top corner, unstoppable!',
];

const TOP_BINS_FIRST_TIME_LINES = [
  'First time, straight into the top corner!',
  'Met it first time, into the top bins!',
];

const NEAR_POST_LINES = [
  'Beaten at the near post!',
  'Squeezed in at the near post!',
  'Low past the keeper at the near post!',
];

const NEAR_POST_FIRST_TIME_LINES = [
  'First time at the near post, buried!',
  'Met it first time, in at the near post!',
];

const FAR_POST_LINES = [
  'Across the keeper into the far corner!',
  'Placed into the far corner!',
  'Beyond the keeper at the far post!',
];

const FAR_POST_FIRST_TIME_LINES = [
  'First time across the keeper, far corner!',
  'Met it first time, into the far corner!',
];

const WRONG_WAY_LINES = [
  'Sent the keeper the wrong way!',
  'The keeper committed early and paid for it!',
];

const DEFLECTED_LINES = [
  'It takes a deflection and wrong-foots the keeper!',
  'Deflected in, the keeper is stranded!',
];

const GENERIC_GOAL_LINES = [
  'The crowd is on its feet!',
  'What a finish that is!',
  'The keeper had no chance!',
];

const SAVE_LINES = [
  'Keeper denies the effort!',
  'Strong wrists from the keeper!',
  'Read it all the way!',
];

const POST_LINES = [
  'Off the woodwork!',
  'Off the post! So close!',
];

const OVER_BAR_LINES = [
  'Skied it! Over the bar.',
  'Over the bar, too much on it!',
];

const WIDE_LINES = [
  'Dragged wide of the post.',
  'Wide of the far post!',
];

function goalLinesFor(shot) {
  const zone = shot.zoneLabel || '';
  const isTopBins = zone === 'top bins';
  const isNearPost = zone.includes('near post');
  const isFarPost = zone.includes('far post');
  if (shot.firstTime) {
    if (isTopBins) return TOP_BINS_FIRST_TIME_LINES;
    if (isNearPost) return NEAR_POST_FIRST_TIME_LINES;
    if (isFarPost) return FAR_POST_FIRST_TIME_LINES;
    return ['First time, and buried!', 'Met it first time, no chance for the keeper!'];
  }
  if (shot.keeperWrongWay) return WRONG_WAY_LINES;
  if (shot.deflection) return DEFLECTED_LINES;
  if (isTopBins) return TOP_BINS_LINES;
  if (isNearPost) return NEAR_POST_LINES;
  if (isFarPost) return FAR_POST_LINES;
  return GENERIC_GOAL_LINES;
}

export function commentaryForGoal(random, scorerName, shot = {}) {
  return `GOAL! ${scorerName} scores. ${random.pick(goalLinesFor(shot))}`;
}

export function commentaryForSave(random) {
  return random.pick(SAVE_LINES);
}

export function commentaryForMiss(random, outcome) {
  if (outcome === 'post' || outcome === true) return random.pick(POST_LINES);
  if (outcome === 'wide') return random.pick(WIDE_LINES);
  return random.pick(OVER_BAR_LINES);
}

export function commentaryForChance(random, teamName) {
  return random.pick([
    `${teamName} working it nicely here.`,
    `Pressure building from ${teamName}.`,
    `${teamName} shaping a move.`,
  ]);
}

// The counter the hook warns about: a top-bin attempt that misses
// springs the break, and the ticker says so while it runs.
const COUNTER_LINES = [
  'Counter on! The top-bin gamble leaves them stretched!',
  'They chased the treble and now the break is on!',
  'Missed the bins, and here comes the counter!',
];

export function commentaryForCounter(random, teamName) {
  return `${random.pick(COUNTER_LINES)} ${teamName} break at pace.`;
}
