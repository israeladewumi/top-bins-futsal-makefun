// The eight clubs of the Top Bins Cup. Each carries its own kit
// colours and pattern, a home formation, attack and defence ratings
// the cup simulator uses, and five named players: forty names in all.
// Harbour City is the player's club; the other seven are the rivals
// the cup run is measured against. Faces are drawn from the skin and
// hair seeds on each player, so the same player looks the same in
// every match and every screenshot.

export const HAIR_STYLES = ['crop', 'mohawk', 'bun', 'bald', 'curls'];

export const CLUBS = [
  {
    name: 'Harbour City',
    short: 'HAR',
    shirt: '#e8483f',
    trim: '#ffffff',
    shorts: '#ffffff',
    keeperShirt: '#f2b134',
    pattern: 'solid',
    formationIndex: 0,
    attack: 74,
    defence: 72,
    players: [
      { name: 'T. Okafor', number: 1, skin: 0, hair: 3 },
      { name: 'R. Mensah', number: 4, skin: 1, hair: 0 },
      { name: 'J. Alvarez', number: 7, skin: 3, hair: 4 },
      { name: 'K. Boateng', number: 10, skin: 0, hair: 1 },
      { name: 'A. Mensah', number: 9, skin: 1, hair: 2 },
    ],
  },
  {
    name: 'Northfield',
    short: 'NOR',
    shirt: '#2456c8',
    trim: '#ffd94d',
    shorts: '#14264d',
    keeperShirt: '#2fae6e',
    pattern: 'solid',
    formationIndex: 1,
    attack: 73,
    defence: 73,
    players: [
      { name: 'P. Novak', number: 1, skin: 4, hair: 0 },
      { name: 'D. Silva', number: 3, skin: 2, hair: 4 },
      { name: 'M. Petrov', number: 6, skin: 4, hair: 3 },
      { name: 'L. Haddad', number: 8, skin: 2, hair: 0 },
      { name: 'S. Wright', number: 11, skin: 4, hair: 1 },
    ],
  },
  {
    name: 'Eastvale Rovers',
    short: 'EVR',
    shirt: '#1d9e57',
    trim: '#ffffff',
    shorts: '#ffffff',
    keeperShirt: '#e8483f',
    pattern: 'hoops',
    formationIndex: 3,
    attack: 71,
    defence: 70,
    players: [
      { name: 'B. Adeyemi', number: 1, skin: 0, hair: 0 },
      { name: 'C. Doyle', number: 2, skin: 4, hair: 4 },
      { name: 'F. Osei', number: 5, skin: 1, hair: 1 },
      { name: 'H. Lindqvist', number: 8, skin: 4, hair: 2 },
      { name: 'Y. Tanaka', number: 9, skin: 3, hair: 0 },
    ],
  },
  {
    name: 'Kingsport Athletic',
    short: 'KGA',
    shirt: '#7b2d8b',
    trim: '#ffd94d',
    shorts: '#1c1c22',
    keeperShirt: '#f2f2f2',
    pattern: 'halves',
    formationIndex: 4,
    attack: 75,
    defence: 69,
    players: [
      { name: 'V. Horvat', number: 1, skin: 3, hair: 3 },
      { name: 'N. Diallo', number: 4, skin: 0, hair: 2 },
      { name: 'E. Rossi', number: 6, skin: 3, hair: 0 },
      { name: 'O. Bakker', number: 10, skin: 4, hair: 4 },
      { name: 'G. Mensa', number: 11, skin: 1, hair: 1 },
    ],
  },
  {
    name: 'Milltown United',
    short: 'MTU',
    shirt: '#f07d18',
    trim: '#1c1c22',
    shorts: '#1c1c22',
    keeperShirt: '#2456c8',
    pattern: 'stripes',
    formationIndex: 2,
    attack: 69,
    defence: 74,
    players: [
      { name: 'D. Kruger', number: 1, skin: 4, hair: 1 },
      { name: 'A. Santos', number: 3, skin: 2, hair: 0 },
      { name: 'I. Popov', number: 5, skin: 4, hair: 3 },
      { name: 'Z. Ahmed', number: 7, skin: 2, hair: 4 },
      { name: 'W. Clarke', number: 9, skin: 3, hair: 2 },
    ],
  },
  {
    name: 'Port Sable',
    short: 'PSA',
    shirt: '#0e8a8a',
    trim: '#ffffff',
    shorts: '#083f3f',
    keeperShirt: '#f07d18',
    pattern: 'sash',
    formationIndex: 0,
    attack: 72,
    defence: 71,
    players: [
      { name: 'L. Moreau', number: 1, skin: 3, hair: 2 },
      { name: 'S. Onyema', number: 2, skin: 0, hair: 4 },
      { name: 'R. Vidal', number: 6, skin: 3, hair: 0 },
      { name: 'M. Kovac', number: 8, skin: 4, hair: 0 },
      { name: 'J. Osei', number: 10, skin: 1, hair: 3 },
    ],
  },
  {
    name: 'Ashford Town',
    short: 'ASH',
    shirt: '#8a2432',
    trim: '#f2b134',
    shorts: '#f2f2f2',
    keeperShirt: '#1d9e57',
    pattern: 'solid',
    formationIndex: 1,
    attack: 70,
    defence: 72,
    players: [
      { name: 'H. Byrne', number: 1, skin: 4, hair: 4 },
      { name: 'T. Ndiaye', number: 0, skin: 1, hair: 0 },
      { name: 'P. Larsen', number: 5, skin: 4, hair: 2 },
      { name: 'D. Costa', number: 9, skin: 2, hair: 1 },
      { name: 'F. Mensah', number: 11, skin: 1, hair: 4 },
    ],
  },
  {
    name: 'Westmere',
    short: 'WES',
    shirt: '#5aa9e6',
    trim: '#ffffff',
    shorts: '#ffffff',
    keeperShirt: '#8a2432',
    pattern: 'stripes',
    formationIndex: 3,
    attack: 71,
    defence: 70,
    players: [
      { name: 'A. Lindberg', number: 1, skin: 4, hair: 0 },
      { name: 'K. Asante', number: 3, skin: 0, hair: 3 },
      { name: 'R. Fischer', number: 4, skin: 3, hair: 4 },
      { name: 'B. Osei', number: 8, skin: 1, hair: 2 },
      { name: 'C. Romano', number: 10, skin: 3, hair: 1 },
    ],
  },
];

// The player's club is always index 0; the cup draw places it in
// Group A and the seven rivals fill the rest of the bracket.
export const PLAYER_CLUB_INDEX = 0;

export function clubByShort(short) {
  return CLUBS.find((club) => club.short === short) || CLUBS[0];
}

export function totalNamedPlayers() {
  return CLUBS.reduce((sum, club) => sum + club.players.length, 0);
}
