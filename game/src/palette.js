// Pasar Kembar — palette and tiny canvas helpers.
//
// Every scene is drawn from these tokens so the three pictures share one
// batik-and-lantern colour language: indigo night, marigold, chili red,
// turmeric, teal and warm cream. Helpers keep the scene code declarative:
// a stall is a handful of named shapes, not raw path arithmetic.

export const INK = '#241b3a';
export const CREAM = '#fff3d6';
export const GOLD = '#ffb703';
export const CHILI = '#e63946';
export const TEAL = '#2a9d8f';
export const TURMERIC = '#fb8500';
export const PINK = '#ef476f';
export const SKY_NIGHT = '#1d1b4b';
export const SKY_DAWN = '#ffd9a0';
export const SKY_DUSK = '#7b4b94';
export const WOOD = '#8a5a33';
export const WOOD_DARK = '#5d3a1e';
export const LEAF = '#3d9970';
export const LEAF_DARK = '#256b4a';

/** Rounded rectangle path (no fill/stroke — caller decides). */
export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Filled rounded rectangle. */
export function box(ctx, x, y, w, h, r, fill) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Filled circle. */
export function dot(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Filled ellipse. */
export function oval(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Straight stroked line with round caps. */
export function line(ctx, x1, y1, x2, y2, width, stroke) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

/** Filled polygon from [x, y] pairs. */
export function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Centred text with an optional dark outline for legibility on busy art. */
export function label(ctx, text, x, y, size, fill, weight = 700, outline = null) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineWidth = Math.max(2, size / 7);
    ctx.strokeStyle = outline;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** Vertical two-stop gradient fill for a rectangle. */
export function skyGrad(ctx, x, y, w, h, top, bottom) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** Deterministic pseudo-random from a seed, so both panels agree exactly. */
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A hanging paper lantern: glow, ribbed body, cap and tassel. */
export function lantern(ctx, x, y, r, colour) {
  const glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4);
  glow.addColorStop(0, 'rgba(255,183,3,0.35)');
  glow.addColorStop(1, 'rgba(255,183,3,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
  oval(ctx, x, y, r, r * 0.82, colour);
  ctx.strokeStyle = 'rgba(36,27,58,0.35)';
  ctx.lineWidth = 1.5;
  for (const f of [-0.6, -0.3, 0, 0.3, 0.6]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(r * Math.cos(f * 1.4)) + 1, r * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  box(ctx, x - r * 0.35, y - r * 0.95, r * 0.7, 5, 2, INK);
  line(ctx, x, y + r * 0.82, x, y + r * 1.25, 3, GOLD);
  dot(ctx, x, y + r * 1.32, 3.5, CHILI);
}

/** A simple seated cat silhouette with tail, ears and collar. */
export function cat(ctx, x, y, s, fur, collar = CHILI) {
  oval(ctx, x, y, 20 * s, 15 * s, fur); // body
  dot(ctx, x + 16 * s, y - 13 * s, 11 * s, fur); // head
  poly(ctx, [[x + 8 * s, y - 20 * s], [x + 11 * s, y - 30 * s], [x + 16 * s, y - 21 * s]], fur);
  poly(ctx, [[x + 18 * s, y - 22 * s], [x + 24 * s, y - 30 * s], [x + 26 * s, y - 19 * s]], fur);
  ctx.beginPath(); // tail curling up
  ctx.moveTo(x - 18 * s, y + 6 * s);
  ctx.quadraticCurveTo(x - 34 * s, y - 2 * s, x - 28 * s, y - 22 * s);
  ctx.lineWidth = 6 * s;
  ctx.lineCap = 'round';
  ctx.strokeStyle = fur;
  ctx.stroke();
  dot(ctx, x + 19 * s, y - 14 * s, 1.8 * s, INK); // eye
  line(ctx, x + 8 * s, y - 5 * s, x + 24 * s, y - 3 * s, 4 * s, collar);
  dot(ctx, x + 17 * s, y, 3 * s, GOLD); // bell
}

/** A person seen from behind-ish: head, shirt, trousers, simple and readable. */
export function person(ctx, x, y, s, shirt, skin = '#c68642', hair = '#2b2118') {
  line(ctx, x - 5 * s, y + 26 * s, x - 6 * s, y + 48 * s, 7 * s, '#33415c');
  line(ctx, x + 5 * s, y + 26 * s, x + 7 * s, y + 48 * s, 7 * s, '#33415c');
  box(ctx, x - 11 * s, y - 2 * s, 22 * s, 32 * s, 8 * s, shirt);
  line(ctx, x - 11 * s, y + 4 * s, x - 19 * s, y + 22 * s, 6 * s, shirt);
  line(ctx, x + 11 * s, y + 4 * s, x + 19 * s, y + 22 * s, 6 * s, shirt);
  dot(ctx, x, y - 13 * s, 10 * s, skin);
  ctx.beginPath();
  ctx.arc(x, y - 15 * s, 10 * s, Math.PI, Math.PI * 2);
  ctx.fillStyle = hair;
  ctx.fill();
}

/** String of festoon bulbs sagging between two points. skipIndex drops one bulb. */
export function festoon(ctx, x1, y1, x2, y2, sag, count, skipIndex = -1) {
  const colours = [GOLD, PINK, TEAL, TURMERIC, '#ffd166'];
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag * 2, x2, y2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(20,16,43,0.8)';
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    if (i === skipIndex) continue;
    const t = (i + 0.5) / count;
    const mx = (x1 + x2) / 2;
    const my = Math.max(y1, y2) + sag * 2;
    const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
    line(ctx, bx, by, bx, by + 7, 2, INK);
    dot(ctx, bx, by + 12, 5.5, colours[i % colours.length]);
    dot(ctx, bx - 1.5, by + 10, 1.8, '#ffffff');
  }
}

/** Five-point star, filled or just outlined. */
export function star(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Heart shape for the lives row. */
export function heart(ctx, x, y, s, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y + 9 * s);
  ctx.bezierCurveTo(x - 14 * s, y - 2 * s, x - 8 * s, y - 13 * s, x, y - 6 * s);
  ctx.bezierCurveTo(x + 8 * s, y - 13 * s, x + 14 * s, y - 2 * s, x, y + 9 * s);
  ctx.fillStyle = fill;
  ctx.fill();
}
