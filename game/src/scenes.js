// Pasar Kembar — the three hand-drawn scenes and their differences.
//
// Each scene is one drawing function called twice: variant 0 is the original,
// variant 1 is the twin with every difference applied. Because both panels run
// the same code with the same seeded randomness, the pictures match everywhere
// except at the listed difference points — a fair tap always counts.
// Scene space is 608x540; difference x/y/r are in that space and the ring the
// player earns is drawn at exactly those coordinates on both panels.

import {
  INK, CREAM, GOLD, CHILI, TEAL, TURMERIC, PINK, WOOD, WOOD_DARK,
  LEAF, LEAF_DARK, rr, box, dot, oval, line, poly, label, skyGrad, rng,
  lantern, cat, person, festoon,
} from './palette.js';

export const SCENE_W = 608;
export const SCENE_H = 540;

/* ------------------------------------------------------------------ */
/* Scene 1 — Pasar Malam: a night market under a ferris wheel.         */
/* ------------------------------------------------------------------ */

function stall(ctx, x, w, awningA, awningB, sign, signColour) {
  // posts, counter, crates of goods, striped awning with scalloped edge
  line(ctx, x + 8, 330, x + 8, 505, 7, WOOD_DARK);
  line(ctx, x + w - 8, 330, x + w - 8, 505, 7, WOOD_DARK);
  box(ctx, x, 428, w, 78, 6, WOOD);
  box(ctx, x, 428, w, 14, 6, WOOD_DARK);
  for (let i = 0; i < 6; i++) { // goods: jars and fruit piles on the counter
    const gx = x + 22 + i * ((w - 40) / 5);
    if (i % 2 === 0) {
      box(ctx, gx - 10, 398, 20, 30, 5, [CHILI, GOLD, TEAL][i % 3]);
      box(ctx, gx - 11, 392, 22, 8, 3, INK);
    } else {
      dot(ctx, gx - 9, 420, 10, TURMERIC);
      dot(ctx, gx + 9, 420, 10, '#f4845f');
      dot(ctx, gx, 408, 10, GOLD);
    }
  }
  const stripes = 7;
  for (let i = 0; i < stripes; i++) {
    const sx = x - 6 + (i * (w + 12)) / stripes;
    poly(ctx, [[sx, 336], [sx + (w + 12) / stripes, 336],
      [sx + (w + 12) / stripes - 12, 298], [sx + 12, 298]],
      i % 2 === 0 ? awningA : awningB);
    dot(ctx, sx + (w + 12) / stripes / 2, 338, 9, i % 2 === 0 ? awningA : awningB);
  }
  box(ctx, x + w / 2 - 58, 350, 116, 34, 8, signColour);
  rr(ctx, x + w / 2 - 58, 350, 116, 34, 8);
  ctx.lineWidth = 3;
  ctx.strokeStyle = CREAM;
  ctx.stroke();
  label(ctx, sign, x + w / 2, 368, 21, CREAM, 800);
}

function ferris(ctx, cx, cy, r, changed) {
  line(ctx, cx, cy, cx - 58, cy + r + 78, 9, '#3a3566');
  line(ctx, cx, cy, cx + 58, cy + r + 78, 9, '#3a3566');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#57509a';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(140,132,220,0.7)';
  ctx.stroke();
  const cabinColours = [CHILI, TEAL, GOLD, PINK, TURMERIC, '#4cc9f0', LEAF, '#b5179e'];
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    line(ctx, cx, cy, px, py, 3, 'rgba(140,132,220,0.8)');
    dot(ctx, px, py, 4, GOLD);
    // cabin 0 (top) is difference 3: chili red in the original, gold in the twin
    const colour = i === 0 && changed ? GOLD : cabinColours[i];
    box(ctx, px - 19, py + 4, 38, 30, 9, colour);
    box(ctx, px - 13, py + 10, 26, 13, 4, '#dff6ff');
    poly(ctx, [[px - 22, py + 6], [px + 22, py + 6], [px, py - 8]], INK);
  }
  dot(ctx, cx, cy, 15, GOLD);
  dot(ctx, cx, cy, 7, CHILI);
}

function drawPasarMalam(ctx, changed) {
  skyGrad(ctx, 0, 0, SCENE_W, SCENE_H, '#171243', '#3d2b6e');
  const rand = rng(42);
  for (let i = 0; i < 90; i++) {
    dot(ctx, rand() * SCENE_W, rand() * 300, rand() * 1.8 + 0.6,
      `rgba(255,243,214,${0.35 + rand() * 0.6})`);
  }
  // difference 1: the moon shrinks in the twin
  const moonR = changed ? 21 : 33;
  dot(ctx, 76, 64, moonR + 12, 'rgba(255,243,214,0.16)');
  dot(ctx, 76, 64, moonR, '#ffe9b8');
  dot(ctx, 76 - moonR * 0.35, 64 - moonR * 0.2, moonR * 0.18, '#f2d492');
  dot(ctx, 76 + moonR * 0.3, 64 + moonR * 0.35, moonR * 0.13, '#f2d492');
  // distant rooftops
  poly(ctx, [[0, 300], [0, 238], [70, 238], [105, 208], [150, 238], [230, 238],
    [230, 300]], '#241d52');
  for (let i = 0; i < 14; i++) {
    box(ctx, 14 + (i % 5) * 44, 250 + Math.floor(i / 5) * 18, 12, 9, 2,
      i % 3 === 0 ? '#5a5396' : GOLD);
  }
  ferris(ctx, 472, 196, 112, changed);
  // difference 2: one festoon bulb is missing in the twin
  festoon(ctx, 8, 122, 302, 106, 26, 9, changed ? 4 : -1);
  festoon(ctx, 302, 106, 600, 128, 22, 9, -1);
  // ground
  ctx.fillStyle = '#2c2154';
  ctx.fillRect(0, 502, SCENE_W, 38);
  ctx.fillStyle = 'rgba(255,183,3,0.13)';
  ctx.fillRect(0, 502, SCENE_W, 5);
  const rand2 = rng(7);
  for (let i = 0; i < 40; i++) oval(ctx, rand2() * SCENE_W, 512 + rand2() * 24, 9, 3, 'rgba(255,243,214,0.10)');
  // stalls: difference 4 recolours the middle awning, 5 renames the right sign
  stall(ctx, 18, 172, CHILI, CREAM, 'SATE', '#7f1d2d');
  stall(ctx, 208, 186, changed ? PINK : TEAL, CREAM, 'JAGUNG', '#14524a');
  stall(ctx, 412, 178, TURMERIC, CREAM, changed ? 'MIE AYAM' : 'BAKSO', '#8a4b08');
  // difference 7: the right-hand lantern hangs further left in the twin
  lantern(ctx, 118, 402, 15, CHILI);
  lantern(ctx, 300, 402, 15, GOLD);
  lantern(ctx, changed ? 452 : 508, 402, 16, PINK);
  line(ctx, 118, 384, 118, 388, 3, INK);
  // satay smoke curls over the first stall
  ctx.strokeStyle = 'rgba(255,243,214,0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const sx of [52, 84, 150]) {
    ctx.beginPath();
    ctx.moveTo(sx, 392);
    ctx.bezierCurveTo(sx - 10, 368, sx + 12, 352, sx, 330);
    ctx.stroke();
  }
  person(ctx, 168, 452, 0.95, TEAL);
  person(ctx, 428, 458, 0.9, PINK, '#8d5524');
  person(ctx, 352, 466, 0.8, GOLD, '#e0ac69');
  // difference 6: the market cat is gone in the twin
  box(ctx, 34, 482, 74, 24, 4, WOOD_DARK);
  line(ctx, 34, 494, 108, 494, 3, WOOD);
  if (!changed) cat(ctx, 72, 468, 0.95, '#f4a259');
  // balloon bunch by the middle stall
  for (const [bx, by, bc] of [[398, 238, CHILI], [424, 222, GOLD], [446, 244, TEAL], [420, 262, PINK]]) {
    line(ctx, 420, 330, bx, by + 18, 1.6, 'rgba(255,243,214,0.7)');
    oval(ctx, bx, by, 17, 21, bc);
    dot(ctx, bx - 6, by - 7, 4, 'rgba(255,255,255,0.65)');
  }
}

/* ------------------------------------------------------------------ */
/* Scene 2 — Pelabuhan Pagi: a harbour at dawn.                        */
/* ------------------------------------------------------------------ */

function boat(ctx, x, y, s, hull, sailStripe, name) {
  line(ctx, x, y - 118 * s, x, y, 6 * s, WOOD_DARK); // mast
  poly(ctx, [[x + 4 * s, y - 114 * s], [x + 4 * s, y - 12 * s], [x + 62 * s, y - 12 * s]], CREAM);
  poly(ctx, [[x - 4 * s, y - 104 * s], [x - 4 * s, y - 12 * s], [x - 48 * s, y - 12 * s]], '#ffe3ae');
  // sail stripe (difference on the big boat)
  poly(ctx, [[x + 4 * s, y - 62 * s], [x + 36 * s, y - 62 * s],
    [x + 48 * s, y - 40 * s], [x + 4 * s, y - 40 * s]], sailStripe);
  poly(ctx, [[x, y - 122 * s], [x + 26 * s, y - 114 * s], [x, y - 106 * s]], CHILI); // flag
  poly(ctx, [[x - 74 * s, y], [x + 78 * s, y], [x + 56 * s, y + 34 * s],
    [x - 50 * s, y + 34 * s]], hull);
  box(ctx, x - 74 * s, y - 8 * s, 152 * s, 10 * s, 4 * s, WOOD_DARK);
  const ports = name ? 2 : 4;
  for (let i = 0; i < ports; i++) dot(ctx, x - 48 * s + i * 26 * s, y + 16 * s, 6.5 * s, '#dff6ff');
  if (name) label(ctx, name, x + 38 * s, y + 17 * s, 19 * s, CREAM, 800);
  oval(ctx, x, y + 44 * s, 76 * s, 7 * s, 'rgba(255,255,255,0.35)');
}

function gull(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x - 16 * s, y);
  ctx.quadraticCurveTo(x - 6 * s, y - 9 * s, x, y);
  ctx.quadraticCurveTo(x + 6 * s, y - 9 * s, x + 16 * s, y);
  ctx.lineWidth = 3.2 * s;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#33566b';
  ctx.stroke();
}

function drawPelabuhan(ctx, changed) {
  skyGrad(ctx, 0, 0, SCENE_W, 330, '#8ecae6', '#ffe5c2');
  dot(ctx, 96, 84, 52, 'rgba(255,183,3,0.28)');
  dot(ctx, 96, 84, 34, GOLD);
  // difference 1: a cloud is missing in the twin
  const cloud = (x, y, s) => {
    oval(ctx, x, y, 44 * s, 17 * s, '#ffffff');
    oval(ctx, x - 26 * s, y + 5 * s, 30 * s, 13 * s, '#ffffff');
    oval(ctx, x + 28 * s, y + 5 * s, 32 * s, 14 * s, '#fdf3e3');
  };
  if (!changed) cloud(226, 72, 1);
  cloud(420, 56, 0.8);
  cloud(548, 96, 0.65);
  // difference 7: one gull of the flock is missing in the twin
  gull(ctx, 268, 128, 1);
  gull(ctx, 316, 104, 0.85);
  if (!changed) gull(ctx, 356, 134, 0.95);
  gull(ctx, 150, 150, 0.8);
  // far hills and sea
  poly(ctx, [[0, 330], [0, 286], [120, 252], [250, 292], [360, 330]], '#5e8c7b');
  poly(ctx, [[330, 330], [470, 276], [608, 318], [608, 330]], '#4a7a68');
  skyGrad(ctx, 0, 330, SCENE_W, 150, '#219ebc', '#126782');
  const rand = rng(99);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const wx = rand() * SCENE_W;
    const wy = 342 + rand() * 128;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 12, wy - 5, wx + 24, wy);
    ctx.stroke();
  }
  // lighthouse on rocks (differences 2 lamp, 3 stripe colour)
  poly(ctx, [[452, 480], [486, 408], [548, 408], [584, 480]], '#5b6770');
  poly(ctx, [[470, 480], [500, 428], [540, 428], [566, 480]], '#78858f');
  poly(ctx, [[492, 412], [502, 168], [534, 168], [544, 412]], CREAM);
  poly(ctx, [[497, 330], [500, 262], [536, 262], [539, 330]],
    changed ? TEAL : CHILI);
  poly(ctx, [[500, 222], [502, 184], [534, 184], [536, 222]], CHILI);
  box(ctx, 510, 356, 17, 30, 7, WOOD_DARK);
  dot(ctx, 518, 300, 8, '#dff6ff');
  box(ctx, 494, 150, 48, 20, 4, INK);
  if (!changed) {
    dot(ctx, 518, 140, 34, 'rgba(255,183,3,0.35)');
    poly(ctx, [[518, 140], [392, 108], [392, 172]], 'rgba(255,214,90,0.30)');
  }
  box(ctx, 504, 124, 28, 28, 4, changed ? '#546e7a' : GOLD);
  poly(ctx, [[498, 124], [538, 124], [518, 98]], CHILI);
  // boats: difference 4 sail stripe, 5 hull colour, 6 name on the small boat
  boat(ctx, 168, 372, 1.05, changed ? TEAL : TURMERIC, changed ? PINK : TEAL, null);
  boat(ctx, 348, 416, 0.72, '#4361ee', GOLD, changed ? 'RAJA' : 'RAYA');
  boat(ctx, 66, 448, 0.5, CHILI, CREAM, null);
  // dock foreground
  ctx.fillStyle = WOOD;
  ctx.fillRect(0, 480, SCENE_W, 60);
  for (let i = 0; i < 9; i++) line(ctx, i * 76, 480, i * 76, 540, 3, WOOD_DARK);
  line(ctx, 0, 482, SCENE_W, 482, 5, WOOD_DARK);
  for (const px of [40, 250, 560]) box(ctx, px, 462, 14, 44, 4, WOOD_DARK);
  // difference 8: three rope coils become two in the twin
  const coil = (x, y) => {
    for (const r of [17, 12, 7]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#c9a86a';
      ctx.stroke();
    }
  };
  coil(96, 508);
  coil(140, 514);
  if (!changed) coil(118, 492);
  // crates and difference 9: the fish basket is empty in the twin
  box(ctx, 196, 492, 58, 42, 4, WOOD_DARK);
  line(ctx, 196, 506, 254, 506, 3, WOOD);
  line(ctx, 196, 520, 254, 520, 3, WOOD);
  box(ctx, 408, 496, 66, 38, 5, '#a9713f');
  if (!changed) {
    for (const [fx, fy, fr] of [[424, 494, -0.4], [444, 488, 0.2], [460, 496, 0.7]]) {
      oval(ctx, fx, fy, 17, 7, '#90e0ef', fr);
      poly(ctx, [[fx - 16, fy], [fx - 26, fy - 8], [fx - 26, fy + 8]], '#48cae4');
      dot(ctx, fx + 10, fy - 2, 2.4, INK);
    }
  }
  cat(ctx, 300, 500, 0.9, '#6c757d', TEAL);
  person(ctx, 540, 462, 0.9, CHILI, '#8d5524');
}

/* ------------------------------------------------------------------ */
/* Scene 3 — Taman Senja: a city park at dusk.                         */
/* ------------------------------------------------------------------ */

function tree(ctx, x, y, s, changed) {
  line(ctx, x, y, x - 6 * s, y - 92 * s, 17 * s, WOOD_DARK);
  line(ctx, x - 4 * s, y - 70 * s, x - 52 * s, y - 118 * s, 9 * s, WOOD_DARK);
  line(ctx, x - 2 * s, y - 80 * s, x + 48 * s, y - 126 * s, 9 * s, WOOD_DARK);
  const blobs = [[0, -150, 62], [-56, -122, 46], [56, -128, 48], [-24, -104, 42], [30, -102, 40]];
  for (const [bx, by, br] of blobs) dot(ctx, x + bx * s, y + by * s, br * s, LEAF_DARK);
  for (const [bx, by, br] of blobs) dot(ctx, x + (bx - 8) * s, y + (by - 10) * s, br * 0.72 * s, LEAF);
  // difference 2: the orange fruit cluster is gone in the twin
  if (!changed) {
    const rand = rng(5);
    for (let i = 0; i < 16; i++) {
      dot(ctx, x + (rand() * 130 - 65) * s, y - (96 + rand() * 92) * s, 6.5 * s, TURMERIC);
    }
  }
}

function lampPost(ctx, x, y, lit) {
  line(ctx, x, y, x, y - 128, 7, INK);
  poly(ctx, [[x - 16, y], [x + 16, y], [x + 9, y - 16], [x - 9, y - 16]], INK);
  if (lit) dot(ctx, x, y - 142, 30, 'rgba(255,214,90,0.35)');
  dot(ctx, x, y - 142, 14, lit ? '#ffe29a' : '#8d99ae');
  poly(ctx, [[x - 19, y - 152], [x + 19, y - 152], [x, y - 172]], INK);
}

function foodCart(ctx, x, y, umbrella, sign) {
  box(ctx, x - 52, y - 58, 104, 58, 8, CREAM);
  box(ctx, x - 52, y - 58, 104, 16, 8, CHILI);
  box(ctx, x - 40, y - 34, 80, 24, 5, '#dff6ff');
  for (let i = 0; i < 5; i++) box(ctx, x - 34 + i * 16, y - 30, 10, 16, 3,
    [GOLD, TEAL, PINK, TURMERIC, LEAF][i]);
  dot(ctx, x - 34, y + 8, 13, INK);
  dot(ctx, x - 34, y + 8, 6, '#adb5bd');
  dot(ctx, x + 36, y + 8, 13, INK);
  dot(ctx, x + 36, y + 8, 6, '#adb5bd');
  line(ctx, x, y - 58, x, y - 128, 6, WOOD_DARK);
  for (let i = 0; i < 6; i++) { // umbrella wedges
    const a1 = Math.PI + (i * Math.PI) / 6;
    const a2 = Math.PI + ((i + 1) * Math.PI) / 6;
    poly(ctx, [[x, y - 128],
      [x + Math.cos(a1) * 82, y - 128 + Math.sin(a1) * 40],
      [x + Math.cos(a2) * 82, y - 128 + Math.sin(a2) * 40]],
      i % 2 === 0 ? umbrella : CREAM);
  }
  box(ctx, x - 44, y - 96, 88, 26, 7, INK);
  label(ctx, sign, x, y - 82, 17, GOLD, 800);
}

function drawTamanSenja(ctx, changed) {
  skyGrad(ctx, 0, 0, SCENE_W, SCENE_H, '#5b3a8e', '#ff9e6b');
  dot(ctx, 304, 252, 74, 'rgba(255,158,107,0.35)');
  dot(ctx, 304, 252, 46, '#ffd166');
  // skyline with a clock tower (difference 10: the clock hands move)
  const buildings = [[0, 150, 74], [82, 190, 58], [430, 168, 66], [504, 132, 80], [580, 196, 40]];
  for (const [bx, by, bw] of buildings) {
    ctx.fillStyle = '#46306e';
    ctx.fillRect(bx, by, bw, 330 - by);
    const rand = rng(bx + 3);
    for (let i = 0; i < 12; i++) {
      box(ctx, bx + 8 + rand() * (bw - 22), by + 12 + rand() * (300 - by), 9, 11, 2,
        rand() > 0.45 ? GOLD : '#6b5296');
    }
  }
  box(ctx, 272, 96, 64, 234, 6, '#51387e');
  poly(ctx, [[264, 98], [344, 98], [304, 52]], CHILI);
  dot(ctx, 304, 138, 27, CREAM);
  ctx.beginPath();
  ctx.arc(304, 138, 27, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  line(ctx, 304, 138, 304, 120, 5, INK); // hour hand up
  if (changed) line(ctx, 304, 138, 288, 150, 4, CHILI);
  else line(ctx, 304, 138, 320, 150, 4, CHILI); // minute hand flips side
  dot(ctx, 304, 138, 4.5, INK);
  box(ctx, 292, 268, 24, 62, 10, WOOD_DARK);
  // park ground and path
  ctx.fillStyle = '#2f7d4f';
  ctx.fillRect(0, 330, SCENE_W, 210);
  ctx.fillStyle = '#35945e';
  ctx.fillRect(0, 330, SCENE_W, 26);
  poly(ctx, [[252, 540], [356, 540], [326, 356], [282, 356]], '#e8d8b0');
  for (let i = 0; i < 6; i++) line(ctx, 268 + i * 2, 386 + i * 26, 340 - i * 2, 386 + i * 26, 3, '#cbb37e');
  const rand = rng(31);
  for (let i = 0; i < 70; i++) {
    const gx = rand() * SCENE_W;
    const gy = 344 + rand() * 188;
    line(ctx, gx, gy, gx + 3, gy - 9, 2.2, rand() > 0.5 ? LEAF : LEAF_DARK);
  }
  tree(ctx, 112, 392, 1.05, changed);
  tree(ctx, 548, 372, 0.72, false);
  // fountain (difference 3: the jet is half height in the twin)
  oval(ctx, 304, 404, 96, 26, '#8d99ae');
  oval(ctx, 304, 398, 86, 21, '#48cae4');
  box(ctx, 294, 352, 20, 46, 6, '#8d99ae');
  oval(ctx, 304, 352, 34, 11, '#a9b6c4');
  const jet = changed ? 34 : 68;
  ctx.strokeStyle = 'rgba(202,240,248,0.9)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const spread of [-38, -19, 0, 19, 38]) {
    ctx.beginPath();
    ctx.moveTo(304, 348);
    ctx.quadraticCurveTo(304 + spread * 0.5, 348 - jet, 304 + spread, 392);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) dot(ctx, 272 + i * 6, 390 - (i % 3) * 5, 2.6, '#caf0f8');
  // carts: difference 4 umbrella colour, 5 sign text
  foodCart(ctx, 492, 452, changed ? TURMERIC : PINK, changed ? 'ES KOPI' : 'ES TEH');
  foodCart(ctx, 96, 486, TEAL, 'SIOMAY');
  // difference 8: the left lamp globe is dark in the twin
  lampPost(ctx, 196, 452, !changed);
  lampPost(ctx, 410, 452, true);
  // bench with difference 9: the bench cat is gone in the twin
  box(ctx, 140, 446, 96, 12, 5, WOOD);
  box(ctx, 140, 424, 96, 10, 5, WOOD);
  line(ctx, 148, 458, 148, 482, 7, WOOD_DARK);
  line(ctx, 228, 458, 228, 482, 7, WOOD_DARK);
  if (!changed) cat(ctx, 188, 434, 0.8, '#495057', GOLD);
  person(ctx, 262, 470, 0.92, '#4361ee', '#e0ac69');
  person(ctx, 368, 478, 0.85, CHILI, '#8d5524');
  // difference 1: the kite loses its tail bows in the twin
  poly(ctx, [[452, 46], [486, 84], [452, 128], [418, 84]], CHILI);
  poly(ctx, [[452, 46], [486, 84], [452, 84]], GOLD);
  poly(ctx, [[452, 84], [452, 128], [418, 84]], TEAL);
  ctx.beginPath();
  ctx.moveTo(452, 128);
  ctx.quadraticCurveTo(430, 176, 398, 214);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,243,214,0.85)';
  ctx.stroke();
  if (!changed) {
    for (const [tx, ty] of [[444, 150], [430, 176], [414, 198]]) {
      poly(ctx, [[tx, ty], [tx - 13, ty - 7], [tx - 13, ty + 7]], PINK);
      poly(ctx, [[tx, ty], [tx + 13, ty - 7], [tx + 13, ty + 7]], GOLD);
    }
  }
  // difference 7: four balloons become two in the twin
  const balloons = [[402, 196, CHILI], [430, 178, GOLD], [456, 200, TEAL], [428, 222, PINK]];
  balloons.forEach(([bx, by, bc], i) => {
    if (changed && i >= 2) return;
    line(ctx, 428, 300, bx, by + 20, 1.6, 'rgba(36,27,58,0.6)');
    oval(ctx, bx, by, 16, 20, bc);
    dot(ctx, bx - 5, by - 7, 4, 'rgba(255,255,255,0.65)');
  });
  person(ctx, 428, 318, 0.8, TURMERIC, '#c68642');
  // difference 6: five pigeons become three in the twin
  const pigeon = (x, y, flip) => {
    oval(ctx, x, y, 15, 10, '#8d99ae');
    dot(ctx, x + 13 * flip, y - 8, 7, '#5c7c8a');
    poly(ctx, [[x + 19 * flip, y - 8], [x + 27 * flip, y - 5], [x + 19 * flip, y - 3]], TURMERIC);
    poly(ctx, [[x - 14 * flip, y - 2], [x - 26 * flip, y - 9], [x - 24 * flip, y + 4]], '#6c757d');
    line(ctx, x - 3, y + 9, x - 3, y + 16, 2.4, CHILI);
    line(ctx, x + 4, y + 9, x + 4, y + 16, 2.4, CHILI);
  };
  pigeon(196, 500, 1);
  pigeon(238, 514, -1);
  pigeon(282, 502, 1);
  if (!changed) { pigeon(322, 516, -1); pigeon(158, 518, 1); }
  // difference 11: the flower bed changes colour in the twin
  oval(ctx, 524, 514, 76, 20, LEAF_DARK);
  const randF = rng(17);
  for (let i = 0; i < 26; i++) {
    dot(ctx, 462 + randF() * 124, 500 + randF() * 26, 5.5,
      changed ? GOLD : PINK);
  }
  oval(ctx, 66, 530, 62, 14, LEAF_DARK);
  const randG = rng(23);
  for (let i = 0; i < 16; i++) dot(ctx, 16 + randG() * 100, 520 + randG() * 18, 5, '#ffd166');
}

/* ------------------------------------------------------------------ */
/* Scene registry: name, blurb, draw fn and the difference list.       */
/* ------------------------------------------------------------------ */

export const SCENES = [
  {
    id: 'pasar-malam',
    name: 'Pasar Malam',
    english: 'Night Market',
    blurb: 'Satay smoke and a ferris wheel.',
    draw: drawPasarMalam,
    diffs: [
      { x: 76, y: 64, r: 42, label: 'The moon shrank' },
      { x: 155, y: 154, r: 30, label: 'A festoon bulb went out' },
      { x: 472, y: 100, r: 36, label: 'The top ferris cabin turned gold' },
      { x: 301, y: 318, r: 46, label: 'The jagung awning turned pink' },
      { x: 501, y: 368, r: 44, label: 'BAKSO became MIE AYAM' },
      { x: 72, y: 468, r: 40, label: 'The market cat wandered off' },
      { x: 480, y: 402, r: 44, label: 'The pink lantern moved left' },
    ],
  },
  {
    id: 'pelabuhan-pagi',
    name: 'Pelabuhan Pagi',
    english: 'Harbour at Dawn',
    blurb: 'Fishing boats and a lighthouse.',
    draw: drawPelabuhan,
    diffs: [
      { x: 226, y: 72, r: 48, label: 'A cloud drifted away' },
      { x: 518, y: 138, r: 38, label: 'The lighthouse lamp went dark' },
      { x: 518, y: 296, r: 42, label: 'A lighthouse stripe turned teal' },
      { x: 196, y: 322, r: 40, label: 'The sail stripe turned pink' },
      { x: 168, y: 390, r: 52, label: 'The big hull turned teal' },
      { x: 372, y: 428, r: 38, label: 'RAYA became RAJA' },
      { x: 356, y: 134, r: 30, label: 'One gull flew off' },
      { x: 118, y: 500, r: 40, label: 'A rope coil vanished' },
      { x: 441, y: 492, r: 42, label: 'The fish basket emptied' },
    ],
  },
  {
    id: 'taman-senja',
    name: 'Taman Senja',
    english: 'City Park at Dusk',
    blurb: 'Fountain, food carts, pigeons, kite.',
    draw: drawTamanSenja,
    diffs: [
      { x: 430, y: 176, r: 40, label: 'The kite lost its tail bows' },
      { x: 112, y: 240, r: 58, label: 'The oranges were picked' },
      { x: 304, y: 318, r: 44, label: 'The fountain jet halved' },
      { x: 492, y: 310, r: 50, label: 'The umbrella turned orange' },
      { x: 492, y: 370, r: 40, label: 'ES TEH became ES KOPI' },
      { x: 240, y: 510, r: 56, label: 'Two pigeons left' },
      { x: 442, y: 206, r: 44, label: 'Two balloons floated away' },
      { x: 196, y: 310, r: 34, label: 'A park lamp went dark' },
      { x: 188, y: 434, r: 38, label: 'The bench cat left' },
      { x: 304, y: 138, r: 36, label: 'The clock minute hand flipped' },
      { x: 524, y: 514, r: 52, label: 'The flower bed turned gold' },
    ],
  },
];
