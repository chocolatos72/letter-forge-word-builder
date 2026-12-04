// A tiny seeded random generator (mulberry32). The same seed always deals the same
// rack and the same hint order, so a screenshot seed replays exactly, while a fresh
// load deals a fresh rack.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Shuffle a copy of an array with the given generator; the original is untouched.
export function shuffled(list, random) {
  const copy = list.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const pick = Math.floor(random() * (index + 1));
    const held = copy[index];
    copy[index] = copy[pick];
    copy[pick] = held;
  }
  return copy;
}
