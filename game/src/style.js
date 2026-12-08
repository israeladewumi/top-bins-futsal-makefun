// Style points: the flair score that runs beside the goals and gives
// the one rule its teeth. A goal banks a base thousand, multiplied by
// where it was placed (top bins treble, far post double) and doubled
// again when struck first time, with flat bonuses for sending the
// keeper the wrong way and for the pass that made the chance. The
// breakdown is itemised so the HUD can show the arithmetic, and the
// cup table breaks level points on style, so chasing the corners is
// worth real places in the group.

import { FIRST_TIME_STYLE_MULT, SHOT_ZONES, STYLE } from './config.js';

// The style multiplier a goal zone carries, looked up by label so the
// world, the HUD preview and the cup simulator all price a finish the
// same way.
export function zoneStyleMult(zoneLabel) {
  const zone = SHOT_ZONES.find((z) => z.label === zoneLabel);
  return zone ? zone.styleMult : 1;
}

export function zoneStyleName(zoneLabel) {
  if (zoneLabel === 'top bins') return 'TOP BIN';
  if (zoneLabel === 'far post') return 'FAR POST';
  if (zoneLabel === 'near post') return 'NEAR POST';
  if (zoneLabel === 'placed far post') return 'PLACED FAR';
  if (zoneLabel === 'placed near post') return 'PLACED NEAR';
  return 'FINISH';
}

// Price one goal. The shot carries its zone, whether it was struck
// first time and whether the keeper went the wrong way; the assist
// names the pass that created it ('one-two', 'through' or null).
// Returns the itemised parts the goal banner prints and the total.
export function priceGoal(shot, assist) {
  const mult = zoneStyleMult(shot.zoneLabel);
  const ftMult = shot.firstTime ? FIRST_TIME_STYLE_MULT : 1;
  const parts = [
    { label: `${zoneStyleName(shot.zoneLabel)} x${mult}`, value: STYLE.goalBase * mult },
  ];
  let total = STYLE.goalBase * mult;
  if (shot.firstTime) {
    parts.push({ label: `FIRST-TIME x${FIRST_TIME_STYLE_MULT}`, value: total });
    total *= ftMult;
  }
  if (shot.keeperWrongWay) {
    parts.push({ label: 'WRONG WAY', value: STYLE.wrongWayBonus });
    total += STYLE.wrongWayBonus;
  }
  if (assist === 'one-two') {
    parts.push({ label: 'ONE-TWO', value: STYLE.oneTwoBonus });
    total += STYLE.oneTwoBonus;
  } else if (assist === 'through') {
    parts.push({ label: 'THROUGH BALL', value: STYLE.throughBallBonus });
    total += STYLE.throughBallBonus;
  }
  return { parts, total, mult, firstTime: Boolean(shot.firstTime) };
}

// The preview shown while a human shot charges: what the aimed zone
// pays if it goes in, so the risk is priced before the release.
export function previewGoal(zone, firstTime) {
  const mult = zone ? zone.styleMult : 1;
  const ftMult = firstTime ? FIRST_TIME_STYLE_MULT : 1;
  return {
    mult,
    firstTime: Boolean(firstTime),
    total: STYLE.goalBase * mult * ftMult,
    label: `${zoneStyleName(zone ? zone.label : '')} x${mult}${firstTime ? ` FIRST-TIME x${FIRST_TIME_STYLE_MULT}` : ''}`,
  };
}

// Off the woodwork still pays a little: the crowd saw the intent.
export function pricePost() {
  return { parts: [{ label: 'OFF THE POST', value: STYLE.postBonus }], total: STYLE.postBonus };
}

export function formatStyle(points) {
  return Math.round(points).toLocaleString('en-GB');
}

// One line of arithmetic for the HUD, e.g.
// "TOP BIN x3 3,000 + FIRST-TIME x2 3,000 + ONE-TWO 500 = 6,500".
export function breakdownLine(priced) {
  const bits = priced.parts.map((part) => `${part.label} ${formatStyle(part.value)}`);
  return `${bits.join(' + ')} = ${formatStyle(priced.total)}`;
}
