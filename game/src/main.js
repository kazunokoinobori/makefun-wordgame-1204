// LETTERFORGE bootstrap: ?seed=<n> deals a fixed rack for screenshots,
// ?shot=<cover|play|combo|end> stages a scene and freezes the clock so
// the frame is stable. Without them, a fresh random game starts on the
// title screen, and a 100 ms timer drives the round forward.
import { Game } from './game.js';
import { ROUND_SECONDS } from './config.js';
import { stageShot } from './shots.js';
import { wireInput } from './input.js';
import { render } from './render.js';

const TICK_MS = 100;
const TICK_SECONDS = 0.1;

const query = new URLSearchParams(window.location.search);
const seedText = Number(query.get('seed'));
const seedValue = Number.isFinite(seedText) ? seedText : (Date.now() % 2147483647);
const shotName = query.get('shot');
const game = new Game(seedValue);
const mount = document.getElementById('app');

let seenScreen = game.screen;
function refresh() {
  render(mount, game);
  seenScreen = game.screen;
}

wireInput(mount, game, refresh);

if (shotName) {
  stageShot(shotName, game);
  render(mount, game);
} else {
  render(mount, game);
  setInterval(() => {
    if (game.screen !== 'play') return; // only the play screen ticks
    game.tick(TICK_SECONDS);
    // The clock and its bar move without a full re-render; a screen
    // change (time out) re-renders instead.
    const bar = document.getElementById('timerfill');
    if (bar) {
      bar.style.width = `${Math.max(0, (game.timeLeft / ROUND_SECONDS) * 100)}%`;
      bar.classList.toggle('low', game.timeLeft <= 15);
    }
    const clockFace = document.querySelector('header .stat .v');
    if (clockFace) {
      clockFace.innerHTML = `${Math.ceil(game.timeLeft)}<small>s</small>`;
    }
    if (game.screen !== seenScreen) refresh();
  }, TICK_MS);
}
