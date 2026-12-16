// Pasar Kembar — Spot the Difference.
//
// Two near-identical pictures side by side; click a difference in either one
// and it is ringed on both. Three original Indonesian scenes (night market,
// harbour at dawn, city park at dusk) with 7, 9 and 11 differences of five
// kinds: missing, recoloured, renamed, moved and resized. Five hearts, three
// quadrant hints, synced zoom on both panels, a mirrored hover ring, a
// keyboard crosshair, stars and best scores kept in localStorage.
// Everything is procedural canvas art and WebAudio: no network, no assets.

import { SCENES, SCENE_W, SCENE_H } from './scenes.js';
import { SoundKit } from './audio.js';
import { loadProgress, saveProgress, recordWin } from './storage.js';
import {
  INK, CREAM, GOLD, CHILI, TEAL, TURMERIC, PINK,
  rr, box, dot, oval, line, label, skyGrad, star, heart, lantern, festoon, rng,
} from './palette.js';

const W = 1280;
const H = 800;
const PANEL_Y = 86;
const PANEL_X = [16, 656];
const BOTTOM_Y = 640;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const sound = new SoundKit();
const progress = loadProgress();
sound.setMuted(progress.muted);

let viewScale = 1;
let viewOX = 0;
let viewOY = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  viewScale = Math.min(canvas.width / W, canvas.height / H);
  viewOX = (canvas.width - W * viewScale) / 2;
  viewOY = (canvas.height - H * viewScale) / 2;
}
window.addEventListener('resize', resize);
resize();

/* ---------------- state ---------------- */

const game = {
  mode: 'menu', // menu | play | pause | win | lose
  sceneIndex: 0,
  found: new Set(),
  hearts: 5,
  hintsLeft: 3,
  hintsUsed: 0,
  misses: 0,
  elapsed: 0,
  lastTick: performance.now(),
  message: '',
  missMark: null, // {x, y, until}
  missLockUntil: 0,
  hintPulse: null, // {diff, until}
  shakeUntil: 0,
  zoom: 1,
  panX: SCENE_W / 2,
  panY: SCENE_H / 2,
  hover: null, // scene coords under the pointer
  crosshair: { x: SCENE_W / 2, y: SCENE_H / 2, active: false },
  buttons: [],
  winStats: null,
  frozen: false, // screenshot staging freezes the clock
};

const panelCache = new Map();
function panelImage(sceneIndex, variant) {
  const key = `${sceneIndex}:${variant}`;
  if (!panelCache.has(key)) {
    const off = document.createElement('canvas');
    off.width = SCENE_W;
    off.height = SCENE_H;
    SCENES[sceneIndex].draw(off.getContext('2d'), variant === 1);
    panelCache.set(key, off);
  }
  return panelCache.get(key);
}

function scene() { return SCENES[game.sceneIndex]; }
function remaining() { return scene().diffs.length - game.found.size; }
function scoreNow() {
  const base = game.found.size * 1000 - game.misses * 150 - game.hintsUsed * 250;
  return Math.max(0, base);
}
function fmtTime(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function announce(text) {
  game.message = text;
  statusEl.textContent = text;
}

function startScene(index) {
  game.sceneIndex = index;
  game.mode = 'play';
  game.found = new Set();
  game.hearts = 5;
  game.hintsLeft = 3;
  game.hintsUsed = 0;
  game.misses = 0;
  game.elapsed = 0;
  game.missMark = null;
  game.hintPulse = null;
  game.zoom = 1;
  game.panX = SCENE_W / 2;
  game.panY = SCENE_H / 2;
  game.crosshair = { x: SCENE_W / 2, y: SCENE_H / 2, active: false };
  announce(`${scene().name}: find ${scene().diffs.length} differences.`);
}

function starsFor() {
  if (game.misses <= 1 && game.hintsUsed === 0) return 3;
  if (game.misses <= 3 && game.hintsUsed <= 1) return 2;
  return 1;
}

function finishWin() {
  const timeBonus = Math.max(0, 3000 - Math.floor(game.elapsed) * 10);
  const total = scoreNow() + timeBonus;
  const stars = starsFor();
  const isBest = recordWin(progress, scene().id, total, stars, Math.floor(game.elapsed));
  game.winStats = { total, timeBonus, stars, isBest };
  game.mode = 'win';
  sound.win();
  announce(`Scene complete in ${fmtTime(game.elapsed)}. Score ${total}.`);
}

function markAt(sx, sy) {
  if (game.mode !== 'play') return;
  const now = performance.now();
  if (now < game.missLockUntil) return;
  const diffs = scene().diffs;
  let best = -1;
  let bestDist = Infinity;
  diffs.forEach((d, i) => {
    if (game.found.has(i)) return;
    const dist = Math.hypot(sx - d.x, sy - d.y);
    if (dist <= d.r + 14 && dist < bestDist) { best = i; bestDist = dist; }
  });
  if (best >= 0) {
    game.found.add(best);
    game.hintPulse = null;
    sound.found();
    announce(`Found: ${diffs[best].label}. ${remaining()} to go.`);
    if (remaining() === 0) finishWin();
    return;
  }
  // a tap on an already-found difference is free; anything else costs a heart
  const already = diffs.some((d, i) => game.found.has(i) && Math.hypot(sx - d.x, sy - d.y) <= d.r + 14);
  if (already) return;
  game.misses += 1;
  game.hearts -= 1;
  game.missMark = { x: sx, y: sy, until: now + 700 };
  game.missLockUntil = now + 600;
  game.shakeUntil = now + 280;
  sound.miss();
  if (game.hearts <= 0) {
    game.mode = 'lose';
    announce('Out of hearts. The remaining differences are ringed in teal.');
  } else {
    announce(`Not a difference. ${game.hearts} hearts left.`);
  }
}

function useHint() {
  if (game.mode !== 'play' || game.hintsLeft <= 0) return;
  const unfound = scene().diffs.map((d, i) => [d, i]).filter(([, i]) => !game.found.has(i));
  if (!unfound.length) return;
  const [diff] = unfound[Math.floor(Math.random() * unfound.length)];
  game.hintsLeft -= 1;
  game.hintsUsed += 1;
  game.hintPulse = { diff, until: performance.now() + 2600 };
  sound.hint();
  announce(`Hint: look inside the pulsing ring. ${game.hintsLeft} hints left.`);
}

function cycleZoom(focusX, focusY) {
  const steps = [1, 1.7, 2.4];
  const next = steps[(steps.indexOf(game.zoom) + 1) % steps.length];
  game.zoom = next;
  if (focusX !== undefined) { game.panX = focusX; game.panY = focusY; }
  clampPan();
  announce(next === 1 ? 'Zoom reset.' : `Zoom ${next}x. Drag to pan, Z to change.`);
}

function clampPan() {
  const halfW = SCENE_W / game.zoom / 2;
  const halfH = SCENE_H / game.zoom / 2;
  game.panX = Math.min(SCENE_W - halfW, Math.max(halfW, game.panX));
  game.panY = Math.min(SCENE_H - halfH, Math.max(halfH, game.panY));
}

/* ---------------- drawing: chrome ---------------- */

function backdrop() {
  skyGrad(ctx, 0, 0, W, H, '#191238', '#2c1e5e');
  const rand = rng(1234);
  for (let i = 0; i < 110; i++) {
    dot(ctx, rand() * W, rand() * H, rand() * 1.6 + 0.5, `rgba(255,243,214,${0.12 + rand() * 0.4})`);
  }
}

function button(x, y, w, h, text, action, opts = {}) {
  const hovered = game.hoverButton === action;
  box(ctx, x, y, w, h, 12, opts.fill || (hovered ? '#4a3a8a' : '#372a6e'));
  rr(ctx, x, y, w, h, 12);
  ctx.lineWidth = 2;
  ctx.strokeStyle = opts.stroke || 'rgba(255,183,3,0.65)';
  ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.colour || CREAM, 800);
  game.buttons.push({ x, y, w, h, action });
}

function drawMenu() {
  backdrop();
  festoon(ctx, 30, 54, 640, 30, 30, 12, -1);
  festoon(ctx, 640, 30, 1250, 54, 30, 12, -1);
  lantern(ctx, 120, 150, 30, CHILI);
  lantern(ctx, 1160, 150, 30, TEAL);
  label(ctx, 'PASAR KEMBAR', W / 2, 128, 76, GOLD, 900, INK);
  label(ctx, 'SPOT THE DIFFERENCE', W / 2, 182, 30, CREAM, 800);
  label(ctx, 'Twin pictures, tiny betrayals. Click a difference in either picture — it rings on both.',
    W / 2, 222, 21, '#d9d2ff', 600);
  SCENES.forEach((s, i) => {
    const x = 70 + i * 400;
    const y = 258;
    const w = 370;
    const h = 392;
    const hovered = game.hoverButton === `scene:${i}`;
    box(ctx, x, y, w, h, 20, hovered ? '#3d2c7d' : '#2e2166');
    rr(ctx, x, y, w, h, 20);
    ctx.lineWidth = hovered ? 4 : 2;
    ctx.strokeStyle = GOLD;
    ctx.stroke();
    ctx.save();
    rr(ctx, x + 14, y + 14, w - 28, 252, 14);
    ctx.clip();
    ctx.drawImage(panelImage(i, 0), x + 14, y + 14, w - 28, 252);
    ctx.restore();
    label(ctx, `${i + 1}. ${s.name}`, x + w / 2, y + 296, 30, CREAM, 900);
    label(ctx, `${s.english} · ${s.diffs.length} differences`, x + w / 2, y + 328, 18, GOLD, 700);
    label(ctx, s.blurb, x + w / 2, y + 356, 15.5, '#d9d2ff', 600);
    const rec = progress.scenes[s.id];
    for (let k = 0; k < 3; k++) {
      star(ctx, x + w / 2 - 34 + k * 34, y + 382, 13,
        rec && rec.stars > k ? GOLD : 'rgba(255,243,214,0.25)');
    }
    if (rec) label(ctx, `best ${rec.best}`, x + w - 52, y + 382, 16, '#d9d2ff', 700);
    game.buttons.push({ x, y, w, h, action: `scene:${i}` });
  });
  label(ctx, 'Mouse/touch: click a difference · H hint · Z zoom (drag to pan) · Arrows + Enter crosshair · P pause · M mute',
    W / 2, 700, 19, '#d9d2ff', 600);
  label(ctx, 'Five hearts per scene. Three hints. Faster and cleaner earns more stars.',
    W / 2, 734, 19, '#a99fe0', 600);
  button(W - 150, 24, 126, 44, progress.muted ? 'Sound: off' : 'Sound: on', 'mute', { size: 17 });
}

function drawHud() {
  box(ctx, 16, 14, W - 32, 58, 16, 'rgba(24,17,56,0.92)');
  rr(ctx, 16, 14, W - 32, 58, 16);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,183,3,0.55)';
  ctx.stroke();
  label(ctx, `${scene().name}`, 128, 36, 26, GOLD, 900);
  label(ctx, scene().english, 128, 60, 15, '#d9d2ff', 600);
  const total = scene().diffs.length;
  label(ctx, `FOUND ${game.found.size} / ${total}`, 356, 36, 24, CREAM, 900);
  label(ctx, `${remaining()} still hiding`, 356, 60, 16, remaining() ? PINK : TEAL, 800);
  // progress dots
  for (let i = 0; i < total; i++) {
    dot(ctx, 486 + i * 24, 44, 8, game.found.has(i) ? GOLD : 'rgba(255,243,214,0.22)');
    if (game.found.has(i)) label(ctx, '✓', 486 + i * 24, 45, 12, INK, 900);
  }
  label(ctx, fmtTime(game.elapsed), 800, 44, 30, CREAM, 900);
  for (let i = 0; i < 5; i++) {
    heart(ctx, 884 + i * 34, 44, 1.15, i < game.hearts ? CHILI : 'rgba(255,243,214,0.18)');
  }
  button(1062, 24, 92, 40, `Hint ${game.hintsLeft}`, 'hint', { size: 18 });
  button(1162, 24, 92, 40, 'Menu', 'menu', { size: 18 });
}

function drawPanels(now) {
  const shake = now < game.shakeUntil ? Math.sin(now / 18) * 4 : 0;
  PANEL_X.forEach((px, variant) => {
    const x = px + shake;
    box(ctx, x - 5, PANEL_Y - 5, SCENE_W + 10, SCENE_H + 10, 18, INK);
    ctx.save();
    rr(ctx, x, PANEL_Y, SCENE_W, SCENE_H, 14);
    ctx.clip();
    // synced zoom: both panels show the same window of their picture
    const vw = SCENE_W / game.zoom;
    const vh = SCENE_H / game.zoom;
    ctx.drawImage(panelImage(game.sceneIndex, variant),
      game.panX - vw / 2, game.panY - vh / 2, vw, vh,
      x, PANEL_Y, SCENE_W, SCENE_H);
    const toPanel = (sx, sy) => [
      x + (sx - (game.panX - vw / 2)) * game.zoom,
      PANEL_Y + (sy - (game.panY - vh / 2)) * game.zoom,
    ];
    // found rings on both panels
    scene().diffs.forEach((d, i) => {
      const isFound = game.found.has(i);
      const reveal = game.mode === 'lose' && !isFound;
      if (!isFound && !reveal) return;
      const [cx, cy] = toPanel(d.x, d.y);
      ctx.beginPath();
      ctx.arc(cx, cy, d.r * game.zoom, 0, Math.PI * 2);
      ctx.lineWidth = 5;
      ctx.strokeStyle = isFound ? GOLD : TEAL;
      if (reveal) ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(cx, cy, d.r * game.zoom + 5, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(36,27,58,0.75)';
      ctx.stroke();
      if (isFound) {
        dot(ctx, cx + d.r * game.zoom * 0.72, cy - d.r * game.zoom * 0.72, 13, GOLD);
        label(ctx, '✓', cx + d.r * game.zoom * 0.72, cy - d.r * game.zoom * 0.72 + 1, 16, INK, 900);
      }
    });
    // hint pulse: a shrinking ring that settles around the difference
    if (game.hintPulse && now < game.hintPulse.until) {
      const d = game.hintPulse.diff;
      const [cx, cy] = toPanel(d.x, d.y);
      const t = 1 - (game.hintPulse.until - now) / 2600;
      const r = (150 - 105 * Math.min(1, t * 1.6)) * game.zoom
        + Math.sin(now / 130) * 6;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(r, d.r * game.zoom + 12), 0, Math.PI * 2);
      ctx.lineWidth = 5;
      ctx.strokeStyle = PINK;
      ctx.setLineDash([14, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // miss X on both panels
    if (game.missMark && now < game.missMark.until) {
      const [cx, cy] = toPanel(game.missMark.x, game.missMark.y);
      line(ctx, cx - 16, cy - 16, cx + 16, cy + 16, 7, CHILI);
      line(ctx, cx + 16, cy - 16, cx - 16, cy + 16, 7, CHILI);
    }
    // mirrored hover ring: where you point in one, the twin answers
    if (game.mode === 'play' && game.hover) {
      const [cx, cy] = toPanel(game.hover.x, game.hover.y);
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255,243,214,0.9)';
      ctx.stroke();
      dot(ctx, cx, cy, 2.5, CREAM);
    }
    // keyboard crosshair, mirrored the same way
    if (game.mode === 'play' && game.crosshair.active) {
      const [cx, cy] = toPanel(game.crosshair.x, game.crosshair.y);
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = GOLD;
      ctx.stroke();
      line(ctx, cx - 30, cy, cx - 10, cy, 3, GOLD);
      line(ctx, cx + 10, cy, cx + 30, cy, 3, GOLD);
      line(ctx, cx, cy - 30, cx, cy - 10, 3, GOLD);
      line(ctx, cx, cy + 10, cx, cy + 30, 3, GOLD);
    }
    ctx.restore();
    label(ctx, variant === 0 ? 'ORIGINAL' : 'THE TWIN', x + 74, PANEL_Y + SCENE_H - 20, 17,
      CREAM, 900, INK);
    if (game.zoom > 1) {
      label(ctx, `${game.zoom}x`, x + SCENE_W - 40, PANEL_Y + 24, 18, GOLD, 900, INK);
    }
  });
}

function drawBottom() {
  box(ctx, 16, BOTTOM_Y, W - 32, 144, 16, 'rgba(24,17,56,0.92)');
  rr(ctx, 16, BOTTOM_Y, W - 32, 144, 16);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,183,3,0.4)';
  ctx.stroke();
  ctx.font = '700 21px "Trebuchet MS", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = CREAM;
  ctx.fillText(game.message || 'Click a difference in either picture.', 40, BOTTOM_Y + 26);
  // found checklist chips; unfound stay as numbered question marks
  let cx = 40;
  let cy = BOTTOM_Y + 48;
  scene().diffs.forEach((d, i) => {
    const text = game.found.has(i) ? `✓ ${d.label}` : `? difference ${i + 1}`;
    ctx.font = '700 15px "Trebuchet MS", system-ui, sans-serif';
    const w = ctx.measureText(text).width + 26;
    if (cx + w > 880) { cx = 40; cy += 32; }
    box(ctx, cx, cy, w, 26, 13, game.found.has(i) ? 'rgba(255,183,3,0.9)' : 'rgba(255,243,214,0.13)');
    label(ctx, text, cx + w / 2, cy + 14, 15, game.found.has(i) ? INK : '#b8aee8', 700);
    cx += w + 10;
  });
  label(ctx, `SCORE ${scoreNow()}`, 1030, BOTTOM_Y + 34, 24, GOLD, 900);
  button(918, BOTTOM_Y + 62, 104, 44, `Zoom ${game.zoom}x`, 'zoom', { size: 18 });
  button(1032, BOTTOM_Y + 62, 104, 44, game.mode === 'pause' ? 'Resume' : 'Pause', 'pause', { size: 18 });
  button(1146, BOTTOM_Y + 62, 104, 44, 'Restart', 'restart', { size: 18 });
  label(ctx, 'H hint · Z zoom · P pause · M mute', 1030, BOTTOM_Y + 128, 15, '#a99fe0', 600);
}

function overlayCard(title, lines) {
  ctx.fillStyle = 'rgba(16,11,40,0.72)';
  ctx.fillRect(0, 0, W, H);
  box(ctx, 340, 196, 600, 408, 26, '#2e2166');
  rr(ctx, 340, 196, 600, 408, 26);
  ctx.lineWidth = 3;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  festoon(ctx, 380, 232, 900, 232, 16, 9, -1);
  label(ctx, title, W / 2, 292, 44, GOLD, 900, INK);
  lines.forEach((text, i) => {
    label(ctx, text, W / 2, 344 + i * 36, 22, CREAM, 700);
  });
}

function drawOverlay() {
  if (game.mode === 'pause') {
    overlayCard('Paused', ['The twins wait. No peeking.', `Found ${game.found.size} of ${scene().diffs.length} · ${fmtTime(game.elapsed)}`]);
    button(520, 486, 240, 56, 'Resume', 'pause', { size: 22 });
    button(520, 556, 240, 56, 'Back to menu', 'menu', { size: 22 });
  } else if (game.mode === 'win') {
    const s = game.winStats;
    overlayCard(`${scene().name} solved!`, [
      `Time ${fmtTime(game.elapsed)} · Misses ${game.misses} · Hints ${game.hintsUsed}`,
      `Finds ${scene().diffs.length * 1000} − penalties + time bonus ${s.timeBonus}`,
      `Score ${s.total}${s.isBest ? ' — new best!' : ''}`,
    ]);
    for (let k = 0; k < 3; k++) {
      star(ctx, W / 2 - 64 + k * 64, 462, 30, s.stars > k ? GOLD : 'rgba(255,243,214,0.22)');
    }
    if (game.sceneIndex < SCENES.length - 1) {
      button(380, 514, 240, 56, 'Next scene', 'next', { size: 22, fill: '#7f4d08' });
    } else {
      button(380, 514, 240, 56, 'Play again', 'restart', { size: 22, fill: '#7f4d08' });
    }
    button(660, 514, 240, 56, 'Menu', 'menu', { size: 22 });
  } else if (game.mode === 'lose') {
    overlayCard('Out of hearts', [
      `You found ${game.found.size} of ${scene().diffs.length}.`,
      'The ones still hiding are ringed in teal',
      'behind this card. Study them, then retry.',
    ]);
    button(380, 514, 240, 56, 'Retry scene', 'restart', { size: 22, fill: '#7f4d08' });
    button(660, 514, 240, 56, 'Menu', 'menu', { size: 22 });
  }
}

function draw(now) {
  game.buttons = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#14102b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewOX, viewOY);
  if (game.mode === 'menu') {
    drawMenu();
    return;
  }
  backdrop();
  drawHud();
  drawPanels(now);
  drawBottom();
  drawOverlay();
}

/* ---------------- input ---------------- */

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return [(px - viewOX) / viewScale, (py - viewOY) / viewScale];
}

function panelSceneAt(lx, ly) {
  for (let variant = 0; variant < 2; variant++) {
    const px = PANEL_X[variant];
    if (lx >= px && lx <= px + SCENE_W && ly >= PANEL_Y && ly <= PANEL_Y + SCENE_H) {
      const vw = SCENE_W / game.zoom;
      const vh = SCENE_H / game.zoom;
      return {
        x: game.panX - vw / 2 + (lx - px) / game.zoom,
        y: game.panY - vh / 2 + (ly - PANEL_Y) / game.zoom,
      };
    }
  }
  return null;
}

function doAction(action) {
  sound.unlock();
  if (action.startsWith('scene:')) { sound.click(); startScene(Number(action.slice(6))); return; }
  switch (action) {
    case 'hint': useHint(); break;
    case 'zoom': cycleZoom(game.hover?.x, game.hover?.y); break;
    case 'pause':
      if (game.mode === 'play') { game.mode = 'pause'; announce('Paused.'); }
      else if (game.mode === 'pause') { game.mode = 'play'; announce('Resumed.'); }
      break;
    case 'restart': sound.click(); startScene(game.sceneIndex); break;
    case 'next': sound.click(); startScene(Math.min(SCENES.length - 1, game.sceneIndex + 1)); break;
    case 'menu': sound.click(); game.mode = 'menu'; announce('Choose a scene.'); break;
    case 'mute':
      progress.muted = !progress.muted;
      sound.setMuted(progress.muted);
      saveProgress(progress);
      announce(progress.muted ? 'Sound off.' : 'Sound on.');
      break;
    default: break;
  }
}

let drag = null;
canvas.addEventListener('pointermove', (event) => {
  const [lx, ly] = toLogical(event);
  const hit = [...game.buttons].reverse().find((b) => lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h);
  game.hoverButton = hit ? hit.action : null;
  canvas.style.cursor = hit ? 'pointer' : 'crosshair';
  const pos = panelSceneAt(lx, ly);
  game.hover = pos;
  if (drag && game.zoom > 1 && game.mode === 'play') {
    const dx = (lx - drag.lx) / game.zoom;
    const dy = (ly - drag.ly) / game.zoom;
    if (Math.hypot(lx - drag.startX, ly - drag.startY) > 7) drag.moved = true;
    if (drag.moved) {
      game.panX -= dx;
      game.panY -= dy;
      clampPan();
    }
    drag.lx = lx;
    drag.ly = ly;
  }
});

canvas.addEventListener('pointerdown', (event) => {
  sound.unlock();
  const [lx, ly] = toLogical(event);
  drag = { lx, ly, startX: lx, startY: ly, moved: false };
});

canvas.addEventListener('pointerup', (event) => {
  const [lx, ly] = toLogical(event);
  const wasDrag = drag && drag.moved;
  drag = null;
  if (wasDrag) return;
  const hit = [...game.buttons].reverse().find((b) => lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h);
  if (hit) { doAction(hit.action); return; }
  const pos = panelSceneAt(lx, ly);
  if (pos && game.mode === 'play') markAt(pos.x, pos.y);
});

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (game.mode !== 'play') return;
  const [lx, ly] = toLogical(event);
  const pos = panelSceneAt(lx, ly);
  cycleZoom(pos?.x, pos?.y);
}, { passive: false });

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  sound.unlock();
  if (game.mode === 'menu') {
    if (['1', '2', '3'].includes(key)) startScene(Number(key) - 1);
    if (key === 'm') doAction('mute');
    return;
  }
  const step = event.shiftKey ? 42 : 16;
  const move = (dx, dy) => {
    game.crosshair.active = true;
    game.crosshair.x = Math.min(SCENE_W - 8, Math.max(8, game.crosshair.x + dx));
    game.crosshair.y = Math.min(SCENE_H - 8, Math.max(8, game.crosshair.y + dy));
    if (game.zoom > 1) { game.panX = game.crosshair.x; game.panY = game.crosshair.y; clampPan(); }
  };
  if (key === 'arrowleft' || key === 'a') { move(-step, 0); event.preventDefault(); }
  else if (key === 'arrowright' || key === 'd') { move(step, 0); event.preventDefault(); }
  else if (key === 'arrowup' || key === 'w') { move(0, -step); event.preventDefault(); }
  else if (key === 'arrowdown' || key === 's') { move(0, step); event.preventDefault(); }
  else if (key === 'enter' || key === ' ') {
    if (game.mode === 'play' && game.crosshair.active) markAt(game.crosshair.x, game.crosshair.y);
    event.preventDefault();
  }
  else if (key === 'h') useHint();
  else if (key === 'z') cycleZoom(game.crosshair.x, game.crosshair.y);
  else if (key === 'p' || key === 'escape') doAction('pause');
  else if (key === 'm') doAction('mute');
  else if (key === 'r' && (game.mode === 'win' || game.mode === 'lose')) doAction('restart');
});

/* ---------------- screenshot staging ----------------
   ?shot=cover   Pasar Malam mid-hunt: 4 found, 3 remain (the cover)
   ?shot=menu    scene select
   ?shot=harbour Pelabuhan Pagi mid-hunt: 5 found, 4 remain, hint pulsing
   ?shot=win     Taman Senja solved card over the finished park        */
function stageShot(name) {
  game.frozen = true;
  if (name === 'menu') { game.mode = 'menu'; return; }
  if (name === 'harbour') {
    startScene(1);
    [0, 3, 4, 6, 8].forEach((i) => game.found.add(i));
    game.elapsed = 96;
    game.hearts = 4;
    game.misses = 1;
    game.hintsLeft = 2;
    game.hintsUsed = 1;
    game.hintPulse = { diff: scene().diffs[1], until: performance.now() + 2200 };
    announce('Found: The big hull turned teal. 4 to go.');
    return;
  }
  if (name === 'win') {
    startScene(2);
    scene().diffs.forEach((_, i) => game.found.add(i));
    game.elapsed = 148;
    game.misses = 1;
    finishWin();
    return;
  }
  // cover: the required mid-hunt state, markers on, several still unfound
  startScene(0);
  [0, 2, 3, 5].forEach((i) => game.found.add(i));
  game.elapsed = 74;
  game.hearts = 5;
  announce('Found: The market cat wandered off. 3 still hiding.');
}

/* ---------------- main loop ---------------- */

function frame(now) {
  const dt = Math.min(0.1, (now - game.lastTick) / 1000);
  game.lastTick = now;
  if (game.mode === 'play' && !game.frozen) game.elapsed += dt;
  draw(now);
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) stageShot(shot);
else announce('Pasar Kembar: choose a scene.');
requestAnimationFrame(frame);
window.__shotReady = true;
// exposed for the browser UAT harness: real state, no test-only behaviour
window.__pasar = { game, startScene, markAt, useHint, SCENES };
