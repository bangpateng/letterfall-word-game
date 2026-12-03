// rack.js — the letter rack and the spell line: where caught letters wait,
// how a player builds a word from them, and what a cast is worth.
//
// A rack slot holds { letter, kind, id } or null. A skull slot holds a skull
// tile: it has no letter, cannot be picked for a word, and sits there clogging
// the rack until any word is cast, which clears every skull.
import { RACK_SIZE } from './config.js';
import { isWord } from './words.js';
import { scoreWord } from './letters.js';

export function makeRack() {
  return Array.from({ length: RACK_SIZE }, () => null);
}

export function rackFreeSlots(rack) {
  return rack.filter((slot) => slot === null).length;
}

// addToRack drops a caught tile into the first empty slot.
// Returns false when the rack is full (the letter bounces off instead).
export function addToRack(rack, tile) {
  const i = rack.indexOf(null);
  if (i === -1) return false;
  rack[i] = tile;
  return true;
}

// toggleSlot picks a rack tile into the spell line, or pulls it back out.
// Skull tiles cannot be picked. Returns true when the spell line changed.
export function toggleSlot(state, slotIndex) {
  const tile = state.rack[slotIndex];
  if (!tile || tile.kind === 'skull') return false;
  const at = state.spell.indexOf(slotIndex);
  if (at === -1) state.spell.push(slotIndex);
  else state.spell.splice(at, 1);
  return true;
}

// typeLetter picks the first unpicked rack tile with this letter, so the
// keyboard plays the same game as the mouse. Returns false when none is free.
export function typeLetter(state, letter) {
  for (let i = 0; i < state.rack.length; i++) {
    const tile = state.rack[i];
    if (tile && tile.kind !== 'skull' && tile.letter === letter && !state.spell.includes(i)) {
      state.spell.push(i);
      return true;
    }
  }
  return false;
}

export function spellWord(state) {
  return state.spell.map((i) => state.rack[i].letter).join('');
}

// castWord tries to cast the spell line as a word. It returns an outcome
// the game loop turns into points, popups and sound:
//   { ok: true, word, points, combo } — the word scored, letters consumed.
//   { ok: false, reason: 'short' | 'not-a-word' } — nothing consumed.
export function castWord(state) {
  const word = spellWord(state);
  if (word.length < 3) return { ok: false, reason: 'short' };
  if (!isWord(word)) return { ok: false, reason: 'not-a-word' };
  const tiles = state.spell.map((i) => state.rack[i]);
  const combo = state.comboTimer > 0 ? state.combo + 1 : 1;
  const points = scoreWord(tiles, combo);
  // Consume the spelled tiles; every skull on the rack is cleared too —
  // casting a word is the only way to get rid of skulls.
  for (const i of state.spell) state.rack[i] = null;
  for (let i = 0; i < state.rack.length; i++) {
    if (state.rack[i] && state.rack[i].kind === 'skull') state.rack[i] = null;
  }
  state.spell = [];
  return { ok: true, word, points, combo };
}
