// LETTERFORGE's rules, as pure state: no DOM here, so the shots
// autopilot can drive the very same code a player drives.
// Screens: title -> play -> roundEnd -> play ... -> win | gameOver.
import { BAG, MAX_CHAIN, MIN_WORD, RACK_SIZE, ROUNDS, ROUND_SECONDS, wordScore } from './config.js';
import { bestWordFor, formable, isWord } from './words.js';
import { dealRack, drawLetter, makeRng } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_OVER = 'gameOver';
export const SCREEN_WIN = 'win';

export function sharesLetter(a, b) {
  const set = new Set(a.toLowerCase());
  return [...b.toLowerCase()].some((c) => set.has(c));
}

export class Game {
  constructor(seed) {
    this.rng = makeRng(seed >>> 0);
    this.screen = SCREEN_TITLE;
    this.roundIndex = 0;
    this.totalScore = 0;
    this.roundScore = 0;
    this.chain = 0;
    this.lastWord = '';
    this.rack = dealRack(this.rng, BAG, RACK_SIZE);
    this.current = []; // { letter, rackIndex }
    this.found = []; // { word, score, chain, round }
    this.timeLeft = ROUND_SECONDS;
    this.message = '';
    this.messageKind = '';
    this.bestWord = '';
    this.bestScore = 0;
    this.hintUsed = false;
  }

  get round() {
    return ROUNDS[this.roundIndex];
  }

  get target() {
    return this.round.target;
  }

  startGame() {
    this.roundIndex = 0;
    this.totalScore = 0;
    this.startRound();
  }

  startRound() {
    this.roundScore = 0;
    this.chain = 0;
    this.lastWord = '';
    this.current = [];
    this.timeLeft = ROUND_SECONDS;
    this.message = `${this.round.label} — forge ${this.target} points in ${ROUND_SECONDS} seconds!`;
    this.messageKind = 'info';
    this.hintUsed = false;
    this.rack = dealRack(this.rng, BAG, RACK_SIZE);
    this.screen = SCREEN_PLAY;
  }

  // A rack tile, by index, joins the word being built.
  pickTile(index) {
    if (this.screen !== SCREEN_PLAY) return false;
    const tile = this.rack[index];
    if (tile === undefined || tile === null) return false;
    if (this.current.some((c) => c.rackIndex === index)) return false;
    this.current.push({ letter: tile, rackIndex: index });
    return true;
  }

  removeLast() {
    this.current.pop();
  }

  clearCurrent() {
    this.current = [];
  }

  // Shuffle the rack's tiles (same letters, new order).
  shuffleRack() {
    if (this.screen !== SCREEN_PLAY) return;
    for (let i = this.rack.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.rng() * (i + 1));
      [this.rack[i], this.rack[j]] = [this.rack[j], this.rack[i]];
    }
  }

  // A fresh rack, only when the current one holds no unforged word:
  // a dead rack is a soft-lock, so the game never leaves the player
  // (or the autopilot) with nothing to play.
  redrawRack() {
    if (this.screen !== SCREEN_PLAY) return false;
    if (!this.rackDead()) return false;
    this.rack = dealRack(this.rng, BAG, RACK_SIZE);
    this.current = [];
    this.message = 'Fresh rack dealt — new letters, same round.';
    this.messageKind = 'info';
    return true;
  }

  // True when no word the rack can spell is left unforged this round.
  rackDead() {
    const forged = new Set(this.found.filter((f) => f.round === this.roundIndex).map((f) => f.word));
    return bestWordFor(this.rack, forged) === '';
  }

  // One free hint a round: the longest word the rack holds.
  hint() {
    if (this.screen !== SCREEN_PLAY || this.hintUsed) return '';
    this.hintUsed = true;
    const word = bestWordFor(this.rack);
    if (!word) {
      this.message = 'No word in this rack — shuffle and try again.';
      this.messageKind = 'bad';
      return '';
    }
    this.message = `Hint: try ${word.toUpperCase()} — forge it for the points.`;
    this.messageKind = 'info';
    return word;
  }

  get currentWord() {
    return this.current.map((c) => c.letter).join('');
  }

  // Forge the word now on the rack. Returns true when a word was
  // forged; the message explains every other outcome.
  submit() {
    if (this.screen !== SCREEN_PLAY) return false;
    const word = this.currentWord.toLowerCase();
    if (word.length < MIN_WORD) {
      this.message = `Too short — forge at least ${MIN_WORD} letters.`;
      this.messageKind = 'bad';
      return false;
    }
    if (this.found.some((f) => f.word === word && f.round === this.roundIndex)) {
      this.message = `${word.toUpperCase()} is already forged this round.`;
      this.messageKind = 'bad';
      return false;
    }
    if (!formable(word, this.rack)) {
      this.message = 'Those tiles are not on the rack.';
      this.messageKind = 'bad';
      return false;
    }
    if (!isWord(word)) {
      this.message = `${word.toUpperCase()} is not in the forge's word list.`;
      this.messageKind = 'bad';
      return false;
    }
    return this.forge(word);
  }

  // The shared forge step: score, chain, melt the tiles, refill.
  forge(word) {
    const chained = this.lastWord !== '' && sharesLetter(word, this.lastWord);
    this.chain = chained ? Math.min(this.chain + 1, MAX_CHAIN) : 1;
    const score = wordScore(word.length, this.chain);
    this.roundScore += score;
    this.totalScore += score;
    this.lastWord = word;
    if (score > this.bestScore) {
      this.bestScore = score;
      this.bestWord = word;
    }
    this.found.push({ word, score, chain: this.chain, round: this.roundIndex });
    // Melt the used tiles and drop fresh letters in their place.
    const used = new Set(this.current.map((c) => c.rackIndex));
    this.rack = this.rack.map((tile, i) => (used.has(i) ? drawLetter(this.rng, BAG) : tile));
    this.current = [];
    this.message = chained
      ? `CHAIN x${this.chain}! ${word.toUpperCase()} forged for ${score} points.`
      : `${word.toUpperCase()} forged for ${score} points.`;
    this.messageKind = 'good';
    return true;
  }

  // Forge a word the autopilot (or a test) names, picking its tiles
  // off the rack. Returns false when the rack cannot spell it.
  forgeWord(word) {
    const upper = word.toUpperCase();
    if (!formable(upper, this.rack)) return false;
    const pool = this.rack.map((letter, i) => ({ letter, i }));
    this.current = [];
    for (const letter of upper) {
      const slot = pool.findIndex((t) => t.letter === letter);
      if (slot < 0) return false;
      this.current.push({ letter, rackIndex: pool[slot].i });
      pool.splice(slot, 1);
    }
    return this.submit();
  }

  tick(seconds) {
    if (this.screen !== SCREEN_PLAY) return;
    this.timeLeft = Math.max(0, this.timeLeft - seconds);
    if (this.timeLeft <= 0) this.endRound();
  }

  endRound() {
    this.current = [];
    if (this.roundScore >= this.target) {
      if (this.roundIndex >= ROUNDS.length - 1) {
        this.screen = SCREEN_WIN;
        this.message = 'You forged the final round — LETTERFORGE champion!';
        this.messageKind = 'good';
      } else {
        this.screen = SCREEN_ROUND_END;
        this.message = `${this.round.label} cleared with ${this.roundScore} points!`;
        this.messageKind = 'good';
      }
    } else {
      this.screen = SCREEN_OVER;
      this.message = `${this.roundScore} of ${this.target} — the forge went cold.`;
      this.messageKind = 'bad';
    }
  }

  nextRound() {
    if (this.screen !== SCREEN_ROUND_END) return;
    this.roundIndex += 1;
    this.startRound();
  }
}
