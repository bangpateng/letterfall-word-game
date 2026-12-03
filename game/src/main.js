// main.js — Letterfall's bootstrap, game loop and screen state machine.
//
// Screens: 'title' (rules + start), 'playing' (the 90-second round),
// 'over' (score, grade and stats). The loop updates the falling letters,
// the timer and the feedback, and the renderer paints every frame.
//
// ?shot=start|play|end stages one screen for screenshots: the game renders
// its own real state, with a seeded round, so the pictures are the game
// itself, not a mock-up. window.__letterfall is a small test hook the
// screenshot script uses to drive the game (start, cast, end the round).
import { W, H, RACK_SIZE, TILE, ROUND_SECONDS, COMBO_WINDOW, CATCHER_Y, CATCHER_H, CATCHER_W, SPAWN_START, SPAWN_END, FALL_START, FALL_END, FLOOR_Y } from './config.js';
import { makeFallingLetter, mulberry32, letterValue } from './letters.js';
import { makeRack, addToRack, castWord, spellWord } from './rack.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { SoundFX } from './audio.js';
import { WORDS, wordCount } from './words.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const fx = new SoundFX();
const rects = { startButton: null, castButton: null, endButton: null, againButton: null, menuButton: null, rackTiles: [], spellTiles: [] };

function makeTile(letter, kind, id) {
  return { letter, kind, id };
}

function freshState() {
  return {
    screen: 'title',
    timeLeft: ROUND_SECONDS,
    score: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    wordsCast: [],
    bestWord: null,
    longestWord: '',
    falling: [],
    rack: makeRack(),
    spell: [],
    catcherX: W / 2,
    catcherTarget: W / 2,
    spawnTimer: 0.5,
    elapsed: 0,
    particles: [],
    popups: [],
    message: '',
    messageTimer: 0,
    shake: 0,
    nextLetterId: 1,
    rng: mulberry32((Date.now() % 2147483647) || 1),
  };
}

const state = freshState();

function burst(x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 130;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 40,
      life: 0.6 + Math.random() * 0.4,
      maxLife: 1,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

function popup(text, x, y, color, size = 26) {
  state.popups.push({ x, y, text, life: 1.4, color, size });
}

function setMessage(text) {
  state.message = text;
  state.messageTimer = 2.2;
}

function startRound(seed) {
  const keep = state;
  const next = freshState();
  next.screen = 'playing';
  if (seed !== undefined) next.rng = mulberry32(seed);
  // Keep the mute setting across rounds.
  next.muted = keep.muted;
  Object.assign(state, next);
}

function endRound() {
  if (state.screen !== 'playing') return;
  state.screen = 'over';
  state.timeLeft = 0;
  state.spell = [];
  fx.gameOver();
}

function doCast() {
  if (state.screen !== 'playing') return;
  const word = spellWord(state);
  const result = castWord(state);
  if (!result.ok) {
    if (result.reason === 'short') setMessage('Too short — spell 3 letters or more');
    else {
      setMessage(`"${word.toUpperCase()}" is not in the word list — try again!`);
      state.shake = 9;
      fx.invalid();
    }
    return;
  }
  state.score += result.points;
  state.wordsCast.push({ word: result.word, points: result.points });
  if (!state.bestWord || result.points > state.bestWord.points) state.bestWord = { word: result.word, points: result.points };
  if (result.word.length > state.longestWord.length) state.longestWord = result.word;
  state.combo = result.combo;
  state.comboTimer = COMBO_WINDOW;
  if (result.combo > state.bestCombo) state.bestCombo = result.combo;
  popup(`+${result.points}  ${result.word.toUpperCase()}!`, W / 2, 452, result.points >= 40 ? '#ffd94a' : '#7cfc9a', result.points >= 40 ? 30 : 26);
  burst(W / 2, 500, '#7cfc9a', 12);
  fx.castWord();
}

const actions = {
  rects,
  startRound: () => startRound(),
  cast: doCast,
  endRound,
  backToTitle: () => { state.screen = 'title'; state.spell = []; },
  toggleMute: () => {
    fx.muted = !fx.muted;
    state.muted = fx.muted;
    setMessage(fx.muted ? 'Sound off (M to turn back on)' : 'Sound on');
  },
};

const input = attachInput(canvas, state, actions, fx);

function progress() {
  return Math.min(1, state.elapsed / ROUND_SECONDS);
}

function update(dt) {
  state.elapsed += dt;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    endRound();
    return;
  }
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  // Catcher: arrow keys / A,D drive it directly, the mouse steers it.
  const keys = input.heldKeys;
  const speed = 540;
  if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) {
    state.catcherX -= speed * dt;
    state.catcherTarget = state.catcherX;
  }
  if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) {
    state.catcherX += speed * dt;
    state.catcherTarget = state.catcherX;
  }
  if (!keys.has('ArrowLeft') && !keys.has('a') && !keys.has('A') && !keys.has('ArrowRight') && !keys.has('d') && !keys.has('D')) {
    state.catcherX += (state.catcherTarget - state.catcherX) * Math.min(1, dt * 14);
  }
  state.catcherX = Math.max(70, Math.min(W - 70, state.catcherX));

  // Spawn falling letters, faster as the round goes on.
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    const p = progress();
    const letter = makeFallingLetter(state.rng, W);
    letter.vy = (FALL_START + (FALL_END - FALL_START) * p) * (0.9 + state.rng() * 0.25);
    state.falling.push(letter);
    state.spawnTimer = SPAWN_START + (SPAWN_END - SPAWN_START) * p;
  }

  // Move letters, catch them, or let them fall past.
  const catchTop = CATCHER_Y - TILE / 2;
  const catchBottom = CATCHER_Y + CATCHER_H + TILE / 2;
  for (let i = state.falling.length - 1; i >= 0; i--) {
    const f = state.falling[i];
    f.y += f.vy * dt;
    if (f.spent) {
      if (f.y < -60) state.falling.splice(i, 1);
      continue;
    }
    if (f.y >= catchTop && f.y <= catchBottom && Math.abs(f.x - state.catcherX) <= CATCHER_W / 2 + TILE / 2 - 6) {
      const tile = makeTile(f.letter, f.kind, state.nextLetterId++);
      if (addToRack(state.rack, tile)) {
        state.falling.splice(i, 1);
        burst(f.x, CATCHER_Y, f.kind === 'gold' ? '#ffd94a' : f.kind === 'skull' ? '#b79cff' : '#8fd8ef', 8);
        if (f.kind === 'gold') {
          fx.catchGold();
          popup('GOLDEN ×3!', f.x, CATCHER_Y - 30, '#ffd94a', 18);
        } else if (f.kind === 'skull') {
          fx.catchSkull();
          setMessage('Skull letter! It clogs your rack — cast a word to clear it');
        } else {
          fx.catchTile();
        }
      } else {
        // Rack full: the letter bounces off the basket and is lost.
        f.spent = true;
        f.vy = -260;
        popup('RACK FULL!', state.catcherX, CATCHER_Y - 34, '#ff9a9a', 18);
        fx.invalid();
      }
      continue;
    }
    if (f.y - TILE / 2 > FLOOR_Y) {
      state.falling.splice(i, 1);
      burst(f.x, FLOOR_Y, '#5a6b8c', 5);
    }
  }

  // Particles, popups, message, shake.
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.y -= 32 * dt;
    p.life -= dt;
    if (p.life <= 0) state.popups.splice(i, 1);
  }
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 34);

  // Last-ten-seconds tick.
  const prev = Math.ceil(state.timeLeft + dt);
  if (state.timeLeft <= 10 && Math.ceil(state.timeLeft) < prev) fx.tick();
}

// stageShot sets up one fixed screen for screenshots (?shot=play / end).
// The staged state is the game's own real state: the same renderer, the
// same rack and spell line a live round would show.
function stageShot(shot) {
  if (shot === 'play') {
    startRound(1);
    state.score = 86;
    state.wordsCast = [{ word: 'dog', points: 24 }, { word: 'fire', points: 38 }];
    state.bestWord = { word: 'fire', points: 38 };
    state.longestWord = 'fire';
    state.combo = 2;
    state.comboTimer = 4;
    state.bestCombo = 2;
    state.timeLeft = 47;
    state.elapsed = 43;
    const tiles = [
      makeTile('C', 'normal', 1), makeTile('A', 'normal', 2), makeTile('T', 'normal', 3),
      makeTile('D', 'normal', 4), makeTile('O', 'normal', 5), makeTile('G', 'normal', 6),
      makeTile('R', 'gold', 7),
    ];
    state.rack = tiles;
    state.spell = [0, 1, 2];
    state.falling = [
      { x: 200, y: 180, vy: 120, letter: 'E', kind: 'gold', phase: 0.5, wobble: 8 },
      { x: 760, y: 120, vy: 130, letter: '', kind: 'skull', phase: 1.2, wobble: 7 },
      { x: 480, y: 90, vy: 110, letter: 'S', kind: 'normal', phase: 2.1, wobble: 6 },
      { x: 620, y: 250, vy: 125, letter: 'N', kind: 'normal', phase: 0.2, wobble: 9 },
    ];
    state.popups = [{ x: W / 2, y: 452, text: '+38  FIRE!', life: 5, color: '#ffd94a', size: 30 }];
    state.nextLetterId = 8;
  } else if (shot === 'end') {
    startRound(1);
    state.score = 268;
    state.wordsCast = [
      { word: 'garden', points: 52 }, { word: 'quiz', points: 42 }, { word: 'fire', points: 38 },
      { word: 'moon', points: 24 }, { word: 'star', points: 22 }, { word: 'cat', points: 12 },
    ];
    state.bestWord = { word: 'garden', points: 52 };
    state.longestWord = 'garden';
    state.bestCombo = 3;
    state.timeLeft = 0;
    state.screen = 'over';
  }
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot === 'play' || shot === 'end') stageShot(shot);

// Test hook for the screenshot script and manual play-testing.
window.__letterfall = { state, actions, startRound, WORDS, letterValue };

// Game loop.
let last = performance.now();
let t = 0;
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  t += dt;
  if (state.screen === 'playing') update(dt);
  draw(ctx, state, rects, t, wordCount);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
