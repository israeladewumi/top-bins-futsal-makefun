// The Top Bins Cup run: eight clubs in two groups of four, three
// group matchdays, semi-finals and a final. The player's matches are
// played for real in world.js; the other fixtures are simulated here
// from club ratings with the same style pricing, so the tables, the
// bracket and the top-scorer chart the hub screen shows are one
// consistent competition. Level points break on goal difference,
// then goals scored, then style points: flair is worth places.

import { CUP_ROUNDS } from './config.js';
import { CLUBS, PLAYER_CLUB_INDEX } from './clubs.js';
import { medalsForMatch } from './medals.js';
import { priceGoal } from './style.js';

const GROUP_FIXTURES = [
  [[0, 3], [1, 2]],
  [[0, 2], [3, 1]],
  [[0, 1], [2, 3]],
];

const SCORER_SLOT_WEIGHTS = [0.02, 0.12, 0.22, 0.24, 0.40];
const ZONE_DRAWS = [
  { label: 'top bins', weight: 0.26 },
  { label: 'far post', weight: 0.22 },
  { label: 'near post', weight: 0.24 },
  { label: 'placed far post', weight: 0.14 },
  { label: 'placed near post', weight: 0.14 },
];

function pickScorer(random, clubIndex) {
  let roll = random.next();
  for (let slot = 0; slot < SCORER_SLOT_WEIGHTS.length; slot += 1) {
    roll -= SCORER_SLOT_WEIGHTS[slot];
    if (roll <= 0) return CLUBS[clubIndex].players[slot];
  }
  return CLUBS[clubIndex].players[4];
}

function pickZone(random) {
  let roll = random.next();
  for (const zone of ZONE_DRAWS) {
    roll -= zone.weight;
    if (roll <= 0) return zone.label;
  }
  return 'near post';
}

// Simulate one match between two clubs from their ratings. Goals are
// Poisson draws around an expectation the attack and defence ratings
// set; every goal is priced for style with the same table the played
// matches use, and scorers are drawn from the real squads.
export function simulateMatch(random, homeIndex, awayIndex, knockout) {
  const home = CLUBS[homeIndex];
  const away = CLUBS[awayIndex];
  const lambdaHome = 1.5 * (home.attack / away.defence) * 1.06;
  const lambdaAway = 1.5 * (away.attack / home.defence);
  let homeGoals = Math.min(6, random.poisson(lambdaHome));
  let awayGoals = Math.min(6, random.poisson(lambdaAway));
  let golden = false;
  if (knockout && homeGoals === awayGoals) {
    golden = true;
    if (random.chance(home.attack / (home.attack + away.attack))) homeGoals += 1;
    else awayGoals += 1;
  }
  const goals = [];
  const style = [0, 0];
  const addGoals = (clubIndex, count, side) => {
    for (let i = 0; i < count; i += 1) {
      const scorer = pickScorer(random, clubIndex);
      const zoneLabel = pickZone(random);
      const firstTime = random.chance(0.2);
      const wrongWay = random.chance(0.12);
      const assistRoll = random.next();
      const assist = assistRoll < 0.15 ? 'one-two' : assistRoll < 0.33 ? 'through' : null;
      const priced = priceGoal({ zoneLabel, firstTime, keeperWrongWay: wrongWay }, assist);
      style[side] += priced.total;
      goals.push({
        club: clubIndex,
        name: scorer.name,
        number: scorer.number,
        minute: 2 + Math.floor(random.next() * 38),
        label: firstTime ? 'first-time finish' : zoneLabel,
        style: priced.total,
      });
    }
  };
  addGoals(homeIndex, homeGoals, 0);
  addGoals(awayIndex, awayGoals, 1);
  goals.sort((a, b) => a.minute - b.minute);
  return {
    home: homeIndex,
    away: awayIndex,
    score: [homeGoals, awayGoals],
    style,
    goals,
    golden,
    winner: homeGoals > awayGoals ? homeIndex : awayGoals > homeGoals ? awayIndex : null,
  };
}

export function createCup(random) {
  const rivals = random.shuffled(CLUBS.map((_, i) => i).filter((i) => i !== PLAYER_CLUB_INDEX));
  const groups = [
    [PLAYER_CLUB_INDEX, rivals[0], rivals[1], rivals[2]],
    [rivals[3], rivals[4], rivals[5], rivals[6]],
  ];
  const table = CLUBS.map(() => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, style: 0 }));
  const cup = {
    groups,
    table,
    roundIndex: 0,
    results: [],
    scorers: new Map(),
    medals: new Set(),
    playerMatchesPlayed: 0,
    playerStyleTotal: 0,
    semis: [null, null],
    final: null,
    champion: null,
    playerAlive: true,
    finished: false,
    lastConsequence: '',
    newMedals: [],
  };

  function recordScorers(goals) {
    for (const goal of goals) {
      const key = `${goal.club}:${goal.name}`;
      const row = cup.scorers.get(key) || { club: goal.club, name: goal.name, goals: 0, style: 0 };
      row.goals += 1;
      row.style += goal.style || 0;
      cup.scorers.set(key, row);
    }
  }

  function applyGroupResult(result) {
    const home = table[result.home];
    const away = table[result.away];
    home.p += 1;
    away.p += 1;
    home.gf += result.score[0];
    home.ga += result.score[1];
    away.gf += result.score[1];
    away.ga += result.score[0];
    home.style += result.style[0];
    away.style += result.style[1];
    if (result.score[0] > result.score[1]) {
      home.w += 1; home.pts += 3; away.l += 1;
    } else if (result.score[1] > result.score[0]) {
      away.w += 1; away.pts += 3; home.l += 1;
    } else {
      home.d += 1; away.d += 1; home.pts += 1; away.pts += 1;
    }
    recordScorers(result.goals);
    cup.results.push(result);
  }

  function applyKnockoutResult(result) {
    table[result.home].style += result.style[0];
    table[result.away].style += result.style[1];
    recordScorers(result.goals);
    cup.results.push(result);
  }

  cup.standings = function standings(groupIndex) {
    return [...groups[groupIndex]].sort((a, b) => {
      const ta = table[a];
      const tb = table[b];
      if (tb.pts !== ta.pts) return tb.pts - ta.pts;
      const gdA = ta.gf - ta.ga;
      const gdB = tb.gf - tb.ga;
      if (gdB !== gdA) return gdB - gdA;
      if (tb.gf !== ta.gf) return tb.gf - ta.gf;
      return tb.style - ta.style;
    });
  };

  cup.topScorers = function topScorers(limit = 5) {
    return [...cup.scorers.values()]
      .sort((a, b) => (b.goals - a.goals) || (b.style - a.style))
      .slice(0, limit);
  };

  cup.roundFixtures = function roundFixtures(roundIndex) {
    if (roundIndex < 3) {
      const fixtures = [];
      for (let g = 0; g < 2; g += 1) {
        for (const [h, a] of GROUP_FIXTURES[roundIndex]) {
          fixtures.push({ home: groups[g][h], away: groups[g][a], group: g });
        }
      }
      return fixtures;
    }
    if (roundIndex === 3) {
      const a = cup.standings(0);
      const b = cup.standings(1);
      return [
        { home: a[0], away: b[1], semi: 0 },
        { home: b[0], away: a[1], semi: 1 },
      ];
    }
    if (roundIndex === 4 && cup.semis[0] && cup.semis[1]) {
      return [{ home: cup.semis[0].winner, away: cup.semis[1].winner, final: true }];
    }
    return [];
  };

  cup.playerFixture = function playerFixture() {
    if (cup.finished || !cup.playerAlive) return null;
    const fixtures = cup.roundFixtures(cup.roundIndex);
    return fixtures.find((f) => f.home === PLAYER_CLUB_INDEX || f.away === PLAYER_CLUB_INDEX) || null;
  };

  cup.nextMatchLabel = function nextMatchLabel() {
    const fixture = cup.playerFixture();
    if (!fixture) return '';
    const opponent = fixture.home === PLAYER_CLUB_INDEX ? fixture.away : fixture.home;
    return `${CUP_ROUNDS[cup.roundIndex].name}: ${CLUBS[PLAYER_CLUB_INDEX].name} v ${CLUBS[opponent].name}`;
  };

  // Complete the current round. The player's result (from a played
  // match) fills their fixture; every other fixture is simulated.
  // Tables, bracket, medals and the next fixture all update here.
  cup.completeRound = function completeRound(random, playerResult, facts) {
    const roundIndex = cup.roundIndex;
    const round = CUP_ROUNDS[roundIndex];
    const fixtures = cup.roundFixtures(roundIndex);
    let playerWon = false;
    let playerDrew = false;

    for (const fixture of fixtures) {
      const isPlayerFixture = fixture.home === PLAYER_CLUB_INDEX || fixture.away === PLAYER_CLUB_INDEX;
      let result;
      if (isPlayerFixture && playerResult) {
        result = { home: fixture.home, away: fixture.away, ...playerResult };
      } else {
        result = simulateMatch(random, fixture.home, fixture.away, roundIndex >= 3);
      }
      if (roundIndex < 3) applyGroupResult(result);
      else applyKnockoutResult(result);
      if (fixture.semi !== undefined) cup.semis[fixture.semi] = result;
      if (fixture.final) {
        cup.final = result;
        cup.champion = result.winner;
      }
      if (isPlayerFixture) {
        playerWon = result.winner === PLAYER_CLUB_INDEX;
        playerDrew = result.winner === null;
        cup.playerStyleTotal += result.home === PLAYER_CLUB_INDEX ? result.style[0] : result.style[1];
      }
    }

    if (playerResult) cup.playerMatchesPlayed += 1;

    // Where does the run go next?
    if (roundIndex < 3) {
      if (roundIndex === 2) {
        const groupA = cup.standings(0);
        const qualified = groupA[0] === PLAYER_CLUB_INDEX || groupA[1] === PLAYER_CLUB_INDEX;
        cup.playerAlive = qualified;
        cup.lastConsequence = qualified
          ? `${CLUBS[PLAYER_CLUB_INDEX].name} are through to the semi-finals.`
          : `${CLUBS[PLAYER_CLUB_INDEX].name} go out in the group stage.`;
        if (!qualified) {
          // Play the knockouts out so the bracket still crowns a champion.
          cup.roundIndex = 3;
          cup.completeRound(random, null, null);
          cup.completeRound(random, null, null);
          cup.finished = true;
          return cup;
        }
      } else {
        cup.lastConsequence = playerWon
          ? 'Three points banked. The group table moves.'
          : playerDrew
            ? 'A point apiece. Style points keep the table honest.'
            : 'Beaten this time. The next matchday matters more.';
      }
    } else if (roundIndex === 3) {
      cup.playerAlive = playerWon;
      cup.lastConsequence = playerWon
        ? `${CLUBS[PLAYER_CLUB_INDEX].name} are into the cup final!`
        : `${CLUBS[PLAYER_CLUB_INDEX].name} fall at the semi-final.`;
      if (!playerWon) {
        cup.roundIndex = 4;
        cup.completeRound(random, null, null);
        cup.finished = true;
        return cup;
      }
    } else if (roundIndex === 4) {
      cup.finished = true;
      cup.lastConsequence = cup.champion === PLAYER_CLUB_INDEX
        ? `${CLUBS[PLAYER_CLUB_INDEX].name} lift the Top Bins Cup!`
        : cup.champion === null
          ? 'The cup final ends level.'
          : `${CLUBS[cup.champion].name} lift the Top Bins Cup.`;
    }

    // Medals for the player's match, judged with the cup as it now stands.
    if (playerResult && facts) {
      const top = cup.topScorers(1)[0];
      const context = {
        roundId: round.id,
        reachedFinal: roundIndex === 4 || (roundIndex === 3 && playerWon),
        wonCup: cup.champion === PLAYER_CLUB_INDEX,
        cupStylePoints: cup.playerStyleTotal,
        matchesPlayed: cup.playerMatchesPlayed,
        playerClubTopScorer: Boolean(top && top.club === PLAYER_CLUB_INDEX),
      };
      cup.newMedals = medalsForMatch(facts, context, cup.medals);
      for (const id of cup.newMedals) cup.medals.add(id);
    } else {
      cup.newMedals = [];
    }

    if (!cup.finished) cup.roundIndex = roundIndex + 1;
    return cup;
  };

  return cup;
}

// Build a played match's result in the shape the cup records, from
// the world state at full-time. Team 0 of the world is the home club
// of the fixture, team 1 the away club.
export function resultFromWorld(world, fixture) {
  const state = world.state;
  const goals = state.scorers.map((goal) => ({
    club: goal.team === 0 ? fixture.home : fixture.away,
    name: goal.name,
    number: goal.number,
    minute: goal.minute,
    label: goal.label,
    style: goal.styleTotal || 0,
  }));
  return {
    score: [...state.score],
    style: [state.style[0].total, state.style[1].total],
    goals,
    golden: state.winReason === 'golden-goal',
    winner: state.winner === null ? null : state.winner === 0 ? fixture.home : fixture.away,
  };
}
