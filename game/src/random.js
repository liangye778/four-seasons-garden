// Seeded randomness for Four Seasons Garden.
// One file, one job: a tiny deterministic generator (mulberry32) so the
// staged screenshot scenes and the daily weed rolls play back exactly the
// same way from the same seed. The live game seeds it from the clock;
// screenshot mode seeds it from the shot name.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A stable numeric seed from a short string, for shot names like "play".
export function seedFromString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
