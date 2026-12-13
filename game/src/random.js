// Seeded RNG (mulberry32). Every fish, weight, bite delay and surge comes from
// this stream, so ?seed=7 always deals the same day — which is also what makes
// the screenshot scenes reproducible.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
  };
}

export function seedFromUrl() {
  const q = new URLSearchParams(location.search);
  const s = Number(q.get('seed'));
  return Number.isFinite(s) && q.has('seed') ? Math.floor(s) : 20261214;
}
