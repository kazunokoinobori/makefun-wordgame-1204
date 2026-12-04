// Keyboard and mouse for LETTERFORGE: clicks are delegated on #app
// (render rebuilds the DOM, the container never moves), keys are
// read on the document. Typing a letter picks the first unused rack
// tile holding it.
import { SCREEN_PLAY, SCREEN_ROUND_END } from './game.js';

export function wireInput(app, game, onChange) {
  app.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if (action === 'tile') {
      game.pickTile(Number(el.dataset.index));
    } else if (action === 'forge') {
      game.submit();
    } else if (action === 'clear') {
      game.clearCurrent();
    } else if (action === 'shuffle') {
      game.shuffleRack();
    } else if (action === 'hint') {
      game.hint();
    } else if (action === 'redraw') {
      game.redrawRack();
    } else if (action === 'start') {
      game.startGame();
    } else if (action === 'next') {
      game.nextRound();
    }
    onChange();
  });

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (game.screen === SCREEN_ROUND_END && (event.key === 'Enter' || event.key === ' ')) {
      game.nextRound();
      onChange();
      return;
    }
    if (game.screen !== SCREEN_PLAY) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      const letter = key.toUpperCase();
      const index = game.rack.findIndex(
        (tile, i) => tile === letter && !game.current.some((c) => c.rackIndex === i),
      );
      if (index >= 0) {
        game.pickTile(index);
        onChange();
      }
    } else if (key === 'Enter') {
      game.submit();
      onChange();
    } else if (key === 'Backspace') {
      game.removeLast();
      onChange();
      event.preventDefault();
    } else if (key === 'Escape') {
      game.clearCurrent();
      onChange();
    }
  });
}
