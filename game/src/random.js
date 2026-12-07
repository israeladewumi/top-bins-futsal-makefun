// A small seeded generator. Every bounce, dive and shot error in a match
// draws from this, so the same seed always plays the same match and the
// screenshot scenes can be staged twice with identical results.

export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function range(low, high) {
    return low + next() * (high - low);
  }

  function chance(probability) {
    return next() < probability;
  }

  function pick(list) {
    return list[Math.floor(next() * list.length)];
  }

  function sign() {
    return next() < 0.5 ? -1 : 1;
  }

  return { next, range, chance, pick, sign };
}
