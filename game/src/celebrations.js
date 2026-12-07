// What happens in the seconds after the ball crosses the line: one of three
// celebrations, a broadcast scorer banner in football language, and a
// commentary line for the ticker. The world moves the players; the renderer
// draws the poses named here.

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

const GOAL_LINES = [
  'The crowd is on its feet!',
  'What a finish that is!',
  'The keeper had no chance!',
  'That is straight into the top corner!',
];

const SAVE_LINES = [
  'Keeper denies the effort!',
  'Strong wrists from the keeper!',
  'Read it all the way!',
];

const MISS_LINES = [
  'Skied it! Over the bar.',
  'Dragged wide of the post.',
  'Off the woodwork!',
];

export function commentaryForGoal(random, scorerName) {
  return `GOAL! ${scorerName} scores. ${random.pick(GOAL_LINES)}`;
}

export function commentaryForSave(random) {
  return random.pick(SAVE_LINES);
}

export function commentaryForMiss(random, hitPost) {
  return hitPost ? 'Off the woodwork!' : random.pick(MISS_LINES);
}

export function commentaryForChance(random, teamName) {
  return random.pick([
    `${teamName} working it nicely here.`,
    `Pressure building from ${teamName}.`,
    `${teamName} shaping a move.`,
  ]);
}
