// render.js — everything the player sees: the twin alpine panels, the
// big remaining counter, found markers, hint rings, the zoom lens,
// scene chips, buttons, and the win / gallery overlays.

import { SCENES, PANEL_W, PANEL_H } from './scenes.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const PANELS = [
  { x: 24, y: 104, w: PANEL_W, h: PANEL_H, tag: 'ORIGINAL' },
  { x: 656, y: 104, w: PANEL_W, h: PANEL_H, tag: 'CHANGED' },
];

const GOLD = '#ffd76a';
const CREAM = '#fff6dd';
const INK = '#141c3a';

// Paint a scene once per side into offscreen canvases; the frame loop
// then just blits them, which keeps markers and the lens cheap.
export function paintScenePanels(scene) {
  return [false, true].map((changed) => {
    const canvas = document.createElement('canvas');
    canvas.width = PANEL_W;
    canvas.height = PANEL_H;
    const ctx = canvas.getContext('2d');
    scene.draw(ctx, (i) => changed && i < scene.diffs.length);
    return canvas;
  });
}

export function sceneChipRects() {
  const rects = [];
  const w = 147, gap = 8, y = 640;
  for (let i = 0; i < SCENES.length; i++) {
    rects.push({ id: 'scene', index: i, x: 24 + i * (w + gap), y, w, h: 44 });
  }
  return rects;
}

export function buttonRects(game) {
  const labels = [
    { id: 'hint', label: 'HINT  (H)' },
    { id: 'zoom', label: game.zoomOn ? 'ZOOM ON  (Z)' : 'ZOOM LENS  (Z)' },
    { id: 'sound', label: game.soundOn ? 'SOUND ON' : 'SOUND OFF' },
    { id: 'restart', label: 'RESTART  (R)' },
    { id: 'difficulty', label: game.difficulty.label },
    { id: 'gallery', label: game.mode === 'gallery' ? 'BACK TO GAME' : 'GALLERY' },
  ];
  const w = 196, gap = 11, y = 696;
  return labels.map((b, i) => ({ ...b, x: 24 + i * (w + gap), y, w, h: 50 }));
}

export function winButtonRects() {
  return [
    { id: 'next', label: 'NEXT SCENE ▶', x: 372, y: 548, w: 252, h: 58 },
    { id: 'replay', label: 'REPLAY', x: 640, y: 548, w: 150, h: 58 },
    { id: 'gallery', label: 'GALLERY', x: 806, y: 548, w: 150, h: 58 },
  ];
}

export function galleryRects() {
  const rects = [];
  for (let i = 0; i < SCENES.length; i++) {
    const col = i % 4, row = Math.floor(i / 4);
    rects.push({ id: 'scene', index: i, x: 56 + col * 300, y: 150 + row * 288, w: 276, h: 264 });
  }
  return rects;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function background(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#1b2450');
  g.addColorStop(0.55, '#131a3e');
  g.addColorStop(1, '#0b1029');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const glow = ctx.createRadialGradient(640, 360, 60, 640, 360, 760);
  glow.addColorStop(0, 'rgba(255,176,66,0.16)');
  glow.addColorStop(1, 'rgba(255,176,66,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // quiet star speckle in the margins (fixed pattern, no flicker)
  ctx.fillStyle = 'rgba(234,242,255,0.5)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % VIEW_W, y = (i * 97) % VIEW_H;
    ctx.globalAlpha = 0.12 + ((i * 37) % 10) / 22;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawTopBar(ctx, game) {
  const scene = SCENES[game.sceneIndex];
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = GOLD;
  ctx.font = '900 35px Georgia, serif';
  ctx.fillText('LANTERN HOLLOW', 24, 44);
  ctx.fillStyle = CREAM;
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText(`Scene ${game.sceneIndex + 1} of 8 · ${scene.name}`, 26, 74);
  ctx.fillStyle = 'rgba(255,246,221,0.72)';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Find the 7 differences — click either picture.', 26, 94);

  // the giant remaining counter, readable from across the room
  const left = scene.diffs.length - game.found.size;
  const pillX = 478, pillW = 324;
  const pillGrad = ctx.createLinearGradient(pillX, 8, pillX, 92);
  pillGrad.addColorStop(0, left === 0 ? '#2e9d74' : '#b03a48');
  pillGrad.addColorStop(1, left === 0 ? '#1d6b4d' : '#7d2434');
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, pillX + 3, 13, pillW, 82, 20); ctx.fill();
  ctx.fillStyle = pillGrad;
  roundRect(ctx, pillX, 9, pillW, 82, 20); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  roundRect(ctx, pillX, 9, pillW, 82, 20); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = left === 0 ? '900 43px Verdana, sans-serif' : '900 56px Verdana, sans-serif';
  ctx.fillText(left === 0 ? 'ALL FOUND!' : `${left} LEFT`, pillX + pillW / 2, 62);
  // seven progress pips under the number
  for (let i = 0; i < scene.diffs.length; i++) {
    const px = pillX + pillW / 2 + (i - 3) * 26;
    ctx.beginPath(); ctx.arc(px, 80, 7, 0, Math.PI * 2);
    if (i < game.found.size) { ctx.fillStyle = '#7dffb0'; ctx.fill(); }
    else { ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4; ctx.stroke(); }
  }

  // score / time / streak columns on the right
  const stats = [
    ['SCORE', String(game.score)],
    ['TIME', formatTime(game.timeLeft)],
    ['STREAK', `×${game.streak}`],
  ];
  stats.forEach(([label, value], i) => {
    const x = 858 + i * 140;
    ctx.fillStyle = 'rgba(255,246,221,0.66)';
    ctx.font = '700 15px Verdana, sans-serif';
    ctx.fillText(label, x + 58, 32);
    ctx.fillStyle = label === 'TIME' && game.timeLeft <= 30 && game.mode === 'play' ? '#ff8a8a' : CREAM;
    ctx.font = '900 36px Verdana, sans-serif';
    ctx.fillText(value, x + 58, 70);
  });
  // time pressure bar
  const frac = Math.max(0, Math.min(1, game.timeLeft / game.difficulty.seconds));
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, 830, 80, 426, 10, 5); ctx.fill();
  ctx.fillStyle = frac < 0.18 ? '#ff5d5d' : frac < 0.42 ? '#ffb02e' : '#37d0a4';
  if (frac > 0.01) { roundRect(ctx, 830, 80, 426 * frac, 10, 5); ctx.fill(); }
}

function drawMarker(ctx, x, y, radius, pulse) {
  const r = radius * pulse;
  ctx.strokeStyle = 'rgba(10,16,40,0.55)';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  // check badge at the ring's shoulder
  const bx = x + r * 0.72, by = y - r * 0.72;
  ctx.fillStyle = '#22c55e';
  ctx.beginPath(); ctx.arc(bx, by, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(bx, by, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - 8, by + 1); ctx.lineTo(bx - 2.5, by + 7); ctx.lineTo(bx + 9, by - 7);
  ctx.stroke();
}

function drawPanels(ctx, game, panels, now) {
  const scene = SCENES[game.sceneIndex];
  PANELS.forEach((panel, side) => {
    let offsetX = 0;
    if (game.shakeSide === side && now < game.shakeUntil) {
      offsetX = Math.sin(now / 16) * 7 * ((game.shakeUntil - now) / 380);
    }
    const x = panel.x + offsetX;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, x + 5, panel.y + 7, panel.w, panel.h, 14); ctx.fill();
    ctx.save();
    roundRect(ctx, x, panel.y, panel.w, panel.h, 14);
    ctx.clip();
    ctx.drawImage(panels[side], x, panel.y);
    // hint ring, pulsing on both pictures
    if (game.hintIndex >= 0 && now < game.hintUntil && !game.found.has(game.hintIndex)) {
      const diff = scene.diffs[game.hintIndex];
      const pulse = 1 + Math.sin(now / 130) * 0.16;
      const r = Math.max(34, diff.r * 0.78) * pulse;
      ctx.strokeStyle = 'rgba(255,215,106,0.35)';
      ctx.lineWidth = 16;
      ctx.beginPath(); ctx.arc(x + diff.x, panel.y + diff.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 6;
      ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.arc(x + diff.x, panel.y + diff.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    // found markers on both pictures
    for (const index of game.found) {
      const diff = scene.diffs[index];
      const age = now - (game.foundAt[index] || 0);
      const pulse = age < 420 ? 1 + Math.sin((age / 420) * Math.PI) * 0.22 : 1;
      drawMarker(ctx, x + diff.x, panel.y + diff.y, Math.max(30, diff.r * 0.72), pulse);
    }
    // wrong-click crosses
    for (const mark of game.wrongMarks) {
      if (mark.side !== side || now > mark.until) continue;
      const fade = (mark.until - now) / 650;
      ctx.globalAlpha = Math.min(1, fade + 0.25);
      ctx.strokeStyle = '#ff4757'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      const mx = x + mark.x, my = panel.y + mark.y, s = 20;
      ctx.beginPath();
      ctx.moveTo(mx - s, my - s); ctx.lineTo(mx + s, my + s);
      ctx.moveTo(mx + s, my - s); ctx.lineTo(mx - s, my + s);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // celebration sparkles
    for (const p of game.particles) {
      if (p.side !== side || now > p.until) continue;
      const t = 1 - (p.until - now) / p.life;
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = p.color;
      const px = x + p.x + p.vx * t * 0.9;
      const py = panel.y + p.y + p.vy * t * 0.9 + 46 * t * t;
      ctx.beginPath(); ctx.arc(px, py, 4.2 * (1 - t) + 1.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4;
    roundRect(ctx, x, panel.y, panel.w, panel.h, 14); ctx.stroke();
    // ORIGINAL / CHANGED tag
    ctx.fillStyle = 'rgba(16,22,52,0.88)';
    roundRect(ctx, x + 12, panel.y + 12, 132, 32, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.8)'; ctx.lineWidth = 2;
    roundRect(ctx, x + 12, panel.y + 12, 132, 32, 16); ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.font = '900 16px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(panel.tag, x + 78, panel.y + 34);
  });
  // floating score text above everything
  for (const floater of game.floaters) {
    if (now > floater.until) continue;
    const t = 1 - (floater.until - now) / 1100;
    ctx.globalAlpha = 1 - t * t;
    ctx.font = '900 30px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,16,40,0.8)';
    const fy = floater.y - t * 54;
    ctx.strokeText(floater.text, floater.x, fy);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, fy);
    ctx.globalAlpha = 1;
  }
}

function drawZoomLens(ctx, game, panels) {
  if (!game.zoomOn || game.mode !== 'play') return;
  const { x: mx, y: my } = game.mouse;
  const side = PANELS.findIndex((p) => mx >= p.x && mx <= p.x + p.w && my >= p.y && my <= p.y + p.h);
  if (side < 0) return;
  const panel = PANELS[side];
  const localX = mx - panel.x, localY = my - panel.y;
  const lensR = 108, zoom = 2.1, srcR = lensR / zoom;
  ctx.save();
  ctx.beginPath(); ctx.arc(mx, my, lensR, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(
    panels[side],
    localX - srcR, localY - srcR, srcR * 2, srcR * 2,
    mx - lensR, my - lensR, lensR * 2, lensR * 2,
  );
  ctx.restore();
  ctx.strokeStyle = 'rgba(10,16,40,0.6)'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.arc(mx, my, lensR, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(mx, my, lensR, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(mx - 17, my); ctx.lineTo(mx + 17, my);
  ctx.moveTo(mx, my - 17); ctx.lineTo(mx, my + 17);
  ctx.stroke();
  ctx.fillStyle = 'rgba(16,22,52,0.9)';
  roundRect(ctx, mx - 34, my + lensR - 15, 68, 30, 15); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.font = '900 17px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('2.1×', mx, my + lensR + 6);
}

const CHIP_NAMES = ['1 Village', '2 Lake', '3 Forest', '4 Station', '5 Market', '6 Observatory', '7 Ski Lodge', '8 Gorge'];

function drawBottomBar(ctx, game) {
  sceneChipRects().forEach((chip) => {
    const active = chip.index === game.sceneIndex;
    const done = game.completed.get(SCENES[chip.index].id) || 0;
    const g = ctx.createLinearGradient(chip.x, chip.y, chip.x, chip.y + chip.h);
    if (active) { g.addColorStop(0, '#f7b267'); g.addColorStop(1, '#d96f4a'); }
    else { g.addColorStop(0, '#2c3768'); g.addColorStop(1, '#1d2650'); }
    ctx.fillStyle = g;
    roundRect(ctx, chip.x, chip.y, chip.w, chip.h, 12); ctx.fill();
    ctx.strokeStyle = active ? GOLD : 'rgba(255,215,106,0.4)';
    ctx.lineWidth = active ? 3.2 : 2;
    roundRect(ctx, chip.x, chip.y, chip.w, chip.h, 12); ctx.stroke();
    ctx.fillStyle = active ? INK : CREAM;
    ctx.font = '900 18px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(CHIP_NAMES[chip.index], chip.x + chip.w / 2, chip.y + 29);
    if (done > 0) {
      ctx.fillStyle = active ? '#7d2434' : GOLD;
      ctx.font = '15px Verdana, sans-serif';
      ctx.fillText('★'.repeat(done), chip.x + chip.w - 24, chip.y + 17);
    }
  });

  buttonRects(game).forEach((button) => {
    const lit = (button.id === 'zoom' && game.zoomOn) || (button.id === 'gallery' && game.mode === 'gallery');
    const g = ctx.createLinearGradient(button.x, button.y, button.x, button.y + button.h);
    if (lit) { g.addColorStop(0, '#37d0a4'); g.addColorStop(1, '#1d8a6b'); }
    else { g.addColorStop(0, '#39477e'); g.addColorStop(1, '#232e5e'); }
    ctx.fillStyle = g;
    roundRect(ctx, button.x, button.y, button.w, button.h, 13); ctx.fill();
    ctx.strokeStyle = lit ? '#a7f3d0' : 'rgba(255,215,106,0.55)';
    ctx.lineWidth = 2.4;
    roundRect(ctx, button.x, button.y, button.w, button.h, 13); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(button.label, button.x + button.w / 2, button.y + 33);
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = game.messageKind === 'bad' ? '#ff9a9a' : game.messageKind === 'good' ? '#8ff0b3' : CREAM;
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(game.message, 26, 782);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,246,221,0.62)';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('H hint · Z zoom · R restart · 1–8 scenes · wrong click −10s', 1254, 782);
}

function drawStars(ctx, cx, cy, earned, size) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2.35);
    const r = size * (i === 1 ? 1.22 : 1);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rad = k % 2 ? r * 0.46 : r;
      const px = x + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (i < earned) {
      ctx.fillStyle = GOLD; ctx.fill();
      ctx.strokeStyle = '#c98f1e'; ctx.lineWidth = 3; ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.4; ctx.stroke();
    }
  }
}

function drawWinOverlay(ctx, game, thumbs) {
  ctx.fillStyle = 'rgba(7,10,30,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cardX = 300, cardY = 92, cardW = 680, cardH = 540;
  const g = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  g.addColorStop(0, '#2c3768'); g.addColorStop(1, '#18204a');
  ctx.fillStyle = g;
  roundRect(ctx, cardX, cardY, cardW, cardH, 26); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
  roundRect(ctx, cardX, cardY, cardW, cardH, 26); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '900 52px Georgia, serif';
  ctx.fillText(game.mode === 'won' ? 'SCENE COMPLETE!' : 'TIME IS UP', 640, cardY + 72);
  ctx.fillStyle = CREAM;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(
    game.mode === 'won'
      ? `All 7 differences found in ${SCENES[game.sceneIndex].name}`
      : `${game.found.size} of 7 found in ${SCENES[game.sceneIndex].name} — try again!`,
    640, cardY + 112,
  );
  drawStars(ctx, 640, cardY + 178, game.mode === 'won' ? game.starsEarned : 0, 40);
  const stats = [
    ['SCORE', String(game.score)],
    ['TIME LEFT', formatTime(game.timeLeft)],
    ['BEST STREAK', `×${game.bestStreak}`],
    ['MISTAKES', String(game.mistakes)],
    ['HINTS', String(game.hintsUsed)],
    ['TOTAL ★', `${game.totalStars()} / 24`],
  ];
  stats.forEach(([label, value], i) => {
    const x = cardX + 86 + (i % 3) * 196, y = cardY + 252 + Math.floor(i / 3) * 84;
    ctx.fillStyle = 'rgba(255,246,221,0.62)';
    ctx.font = '700 15px Verdana, sans-serif';
    ctx.fillText(label, x + 62, y);
    ctx.fillStyle = CREAM;
    ctx.font = '900 34px Verdana, sans-serif';
    ctx.fillText(value, x + 62, y + 40);
  });
  // mini gallery strip: every scene, gold ring on the finished ones
  thumbs.forEach((thumb, i) => {
    const x = cardX + 52 + i * 74, y = cardY + 396;
    ctx.save();
    roundRect(ctx, x, y, 64, 50, 8); ctx.clip();
    ctx.drawImage(thumb, x, y, 64, 50);
    ctx.restore();
    const done = game.completed.get(SCENES[i].id) || 0;
    ctx.strokeStyle = done > 0 ? GOLD : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = done > 0 ? 3 : 1.6;
    roundRect(ctx, x, y, 64, 50, 8); ctx.stroke();
  });
  winButtonRects().forEach((button) => {
    const primary = button.id === 'next';
    const bg = ctx.createLinearGradient(button.x, button.y, button.x, button.y + button.h);
    if (primary) { bg.addColorStop(0, '#f7b267'); bg.addColorStop(1, '#d96f4a'); }
    else { bg.addColorStop(0, '#39477e'); bg.addColorStop(1, '#232e5e'); }
    ctx.fillStyle = bg;
    roundRect(ctx, button.x, button.y, button.w, button.h, 14); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6;
    roundRect(ctx, button.x, button.y, button.w, button.h, 14); ctx.stroke();
    ctx.fillStyle = primary ? INK : '#ffffff';
    ctx.font = '900 21px Verdana, sans-serif';
    ctx.fillText(button.label, button.x + button.w / 2, button.y + 38);
  });
}

function drawGallery(ctx, game, thumbs) {
  ctx.fillStyle = 'rgba(7,10,30,0.9)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '900 48px Georgia, serif';
  ctx.fillText('LANTERN HOLLOW GALLERY', 640, 74);
  ctx.fillStyle = CREAM;
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText(`Eight alpine scenes · 7 differences each · ${game.totalStars()} of 24 stars earned — click a scene to play`, 640, 112);
  galleryRects().forEach((rect) => {
    const scene = SCENES[rect.index];
    const done = game.completed.get(scene.id) || 0;
    ctx.save();
    roundRect(ctx, rect.x, rect.y, rect.w, 206, 14); ctx.clip();
    ctx.drawImage(thumbs[rect.index], rect.x, rect.y, rect.w, 206);
    ctx.restore();
    ctx.strokeStyle = rect.index === game.sceneIndex ? GOLD : 'rgba(255,215,106,0.45)';
    ctx.lineWidth = rect.index === game.sceneIndex ? 4 : 2.2;
    roundRect(ctx, rect.x, rect.y, rect.w, 206, 14); ctx.stroke();
    ctx.fillStyle = CREAM;
    ctx.font = '900 21px Georgia, serif';
    ctx.fillText(`${rect.index + 1}. ${scene.name}`, rect.x + rect.w / 2, rect.y + 238);
    drawStars(ctx, rect.x + rect.w / 2, rect.y + 258, done, 11);
  });
}

export function drawFrame(ctx, game, panels, thumbs, now) {
  background(ctx);
  drawTopBar(ctx, game);
  drawPanels(ctx, game, panels, now);
  drawBottomBar(ctx, game);
  drawZoomLens(ctx, game, panels);
  if (game.mode === 'won' || game.mode === 'timeup') drawWinOverlay(ctx, game, thumbs);
  if (game.mode === 'gallery') drawGallery(ctx, game, thumbs);
}
