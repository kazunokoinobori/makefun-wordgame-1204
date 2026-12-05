// A tiny deterministic RNG (mulberry32): one seed always deals the same
// rack, so a screenshot seed stages the same shot every time. Real play
// seeds from the clock instead.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

// Draw one letter from the bag with the given RNG.
export function drawLetter(rng, bag) {
  const pick = Math.floor(rng() * bag.length);
  return bag[pick];
}

// Deal a fresh rack of `size` letters. Vowels are guaranteed: at
// least two of the seven tiles are vowels, so a rack is never dead.
export function dealRack(rng, bag, size) {
  const vowelSet = 'AEIOU';
  const rack = [];
  for (let i = 0; i < size; i += 1) rack.push(drawLetter(rng, bag));
  const vowelsDealt = rack.filter((c) => vowelSet.includes(c)).length;
  for (let n = 0; n < 2 - vowelsDealt; n += 1) {
    const at = Math.floor(rng() * rack.length);
    rack[at] = vowelSet[Math.floor(rng() * vowelSet.length)];
  }
  return rack;
}
