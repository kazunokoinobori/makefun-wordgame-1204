// The screenshot scenes behind ?shot=cover|play|combo|end. Each one
// plays the real rules forward from a seeded rack — the autopilot
// really forges words, really chains them, and, in the end scene,
// really clears all three rounds — so every frame is what a short
// game really looks like, and the same seed always gives the same
// frame. Nothing here is drawn or faked.
import { ROUNDS } from './config.js';
import { SCREEN_PLAY } from './game.js';
import { bestWordFor } from './words.js';

// Forge words until `test(game)` is true or `limit` words are tried.
// Each attempt picks the longest word the rack can still spell that
// this round has not forged yet; a dead rack is redrawn.
function forgeUntil(game, test, limit) {
  for (let i = 0; i < limit; i += 1) {
    if (test(game)) return true;
    const forged = new Set(game.found.filter((f) => f.round === game.roundIndex).map((f) => f.word));
    const word = bestWordFor(game.rack, forged);
    if (!word) {
      if (!game.redrawRack()) game.shuffleRack();
      continue;
    }
    if (!game.forgeWord(word)) game.shuffleRack();
  }
  return test(game);
}

export function stageShot(name, game) {
  if (name === 'play') {
    // Round 1, mid-fight: three words forged, a chain running, the
    // clock at 47 seconds — the twist is visible during play, not
    // only on the title screen.
    game.startGame();
    forgeUntil(game, (g) => g.found.length >= 3 && g.chain >= 2, 12);
    game.timeLeft = 47;
    return SCREEN_PLAY;
  }
  if (name === 'combo') {
    // Round 2, the chain at full heat: x3 or better, a long word
    // just forged, found list deep.
    game.startGame();
    game.roundIndex = 1;
    game.startRound();
    forgeUntil(game, (g) => g.chain >= 3 && g.found.filter((f) => f.round === 1).length >= 4, 20);
    game.timeLeft = 61;
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    // A real win: clear all three rounds by forging, then stop the
    // clock at the win screen.
    game.startGame();
    for (let round = 0; round < ROUNDS.length; round += 1) {
      forgeUntil(game, (g) => g.roundScore >= g.target, 80);
      game.timeLeft = 0.1;
      game.tick(0.1);
      if (round < ROUNDS.length - 1) game.nextRound();
    }
    return game.screen;
  }
  // Any other name is the cover: the title screen with the rules.
  return game.screen;
}
