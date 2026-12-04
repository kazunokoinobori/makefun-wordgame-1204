// Small deterministic RNG (mulberry32) so a screenshot seed always
// deals the same rack, and the same seed always stages the same
// shot. Real play seeds from the clock.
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

// Draw one letter from the bag with the given RNG.
export function drawLetter(rng, bag) {
  return bag[Math.floor(rng() * bag.length)];
}

// Deal a fresh rack of `size` letters. Vowels are guaranteed: at
// least two of the seven tiles are vowels, so a rack is never dead.
export function dealRack(rng, bag, size) {
  const vowels = 'AEIOU';
  const rack = [];
  while (rack.length < size) rack.push(drawLetter(rng, bag));
  const vowelCount = rack.filter((c) => vowels.includes(c)).length;
  for (let i = 0; i < 2 - vowelCount; i += 1) {
    const slot = Math.floor(rng() * rack.length);
    rack[slot] = vowels[Math.floor(rng() * vowels.length)];
  }
  return rack;
}
