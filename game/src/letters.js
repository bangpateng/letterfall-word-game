// letters.js — everything about the letters that fall from the sky: their
// point values, how often each one spawns, the golden and skull kinds, and
// the seeded random numbers that make a round (and a screenshot) repeatable.

// Scrabble-style values: common letters are cheap, rare ones pay.
export const LETTER_VALUES = {
  A: 1, E: 1, I: 1, O: 1, N: 1, R: 1, T: 1, L: 1, S: 1, U: 1,
  D: 2, G: 2,
  B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5,
  J: 8, X: 8,
  Q: 10, Z: 10,
};

// Spawn weights: vowels and common consonants fall most, so real words are
// usually findable in the rack. Weights sum to 100.
const SPAWN_WEIGHTS = [
  ['E', 12], ['A', 9], ['I', 9], ['O', 8], ['N', 6], ['R', 6], ['T', 6],
  ['L', 4], ['S', 4], ['U', 4], ['D', 4], ['G', 3], ['B', 2], ['C', 2],
  ['M', 2], ['P', 2], ['H', 2], ['F', 2], ['Y', 2], ['W', 2], ['V', 2],
  ['K', 1], ['J', 1], ['X', 1], ['Q', 1], ['Z', 1],
];

// Kind chances on every spawn: most letters are plain, a few are golden
// (worth triple), a few are skulls (they clog the rack, they carry no letter).
export const KIND_GOLD = 0.08;
export const KIND_SKULL = 0.06;

export function letterValue(letter) {
  return LETTER_VALUES[letter] ?? 1;
}

// mulberry32: a tiny seeded generator, so ?shot=play can replay one fixed
// round and the screenshots always show the same letters.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickLetter(rng) {
  let roll = rng() * 100;
  for (const [letter, weight] of SPAWN_WEIGHTS) {
    roll -= weight;
    if (roll <= 0) return letter;
  }
  return 'E';
}

// makeFallingLetter spawns one letter at the top of the playfield.
export function makeFallingLetter(rng, width) {
  const kindRoll = rng();
  const kind = kindRoll < KIND_SKULL ? 'skull' : kindRoll < KIND_SKULL + KIND_GOLD ? 'gold' : 'normal';
  return {
    x: 50 + rng() * (width - 100),
    y: -30,
    vy: 0, // set by the caller from the round's fall speed
    letter: kind === 'skull' ? '' : pickLetter(rng),
    kind,
    phase: rng() * Math.PI * 2,
    wobble: 6 + rng() * 8,
  };
}

// scoreWord prices one cast word: letter values (golden letters triple),
// a length bonus (longer words pay more per letter), and the combo
// multiplier for casting words back to back.
export function scoreWord(spellLetters, combo) {
  let base = 0;
  for (const tile of spellLetters) {
    base += letterValue(tile.letter) * (tile.kind === 'gold' ? 3 : 1);
  }
  const lengthMult = 1 + 0.25 * (spellLetters.length - 3);
  const comboMult = 1 + 0.25 * (combo - 1);
  return Math.max(1, Math.round(base * lengthMult * comboMult));
}
