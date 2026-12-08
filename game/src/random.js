// A small seeded generator. Every bounce, dive and shot error in a
// match draws from this, and so does every simulated cup result, so
// the same seed always plays the same match and the same cup run.
// That is what lets the screenshot scenes stage a cup final twice
// with byte-identical results.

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

  // A goal count for the cup simulator: small whole numbers clustered
  // around the expected rate, drawn by multiplying uniforms so the
  // distribution stays believable (0-6 goals, rarely more).
  function poisson(lambda) {
    const limit = Math.exp(-lambda);
    let product = 1;
    let count = 0;
    do {
      count += 1;
      product *= next();
    } while (product > limit && count < 9);
    return count - 1;
  }

  // A shuffled copy, used for the cup draw: the same seed deals the
  // same groups every time.
  function shuffled(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  return { next, range, chance, pick, sign, poisson, shuffled };
}
