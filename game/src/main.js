// LETTERFORGE bootstrap: ?seed=<n> deals a fixed rack (screenshots),
// ?shot=<cover|play|combo|end> stages a scene and freezes the clock
// so the frame is stable. Without them, a fresh random game starts
// on the title screen and the 100 ms timer drives the round.
import { ROUND_SECONDS } from './config.js';
import { Game } from './game.js';
import { wireInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647);
const shot = params.get('shot');
const game = new Game(seed);
const app = document.getElementById('app');

let lastScreen = game.screen;
function onChange() {
  render(app, game);
  lastScreen = game.screen;
}

wireInput(app, game, onChange);

if (shot) {
  stageShot(shot, game);
  render(app, game);
} else {
  render(app, game);
  setInterval(() => {
    if (game.screen !== 'play') return;
    game.tick(0.1);
    // The clock and its bar move without a full re-render; a screen
    // change (time out) re-renders.
    const fill = document.getElementById('timerfill');
    if (fill) {
      fill.style.width = `${Math.max(0, (game.timeLeft / ROUND_SECONDS) * 100)}%`;
      fill.classList.toggle('low', game.timeLeft <= 15);
    }
    const clock = document.querySelector('header .stat .v');
    if (clock) {
      clock.innerHTML = `${Math.ceil(game.timeLeft)}<small>s</small>`;
    }
    if (game.screen !== lastScreen) onChange();
  }, 100);
}
