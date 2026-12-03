// render.js — every pixel Letterfall draws: the dusk sky, the falling
// letter tiles, the basket, the rack and the spell line, the HUD, the
// title screen with its rules, and the end-of-round screen.
//
// The renderer also fills `rects` with the button and tile rectangles it
// drew, so input.js can hit-test clicks against exactly what the player
// sees. Nothing here loads a file: all art is drawn with canvas paths.
import { W, H, RACK_SIZE, TILE, RACK_TILE, CATCHER_Y, CATCHER_W, CATCHER_H, ROUND_SECONDS, gradeFor } from './config.js';
import { LETTER_VALUES } from './letters.js';

const FONT = "'Trebuchet MS', Verdana, sans-serif";
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 'bold', align = 'center') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// tileColors picks a tile's face from its kind and its letter: vowels warm,
// consonants cool, golden tiles glow, skull tiles go dark purple.
function tileColors(tile) {
  if (tile.kind === 'gold') return { face: '#ffd94a', edge: '#b8860b', ink: '#5a3d00' };
  if (tile.kind === 'skull') return { face: '#4c3a78', edge: '#2e2350', ink: '#ffffff' };
  if (VOWELS.has(tile.letter)) return { face: '#f5b942', edge: '#b97e1a', ink: '#4a2c00' };
  return { face: '#5ec8e5', edge: '#2b7ea3', ink: '#06344a' };
}

function drawSkull(ctx, x, y, s) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y - s * 0.15, s * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - s * 0.32, y + s * 0.2, s * 0.64, s * 0.3);
  ctx.fillStyle = '#2e2350';
  ctx.beginPath();
  ctx.arc(x - s * 0.2, y - s * 0.15, s * 0.13, 0, Math.PI * 2);
  ctx.arc(x + s * 0.2, y - s * 0.15, s * 0.13, 0, Math.PI * 2);
  ctx.fill();
}

function drawTile(ctx, tile, x, y, size, selected) {
  const c = tileColors(tile);
  if (tile.kind === 'gold') {
    ctx.save();
    ctx.shadowColor = '#ffd94a';
    ctx.shadowBlur = 14;
    roundRect(ctx, x, y, size, size, 9);
    ctx.fillStyle = c.face;
    ctx.fill();
    ctx.restore();
  } else {
    roundRect(ctx, x, y, size, size, 9);
    ctx.fillStyle = c.face;
    ctx.fill();
  }
  ctx.lineWidth = selected ? 4 : 2;
  ctx.strokeStyle = selected ? '#22c55e' : c.edge;
  roundRect(ctx, x, y, size, size, 9);
  ctx.stroke();
  if (tile.kind === 'skull') {
    drawSkull(ctx, x + size / 2, y + size / 2, size * 0.62);
  } else {
    text(ctx, tile.letter, x + size / 2, y + size / 2 + 1, size * 0.58, c.ink);
    text(ctx, String(LETTER_VALUES[tile.letter] ?? 1), x + size - 9, y + size - 10, 11, c.ink, 'bold', 'right');
    if (tile.kind === 'gold') text(ctx, 'x3', x + 9, y + 10, 10, c.ink, 'bold', 'left');
  }
}

function drawBackground(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a2340');
  g.addColorStop(0.55, '#274b63');
  g.addColorStop(1, '#2e6f6a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Stars, twinkling slowly.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 137.5) % W;
    const sy = (i * 89.3) % 210;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Distant hills.
  ctx.fillStyle = '#16283e';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(240, 400, 480, 452);
  ctx.quadraticCurveTo(720, 498, W, 430);
  ctx.lineTo(W, 470);
  ctx.lineTo(0, 470);
  ctx.closePath();
  ctx.fill();
}

function drawBasket(ctx, x) {
  const y = CATCHER_Y;
  // Net: a woven basket the player slides along the catch line.
  ctx.fillStyle = '#8b5a2b';
  roundRect(ctx, x - CATCHER_W / 2, y, CATCHER_W, CATCHER_H, 8);
  ctx.fill();
  ctx.strokeStyle = '#5d3a17';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 22, y + 2);
    ctx.lineTo(x + i * 22, y + CATCHER_H - 2);
    ctx.stroke();
  }
  roundRect(ctx, x - CATCHER_W / 2, y, CATCHER_W, CATCHER_H, 8);
  ctx.stroke();
  ctx.fillStyle = '#d9a066';
  ctx.fillRect(x - CATCHER_W / 2 - 4, y - 4, CATCHER_W + 8, 7);
  // Catch-line hint.
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(20, y + CATCHER_H / 2);
  ctx.lineTo(W - 20, y + CATCHER_H / 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawHud(ctx, state) {
  text(ctx, `SCORE ${state.score}`, 18, 30, 26, '#ffffff', 'bold', 'left');
  if (state.combo >= 2) {
    ctx.fillStyle = '#f97316';
    roundRect(ctx, 18, 48, 118, 26, 13);
    ctx.fill();
    text(ctx, `COMBO x${state.combo}`, 77, 62, 15, '#ffffff');
  }
  // Timer bar.
  const tx = 300, tw = 360, ty = 20, th = 16;
  const frac = Math.max(0, state.timeLeft / ROUND_SECONDS);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, tx - 2, ty - 2, tw + 4, th + 4, 8);
  ctx.fill();
  ctx.fillStyle = frac < 0.12 ? '#ef4444' : '#22c55e';
  if (frac > 0) {
    roundRect(ctx, tx, ty, tw * frac, th, 7);
    ctx.fill();
  }
  const secs = Math.ceil(state.timeLeft);
  text(ctx, `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, tx + tw / 2, ty + th + 14, 15, '#ffffff');
  text(ctx, `WORDS ${state.wordsCast.length}`, W - 92, 30, 20, '#ffffff', 'bold', 'right');
  // Small end-round button, top right.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, W - 72, 8, 58, 28, 8);
  ctx.fill();
  text(ctx, 'END', W - 43, 23, 13, '#ffffff');
}

function drawBottomPanel(ctx, state, rects) {
  // Solid panel behind the spell line and rack, so missed letters slide
  // out of sight under it.
  ctx.fillStyle = '#101c33';
  ctx.fillRect(0, 464, W, H - 464);
  ctx.fillStyle = '#22304f';
  ctx.fillRect(0, 464, W, 3);

  // Spell line.
  text(ctx, 'YOUR SPELL', 60, 492, 14, '#9fb3d1', 'bold', 'left');
  const n = state.spell.length;
  const gap = 8;
  const totalW = n * RACK_TILE + Math.max(0, n - 1) * gap;
  let sx = (W - totalW) / 2;
  rects.spellTiles = [];
  for (let j = 0; j < n; j++) {
    const slot = state.spell[j];
    const tile = state.rack[slot];
    drawTile(ctx, tile, sx, 470, RACK_TILE, true);
    rects.spellTiles.push({ x: sx, y: 470, w: RACK_TILE, h: RACK_TILE });
    sx += RACK_TILE + gap;
  }
  if (n === 0) {
    text(ctx, 'catch letters, then click them to spell a word', W / 2, 496, 16, '#7d8fb0', 'normal');
  }
  // CAST button, right of the spell line.
  const castOn = n >= 3;
  ctx.fillStyle = castOn ? '#22c55e' : '#3a4a63';
  roundRect(ctx, 812, 470, 128, 52, 10);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = castOn ? '#15803d' : '#2a3850';
  roundRect(ctx, 812, 470, 128, 52, 10);
  ctx.stroke();
  text(ctx, 'CAST  ⏎', 876, 497, 20, '#ffffff');
  rects.castButton = { x: 812, y: 470, w: 128, h: 52 };

  // Rack.
  const rackW = RACK_SIZE * RACK_TILE + (RACK_SIZE - 1) * gap;
  let rx = (W - rackW) / 2;
  rects.rackTiles = [];
  for (let i = 0; i < RACK_SIZE; i++) {
    const tile = state.rack[i];
    if (tile) {
      drawTile(ctx, tile, rx, 534, RACK_TILE, state.spell.includes(i));
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      roundRect(ctx, rx, 534, RACK_TILE, RACK_TILE, 9);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      roundRect(ctx, rx, 534, RACK_TILE, RACK_TILE, 9);
      ctx.stroke();
    }
    rects.rackTiles.push({ x: rx, y: 534, w: RACK_TILE, h: RACK_TILE });
    rx += RACK_TILE + gap;
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, state) {
  for (const p of state.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.5));
    text(ctx, p.text, p.x, p.y, p.size, p.color);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state, rects, wordCount) {
  ctx.fillStyle = 'rgba(8, 14, 30, 0.82)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'LETTERFALL', W / 2, 96, 76, '#ffd94a');
  text(ctx, 'Catch letters. Cast words.', W / 2, 158, 24, '#e8f1ff', 'normal');
  // Rules panel.
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  roundRect(ctx, 170, 196, 620, 216, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, 170, 196, 620, 216, 14);
  ctx.stroke();
  const rules = [
    'Move the basket with  ←  →  or the mouse — catch the falling letters.',
    'Click rack letters (or type them) to build a word, then CAST it.',
    'Longer words pay more. Cast again within 6 seconds to grow a combo.',
    'Golden letters are worth ×3. Skull letters clog your rack —',
    'cast any word to clear them. 90 seconds — how many words can you cast?',
  ];
  rules.forEach((line, i) => text(ctx, line, W / 2, 224 + i * 34, 18, '#e8f1ff', 'normal'));
  // Start button.
  ctx.fillStyle = '#22c55e';
  roundRect(ctx, 350, 446, 260, 62, 12);
  ctx.fill();
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 3;
  roundRect(ctx, 350, 446, 260, 62, 12);
  ctx.stroke();
  text(ctx, '▶  START', W / 2, 478, 26, '#ffffff');
  rects.startButton = { x: 350, y: 446, w: 260, h: 62 };
  text(ctx, `${wordCount.toLocaleString('en-US')} words in the list  ·  90 seconds a round  ·  keyboard or mouse`, W / 2, 556, 15, '#9fb3d1', 'normal');
  text(ctx, 'M mute  ·  R restart', W / 2, 582, 13, '#6b7d9c', 'normal');
}

function drawGameOver(ctx, state, rects) {
  ctx.fillStyle = 'rgba(8, 14, 30, 0.85)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, "TIME'S UP!", W / 2, 92, 52, '#ffd94a');
  text(ctx, `SCORE  ${state.score}`, W / 2 - 90, 180, 44, '#ffffff', 'bold', 'center');
  // Grade medallion.
  const gx = W / 2 + 170, gy = 180;
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.arc(gx, gy, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(gx, gy, 52, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, gradeFor(state.score), gx, gy + 2, 56, '#5a3d00');
  const rows = [
    ['Words cast', String(state.wordsCast.length)],
    ['Longest word', state.longestWord ? state.longestWord.toUpperCase() : '—'],
    ['Best word', state.bestWord ? `${state.bestWord.word.toUpperCase()}  +${state.bestWord.points}` : '—'],
    ['Best combo', `x${state.bestCombo || 1}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 258 + i * 40;
    text(ctx, label, 330, y, 20, '#9fb3d1', 'normal', 'left');
    text(ctx, value, 630, y, 20, '#ffffff', 'bold', 'right');
  });
  if (state.wordsCast.length > 0) {
    const list = state.wordsCast.map((w) => w.word.toUpperCase()).join('  ·  ');
    text(ctx, list, W / 2, 428, 16, '#7d8fb0', 'normal');
  }
  ctx.fillStyle = '#22c55e';
  roundRect(ctx, 300, 466, 180, 56, 10);
  ctx.fill();
  text(ctx, 'PLAY AGAIN', 390, 495, 20, '#ffffff');
  rects.againButton = { x: 300, y: 466, w: 180, h: 56 };
  ctx.fillStyle = '#3a4a63';
  roundRect(ctx, 500, 466, 140, 56, 10);
  ctx.fill();
  text(ctx, 'MENU', 570, 495, 20, '#ffffff');
  rects.menuButton = { x: 500, y: 466, w: 140, h: 56 };
  text(ctx, 'press R to play again', W / 2, 560, 14, '#6b7d9c', 'normal');
}

// draw paints one frame. `t` is seconds since the page loaded, for wobble
// and twinkle. `rects` is filled with this frame's clickable rectangles.
export function draw(ctx, state, rects, t, wordCount) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, t);
  if (state.screen === 'title') {
    drawTitle(ctx, state, rects, wordCount);
    ctx.restore();
    return;
  }
  // Falling letters.
  for (const letter of state.falling) {
    const x = letter.x + Math.sin(t * 2 + letter.phase) * letter.wobble;
    drawTile(ctx, letter, x - TILE / 2, letter.y - TILE / 2, TILE, false);
  }
  drawBasket(ctx, state.catcherX);
  drawHud(ctx, state);
  drawBottomPanel(ctx, state, rects);
  drawParticles(ctx, state);
  drawPopups(ctx, state);
  if (state.messageTimer > 0) {
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    text(ctx, state.message, W / 2, 108, 20, '#ffd94a');
    ctx.globalAlpha = 1;
  }
  if (state.screen === 'over') drawGameOver(ctx, state, rects);
  ctx.restore();
}
