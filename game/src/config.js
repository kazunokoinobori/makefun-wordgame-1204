// LETTERFORGE tuning — the numbers the whole game runs on.
// A round lasts 90 seconds; there are 3 rounds with rising targets.
// Forging a word pays (length - 2)^2 * 10, times the chain step. A
// word sharing a letter with the word just forged raises the chain
// (x2, x3, x4, x5 at most); a word sharing no letter drops it back
// to x1. Forged letters melt and fresh ones drop in, so the rack
// always holds RACK_SIZE tiles.
export const RACK_SIZE = 7; // tiles dealt to the rack
export const ROUND_SECONDS = 90; // seconds on the clock each round
export const MIN_WORD = 3; // shortest forgeable word
export const MAX_WORD = 8; // longest forgeable word
export const ROUNDS = [ // label + target per round
  { label: 'ROUND 1', target: 500 },
  { label: 'ROUND 2', target: 800 },
  { label: 'ROUND 3', target: 1000 },
]; // three rounds
export const MAX_CHAIN = 5; // highest chain multiplier

// Points for one forged word at a given chain step (1 = no chain).
export function wordScore(len, chainStep) {
  const step = Math.min(chainStep, MAX_CHAIN);
  return (len - 2) * (len - 2) * 10 * step;
}

// Letter bag, Scrabble-like frequencies: common letters turn up
// more often, so racks usually hold a word or two.
export const BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';
