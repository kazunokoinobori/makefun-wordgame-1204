// LETTERFORGE tuning: one small, complete word game.
// 90 seconds a round, 3 rounds, escalating targets. A forged word
// scores (length - 2)^2 * 10, times the chain multiplier. A word
// that shares at least one letter with the word forged just before
// it extends the chain (x2, x3, x4, x5 max); a word sharing none
// resets the chain to x1. Forged letters melt away and fresh ones
// drop in, so the rack always holds RACK_SIZE tiles.
export const RACK_SIZE = 7;
export const ROUND_SECONDS = 90;
export const MIN_WORD = 3;
export const MAX_WORD = 8;
export const ROUNDS = [
  { target: 500, label: 'ROUND 1' },
  { target: 800, label: 'ROUND 2' },
  { target: 1000, label: 'ROUND 3' },
];
export const MAX_CHAIN = 5;

// Score of one forged word at a given chain step (1 = no chain).
export function wordScore(length, chain) {
  const base = (length - 2) * (length - 2) * 10;
  return base * Math.min(chain, MAX_CHAIN);
}

// Letter bag, Scrabble-like frequencies: common letters turn up
// more often, so racks usually hold a word or two.
export const BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';
