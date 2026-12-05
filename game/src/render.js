// LETTERFORGE's screen: one full re-render per state change, so the
// page a screenshot catches is always the game's real state. Clicks
// are delegated on #app, so a re-render never eats a click.
import { ROUNDS, ROUND_SECONDS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE, SCREEN_WIN } from './game.js';

function esc(text) {
  return String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

export function render(app, game) {
  const pct = Math.max(0, (game.timeLeft / ROUND_SECONDS) * 100);
  const low = game.timeLeft <= 15;
  const header = `
    <header>
      <h1>LETTER<span>FORGE</span></h1>
      <div class="tag">forge words &middot; chain letters &middot; beat the clock</div>
      <div class="spacer"></div>
      <div class="stat"><div class="k">${esc(game.round.label)}</div><div class="v">${Math.ceil(game.timeLeft)}<small>s</small></div></div>
      <div class="stat"><div class="k">ROUND SCORE</div><div class="v">${game.roundScore}<small> / ${game.target}</small></div></div>
      <div class="stat"><div class="k">TOTAL</div><div class="v">${game.totalScore}</div></div>
    </header>
    <div id="timerbar"><div id="timerfill" class="${low ? 'low' : ''}" style="width:${pct}%"></div></div>`;

  const slots = Array.from({ length: 7 }, (_, i) => {
    const letter = game.current[i];
    return `<div class="slot${letter ? ' filled' : ''}">${letter ? esc(letter.letter) : ''}</div>`;
  }).join('');
  const tiles = game.rack.map((letter, i) => {
    const used = game.current.some((c) => c.rackIndex === i);
    return `<button class="tile${used ? ' used' : ''}" data-action="tile" data-index="${i}" ${used ? 'disabled' : ''}>${esc(letter)}</button>`;
  }).join('');
  const found = [...game.found].reverse().map((f) => `
    <li><span><span class="w">${esc(f.word.toUpperCase())}</span>${f.chain > 1 ? `<span class="c">CHAIN x${f.chain}</span>` : ''}</span><span class="s">+${f.score}</span></li>`).join('');
  const board = `
    <main>
      <section id="board">
        <div id="current">${game.current.length ? slots : '<span class="empty-note">Click tiles or type letters to build a word&hellip;</span>'}</div>
        <div id="rack">${tiles}</div>
        <div id="controls">
          <button class="act primary" data-action="forge">FORGE &#9166;</button>
          <button class="act" data-action="clear">CLEAR</button>
          <button class="act" data-action="shuffle">SHUFFLE</button>
          <button class="act" data-action="hint" ${game.hintUsed ? 'disabled' : ''}>HINT</button>
          ${game.rackDead() ? '<button class="act primary" data-action="redraw">NEW RACK</button>' : ''}
        </div>
        <div id="keys">Type letters &middot; ENTER forges &middot; BACKSPACE removes a letter &middot; ESC clears</div>
        <div id="message" class="${esc(game.messageKind)}">${esc(game.message)}</div>
      </section>
      <aside id="side">
        <div class="panel" id="chainbox">
          <h2>CHAIN</h2>
          <div class="chainval">x${Math.max(1, game.chain)}</div>
          <p>${game.chain > 1 ? 'Chain running — share a letter with the last word to keep it alive.' : 'Share a letter with the last word to start a chain.'} Word score = (length &minus; 2)&sup2; &times; 10 &times; chain. A 7-letter word at x3 pays 750.</p>
        </div>
        <div class="panel" id="found">
          <h2>FORGED THIS GAME</h2>
          ${game.found.length ? `<ul>${found}</ul>` : '<div class="none">No words forged yet — the anvil is waiting.</div>'}
        </div>
      </aside>
    </main>`;

  let overlay = '';
  if (game.screen === SCREEN_TITLE) {
    overlay = `
    <div id="overlay"><div class="card">
      <h1>LETTERFORGE</h1>
      <h2>Forge words from the rack. Chain them. Beat the clock.</h2>
      <div class="howto"><ul>
        <li><b>Forge:</b> click tiles or type letters to build a word of 3&ndash;8 letters, then press <b>FORGE</b> (or ENTER). Forged letters melt away and fresh ones drop in.</li>
        <li><b>The twist — CHAIN:</b> a word that shares a letter with the word you just forged extends a chain: <b>x2, x3, x4, x5</b>. A word sharing no letter breaks it. Plan the chain, not just the word.</li>
        <li><b>Score:</b> (length &minus; 2)&sup2; &times; 10 &times; chain. A 7-letter word at x3 pays 750.</li>
        <li><b>Win:</b> ${ROUND_SECONDS} seconds a round, 3 rounds, targets <b>${ROUNDS.map((r) => r.target).join(' / ')}</b>. Clear a round to advance; miss the target and the forge goes cold.</li>
        <li><b>Controls:</b> mouse or keyboard. SHUFFLE rearranges the rack, HINT (once a round) shows the longest word the rack holds.</li>
      </ul></div>
      <button class="act primary" data-action="start">START FORGING</button>
    </div></div>`;
  } else if (game.screen === SCREEN_ROUND_END) {
    overlay = `
    <div id="overlay"><div class="card">
      <h1>${esc(game.round.label)} CLEARED!</h1>
      <div class="stats">Round score <b>${game.roundScore}</b> (target ${game.target})<br>Total score <b>${game.totalScore}</b><br>Best word so far <b>${esc((game.bestWord || '—').toUpperCase())}</b> for ${game.bestScore} points</div>
      <button class="act primary" data-action="next">NEXT ROUND &#9654;</button>
    </div></div>`;
  } else if (game.screen === SCREEN_OVER) {
    overlay = `
    <div id="overlay"><div class="card">
      <h1>THE FORGE WENT COLD</h1>
      <div class="stats">You forged <b>${game.roundScore}</b> of the ${game.target} points ${esc(game.round.label)} needed.<br>Total score <b>${game.totalScore}</b> &middot; best word <b>${esc((game.bestWord || '—').toUpperCase())}</b> (${game.bestScore} pts)</div>
      <button class="act primary" data-action="start">FORGE AGAIN</button>
    </div></div>`;
  } else if (game.screen === SCREEN_WIN) {
    overlay = `
    <div id="overlay"><div class="card">
      <h1>CHAMPION!</h1>
      <h2>You cleared all three rounds — the forge is yours.</h2>
      <div class="big">${game.totalScore}</div>
      <div class="stats">Best word <b>${esc((game.bestWord || '—').toUpperCase())}</b> for ${game.bestScore} points<br>${game.found.length} words forged in all</div>
      <button class="act primary" data-action="start">PLAY AGAIN</button>
    </div></div>`;
  }

  app.innerHTML = header + board + overlay;
  const status = document.getElementById('status');
  if (status) status.textContent = game.message;
}
