// The medal wall: twenty-four honours the cup run can earn, each one
// checked against real match facts the world records. Medals are the
// visible progression beside the bracket: the hub screen shows the
// wall filling in, and the full-time screen names the ones a match
// just unlocked. Every condition below reads numbers the match
// actually produced; nothing here is decorative.

export const MEDALS = [
  { id: 'first-blood', name: 'First Blood', hint: 'Score the first goal of a match' },
  { id: 'top-bin', name: 'Top Bin', hint: 'Score into the top bins' },
  { id: 'top-bin-treble', name: 'Top Bin Treble', hint: 'Three top-bin goals in one match' },
  { id: 'first-time', name: 'First-Time Finisher', hint: 'Score a first-time finish' },
  { id: 'far-post', name: 'Far Post Artist', hint: 'Score at the far post' },
  { id: 'wrong-way', name: 'Wrong Way', hint: 'Send the keeper the wrong way' },
  { id: 'brace', name: 'Brace', hint: 'One player scores twice in a match' },
  { id: 'hat-trick', name: 'Hat-Trick Hero', hint: 'One player scores three in a match' },
  { id: 'clean-sheet', name: 'Clean Sheet', hint: 'Win a match without conceding' },
  { id: 'wall', name: 'The Wall', hint: 'Win 12 tackles in a match' },
  { id: 'playmaker', name: 'Playmaker', hint: 'Complete 25 passes in a match' },
  { id: 'one-two-artist', name: 'One-Two Artist', hint: 'Play 3 one-twos in a match' },
  { id: 'through-king', name: 'Through-Ball King', hint: 'Play 5 through balls in a match' },
  { id: 'comeback', name: 'Comeback Kings', hint: 'Win after trailing in a match' },
  { id: 'last-minute', name: 'Last-Minute Winner', hint: 'Winning goal after the 35th minute' },
  { id: 'golden-touch', name: 'Golden Touch', hint: 'Win a match on golden goal' },
  { id: 'five-star', name: 'Five-Star', hint: 'Reach five goals in a match' },
  { id: 'knockout-shutout', name: 'Knockout Shutout', hint: 'Clean sheet in a semi-final or final' },
  { id: 'finalist', name: 'Cup Finalist', hint: 'Reach the cup final' },
  { id: 'champions', name: 'Champions', hint: 'Lift the Top Bins Cup' },
  { id: 'style-10k', name: 'Style 10K', hint: 'Bank 10,000 style points in a match' },
  { id: 'style-25k', name: 'Style 25K Cup', hint: 'Bank 25,000 style points in one cup run' },
  { id: 'full-run', name: 'Full Run', hint: 'Play all five cup rounds' },
  { id: 'golden-boot', name: 'Golden Boot', hint: 'Finish the cup with the top scorer' },
];

// Check one finished player match against the wall. The facts come
// from world.matchFacts(); the context says which round it was and
// what the cup looks like after it. Returns the ids newly earned.
export function medalsForMatch(facts, context, alreadyEarned) {
  const earned = [];
  const award = (id, condition) => {
    if (condition && !alreadyEarned.has(id) && !earned.includes(id)) earned.push(id);
  };
  const knockout = context.roundId === 'semi' || context.roundId === 'final';

  award('first-blood', facts.scoredFirst);
  award('top-bin', facts.topBinGoals >= 1);
  award('top-bin-treble', facts.topBinGoals >= 3);
  award('first-time', facts.firstTimeGoals >= 1);
  award('far-post', facts.farPostGoals >= 1);
  award('wrong-way', facts.wrongWayGoals >= 1);
  award('brace', facts.bestScorerGoals >= 2);
  award('hat-trick', facts.bestScorerGoals >= 3);
  award('clean-sheet', facts.won && facts.conceded === 0);
  award('wall', facts.tackles >= 12);
  award('playmaker', facts.passes >= 25);
  award('one-two-artist', facts.oneTwos >= 3);
  award('through-king', facts.throughBalls >= 5);
  award('comeback', facts.won && facts.trailed);
  award('last-minute', facts.won && facts.winningGoalMinute >= 35);
  award('golden-touch', facts.won && facts.winReason === 'golden-goal');
  award('five-star', facts.goalsFor >= 5);
  award('knockout-shutout', knockout && facts.conceded === 0);
  award('finalist', context.reachedFinal);
  award('champions', context.wonCup);
  award('style-10k', facts.stylePoints >= 10000);
  award('style-25k', context.cupStylePoints >= 25000);
  award('full-run', context.matchesPlayed >= 5);
  award('golden-boot', context.wonCup && context.playerClubTopScorer);
  return earned;
}

export function medalById(id) {
  return MEDALS.find((medal) => medal.id === id) || null;
}

export function medalCount(earned) {
  return MEDALS.filter((medal) => earned.has(medal.id)).length;
}
