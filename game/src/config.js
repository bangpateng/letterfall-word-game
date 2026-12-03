// config.js — Letterfall's shared constants: one place for every number the
// game, its renderer and its input all agree on.
export const W = 960;
export const H = 600;
export const RACK_SIZE = 7;
export const ROUND_SECONDS = 90;
export const COMBO_WINDOW = 6; // seconds to cast again and keep the combo alive
export const CATCHER_Y = 430; // top edge of the basket
export const CATCHER_W = 120;
export const CATCHER_H = 26;
export const TILE = 46; // falling letter tile size
export const RACK_TILE = 52; // rack tile size
export const FLOOR_Y = 470; // letters below this are missed (they slide behind the bottom panel)
export const SPAWN_START = 0.62; // seconds between spawns at the round start
export const SPAWN_END = 0.38; // seconds between spawns at the round end
export const FALL_START = 95; // px/s at the round start
export const FALL_END = 185; // px/s at the round end

// Grade bands for the end-of-round screen.
export function gradeFor(score) {
  if (score >= 420) return 'S';
  if (score >= 320) return 'A';
  if (score >= 220) return 'B';
  if (score >= 120) return 'C';
  return 'D';
}
