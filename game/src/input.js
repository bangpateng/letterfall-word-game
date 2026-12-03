// input.js — keyboard and mouse for Letterfall. The game is played with
// either: arrows or A/D (or the mouse) move the basket, clicking rack tiles
// or typing letters builds the spell, Enter casts it.
//
// The canvas is scaled by CSS, so pointer positions are converted back to
// the game's 960x600 coordinates before hit-testing.
import { W, RACK_TILE } from './config.js';
import { toggleSlot, typeLetter } from './rack.js';

export function canvasPoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * W,
    y: ((clientY - rect.top) / rect.height) * 600,
  };
}

function inRect(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

// attachInput wires the canvas and the keyboard to the game's actions.
// `actions` is the set of callbacks main.js provides: startRound, cast,
// endRound, backToTitle, toggleMute, and the rects the renderer draws
// (startButton, castButton, endButton, againButton, menuButton, rackTiles,
// spellTiles), so a click on a drawn button does what the button says.
export function attachInput(canvas, state, actions, fx) {
  const keys = new Set();

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    fx.ensure();
    const key = e.key;
    if (key === 'ArrowLeft' || key === 'ArrowRight') e.preventDefault();
    keys.add(key);

    if (state.screen === 'title') {
      if (key === ' ' || key === 'Enter') actions.startRound();
      return;
    }
    if (state.screen === 'over') {
      if (key === 'r' || key === 'R' || key === 'Enter' || key === ' ') actions.startRound();
      if (key === 'Escape') actions.backToTitle();
      return;
    }
    // playing
    if (key === 'Enter') actions.cast();
    else if (key === 'Backspace') state.spell.pop();
    else if (key === 'Escape') state.spell = [];
    else if (key === 'm' || key === 'M') actions.toggleMute();
    else if (/^[a-zA-Z]$/.test(key)) typeLetter(state, key.toUpperCase());
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key));

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPoint(canvas, e.clientX, e.clientY);
    state.catcherTarget = Math.max(70, Math.min(W - 70, p.x));
  });

  canvas.addEventListener('click', (e) => {
    fx.ensure();
    const p = canvasPoint(canvas, e.clientX, e.clientY);
    if (state.screen === 'title') {
      if (actions.rects.startButton && inRect(p, actions.rects.startButton)) actions.startRound();
      return;
    }
    if (state.screen === 'over') {
      if (actions.rects.againButton && inRect(p, actions.rects.againButton)) actions.startRound();
      if (actions.rects.menuButton && inRect(p, actions.rects.menuButton)) actions.backToTitle();
      return;
    }
    // playing: rack tiles, spell tiles, then the buttons
    for (let i = 0; i < actions.rects.rackTiles.length; i++) {
      if (inRect(p, actions.rects.rackTiles[i])) {
        if (toggleSlot(state, i)) fx.click();
        return;
      }
    }
    for (let j = 0; j < actions.rects.spellTiles.length; j++) {
      if (inRect(p, actions.rects.spellTiles[j])) {
        state.spell.splice(j, 1);
        fx.click();
        return;
      }
    }
    if (actions.rects.castButton && inRect(p, actions.rects.castButton)) actions.cast();
    else if (actions.rects.endButton && inRect(p, actions.rects.endButton)) actions.endRound();
  });

  // heldKeys reports the movement keys currently down, for the game loop.
  return {
    heldKeys: keys,
  };
}

export { RACK_TILE };
