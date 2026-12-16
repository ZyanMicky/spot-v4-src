// scenes.js — the eight hand-drawn alpine scenes of Lantern Hollow.
// Every scene paints itself twice: once plain (left panel) and once with
// its seven differences applied (right panel). A seeded random source
// makes stars, snow sparkle and wood grain land identically on both
// sides, so the ONLY things that change are the seven listed diffs.

export const PANEL_W = 600;
export const PANEL_H = 520;

// Deterministic little random source (mulberry32) so both panels match.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function skyGradient(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

function starField(ctx, rng, count, maxY, alpha) {
  for (let i = 0; i < count; i++) {
    const x = rng() * PANEL_W, y = rng() * maxY, r = 0.7 + rng() * 1.7;
    ctx.globalAlpha = alpha * (0.35 + rng() * 0.65);
    ctx.fillStyle = rng() > 0.82 ? '#ffe9b8' : '#eaf2ff';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    if (r > 1.9) { // four-point sparkle on the brightest stars
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - r * 3, y); ctx.lineTo(x + r * 3, y);
      ctx.moveTo(x, y - r * 3); ctx.lineTo(x, y + r * 3);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function glowDisc(ctx, x, y, radius, color, strength) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = strength;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}

function fullMoon(ctx, x, y, r, face, crater) {
  glowDisc(ctx, x, y, r * 3.1, 'rgba(255,232,170,0.55)', 0.8);
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = crater;
  for (const [dx, dy, cr] of [[-0.35, -0.2, 0.2], [0.3, 0.35, 0.26], [0.42, -0.38, 0.15], [-0.1, 0.5, 0.13]]) {
    ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, cr * r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(146,110,52,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); ctx.stroke();
}

function crescentMoon(ctx, x, y, r, shadow = '#2a2f5e') {
  glowDisc(ctx, x, y, r * 2.8, 'rgba(190,214,255,0.5)', 0.75);
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = shadow; // sky-toned bite, so the crescent reads clean
  ctx.globalAlpha = 0.94;
  ctx.beginPath(); ctx.arc(x + r * 0.55, y - r * 0.28, r * 0.86, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}

// Jagged mountain range with snow caps and a shaded face on each peak.
function mountainRange(ctx, rng, baseY, peakY, body, shade, snow) {
  const peaks = [];
  let x = -30;
  while (x < PANEL_W + 40) {
    const w = 90 + rng() * 130;
    peaks.push({ x, w, top: peakY + rng() * 55 });
    x += w * 0.72;
  }
  for (const p of peaks) {
    const cx = p.x + p.w / 2;
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(p.x, baseY); ctx.lineTo(cx, p.top); ctx.lineTo(p.x + p.w, baseY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade; // right face in shadow
    ctx.beginPath();
    ctx.moveTo(cx, p.top); ctx.lineTo(p.x + p.w, baseY); ctx.lineTo(cx + p.w * 0.1, baseY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = snow; // ragged snow cap
    ctx.beginPath();
    ctx.moveTo(cx - p.w * 0.17, p.top + (baseY - p.top) * 0.24);
    ctx.lineTo(cx, p.top);
    ctx.lineTo(cx + p.w * 0.17, p.top + (baseY - p.top) * 0.24);
    ctx.lineTo(cx + p.w * 0.07, p.top + (baseY - p.top) * 0.17);
    ctx.lineTo(cx, p.top + (baseY - p.top) * 0.27);
    ctx.lineTo(cx - p.w * 0.08, p.top + (baseY - p.top) * 0.18);
    ctx.closePath(); ctx.fill();
  }
}

function pineTree(ctx, x, groundY, h, dark, light, snowAmt) {
  const w = h * 0.52;
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - h * 0.035, groundY - h * 0.14, h * 0.07, h * 0.14);
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const ty = groundY - h * 0.1 - (h * 0.82 * i) / tiers;
    const tw = w * (1 - i * 0.2);
    const th = h * 0.34;
    ctx.fillStyle = i % 2 ? light : dark;
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty);
    ctx.quadraticCurveTo(x - tw * 0.18, ty - th * 0.55, x, ty - th);
    ctx.quadraticCurveTo(x + tw * 0.18, ty - th * 0.55, x + tw / 2, ty);
    ctx.quadraticCurveTo(x, ty + th * 0.16, x - tw / 2, ty);
    ctx.fill();
    if (snowAmt > 0) { // snow resting on the tier's shoulders
      ctx.strokeStyle = `rgba(240,247,255,${snowAmt})`;
      ctx.lineWidth = Math.max(2, h * 0.028);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.34, ty - th * 0.3);
      ctx.quadraticCurveTo(x - tw * 0.12, ty - th * 0.62, x, ty - th * 0.86);
      ctx.moveTo(x + tw * 0.34, ty - th * 0.3);
      ctx.quadraticCurveTo(x + tw * 0.12, ty - th * 0.62, x, ty - th * 0.86);
      ctx.stroke();
    }
  }
}

function pineForest(ctx, rng, groundY, count, minH, maxH, dark, light) {
  for (let i = 0; i < count; i++) {
    const x = (i / (count - 1)) * (PANEL_W + 40) - 20 + (rng() - 0.5) * 26;
    const h = minH + rng() * (maxH - minH);
    pineTree(ctx, x, groundY + rng() * 14, h, dark, light, 0.75);
  }
}

function snowGround(ctx, rng, topY, tint, shadow) {
  const g = ctx.createLinearGradient(0, topY, 0, PANEL_H);
  g.addColorStop(0, tint); g.addColorStop(1, shadow);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, topY + 16);
  for (let x = 0; x <= PANEL_W; x += 60) {
    ctx.quadraticCurveTo(x + 30, topY + (rng() - 0.5) * 22, x + 60, topY + 12 + (rng() - 0.5) * 12);
  }
  ctx.lineTo(PANEL_W, PANEL_H); ctx.lineTo(0, PANEL_H); ctx.closePath(); ctx.fill();
  // blue drift shadows and sparkle
  ctx.fillStyle = 'rgba(120,155,220,0.20)';
  for (let i = 0; i < 9; i++) {
    const x = rng() * PANEL_W, y = topY + 30 + rng() * (PANEL_H - topY - 40);
    ctx.beginPath(); ctx.ellipse(x, y, 34 + rng() * 60, 6 + rng() * 7, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 130; i++) {
    ctx.globalAlpha = 0.25 + rng() * 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rng() * PANEL_W, topY + 8 + rng() * (PANEL_H - topY - 14), 2, 2);
  }
  ctx.globalAlpha = 1;
}

function litWindow(ctx, x, y, w, h, lit, frame) {
  if (lit) glowDisc(ctx, x + w / 2, y + h / 2, w * 1.55, 'rgba(255,176,66,0.5)', 0.75);
  ctx.fillStyle = frame;
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (lit) { g.addColorStop(0, '#ffe6a3'); g.addColorStop(1, '#ff9d2e'); }
  else { g.addColorStop(0, '#31456e'); g.addColorStop(1, '#18263f'); }
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = frame; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; // snow on the sill
  ctx.fillRect(x - 4, y + h + 2, w + 8, 4);
}

// Chalet with plank walls, snow-loaded roof, chimney and glowing windows.
// windows: list of [dx, dy, w, h, lit] relative to the house corner.
function chalet(ctx, rng, x, groundY, w, h, wall, roof, windows, opts = {}) {
  const topY = groundY - h;
  ctx.fillStyle = 'rgba(30,40,80,0.35)';
  ctx.beginPath(); ctx.ellipse(x + w / 2, groundY + 6, w * 0.58, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = wall;
  ctx.fillRect(x, topY, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2; // plank seams
  for (let py = topY + 12; py < groundY - 4; py += 13) {
    ctx.beginPath(); ctx.moveTo(x + 2, py); ctx.lineTo(x + w - 2, py); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x, topY, w * 0.16, h);
  // roof
  const roofH = h * 0.52, over = w * 0.14;
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - over, topY + 4);
  ctx.lineTo(x + w / 2, topY - roofH);
  ctx.lineTo(x + w + over, topY + 4);
  ctx.lineTo(x + w + over * 0.4, topY + 16);
  ctx.lineTo(x - over * 0.4, topY + 16);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; // thick snow along both slopes
  ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - over + 4, topY + 2);
  ctx.lineTo(x + w / 2, topY - roofH + 3);
  ctx.lineTo(x + w + over - 4, topY + 2);
  ctx.stroke();
  if (opts.chimney) {
    const cx = x + w * (opts.chimneyAt ?? 0.72);
    ctx.fillStyle = '#7a4a3a';
    ctx.fillRect(cx, topY - roofH * 0.92, 17, roofH * 0.62);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 2, topY - roofH * 0.92 - 4, 21, 6);
    if (opts.smoke) smokePuffs(ctx, rng, cx + 8, topY - roofH * 0.92 - 12);
  }
  for (const [dx, dy, ww, hh, lit] of windows) litWindow(ctx, x + dx, topY + dy, ww, hh, lit, '#3c2716');
  if (opts.door !== false) {
    const dx = x + w * (opts.doorAt ?? 0.42), dw = w * 0.2, dh = h * 0.52;
    ctx.fillStyle = opts.doorColor || '#5d3a1e';
    ctx.beginPath();
    ctx.moveTo(dx, groundY); ctx.lineTo(dx, groundY - dh + dw / 2);
    ctx.arc(dx + dw / 2, groundY - dh + dw / 2, dw / 2, Math.PI, 0);
    ctx.lineTo(dx + dw, groundY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(dx + dw - 7, groundY - dh * 0.45, 3.4, 0, Math.PI * 2); ctx.fill();
    if (opts.wreath) {
      ctx.strokeStyle = '#2e7d4f'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(dx + dw / 2, groundY - dh * 0.68, dw * 0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#e63946';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(dx + dw / 2 + Math.cos(a) * dw * 0.3, groundY - dh * 0.68 + Math.sin(a) * dw * 0.3, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function smokePuffs(ctx, rng, x, y) {
  for (let i = 0; i < 6; i++) {
    const px = x + i * 13 + (rng() - 0.5) * 6, py = y - i * 17;
    const r = 8 + i * 4.5;
    ctx.fillStyle = `rgba(235,240,250,${0.75 - i * 0.09})`;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + r * 0.6, py + 3, r * 0.7, 0, Math.PI * 2); ctx.fill();
  }
}

function lampPost(ctx, x, groundY, h, lit) {
  ctx.strokeStyle = '#26303f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x, groundY - h); ctx.stroke();
  ctx.fillStyle = '#26303f';
  ctx.beginPath(); ctx.ellipse(x, groundY + 2, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  const ly = groundY - h - 12;
  if (lit) {
    glowDisc(ctx, x, ly, 62, 'rgba(255,190,80,0.65)', 0.95);
    ctx.fillStyle = 'rgba(255,205,110,0.28)'; // light pool on snow
    ctx.beginPath(); ctx.ellipse(x, groundY + 8, 52, 11, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#26303f';
  ctx.beginPath();
  ctx.moveTo(x - 13, ly - 12); ctx.lineTo(x, ly - 24); ctx.lineTo(x + 13, ly - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - 13, ly - 12); ctx.lineTo(x, ly - 24); ctx.lineTo(x + 13, ly - 12);
  ctx.lineTo(x + 8, ly - 12); ctx.lineTo(x, ly - 19); ctx.lineTo(x - 8, ly - 12);
  ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(x, ly - 12, x, ly + 14);
  if (lit) { g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#ffb02e'); }
  else { g.addColorStop(0, '#54677f'); g.addColorStop(1, '#2c3a4e'); }
  ctx.fillStyle = g;
  ctx.fillRect(x - 10, ly - 12, 20, 26);
  ctx.strokeStyle = '#26303f'; ctx.lineWidth = 3;
  ctx.strokeRect(x - 10, ly - 12, 20, 26);
}

function snowman(ctx, x, groundY, s, hatColor, scarfColor, withHat) {
  ctx.fillStyle = 'rgba(90,120,190,0.30)';
  ctx.beginPath(); ctx.ellipse(x, groundY + 4, 34 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  const ball = (cy, r) => {
    const g = ctx.createRadialGradient(x - r * 0.35, cy - r * 0.4, r * 0.2, x, cy, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c3d4f2');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI * 2); ctx.fill();
  };
  ball(groundY - 26 * s, 30 * s);
  ball(groundY - 68 * s, 22 * s);
  ball(groundY - 100 * s, 16 * s);
  ctx.fillStyle = '#22304a';
  for (const by of [-58, -72]) { ctx.beginPath(); ctx.arc(x, groundY + by * s, 3 * s, 0, Math.PI * 2); ctx.fill(); }
  for (const ex of [-6, 6]) { ctx.beginPath(); ctx.arc(x + ex * s, groundY - 104 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#f2762e'; // carrot nose
  ctx.beginPath();
  ctx.moveTo(x, groundY - 99 * s); ctx.lineTo(x + 20 * s, groundY - 95 * s); ctx.lineTo(x, groundY - 92 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5d3a1e'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round'; // stick arms
  ctx.beginPath();
  ctx.moveTo(x - 18 * s, groundY - 72 * s); ctx.lineTo(x - 44 * s, groundY - 96 * s);
  ctx.moveTo(x - 36 * s, groundY - 88 * s); ctx.lineTo(x - 46 * s, groundY - 82 * s);
  ctx.moveTo(x + 18 * s, groundY - 72 * s); ctx.lineTo(x + 42 * s, groundY - 58 * s);
  ctx.stroke();
  ctx.fillStyle = scarfColor; // scarf band + tail
  ctx.fillRect(x - 15 * s, groundY - 88 * s, 30 * s, 9 * s);
  ctx.fillRect(x + 6 * s, groundY - 80 * s, 9 * s, 24 * s);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(x + 6 * s, groundY - 66 * s, 9 * s, 4 * s);
  if (withHat) {
    ctx.fillStyle = hatColor;
    ctx.fillRect(x - 17 * s, groundY - 116 * s, 34 * s, 6 * s);
    ctx.fillRect(x - 11 * s, groundY - 140 * s, 22 * s, 26 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(x - 11 * s, groundY - 140 * s, 22 * s, 5 * s);
  }
}

function flagOnPole(ctx, x, topY, len, color, emblem) {
  ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, topY + len); ctx.lineTo(x, topY); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(x, topY - 3, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color; // waving pennant
  ctx.beginPath();
  ctx.moveTo(x + 2, topY + 2);
  ctx.quadraticCurveTo(x + 26, topY - 4, x + 48, topY + 6);
  ctx.quadraticCurveTo(x + 26, topY + 14, x + 2, topY + 22);
  ctx.closePath(); ctx.fill();
  if (emblem) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x + 17, topY + 11, 5.5, 0, Math.PI * 2); ctx.fill();
  }
}

function stringLights(ctx, x1, y1, x2, y2, sag, colors, rng, bulbR = 6) {
  const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + sag;
  ctx.strokeStyle = 'rgba(20,26,44,0.85)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
  const n = Math.max(5, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 34));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
    const color = colors[i % colors.length];
    glowDisc(ctx, bx, by + bulbR + 3, bulbR * 3.4, color, 0.5);
    ctx.strokeStyle = 'rgba(20,26,44,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + 5); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(bx, by + 5 + bulbR, bulbR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(bx - bulbR * 0.3, by + 3 + bulbR, bulbR * 0.32, 0, Math.PI * 2); ctx.fill();
  }
  void rng;
}

function woodenSign(ctx, x, y, w, h, text, board, ink) {
  ctx.fillStyle = 'rgba(30,40,80,0.3)';
  ctx.fillRect(x + 4, y + h + 2, w, 6);
  ctx.fillStyle = board;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.stroke();
  ctx.fillStyle = ink;
  ctx.font = `900 ${Math.floor(h * 0.52)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(x + 3, y - 3, w - 6, 5);
}

function fallingSnow(ctx, rng, count) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = 0.35 + rng() * 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(rng() * PANEL_W, rng() * PANEL_H, 1.4 + rng() * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function vignette(ctx, strength) {
  const g = ctx.createRadialGradient(300, 250, 240, 300, 260, 480);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(8,10,34,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

// ---------------------------------------------------------------- scene 1
function drawVillageDusk(ctx, d) {
  const rng = seededRandom(1101);
  skyGradient(ctx, [[0, '#232a5e'], [0.34, '#5d3f7d'], [0.55, '#c65d3d'], [0.72, '#f2a65a'], [1, '#f7c873']]);
  starField(ctx, rng, 90, 210, 0.9);
  if (d(0)) crescentMoon(ctx, 508, 74, 30, '#33306b');
  else fullMoon(ctx, 508, 74, 30, '#ffe9ad', 'rgba(214,170,90,0.5)');
  mountainRange(ctx, rng, 330, 120, '#3d4470', '#2c3257', '#e9eefc');
  mountainRange(ctx, rng, 360, 205, '#2e3a5e', '#222c49', '#dbe6fb');
  pineForest(ctx, rng, 372, 15, 62, 108, '#173d33', '#1f5240');
  snowGround(ctx, rng, 372, '#f4f8ff', '#b9cdef');
  // frozen lane winding through the village
  ctx.fillStyle = '#d9e4f8';
  ctx.beginPath();
  ctx.moveTo(238, 520); ctx.quadraticCurveTo(280, 440, 300, 392);
  ctx.lineTo(348, 392); ctx.quadraticCurveTo(348, 448, 392, 520);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,110,0.35)'; // window light spilling on the lane
  ctx.beginPath(); ctx.ellipse(316, 452, 52, 30, 0, 0, Math.PI * 2); ctx.fill();
  // church with clock tower (left-center)
  chalet(ctx, rng, 118, 452, 118, 108, '#8a5a3b', '#5d2f35', [
    [16, 34, 24, 32, true], [76, 34, 24, 32, true],
  ], { doorAt: 0.4, wreath: true });
  ctx.fillStyle = '#a06a42'; // tower
  ctx.fillRect(158, 238, 44, 118);
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
  for (let py = 252; py < 350; py += 13) { ctx.beginPath(); ctx.moveTo(160, py); ctx.lineTo(200, py); ctx.stroke(); }
  ctx.fillStyle = '#3f4a75'; // spire
  ctx.beginPath(); ctx.moveTo(150, 242); ctx.lineTo(180, 158); ctx.lineTo(210, 242); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(154, 238); ctx.lineTo(180, 164); ctx.lineTo(206, 238); ctx.stroke();
  ctx.fillStyle = '#fff6dd'; // clock face
  ctx.beginPath(); ctx.arc(180, 272, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3c2716'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(180, 272, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(180, 272); ctx.lineTo(180, 260);
  ctx.moveTo(180, 272); ctx.lineTo(189, 277);
  ctx.stroke();
  litWindow(ctx, 169, 302, 22, 30, true, '#3c2716');
  flagOnPole(ctx, 180, 108, 52, d(1) ? '#12b5a5' : '#e63946', true);
  // bakery chalet (center) with striped awning — diff 6 recolors it
  chalet(ctx, rng, 268, 466, 158, 122, '#96683f', '#6e3436', [
    [18, 30, 30, 36, true], [110, 30, 30, 36, !d(2)],
  ], { chimney: true, smoke: true, chimneyAt: 0.2, doorAt: 0.44, wreath: true });
  const awnA = d(6) ? '#1f9d74' : '#d64045', awnB = '#fff3e0';
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? awnB : awnA;
    ctx.beginPath();
    ctx.moveTo(282 + i * 16, 402); ctx.lineTo(298 + i * 16, 402);
    ctx.lineTo(302 + i * 16, 424); ctx.lineTo(278 + i * 16, 424);
    ctx.closePath(); ctx.fill();
  }
  woodenSign(ctx, 296, 360, 104, 27, 'BAKERY', '#5d3a1e', '#ffd76a');
  // small cottage (right)
  chalet(ctx, rng, 452, 458, 112, 96, '#7d5233', '#4a3a63', [
    [14, 28, 26, 32, true], [70, 28, 26, 32, true],
  ], { chimney: true, smoke: false, chimneyAt: 0.78, doorAt: 0.4 });
  // the tall pine by the cottage — diff 5 fells it
  if (d(5)) {
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(430, 446, 20, 16);
    ctx.fillStyle = '#c99a63';
    ctx.beginPath(); ctx.ellipse(440, 446, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(440, 466, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    pineTree(ctx, 440, 464, 168, '#14402f', '#1d5c40', 0.9);
  }
  pineTree(ctx, 52, 470, 150, '#123a2c', '#1a543a', 0.9);
  pineTree(ctx, 96, 482, 104, '#16452f', '#20603f', 0.9);
  snowman(ctx, 96, 492, 0.82, '#274690', '#e63946', !d(3));
  lampPost(ctx, 548, 486, 104, !d(4));
  lampPost(ctx, 246, 494, 92, true);
  stringLights(ctx, 232, 330, 456, 340, 26, ['#ffb02e', '#ff5d73', '#37d0c4', '#ffd76a'], rng);
  // sled + crates by the lane
  ctx.strokeStyle = '#8a4a2b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(392, 492); ctx.lineTo(446, 492); ctx.quadraticCurveTo(458, 492, 458, 480);
  ctx.moveTo(398, 492); ctx.lineTo(402, 478); ctx.moveTo(436, 492); ctx.lineTo(432, 478);
  ctx.stroke();
  ctx.fillStyle = '#b07a45'; ctx.fillRect(396, 466, 44, 13);
  ctx.fillStyle = '#e63946'; ctx.fillRect(404, 452, 28, 15);
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(415, 452, 6, 15);
  fallingSnow(ctx, rng, 70);
  vignette(ctx, 0.28);
}

// ---------------------------------------------------------------- scene 2
function drawFrozenLake(ctx, d) {
  const rng = seededRandom(2202);
  skyGradient(ctx, [[0, '#0d1b3e'], [0.45, '#1d3a63'], [0.72, '#3f7d8c'], [1, '#9fd8c9']]);
  starField(ctx, rng, 140, 260, 1);
  // aurora ribbons — diff 0 turns the great band rose instead of green
  const aurora = (baseY, amp, color, alpha, width) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-10, baseY);
    for (let x = 0; x <= 610; x += 40) ctx.lineTo(x, baseY + Math.sin(x / 95 + baseY) * amp);
    for (let x = 610; x >= -10; x -= 40) ctx.lineTo(x, baseY + width + Math.sin(x / 95 + baseY) * amp);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  };
  aurora(58, 26, d(0) ? '#ff7d9c' : '#3dffb0', 0.34, 52);
  aurora(96, 20, d(0) ? '#ffb3c8' : '#7dffd4', 0.22, 34);
  aurora(30, 18, '#8f7dff', 0.2, 30);
  fullMoon(ctx, 92, 82, 26, '#fdf3d8', 'rgba(200,180,130,0.45)');
  mountainRange(ctx, rng, 318, 130, '#2c3d63', '#1f2c4b', '#e6eefc');
  pineForest(ctx, rng, 336, 17, 56, 102, '#12382e', '#1a4f3a');
  // the frozen lake
  const ice = ctx.createLinearGradient(0, 330, 0, 520);
  ice.addColorStop(0, '#bfe0f2'); ice.addColorStop(0.5, '#8fc3e8'); ice.addColorStop(1, '#5f97c9');
  ctx.fillStyle = ice;
  ctx.fillRect(0, 330, PANEL_W, 190);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; // snow drifts on the ice
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    ctx.ellipse(rng() * PANEL_W, 348 + rng() * 150, 40 + rng() * 80, 7 + rng() * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(240,250,255,0.75)'; ctx.lineWidth = 2; // ice cracks
  for (let i = 0; i < 7; i++) {
    let cx = rng() * PANEL_W, cy = 360 + rng() * 130;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) { cx += (rng() - 0.5) * 90; cy += (rng() - 0.5) * 34; ctx.lineTo(cx, cy); }
    ctx.stroke();
  }
  // moon glitter path on the ice
  for (let i = 0; i < 26; i++) {
    ctx.globalAlpha = 0.25 + rng() * 0.55;
    ctx.fillStyle = '#fff3c4';
    const w = 8 + rng() * 30;
    ctx.fillRect(92 - w / 2 + (rng() - 0.5) * 36, 344 + i * 6.6, w, 3);
  }
  ctx.globalAlpha = 1;
  // lakeside cabin (right)
  chalet(ctx, rng, 442, 392, 124, 96, '#7d5233', '#54304a', [
    [16, 28, 28, 34, true], [78, 28, 28, 34, !d(1)],
  ], { chimney: true, smoke: true, chimneyAt: 0.82, doorAt: 0.42, wreath: true });
  // wooden dock reaching onto the ice
  ctx.fillStyle = '#6e4a2c';
  ctx.beginPath();
  ctx.moveTo(150, 520); ctx.lineTo(196, 408); ctx.lineTo(238, 408); ctx.lineTo(262, 520);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const t = i / 6, y = 414 + t * 100;
    ctx.beginPath(); ctx.moveTo(196 - t * 44, y); ctx.lineTo(238 + t * 22, y); ctx.stroke();
  }
  ctx.fillStyle = '#54381f';
  ctx.fillRect(188, 396, 9, 30); ctx.fillRect(232, 396, 9, 30);
  // little sailboat frozen in — diff 2 swaps its pennant
  ctx.fillStyle = '#8a4a2b';
  ctx.beginPath();
  ctx.moveTo(268, 452); ctx.lineTo(352, 452); ctx.lineTo(336, 478); ctx.lineTo(284, 478);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e63946'; ctx.fillRect(268, 446, 84, 8);
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(310, 448); ctx.lineTo(310, 348); ctx.stroke();
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath(); ctx.moveTo(316, 356); ctx.lineTo(316, 440); ctx.lineTo(362, 440); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2d492';
  ctx.beginPath(); ctx.moveTo(304, 366); ctx.lineTo(304, 440); ctx.lineTo(268, 440); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,40,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(316, 356); ctx.lineTo(362, 440); ctx.stroke();
  flagOnPole(ctx, 310, 322, 30, d(2) ? '#12b5a5' : '#ffb02e', false);
  // lanterns standing on the ice — diff 3 removes the middle one
  const iceLantern = (x, y, s) => {
    glowDisc(ctx, x, y, 44 * s, 'rgba(255,190,80,0.6)', 0.9);
    ctx.fillStyle = 'rgba(255,205,110,0.3)';
    ctx.beginPath(); ctx.ellipse(x, y + 20 * s, 34 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26303f';
    ctx.fillRect(x - 11 * s, y - 16 * s, 22 * s, 32 * s);
    const g = ctx.createLinearGradient(x, y - 12 * s, x, y + 12 * s);
    g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#ff9d2e');
    ctx.fillStyle = g;
    ctx.fillRect(x - 7 * s, y - 12 * s, 14 * s, 24 * s);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 13 * s, y - 20 * s, 26 * s, 6 * s);
  };
  iceLantern(86, 438, 1);
  if (!d(3)) iceLantern(408, 470, 1.15);
  iceLantern(540, 452, 1);
  // a fox trotting across the ice — diff 4 sends it away
  if (!d(4)) {
    const fx = 128, fy = 486;
    ctx.fillStyle = 'rgba(60,90,150,0.35)';
    ctx.beginPath(); ctx.ellipse(fx, fy + 16, 44, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8762b';
    ctx.beginPath(); ctx.ellipse(fx, fy, 34, 17, -0.06, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(fx + 36, fy - 12, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); // snout
    ctx.moveTo(fx + 44, fy - 16); ctx.lineTo(fx + 62, fy - 8); ctx.lineTo(fx + 44, fy - 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6ea';
    ctx.beginPath(); ctx.ellipse(fx + 4, fy + 8, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8762b'; // ears
    for (const ex of [28, 42]) {
      ctx.beginPath();
      ctx.moveTo(fx + ex - 6, fy - 20); ctx.lineTo(fx + ex, fy - 36); ctx.lineTo(fx + ex + 7, fy - 20);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#22304a';
    ctx.beginPath(); ctx.arc(fx + 42, fy - 14, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(fx + 60, fy - 9, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c85a1e'; ctx.lineWidth = 7; ctx.lineCap = 'round'; // legs
    for (const [lx, bend] of [[-22, -8], [-10, 6], [16, 8], [26, -6]]) {
      ctx.beginPath(); ctx.moveTo(fx + lx, fy + 10); ctx.lineTo(fx + lx + bend, fy + 26); ctx.stroke();
    }
    ctx.strokeStyle = '#e8762b'; ctx.lineWidth = 15; // great bushy tail
    ctx.beginPath(); ctx.moveTo(fx - 30, fy - 4); ctx.quadraticCurveTo(fx - 62, fy - 16, fx - 70, fy + 8); ctx.stroke();
    ctx.strokeStyle = '#fff6ea'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(fx - 62, fy - 6); ctx.quadraticCurveTo(fx - 70, fy + 2, fx - 70, fy + 8); ctx.stroke();
  }
  // reeds at the shore — diff 5 thins the tall clump to stumps
  const reeds = (x, tall) => {
    ctx.strokeStyle = '#7a6a3a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const rx = x + (i - 3) * 7, rh = tall ? 52 + (i % 3) * 16 : 16 + (i % 3) * 5;
      ctx.beginPath();
      ctx.moveTo(rx, 402); ctx.quadraticCurveTo(rx + (i - 3) * 3, 402 - rh * 0.6, rx + (i - 3) * 6, 402 - rh);
      ctx.stroke();
      if (tall) { ctx.fillStyle = '#5d4020'; ctx.fillRect(rx + (i - 3) * 6 - 3, 402 - rh - 12, 6, 15); }
    }
  };
  reeds(392, !d(5));
  reeds(52, true);
  // stacked firewood + sled by the cabin — diff 6 takes the top log row
  ctx.fillStyle = '#6e4a2c';
  for (let row = 0; row < 3; row++) {
    if (row === 2 && d(6)) continue;
    for (let i = 0; i < 4 - (row === 2 ? 1 : 0); i++) {
      const lx = 398 + i * 17 + row * 4, ly = 404 - row * 15;
      ctx.beginPath(); ctx.arc(lx, ly, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9b078';
      ctx.beginPath(); ctx.arc(lx, ly, 5.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6e4a2c';
    }
  }
  pineTree(ctx, 30, 420, 168, '#10362a', '#17493a', 0.85);
  pineTree(ctx, 578, 430, 140, '#10362a', '#17493a', 0.85);
  fallingSnow(ctx, rng, 46);
  vignette(ctx, 0.3);
}

// ---------------------------------------------------------------- scene 3
function drawPineForest(ctx, d) {
  const rng = seededRandom(3303);
  skyGradient(ctx, [[0, '#101c42'], [0.5, '#27406e'], [0.78, '#5d7ba6'], [1, '#a8c4de']]);
  starField(ctx, rng, 110, 230, 0.95);
  fullMoon(ctx, 300, 76, 27, '#fdeedd', 'rgba(200,180,140,0.45)');
  mountainRange(ctx, rng, 320, 168, '#33456e', '#26365a', '#e2ebfc');
  pineForest(ctx, rng, 356, 19, 84, 150, '#123c2e', '#1a513c');
  snowGround(ctx, rng, 356, '#eef4ff', '#a9c2e8');
  // giant framing pines
  pineTree(ctx, 44, 500, 300, '#0e3326', '#154734', 0.8);
  pineTree(ctx, 562, 506, 318, '#0e3326', '#154734', 0.8);
  pineTree(ctx, 118, 478, 196, '#123c2e', '#1a513c', 0.85);
  pineTree(ctx, 486, 472, 182, '#123c2e', '#1a513c', 0.85);
  // forest cabin (center-left)
  chalet(ctx, rng, 176, 468, 150, 110, '#83562f', '#4e3a5e', [
    [18, 30, 30, 36, true], [102, 30, 30, 36, true],
  ], { chimney: true, smoke: !d(6), chimneyAt: 0.8, doorAt: 0.43, wreath: true });
  stringLights(ctx, 120, 392, 486, 384, 40, ['#ffb02e', '#ff5d73', '#37d0c4', '#ffd76a', '#9dff70'], rng);
  // campfire ring — diff 1 douses the flames
  const fireX = 408, fireY = 478;
  ctx.fillStyle = 'rgba(40,50,90,0.35)';
  ctx.beginPath(); ctx.ellipse(fireX, fireY + 14, 52, 10, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    ctx.fillStyle = i % 2 ? '#7d8aa0' : '#5f6d84';
    ctx.beginPath();
    ctx.ellipse(fireX + Math.cos(a) * 40, fireY + 8 + Math.sin(a) * 9, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5d3a1e'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fireX - 26, fireY + 10); ctx.lineTo(fireX + 24, fireY - 4);
  ctx.moveTo(fireX + 26, fireY + 10); ctx.lineTo(fireX - 24, fireY - 4);
  ctx.stroke();
  if (d(1)) {
    ctx.fillStyle = 'rgba(90,100,120,0.8)'; // cold grey ash
    ctx.beginPath(); ctx.ellipse(fireX, fireY + 2, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(200,212,232,0.65)'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fireX - 6, fireY - 8); ctx.quadraticCurveTo(fireX - 14, fireY - 34, fireX - 4, fireY - 54);
    ctx.stroke();
  } else {
    glowDisc(ctx, fireX, fireY - 18, 92, 'rgba(255,150,50,0.6)', 0.95);
    const flame = (w, h, color, lean) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(fireX - w, fireY + 6);
      ctx.quadraticCurveTo(fireX - w * 0.7, fireY - h * 0.55, fireX + lean, fireY - h);
      ctx.quadraticCurveTo(fireX + w * 0.75, fireY - h * 0.5, fireX + w, fireY + 6);
      ctx.quadraticCurveTo(fireX, fireY + 14, fireX - w, fireY + 6);
      ctx.fill();
    };
    flame(30, 74, '#f2762e', 6);
    flame(20, 56, '#ffb02e', -3);
    flame(11, 36, '#ffe6a3', 2);
    for (let i = 0; i < 14; i++) { // sparks
      ctx.fillStyle = '#ffd76a';
      ctx.globalAlpha = 0.5 + rng() * 0.5;
      ctx.beginPath();
      ctx.arc(fireX + (rng() - 0.5) * 56, fireY - 30 - rng() * 70, 1.8 + rng() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // log bench + enamel mugs
  ctx.fillStyle = '#6e4a2c'; ctx.fillRect(352, 496, 112, 15);
  ctx.fillStyle = '#d9b078';
  ctx.beginPath(); ctx.ellipse(352, 503, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(464, 503, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
  // tent — diff 2 recolors the canvas
  const tent = d(2) ? '#2e7d9d' : '#d6603a';
  ctx.fillStyle = 'rgba(40,50,90,0.35)';
  ctx.beginPath(); ctx.ellipse(96, 506, 66, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tent;
  ctx.beginPath();
  ctx.moveTo(38, 504); ctx.lineTo(96, 420); ctx.lineTo(154, 504); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.moveTo(96, 420); ctx.lineTo(154, 504); ctx.lineTo(96, 504); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c1e12'; // doorway
  ctx.beginPath(); ctx.moveTo(78, 504); ctx.lineTo(96, 452); ctx.lineTo(114, 504); ctx.closePath(); ctx.fill();
  glowDisc(ctx, 96, 484, 30, 'rgba(255,190,80,0.55)', 0.8);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(52, 486); ctx.lineTo(96, 424); ctx.lineTo(140, 486); ctx.stroke();
  flagOnPole(ctx, 96, 384, 38, '#ffd76a', false);
  // owl on the low branch — diff 0 flies it off
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(486, 356); ctx.quadraticCurveTo(446, 340, 404, 344); ctx.stroke();
  if (!d(0)) {
    const ox = 432, oy = 318;
    ctx.fillStyle = '#8a6a48';
    ctx.beginPath(); ctx.ellipse(ox, oy, 19, 25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dcc4';
    ctx.beginPath(); ctx.ellipse(ox, oy + 8, 12, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6a48'; // ear tufts
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(ox + s * 12, oy - 18); ctx.lineTo(ox + s * 17, oy - 34); ctx.lineTo(ox + s * 4, oy - 24);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#fff6dd';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(ox + s * 8, oy - 12, 8.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#22304a';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(ox + s * 8, oy - 12, 4.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f2a65a';
    ctx.beginPath(); ctx.moveTo(ox - 4, oy - 4); ctx.lineTo(ox + 4, oy - 4); ctx.lineTo(ox, oy + 3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6e5232'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(ox, oy + 2 + i * 8, 8 - i, 0.3, Math.PI - 0.3); ctx.stroke();
    }
  }
  // deer at the treeline — diff 3 hides it
  if (!d(3)) {
    const dx = 516, dy = 430;
    ctx.fillStyle = 'rgba(40,50,90,0.3)';
    ctx.beginPath(); ctx.ellipse(dx, dy + 34, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9a6a42';
    ctx.beginPath(); ctx.ellipse(dx, dy, 34, 19, -0.05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); // neck + head
    ctx.moveTo(dx + 22, dy - 8); ctx.lineTo(dx + 40, dy - 40); ctx.lineTo(dx + 52, dy - 34);
    ctx.lineTo(dx + 36, dy + 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(dx + 50, dy - 38, 13, 9, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2e4cc';
    ctx.beginPath(); ctx.ellipse(dx - 2, dy + 9, 24, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; // spots
    for (const [sx, sy] of [[-16, -8], [2, -12], [14, -4], [-6, 0]]) {
      ctx.beginPath(); ctx.arc(dx + sx, dy + sy, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#7d5233'; ctx.lineWidth = 6; ctx.lineCap = 'round'; // legs
    for (const lx of [-24, -14, 18, 27]) {
      ctx.beginPath(); ctx.moveTo(dx + lx, dy + 12); ctx.lineTo(dx + lx + (lx > 0 ? 3 : -3), dy + 36); ctx.stroke();
    }
    ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 4; // antlers
    for (const s of [0, 9]) {
      ctx.beginPath();
      ctx.moveTo(dx + 42 + s, dy - 46);
      ctx.quadraticCurveTo(dx + 36 + s, dy - 68, dx + 26 + s, dy - 76);
      ctx.moveTo(dx + 38 + s, dy - 60); ctx.lineTo(dx + 30 + s, dy - 66);
      ctx.moveTo(dx + 33 + s, dy - 70); ctx.lineTo(dx + 34 + s, dy - 82);
      ctx.stroke();
    }
    ctx.fillStyle = '#22304a';
    ctx.beginPath(); ctx.arc(dx + 54, dy - 40, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(dx + 61, dy - 33, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e63946'; // red scarf someone left on the deer
    ctx.fillRect(dx + 30, dy - 26, 17, 8);
  }
  // mushroom cluster by the path — diff 4 picks them
  if (!d(4)) {
    for (const [mx, my, ms] of [[238, 500, 1], [262, 508, 0.75], [218, 510, 0.6]]) {
      ctx.fillStyle = '#f2e4cc';
      ctx.fillRect(mx - 4 * ms, my - 14 * ms, 8 * ms, 14 * ms);
      ctx.fillStyle = '#d64045';
      ctx.beginPath(); ctx.arc(mx, my - 13 * ms, 15 * ms, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (const [px, py] of [[-7, -20], [3, -25], [8, -17]]) {
        ctx.beginPath(); ctx.arc(mx + px * ms, my + py * ms, 2.6 * ms, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // stacked crates + lantern by the cabin door — diff 5 swaps lantern glow
  ctx.fillStyle = '#a06a42'; ctx.fillRect(334, 446, 34, 30);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3; ctx.strokeRect(334, 446, 34, 30);
  ctx.beginPath(); ctx.moveTo(334, 446); ctx.lineTo(368, 476); ctx.moveTo(368, 446); ctx.lineTo(334, 476); ctx.stroke();
  lampPost(ctx, 160, 492, 84, !d(5));
  fallingSnow(ctx, rng, 60);
  vignette(ctx, 0.34);
}

// ---------------------------------------------------------------- scene 4
function drawMountainStation(ctx, d) {
  const rng = seededRandom(4404);
  skyGradient(ctx, [[0, '#1a2450'], [0.44, '#54407e'], [0.68, '#d96f4a'], [0.84, '#f7b267'], [1, '#f9cf8e']]);
  starField(ctx, rng, 70, 190, 0.85);
  fullMoon(ctx, 70, 70, 24, '#ffe9ad', 'rgba(214,170,90,0.5)');
  mountainRange(ctx, rng, 330, 110, '#41477a', '#30365e', '#eef2fd');
  pineForest(ctx, rng, 356, 15, 54, 96, '#173d33', '#1f5240');
  snowGround(ctx, rng, 334, '#f2f6ff', '#b4c8ec');
  // station building with canopy (left)
  chalet(ctx, rng, 34, 452, 196, 118, '#8a5a3b', '#5d2f35', [
    [20, 34, 32, 40, true], [140, 34, 32, 40, true],
  ], { chimney: true, smoke: true, chimneyAt: 0.14, doorAt: 0.45 });
  ctx.fillStyle = '#3f4a75'; // platform canopy
  ctx.beginPath();
  ctx.moveTo(20, 356); ctx.lineTo(248, 356); ctx.lineTo(262, 380); ctx.lineTo(8, 380);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(18, 350, 232, 8);
  ctx.strokeStyle = '#26303f'; ctx.lineWidth = 6;
  for (const px of [36, 232]) { ctx.beginPath(); ctx.moveTo(px, 380); ctx.lineTo(px, 452); ctx.stroke(); }
  woodenSign(ctx, 52, 306, 164, 34, 'LANTERN HOLLOW', '#402a16', '#ffd76a');
  // station clock under the canopy — diff 0 moves the hands to midnight
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath(); ctx.arc(134, 404, 21, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#26303f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(134, 404, 21, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(134, 404); ctx.lineTo(134, 390);
  if (d(0)) { ctx.moveTo(134, 404); ctx.lineTo(134, 391); }
  else { ctx.moveTo(134, 404); ctx.lineTo(147, 410); }
  ctx.stroke();
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(134, 404, 3.6, 0, Math.PI * 2); ctx.fill();
  // the little mountain train (right of the platform)
  const trainY = 452;
  ctx.fillStyle = 'rgba(30,40,80,0.35)';
  ctx.beginPath(); ctx.ellipse(428, trainY + 14, 168, 12, 0, 0, Math.PI * 2); ctx.fill();
  // passenger cars — diff 2 repaints the middle car
  const car = (x, body, roofC) => {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.roundRect(x, trainY - 78, 96, 62, 9); ctx.fill();
    ctx.fillStyle = roofC;
    ctx.beginPath(); ctx.roundRect(x - 4, trainY - 92, 104, 20, 9); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(x - 2, trainY - 95, 100, 6);
    for (let i = 0; i < 3; i++) litWindow(ctx, x + 12 + i * 30, trainY - 66, 20, 26, true, '#26303f');
    ctx.fillStyle = '#26303f';
    for (const wx of [x + 20, x + 76]) {
      ctx.beginPath(); ctx.arc(wx, trainY - 8, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8fa3bd';
      ctx.beginPath(); ctx.arc(wx, trainY - 8, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#26303f';
    }
  };
  car(452, '#2e7d6b', '#274690');
  car(356, d(2) ? '#7d3a8c' : '#b03a48', '#274690');
  // locomotive
  ctx.fillStyle = '#274690';
  ctx.beginPath(); ctx.roundRect(252, trainY - 66, 104, 50, 10); ctx.fill();
  ctx.fillStyle = '#1d3568';
  ctx.fillRect(316, trainY - 116, 42, 54); // cab
  litWindow(ctx, 324, trainY - 108, 26, 30, true, '#16264a');
  ctx.fillStyle = '#3f4a75';
  ctx.beginPath(); ctx.roundRect(312, trainY - 128, 52, 16, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(314, trainY - 131, 48, 6);
  ctx.fillStyle = '#16264a'; // chimney stack
  ctx.fillRect(266, trainY - 102, 20, 40);
  ctx.beginPath();
  ctx.moveTo(260, trainY - 102); ctx.lineTo(292, trainY - 102); ctx.lineTo(286, trainY - 88); ctx.lineTo(266, trainY - 88);
  ctx.closePath(); ctx.fill();
  if (!d(3)) smokePuffs(ctx, rng, 276, trainY - 116); // diff 3: steam gone
  glowDisc(ctx, 252, trainY - 44, 54, 'rgba(255,220,140,0.7)', 0.95); // headlamp beam
  ctx.fillStyle = '#ffe6a3';
  ctx.beginPath(); ctx.arc(254, trainY - 44, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#16264a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(254, trainY - 44, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e63946'; // cowcatcher + trim
  ctx.beginPath();
  ctx.moveTo(252, trainY - 16); ctx.lineTo(228, trainY + 2); ctx.lineTo(252, trainY + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(252, trainY - 24, 104, 8);
  ctx.fillStyle = '#26303f';
  for (const [wx, wr] of [[282, 17], [330, 21]]) {
    ctx.beginPath(); ctx.arc(wx, trainY - 6, wr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(wx, trainY - 6, wr - 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(wx, trainY - 6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26303f';
  }
  // tracks across the foreground
  ctx.fillStyle = '#5d4630';
  for (let x = 6; x < PANEL_W; x += 34) ctx.fillRect(x, 470, 22, 9);
  ctx.fillStyle = '#93a7c4';
  ctx.fillRect(0, 466, PANEL_W, 5);
  ctx.fillRect(0, 480, PANEL_W, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0, 492, PANEL_W, 4);
  // signal gantry — diff 1 flips red to green
  ctx.strokeStyle = '#26303f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(560, 470); ctx.lineTo(560, 330); ctx.stroke();
  ctx.fillStyle = '#1c2739';
  ctx.beginPath(); ctx.roundRect(542, 318, 36, 66, 8); ctx.fill();
  const signal = (cy, on, color) => {
    if (on) glowDisc(ctx, 560, cy, 30, color, 0.85);
    ctx.fillStyle = on ? color : '#33415a';
    ctx.beginPath(); ctx.arc(560, cy, 10.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f1726'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(560, cy, 10.5, 0, Math.PI * 2); ctx.stroke();
  };
  signal(336, !d(1), '#ff4757');
  signal(366, d(1), '#2ee66b');
  // luggage stack on the platform — diff 4 removes the top suitcase
  const suitcase = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(x + w * 0.3, y, 6, h); ctx.fillRect(x + w * 0.62, y, 6, h);
  };
  suitcase(52, 424, 64, 30, '#8a5a3b');
  suitcase(60, 398, 52, 28, '#2e7d6b');
  if (!d(4)) suitcase(68, 374, 38, 26, '#e63946');
  // bench + waiting cat — diff 5 sends the cat off
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(150, 436, 78, 9);
  ctx.fillRect(156, 445, 8, 16); ctx.fillRect(214, 445, 8, 16);
  ctx.fillRect(150, 414, 78, 7);
  if (!d(5)) {
    const cx = 196, cy = 428;
    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath(); ctx.ellipse(cx, cy, 17, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 16, cy - 8, 9.5, 0, Math.PI * 2); ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + 16 + s * 7 - 4, cy - 14); ctx.lineTo(cx + 16 + s * 8, cy - 24); ctx.lineTo(cx + 16 + s * 7 + 5, cy - 14);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 15, cy + 2); ctx.quadraticCurveTo(cx - 30, cy - 6, cx - 26, cy - 20); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + 16 + s * 4, cy - 9, 1.9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#e63946'; ctx.fillRect(cx + 9, cy - 3, 14, 4.5);
  }
  lampPost(ctx, 500, 502, 96, !d(6));
  lampPost(ctx, 96, 506, 88, true);
  stringLights(ctx, 248, 352, 500, 372, 30, ['#ffb02e', '#ffd76a', '#ff5d73'], rng);
  pineTree(ctx, 584, 452, 128, '#14402f', '#1d5c40', 0.85);
  fallingSnow(ctx, rng, 54);
  vignette(ctx, 0.27);
}

// ---------------------------------------------------------------- scene 5
function drawNightMarket(ctx, d) {
  const rng = seededRandom(5505);
  skyGradient(ctx, [[0, '#141c44'], [0.46, '#3c2f66'], [0.7, '#8c4a63'], [0.86, '#e08a52'], [1, '#f2b56b']]);
  starField(ctx, rng, 80, 200, 0.9);
  fullMoon(ctx, 540, 66, 24, '#ffe9ad', 'rgba(214,170,90,0.5)');
  mountainRange(ctx, rng, 322, 150, '#3a4070', '#2b3057', '#e6ecfc');
  // old town rooftops behind the square
  const rooftop = (x, w, h, wall, roof) => {
    ctx.fillStyle = wall; ctx.fillRect(x, 352 - h, w, h + 26);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - 6, 352 - h); ctx.lineTo(x + w / 2, 352 - h - 34); ctx.lineTo(x + w + 6, 352 - h);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 3, 350 - h); ctx.lineTo(x + w / 2, 320 - h); ctx.lineTo(x + w + 3, 350 - h);
    ctx.stroke();
    for (let i = 0; i < 3; i++) litWindow(ctx, x + 12 + i * (w / 3), 352 - h + 16, 17, 22, (i + x) % 3 !== 0, '#33241a');
  };
  rooftop(6, 104, 86, '#6e4a3a', '#4a3050');
  rooftop(126, 92, 66, '#7d5638', '#5d2f35');
  rooftop(392, 96, 74, '#6e4a3a', '#3f4a75');
  rooftop(502, 92, 92, '#7d5638', '#54304a');
  // clock tower over the square
  ctx.fillStyle = '#8a6242'; ctx.fillRect(272, 196, 56, 182);
  ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 2;
  for (let py = 214; py < 372; py += 15) { ctx.beginPath(); ctx.moveTo(274, py); ctx.lineTo(326, py); ctx.stroke(); }
  ctx.fillStyle = '#2e7d6b';
  ctx.beginPath(); ctx.moveTo(262, 200); ctx.lineTo(300, 116); ctx.lineTo(338, 200); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(266, 196); ctx.lineTo(300, 124); ctx.lineTo(334, 196); ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath(); ctx.arc(300, 238, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.arc(300, 238, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(300, 238); ctx.lineTo(300, 224);
  ctx.moveTo(300, 238); ctx.lineTo(311, 244);
  ctx.stroke();
  litWindow(ctx, 288, 282, 24, 34, true, '#33241a');
  flagOnPole(ctx, 300, 66, 52, d(0) ? '#ffb02e' : '#e63946', true);
  // cobbled square with warm light pools
  snowGround(ctx, rng, 378, '#e9eefc', '#aebfe4');
  ctx.strokeStyle = 'rgba(110,130,180,0.4)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.ellipse(300, 470, 90 + i * 74, 20 + i * 15, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  // market stall painter
  const stall = (x, groundY, w, awnA, awnB, sign, goods) => {
    const topY = groundY - 158; // awning peak; goods stay visible below
    ctx.fillStyle = 'rgba(30,40,80,0.32)';
    ctx.beginPath(); ctx.ellipse(x + w / 2, groundY + 6, w * 0.56, 9, 0, 0, Math.PI * 2); ctx.fill();
    glowDisc(ctx, x + w / 2, groundY - 92, w * 0.66, 'rgba(255,190,90,0.42)', 0.85);
    ctx.fillStyle = '#5d3a1e'; // posts
    ctx.fillRect(x + 6, topY + 40, 8, groundY - topY - 40);
    ctx.fillRect(x + w - 14, topY + 40, 8, groundY - topY - 40);
    ctx.fillStyle = 'rgba(58,36,20,0.55)'; // shaded back wall
    ctx.fillRect(x + 12, topY + 46, w - 24, groundY - topY - 98);
    ctx.fillStyle = '#7d5233'; // counter
    ctx.fillRect(x, groundY - 52, w, 52);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2.4;
    for (let px = x + 14; px < x + w - 4; px += 16) {
      ctx.beginPath(); ctx.moveTo(px, groundY - 50); ctx.lineTo(px, groundY - 3); ctx.stroke();
    }
    ctx.fillStyle = '#96683f';
    ctx.fillRect(x - 5, groundY - 60, w + 10, 11);
    goods(x, groundY - 60, w);
    for (let i = 0; i < 9; i++) { // striped awning, scalloped front edge
      const ax = x - 12 + (i * (w + 24)) / 9, aw = (w + 24) / 9;
      ctx.fillStyle = i % 2 ? awnB : awnA;
      ctx.beginPath();
      ctx.moveTo(ax, topY + 34);
      ctx.lineTo(ax + aw * 0.5, topY + 6);
      ctx.lineTo(ax + aw, topY + 34);
      ctx.lineTo(ax + aw, topY + 50);
      ctx.arc(ax + aw / 2, topY + 50, aw / 2, 0, Math.PI);
      ctx.lineTo(ax, topY + 34);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; // snow along the ridge
    ctx.beginPath(); ctx.ellipse(x + w / 2, topY + 8, w * 0.36, 6, 0, 0, Math.PI * 2); ctx.fill();
    woodenSign(ctx, x + w / 2 - 46, groundY - 46, 92, 27, sign, '#402a16', '#ffd76a');
  };
  const fruitPile = (colors) => (x, y, w) => {
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 6 - row; i++) {
        ctx.fillStyle = colors[(i + row) % colors.length];
        ctx.beginPath();
        ctx.arc(x + 22 + i * ((w - 40) / 5) + row * 11, y - 9 - row * 15, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.arc(x + 18 + i * ((w - 40) / 5) + row * 11, y - 13 - row * 15, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  const jarShelf = (x, y, w) => {
    for (let i = 0; i < 5; i++) {
      const jx = x + 18 + i * ((w - 32) / 4);
      ctx.fillStyle = ['#e63946', '#ffb02e', '#37b06b', '#b03a8c', '#f2762e'][i];
      ctx.beginPath(); ctx.roundRect(jx - 11, y - 34, 22, 34, 6); ctx.fill();
      ctx.fillStyle = '#5d3a1e'; ctx.fillRect(jx - 12, y - 40, 24, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillRect(jx - 7, y - 28, 5, 20);
    }
  };
  const breadShelf = (x, y, w) => {
    for (let i = 0; i < 4; i++) {
      const bx = x + 26 + i * ((w - 44) / 3);
      ctx.fillStyle = '#d99a4e';
      ctx.beginPath(); ctx.ellipse(bx, y - 14, 21, 13, -0.12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a96f2e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let s = -1; s <= 1; s++) {
        ctx.beginPath();
        ctx.moveTo(bx + s * 9 - 4, y - 22); ctx.lineTo(bx + s * 9 + 3, y - 14);
        ctx.stroke();
      }
    }
  };
  stall(28, 486, 158, d(1) ? '#2e7d9d' : '#d64045', '#fff3e0', 'ORANGES', fruitPile(['#f2762e', '#ffb02e', '#e85d2b']));
  stall(404, 486, 162, '#2e7d6b', '#fff3e0', 'HONEY', jarShelf);
  stall(222, 500, 156, '#7d3a8c', '#ffe9f4', 'BAKERY', breadShelf);
  // great lantern tree behind the stalls — diff 2 loses its star topper
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(96, 398); ctx.quadraticCurveTo(92, 330, 84, 282); ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(90, 322); ctx.quadraticCurveTo(56, 300, 34, 272);
  ctx.moveTo(88, 306); ctx.quadraticCurveTo(126, 288, 148, 258);
  ctx.stroke();
  pineTree(ctx, 92, 372, 196, '#14402f', '#1d5c40', 0.55);
  const baubles = ['#ff5d73', '#ffd76a', '#37d0c4', '#ffb02e', '#ff8fab'];
  for (let i = 0; i < 26; i++) {
    const bx = 92 + (rng() - 0.5) * 104, by = 212 + rng() * 138;
    const color = baubles[i % baubles.length];
    glowDisc(ctx, bx, by, 15, color, 0.55);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(bx, by, 5.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(bx - 1.8, by - 1.8, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  if (!d(2)) {
    glowDisc(ctx, 92, 176, 44, 'rgba(255,215,106,0.75)', 0.95);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 10 : 24;
      const px = 92 + Math.cos(a) * r, py = 176 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c98f1e'; ctx.lineWidth = 2.4; ctx.stroke();
  }
  // barrels + crate stack — diff 3 removes the top crate
  const barrel = (x, y) => {
    ctx.fillStyle = '#7d5233';
    ctx.beginPath();
    ctx.moveTo(x - 19, y - 46); ctx.quadraticCurveTo(x - 25, y - 23, x - 19, y);
    ctx.lineTo(x + 19, y); ctx.quadraticCurveTo(x + 25, y - 23, x + 19, y - 46);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 4;
    for (const by of [-40, -23, -6]) {
      ctx.beginPath(); ctx.moveTo(x - 21, y + by); ctx.quadraticCurveTo(x, y + by + 4, x + 21, y + by); ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(x, y - 47, 19, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  };
  barrel(548, 502);
  barrel(508, 508);
  ctx.fillStyle = '#a06a42'; ctx.fillRect(186, 468, 38, 34);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3; ctx.strokeRect(186, 468, 38, 34);
  if (!d(3)) {
    ctx.fillStyle = '#b07a45'; ctx.fillRect(192, 436, 32, 32);
    ctx.strokeRect(192, 436, 32, 32);
    ctx.beginPath(); ctx.moveTo(192, 436); ctx.lineTo(224, 468); ctx.moveTo(224, 436); ctx.lineTo(192, 468); ctx.stroke();
  }
  // shopper silhouettes with parcels — diff 4 changes a coat
  const shopper = (x, y, coat, hat) => {
    ctx.fillStyle = 'rgba(30,40,80,0.32)';
    ctx.beginPath(); ctx.ellipse(x, y + 3, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.moveTo(x - 15, y); ctx.quadraticCurveTo(x - 17, y - 46, x - 8, y - 58);
    ctx.lineTo(x + 8, y - 58); ctx.quadraticCurveTo(x + 17, y - 46, x + 15, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath(); ctx.arc(x, y - 68, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hat;
    ctx.beginPath(); ctx.arc(x, y - 72, 12, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 13, y - 74, 26, 5);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y - 85, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = coat; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 10, y - 48); ctx.lineTo(x + 24, y - 30); ctx.stroke();
    ctx.fillStyle = '#e63946'; ctx.fillRect(x + 17, y - 32, 17, 15);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(x + 23, y - 32, 5, 15);
  };
  shopper(392, 512, d(4) ? '#2e9d74' : '#b03a48', '#274690');
  shopper(138, 516, '#274690', '#e63946');
  // hanging lantern row — diff 5 darkens the middle lantern
  stringLights(ctx, 20, 250, 300, 300, 44, ['#ffb02e', '#ff5d73', '#ffd76a'], rng, 7);
  stringLights(ctx, 300, 300, 584, 244, 44, ['#37d0c4', '#ffd76a', '#ff8fab'], rng, 7);
  const bigLantern = (x, y, lit) => {
    ctx.strokeStyle = 'rgba(20,26,44,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x, y - 18); ctx.stroke();
    if (lit) glowDisc(ctx, x, y, 52, 'rgba(255,170,70,0.65)', 0.95);
    ctx.fillStyle = lit ? '#ff9d2e' : '#54677f';
    ctx.beginPath(); ctx.ellipse(x, y, 19, 23, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,10,0.55)'; ctx.lineWidth = 2.4;
    for (const s of [-0.62, -0.3, 0, 0.3, 0.62]) {
      ctx.beginPath();
      ctx.ellipse(x, y, Math.abs(19 * Math.cos(s * 1.4)) + 1, 23, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(x - 9, y - 26, 18, 7); ctx.fillRect(x - 9, y + 19, 18, 7);
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y + 26); ctx.lineTo(x, y + 40); ctx.stroke();
  };
  bigLantern(150, 330, true);
  bigLantern(452, 326, !d(5));
  // fountain edge + snowman greeter — diff 6 takes his scarf color
  snowman(ctx, 566, 448, 0.66, '#b03a48', d(6) ? '#12b5a5' : '#ffb02e', true);
  fallingSnow(ctx, rng, 56);
  vignette(ctx, 0.26);
}

// ---------------------------------------------------------------- scene 6
function drawObservatory(ctx, d) {
  const rng = seededRandom(6606);
  skyGradient(ctx, [[0, '#070f30'], [0.55, '#14265c'], [0.82, '#2c4a7d'], [1, '#4a6d9d']]);
  starField(ctx, rng, 210, 380, 1);
  // milky way band
  for (let i = 0; i < 240; i++) {
    const t = rng();
    const x = 40 + t * 520 + (rng() - 0.5) * 90;
    const y = 300 - t * 270 + (rng() - 0.5) * 70;
    ctx.globalAlpha = 0.12 + rng() * 0.5;
    ctx.fillStyle = rng() > 0.5 ? '#cfe0ff' : '#ffe9c9';
    ctx.beginPath(); ctx.arc(x, y, 0.8 + rng() * 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // ringed planet — diff 0 strips the rings
  const px = 478, py = 92;
  glowDisc(ctx, px, py, 86, 'rgba(150,180,255,0.45)', 0.8);
  if (!d(0)) {
    ctx.strokeStyle = 'rgba(232,205,150,0.9)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(px, py + 4, 62, 17, -0.32, Math.PI * 0.95, Math.PI * 2.02); ctx.stroke();
  }
  const planet = ctx.createRadialGradient(px - 14, py - 14, 6, px, py, 38);
  planet.addColorStop(0, '#ffe3b3'); planet.addColorStop(0.55, '#e8a86b'); planet.addColorStop(1, '#b06a45');
  ctx.fillStyle = planet;
  ctx.beginPath(); ctx.arc(px, py, 36, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(px, py, 36, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(255,246,220,0.5)';
  for (const by of [-18, -4, 12, 24]) ctx.fillRect(px - 38, py + by, 76, 7);
  ctx.fillStyle = 'rgba(214,90,60,0.75)';
  ctx.beginPath(); ctx.ellipse(px + 12, py + 10, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (!d(0)) {
    ctx.strokeStyle = 'rgba(245,222,170,0.95)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(px, py + 4, 62, 17, -0.32, Math.PI * 0.02, Math.PI * 1.02); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,150,95,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(px, py + 4, 74, 21, -0.32, Math.PI * 0.05, Math.PI * 0.98); ctx.stroke();
  }
  // comet — diff 1 sends it away
  if (!d(1)) {
    const cx = 128, cy = 84;
    const tail = ctx.createLinearGradient(cx, cy, cx - 118, cy + 52);
    tail.addColorStop(0, 'rgba(190,240,255,0.95)');
    tail.addColorStop(1, 'rgba(120,180,255,0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9); ctx.lineTo(cx - 124, cy + 40); ctx.lineTo(cx - 104, cy + 64); ctx.lineTo(cx, cy + 10);
    ctx.closePath(); ctx.fill();
    glowDisc(ctx, cx, cy, 40, 'rgba(190,240,255,0.8)', 0.95);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bfe8ff';
    ctx.beginPath(); ctx.arc(cx - 3, cy - 3, 6, 0, Math.PI * 2); ctx.fill();
  }
  crescentMoon(ctx, 66, 196, 21, '#101f4e');
  mountainRange(ctx, rng, 372, 238, '#24365e', '#1a2949', '#d7e4fa');
  pineForest(ctx, rng, 392, 16, 48, 88, '#0f352a', '#17493a');
  snowGround(ctx, rng, 388, '#e8f0fd', '#9db8e2');
  // observatory dome on the hill — diff 2 closes the slit
  const domeX = 300, domeBase = 452;
  ctx.fillStyle = 'rgba(20,30,70,0.4)';
  ctx.beginPath(); ctx.ellipse(domeX, domeBase + 8, 128, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8dee9'; // drum wall
  ctx.fillRect(domeX - 104, domeBase - 86, 208, 86);
  ctx.strokeStyle = 'rgba(70,90,130,0.4)'; ctx.lineWidth = 2.4;
  for (let px2 = domeX - 78; px2 < domeX + 100; px2 += 26) {
    ctx.beginPath(); ctx.moveTo(px2, domeBase - 84); ctx.lineTo(px2, domeBase - 4); ctx.stroke();
  }
  ctx.fillStyle = '#b9c6da';
  ctx.fillRect(domeX - 110, domeBase - 96, 220, 14);
  const domeGrad = ctx.createLinearGradient(domeX - 110, 0, domeX + 110, 0);
  domeGrad.addColorStop(0, '#8fa8c8'); domeGrad.addColorStop(0.42, '#eef3fb'); domeGrad.addColorStop(1, '#7d97ba');
  ctx.fillStyle = domeGrad;
  ctx.beginPath(); ctx.arc(domeX, domeBase - 92, 108, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,115,155,0.45)'; ctx.lineWidth = 2.4;
  for (const s of [-0.66, -0.34, 0.34, 0.66]) {
    ctx.beginPath();
    ctx.ellipse(domeX, domeBase - 92, Math.abs(108 * Math.sin(s * 1.5)) + 4, 108, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; // snow cap
  ctx.beginPath(); ctx.arc(domeX, domeBase - 92, 108, Math.PI * 1.22, Math.PI * 1.78); ctx.lineTo(domeX, domeBase - 168); ctx.closePath(); ctx.fill();
  if (d(2)) {
    ctx.fillStyle = '#a9bcd6'; // closed shutter panel
    ctx.beginPath();
    ctx.moveTo(domeX - 17, domeBase - 92);
    ctx.quadraticCurveTo(domeX - 13, domeBase - 196, domeX + 4, domeBase - 199);
    ctx.quadraticCurveTo(domeX + 20, domeBase - 196, domeX + 24, domeBase - 92);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,90,130,0.6)'; ctx.lineWidth = 3; ctx.stroke();
  } else {
    ctx.fillStyle = '#0a1430'; // open slit with the great telescope
    ctx.beginPath();
    ctx.moveTo(domeX - 17, domeBase - 92);
    ctx.quadraticCurveTo(domeX - 13, domeBase - 196, domeX + 4, domeBase - 199);
    ctx.quadraticCurveTo(domeX + 20, domeBase - 196, domeX + 24, domeBase - 92);
    ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.translate(domeX + 2, domeBase - 128);
    ctx.rotate(-0.62);
    const tube = ctx.createLinearGradient(0, -15, 0, 15);
    tube.addColorStop(0, '#f2f6fd'); tube.addColorStop(0.5, '#b9c6da'); tube.addColorStop(1, '#7d97ba');
    ctx.fillStyle = tube;
    ctx.beginPath(); ctx.roundRect(-16, -15, 118, 30, 9); ctx.fill();
    ctx.fillStyle = '#274690';
    ctx.fillRect(78, -17, 16, 34);
    ctx.fillStyle = '#9fd8ff';
    ctx.beginPath(); ctx.ellipse(102, 0, 6, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(20, -18, 9, 36);
    ctx.restore();
  }
  litWindow(ctx, domeX - 84, domeBase - 66, 28, 36, true, '#5a6d8c');
  litWindow(ctx, domeX + 56, domeBase - 66, 28, 36, !d(3), '#5a6d8c');
  // arched door + steps
  ctx.fillStyle = '#274690';
  ctx.beginPath();
  ctx.moveTo(domeX - 19, domeBase); ctx.lineTo(domeX - 19, domeBase - 44);
  ctx.arc(domeX, domeBase - 44, 19, Math.PI, 0);
  ctx.lineTo(domeX + 19, domeBase); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(domeX + 11, domeBase - 28, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c3d0e4';
  ctx.fillRect(domeX - 30, domeBase, 60, 7);
  ctx.fillRect(domeX - 40, domeBase + 7, 80, 7);
  woodenSign(ctx, domeX - 66, domeBase - 106, 132, 26, 'OBSERVATORY', '#1d3568', '#cfe0ff');
  // path lamps down the hill — diff 4 darkens one
  lampPost(ctx, 150, 500, 82, true);
  lampPost(ctx, 452, 504, 86, !d(4));
  // astronomer with a tripod telescope — diff 5 recolors her coat
  const ax = 118, ay = 452;
  ctx.strokeStyle = '#26303f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 34, ay - 34); ctx.lineTo(ax + 18, ay + 22);
  ctx.moveTo(ax + 34, ay - 34); ctx.lineTo(ax + 52, ay + 22);
  ctx.moveTo(ax + 34, ay - 34); ctx.lineTo(ax + 34, ay + 24);
  ctx.stroke();
  ctx.save();
  ctx.translate(ax + 34, ay - 40); ctx.rotate(-0.5);
  ctx.fillStyle = '#b03a48';
  ctx.beginPath(); ctx.roundRect(-8, -9, 66, 18, 7); ctx.fill();
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(40, -10, 9, 20);
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath(); ctx.ellipse(58, 0, 4.5, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = d(5) ? '#2e9d74' : '#e8762b'; // coat
  ctx.beginPath();
  ctx.moveTo(ax - 14, ay + 24); ctx.quadraticCurveTo(ax - 16, ay - 26, ax - 7, ay - 38);
  ctx.lineTo(ax + 9, ay - 38); ctx.quadraticCurveTo(ax + 16, ay - 24, ax + 14, ay + 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(ax, ay - 50, 11.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#274690'; // bobble hat
  ctx.beginPath(); ctx.arc(ax, ay - 54, 12.5, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillRect(ax - 13, ay - 56, 26, 5.5);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ax, ay - 68, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = d(5) ? '#2e9d74' : '#e8762b'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 30); ctx.lineTo(ax + 26, ay - 44); ctx.stroke();
  // little rocket model by the steps — diff 6 launches it away
  if (!d(6)) {
    const rx = 486, ry = 470;
    ctx.fillStyle = 'rgba(20,30,70,0.35)';
    ctx.beginPath(); ctx.ellipse(rx, ry + 4, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eef3fb';
    ctx.beginPath();
    ctx.moveTo(rx - 13, ry); ctx.quadraticCurveTo(rx - 15, ry - 52, rx, ry - 78);
    ctx.quadraticCurveTo(rx + 15, ry - 52, rx + 13, ry);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.moveTo(rx - 13, ry); ctx.lineTo(rx - 27, ry + 2); ctx.lineTo(rx - 12, ry - 26);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(rx + 13, ry); ctx.lineTo(rx + 27, ry + 2); ctx.lineTo(rx + 12, ry - 26);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#274690';
    ctx.beginPath(); ctx.arc(rx, ry - 44, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fd8ff';
    ctx.beginPath(); ctx.arc(rx - 2, ry - 47, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(rx - 13, ry - 14, 26, 7);
  }
  pineTree(ctx, 40, 486, 172, '#0e3326', '#154734', 0.8);
  pineTree(ctx, 566, 490, 156, '#0e3326', '#154734', 0.8);
  fallingSnow(ctx, rng, 34);
  vignette(ctx, 0.36);
}

// ---------------------------------------------------------------- scene 7
function drawSkiLodge(ctx, d) {
  const rng = seededRandom(7707);
  skyGradient(ctx, [[0, '#1d2a5e'], [0.42, '#5a4a8c'], [0.66, '#e07a52'], [0.84, '#f7b267'], [1, '#fbd08a']]);
  starField(ctx, rng, 66, 180, 0.85);
  fullMoon(ctx, 76, 68, 23, '#ffe9ad', 'rgba(214,170,90,0.5)');
  mountainRange(ctx, rng, 336, 96, '#454b80', '#333a66', '#f0f3fd');
  // ski slope sweeping down from the right
  const slope = ctx.createLinearGradient(0, 300, 0, 520);
  slope.addColorStop(0, '#f6f9ff'); slope.addColorStop(1, '#bcd2f0');
  ctx.fillStyle = slope;
  ctx.beginPath();
  ctx.moveTo(0, 392);
  ctx.quadraticCurveTo(240, 356, 420, 318);
  ctx.quadraticCurveTo(530, 296, 600, 288);
  ctx.lineTo(600, 520); ctx.lineTo(0, 520);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(130,165,225,0.5)'; ctx.lineWidth = 3; // ski tracks
  for (const off of [0, 26, 58]) {
    ctx.beginPath();
    ctx.moveTo(596, 330 + off);
    ctx.quadraticCurveTo(430, 380 + off, 300, 452 + off * 0.7);
    ctx.stroke();
  }
  for (let i = 0; i < 110; i++) {
    ctx.globalAlpha = 0.3 + rng() * 0.65;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rng() * PANEL_W, 330 + rng() * 180, 2.2, 2.2);
  }
  ctx.globalAlpha = 1;
  // chairlift: towers, cable, chairs — diff 0 empties the middle chair
  const cableY = (x) => 150 + (x / PANEL_W) * 96;
  ctx.strokeStyle = 'rgba(24,32,54,0.9)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(-6, cableY(0) - 14); ctx.lineTo(606, cableY(600) - 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, cableY(0) + 16); ctx.lineTo(606, cableY(600) + 16); ctx.stroke();
  const liftTower = (x) => {
    const top = cableY(x) - 14, ground = 356 + (600 - x) * 0.06;
    ctx.strokeStyle = '#33415a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, ground); ctx.lineTo(x, top); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x - 34, top + 6); ctx.lineTo(x + 34, top + 6); ctx.stroke();
    ctx.fillStyle = '#1c2739';
    for (const s of [-30, 30]) { ctx.beginPath(); ctx.arc(x + s, top + 12, 7, 0, Math.PI * 2); ctx.fill(); }
  };
  liftTower(128);
  liftTower(468);
  const chair = (x, riderCoat) => {
    const top = cableY(x) - 14;
    ctx.strokeStyle = '#26303f'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + 34); ctx.stroke();
    ctx.fillStyle = '#b03a48';
    ctx.fillRect(x - 24, top + 34, 48, 9); // seat
    ctx.fillRect(x - 24, top + 12, 7, 31); // backrest posts
    ctx.fillRect(x + 17, top + 12, 7, 31);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(x - 24, top + 31, 48, 4);
    if (riderCoat) {
      ctx.fillStyle = riderCoat;
      ctx.beginPath(); ctx.roundRect(x - 12, top + 2, 24, 34, 9); ctx.fill();
      ctx.fillStyle = '#f2c49b';
      ctx.beginPath(); ctx.arc(x, top - 6, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#274690';
      ctx.beginPath(); ctx.arc(x, top - 10, 10.5, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#26303f'; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x - 7, top + 42); ctx.lineTo(x - 9, top + 66);
      ctx.moveTo(x + 7, top + 42); ctx.lineTo(x + 10, top + 66);
      ctx.stroke();
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 4.4; // dangling skis
      ctx.beginPath();
      ctx.moveTo(x - 22, top + 70); ctx.lineTo(x + 4, top + 70);
      ctx.moveTo(x - 4, top + 76); ctx.lineTo(x + 22, top + 76);
      ctx.stroke();
    }
  };
  chair(84, '#2e7d6b');
  chair(298, d(0) ? null : '#e8762b');
  chair(516, '#7d3a8c');
  // the great lodge (left)
  chalet(ctx, rng, 36, 486, 216, 138, '#8a5a3b', '#5d2f35', [
    [22, 36, 34, 42, true], [92, 36, 34, 42, !d(2)], [162, 36, 34, 42, true],
  ], { chimney: true, smoke: true, chimneyAt: 0.86, doorAt: 0.44, wreath: true });
  // balcony with railing + garland
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(48, 428, 192, 10);
  ctx.strokeStyle = '#54381f'; ctx.lineWidth = 4;
  for (let bx = 54; bx <= 234; bx += 15) {
    ctx.beginPath(); ctx.moveTo(bx, 428); ctx.lineTo(bx, 406); ctx.stroke();
  }
  ctx.fillStyle = '#54381f'; ctx.fillRect(48, 402, 192, 7);
  stringLights(ctx, 52, 410, 236, 410, 18, ['#ffb02e', '#ff5d73', '#37d0c4'], rng, 5);
  woodenSign(ctx, 74, 318, 140, 30, 'SKI LODGE', '#402a16', '#ffd76a');
  pineTree(ctx, 330, 424, 104, '#16452f', '#20603f', 0.85);
  // banner between two poles — diff 5 recolors it
  ctx.strokeStyle = '#54381f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(286, 486); ctx.lineTo(286, 386);
  ctx.moveTo(446, 486); ctx.lineTo(446, 386);
  ctx.stroke();
  ctx.fillStyle = d(5) ? '#12b5a5' : '#e63946';
  ctx.beginPath();
  ctx.moveTo(286, 390);
  ctx.quadraticCurveTo(366, 410, 446, 390);
  ctx.lineTo(446, 424);
  ctx.quadraticCurveTo(366, 444, 286, 424);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 25px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('WINTER FEST', 366, 414);
  stringLights(ctx, 286, 386, 446, 386, 22, ['#ffd76a', '#ffb02e'], rng, 5);
  // slalom gates down the slope — diff 1 recolors the middle pair
  const gate = (x, y, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 17, y); ctx.lineTo(x - 17, y - 40);
    ctx.moveTo(x + 17, y); ctx.lineTo(x + 17, y - 40);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(x - 17, y - 40, 34, 15);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(x - 17, y - 40, 34, 5);
  };
  gate(520, 392, '#274690');
  gate(424, 448, d(1) ? '#37b06b' : '#e63946');
  gate(384, 488, '#274690');
  // skier carving through — diff 3 changes the jacket
  const sx = 486, sy = 452;
  ctx.fillStyle = 'rgba(90,120,190,0.35)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 34, 46, 8, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 16; i++) { // snow spray
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.55 + rng() * 0.45;
    ctx.beginPath();
    ctx.arc(sx + 24 + rng() * 40, sy + 26 - rng() * 26, 2 + rng() * 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#e63946'; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx - 34, sy + 32); ctx.lineTo(sx + 26, sy + 24);
  ctx.moveTo(sx - 30, sy + 40); ctx.lineTo(sx + 30, sy + 32);
  ctx.stroke();
  ctx.strokeStyle = '#26303f'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(sx - 4, sy + 26); ctx.lineTo(sx - 14, sy + 2);
  ctx.moveTo(sx + 10, sy + 22); ctx.lineTo(sx + 2, sy - 2);
  ctx.stroke();
  ctx.fillStyle = d(3) ? '#ffd76a' : '#12b5a5'; // jacket
  ctx.beginPath(); ctx.roundRect(sx - 24, sy - 38, 34, 42, 12); ctx.fill();
  ctx.strokeStyle = d(3) ? '#ffd76a' : '#12b5a5'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(sx - 18, sy - 28); ctx.lineTo(sx - 40, sy - 6);
  ctx.moveTo(sx + 6, sy - 28); ctx.lineTo(sx + 26, sy - 12);
  ctx.stroke();
  ctx.strokeStyle = '#8fa3bd'; ctx.lineWidth = 3.4; // poles
  ctx.beginPath();
  ctx.moveTo(sx - 40, sy - 6); ctx.lineTo(sx - 48, sy + 26);
  ctx.moveTo(sx + 26, sy - 12); ctx.lineTo(sx + 34, sy + 18);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(sx - 8, sy - 48, 11.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e63946'; // helmet + goggles
  ctx.beginPath(); ctx.arc(sx - 8, sy - 51, 12.5, Math.PI * 0.95, Math.PI * 2.05); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#22304a';
  ctx.fillRect(sx - 20, sy - 52, 24, 7);
  ctx.fillStyle = '#9fd8ff';
  ctx.fillRect(sx - 17, sy - 51, 8, 5);
  // ski rack + spare skis by the lodge — diff 4 removes a pair
  ctx.strokeStyle = '#54381f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(268, 502); ctx.lineTo(268, 448); ctx.moveTo(330, 502); ctx.lineTo(330, 448); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(262, 462); ctx.lineTo(336, 462); ctx.stroke();
  const skiPair = (x, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, 504); ctx.lineTo(x + 12, 440);
    ctx.moveTo(x + 13, 504); ctx.lineTo(x + 25, 440);
    ctx.stroke();
  };
  skiPair(274, '#e63946');
  if (!d(4)) skiPair(300, '#12b5a5');
  // hot cocoa stand lamp — diff 6 darkens it
  lampPost(ctx, 556, 500, 92, !d(6));
  lampPost(ctx, 24, 508, 84, true);
  pineTree(ctx, 578, 420, 150, '#14402f', '#1d5c40', 0.85);
  fallingSnow(ctx, rng, 64);
  vignette(ctx, 0.26);
}

// ---------------------------------------------------------------- scene 8
function drawWaterfallGorge(ctx, d) {
  const rng = seededRandom(8808);
  skyGradient(ctx, [[0, '#16224e'], [0.44, '#3c3f74'], [0.68, '#b45a63'], [0.85, '#f0a05e'], [1, '#f7c47e']]);
  starField(ctx, rng, 76, 196, 0.9);
  if (d(5)) crescentMoon(ctx, 520, 72, 27, '#2e2f63');
  else fullMoon(ctx, 520, 72, 27, '#ffe9ad', 'rgba(214,170,90,0.5)');
  mountainRange(ctx, rng, 300, 116, '#3d4470', '#2c3257', '#e9eefc');
  // gorge cliffs left and right
  const cliff = (x, w, flip) => {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, flip ? '#5a4a63' : '#6e5a72');
    g.addColorStop(1, flip ? '#6e5a72' : '#4a3c55');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, 520);
    ctx.lineTo(x + (flip ? w * 0.1 : 0), 250);
    ctx.lineTo(x + w * (flip ? 0.55 : 0.45), 218);
    ctx.lineTo(x + w * (flip ? 0.92 : 0.78), 262);
    ctx.lineTo(x + w, 330);
    ctx.lineTo(x + w, 520);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,22,44,0.45)'; ctx.lineWidth = 3; // rock strata
    for (let i = 0; i < 6; i++) {
      const y = 286 + i * 38;
      ctx.beginPath();
      ctx.moveTo(x + 8, y);
      ctx.quadraticCurveTo(x + w / 2, y + (rng() - 0.5) * 18, x + w - 8, y + (rng() - 0.5) * 12);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; // snow ledges
    for (let i = 0; i < 5; i++) {
      const y = 252 + i * 52 + rng() * 14;
      ctx.beginPath();
      ctx.ellipse(x + w * (0.25 + rng() * 0.5), y, 26 + rng() * 30, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  cliff(-16, 196, false);
  cliff(424, 192, true);
  // the waterfall between the cliffs
  const fallX = 252, fallW = 96;
  const water = ctx.createLinearGradient(fallX, 0, fallX + fallW, 0);
  water.addColorStop(0, '#7fc4e8'); water.addColorStop(0.5, '#dff4ff'); water.addColorStop(1, '#6fb2dd');
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.moveTo(fallX, 236);
  ctx.quadraticCurveTo(fallX + fallW / 2, 226, fallX + fallW, 236);
  ctx.lineTo(fallX + fallW + 14, 452);
  ctx.quadraticCurveTo(fallX + fallW / 2, 470, fallX - 14, 452);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = fallX + 10 + i * 10;
    ctx.beginPath();
    ctx.moveTo(x, 252 + (i % 3) * 16);
    ctx.quadraticCurveTo(x + (rng() - 0.5) * 10, 350, x + (i - 4) * 2.4, 446);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; // foam crest where the river tips over
  ctx.beginPath(); ctx.ellipse(fallX + fallW / 2, 238, fallW * 0.56, 11, 0, 0, Math.PI * 2); ctx.fill();
  // icicle fringe — diff 6 grows a great ice curtain over the fall
  ctx.fillStyle = 'rgba(205,238,255,0.92)';
  const icicle = (x, y, len, w) => {
    ctx.beginPath();
    ctx.moveTo(x - w, y); ctx.lineTo(x, y + len); ctx.lineTo(x + w, y);
    ctx.closePath(); ctx.fill();
  };
  for (let i = 0; i < 7; i++) icicle(fallX + 8 + i * 14, 240, 26 + (i % 3) * 14, 6);
  if (d(6)) {
    ctx.fillStyle = 'rgba(196,240,255,0.96)';
    ctx.beginPath();
    ctx.moveTo(fallX + 6, 238);
    ctx.lineTo(fallX + fallW - 6, 238);
    for (let i = 6; i >= 0; i--) {
      const x = fallX + 12 + i * 13;
      ctx.lineTo(x, 238 + 118 + (i % 3) * 34);
      ctx.lineTo(x - 7, 238 + 46);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.6;
    for (let i = 0; i < 6; i++) {
      const x = fallX + 16 + i * 14;
      ctx.beginPath(); ctx.moveTo(x, 246); ctx.lineTo(x, 300 + (i % 3) * 26); ctx.stroke();
    }
  }
  // plunge pool + mist + rainbow — diff 0 takes the rainbow
  const pool = ctx.createLinearGradient(0, 440, 0, 520);
  pool.addColorStop(0, '#a8dcf2'); pool.addColorStop(1, '#4a86b8');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 452, PANEL_W, 68);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 22; i++) {
    ctx.globalAlpha = 0.35 + rng() * 0.6;
    ctx.beginPath();
    ctx.ellipse(210 + rng() * 190, 452 + rng() * 26, 12 + rng() * 26, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 7; i++) { // mist puffs
    ctx.fillStyle = `rgba(240,248,255,${0.34 - i * 0.03})`;
    ctx.beginPath();
    ctx.ellipse(300 + (rng() - 0.5) * 130, 430 - i * 13, 56 - i * 4, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!d(0)) {
    const bands = ['rgba(255,90,90,0.55)', 'rgba(255,170,60,0.55)', 'rgba(255,230,110,0.55)', 'rgba(110,220,140,0.5)', 'rgba(90,170,255,0.5)'];
    bands.forEach((color, i) => {
      ctx.strokeStyle = color; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(300, 452, 128 - i * 10, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    });
  }
  // arched footbridge over the pool
  ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(300, 512, 196, Math.PI * 1.16, Math.PI * 1.84); ctx.stroke();
  ctx.strokeStyle = '#54381f'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(300, 512, 196, Math.PI * 1.16, Math.PI * 1.84); ctx.stroke();
  ctx.strokeStyle = '#7d5233'; ctx.lineWidth = 5;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * (1.18 + i * 0.064);
    const bx = 300 + Math.cos(a) * 196, by = 512 + Math.sin(a) * 196;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 30); ctx.stroke();
  }
  ctx.strokeStyle = '#54381f'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(300, 482, 196, Math.PI * 1.17, Math.PI * 1.83); ctx.stroke();
  stringLights(ctx, 128, 392, 472, 392, 30, ['#ffb02e', '#ffd76a', '#ff5d73'], rng, 5.4);
  // bridge lanterns — diff 1 darkens the right one
  lampPost(ctx, 122, 448, 66, true);
  lampPost(ctx, 478, 448, 66, !d(1));
  // flag at the bridge crown — diff 4 recolors it
  flagOnPole(ctx, 300, 306, 44, d(4) ? '#12b5a5' : '#e63946', true);
  // cliff-top cabin (left) — diff 2 darkens its window
  chalet(ctx, rng, 26, 252, 104, 80, '#7d5233', '#4a3a63', [
    [14, 24, 26, 32, !d(2)], [62, 24, 26, 32, true],
  ], { chimney: true, smoke: true, chimneyAt: 0.8, doorAt: 0.42 });
  pineTree(ctx, 156, 262, 128, '#14402f', '#1d5c40', 0.85);
  pineTree(ctx, 452, 266, 118, '#14402f', '#1d5c40', 0.85);
  pineTree(ctx, 540, 300, 150, '#123a2c', '#1a543a', 0.85);
  // deer drinking at the pool edge — diff 3 hides it
  if (!d(3)) {
    const dx = 96, dy = 470;
    ctx.fillStyle = 'rgba(30,50,90,0.35)';
    ctx.beginPath(); ctx.ellipse(dx, dy + 32, 42, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9a6a42';
    ctx.beginPath(); ctx.ellipse(dx, dy, 35, 19, 0.04, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(dx + 24, dy - 6); ctx.lineTo(dx + 48, dy + 14); ctx.lineTo(dx + 58, dy + 8);
    ctx.lineTo(dx + 36, dy - 14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(dx + 56, dy + 12, 12, 8, 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2e4cc';
    ctx.beginPath(); ctx.ellipse(dx - 2, dy + 9, 24, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (const [sx, sy] of [[-16, -8], [2, -12], [14, -4]]) {
      ctx.beginPath(); ctx.arc(dx + sx, dy + sy, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#7d5233'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const lx of [-24, -14, 18, 27]) {
      ctx.beginPath(); ctx.moveTo(dx + lx, dy + 12); ctx.lineTo(dx + lx + (lx > 0 ? 3 : -3), dy + 34); ctx.stroke();
    }
    ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 4;
    for (const s of [0, 8]) {
      ctx.beginPath();
      ctx.moveTo(dx + 46 + s, dy + 2);
      ctx.quadraticCurveTo(dx + 40 + s, dy - 20, dx + 30 + s, dy - 28);
      ctx.moveTo(dx + 42 + s, dy - 12); ctx.lineTo(dx + 34 + s, dy - 18);
      ctx.stroke();
    }
    ctx.fillStyle = '#22304a';
    ctx.beginPath(); ctx.arc(dx + 58, dy + 9, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(dx + 66, dy + 24, 17, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // rocks + snow banks in the pool foreground
  for (const [rx, ry, rw] of [[36, 502, 52], [528, 506, 64], [452, 492, 36]]) {
    ctx.fillStyle = '#5a6478';
    ctx.beginPath(); ctx.ellipse(rx, ry, rw, rw * 0.42, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.ellipse(rx, ry - rw * 0.34, rw * 0.72, rw * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  }
  fallingSnow(ctx, rng, 50);
  vignette(ctx, 0.3);
}

// ------------------------------------------------------------- scene table
// diffs: click targets in panel coordinates (600x520), radius included.
export const SCENES = [
  {
    id: 'village', name: 'Village at Dusk', draw: drawVillageDusk,
    diffs: [
      { x: 508, y: 74, r: 46, label: 'the moon changed its face' },
      { x: 204, y: 119, r: 42, label: 'the church pennant changed color' },
      { x: 393, y: 392, r: 44, label: 'a bakery window went dark' },
      { x: 96, y: 392, r: 42, label: 'the snowman lost his hat' },
      { x: 548, y: 370, r: 46, label: 'the street lamp went out' },
      { x: 440, y: 386, r: 60, label: 'the tall pine was felled' },
      { x: 346, y: 413, r: 58, label: 'the bakery awning changed color' },
    ],
  },
  {
    id: 'lake', name: 'Frozen Lake', draw: drawFrozenLake,
    diffs: [
      { x: 300, y: 86, r: 72, label: 'the aurora turned rose' },
      { x: 534, y: 341, r: 42, label: 'a cabin window went dark' },
      { x: 334, y: 333, r: 40, label: 'the boat pennant changed color' },
      { x: 408, y: 470, r: 48, label: 'an ice lantern vanished' },
      { x: 128, y: 478, r: 60, label: 'the fox trotted away' },
      { x: 392, y: 362, r: 50, label: 'the tall reeds were cut' },
      { x: 418, y: 376, r: 46, label: 'the top row of logs is gone' },
    ],
  },
  {
    id: 'forest', name: 'Pine Forest Camp', draw: drawPineForest,
    diffs: [
      { x: 432, y: 312, r: 46, label: 'the owl flew off' },
      { x: 408, y: 450, r: 58, label: 'the campfire was doused' },
      { x: 96, y: 462, r: 64, label: 'the tent changed color' },
      { x: 516, y: 412, r: 62, label: 'the deer slipped away' },
      { x: 240, y: 492, r: 46, label: 'the mushrooms were picked' },
      { x: 160, y: 396, r: 44, label: 'the path lamp went out' },
      { x: 332, y: 264, r: 56, label: 'the chimney smoke stopped' },
    ],
  },
  {
    id: 'station', name: 'Mountain Station', draw: drawMountainStation,
    diffs: [
      { x: 134, y: 404, r: 40, label: 'the station clock jumped' },
      { x: 560, y: 351, r: 46, label: 'the signal turned green' },
      { x: 404, y: 405, r: 60, label: 'a carriage was repainted' },
      { x: 312, y: 316, r: 56, label: 'the steam vanished' },
      { x: 87, y: 387, r: 42, label: 'the red suitcase is gone' },
      { x: 196, y: 422, r: 44, label: 'the station cat wandered off' },
      { x: 500, y: 394, r: 44, label: 'the platform lamp went out' },
    ],
  },
  {
    id: 'market', name: 'Night Market', draw: drawNightMarket,
    diffs: [
      { x: 324, y: 77, r: 42, label: 'the tower pennant changed color' },
      { x: 107, y: 360, r: 62, label: 'the orange stall awning changed' },
      { x: 92, y: 176, r: 46, label: 'the tree-top star vanished' },
      { x: 208, y: 452, r: 42, label: 'the top crate is gone' },
      { x: 392, y: 472, r: 50, label: 'a shopper changed her coat' },
      { x: 452, y: 326, r: 48, label: 'a paper lantern went dark' },
      { x: 566, y: 396, r: 44, label: 'the snowman swapped his scarf' },
    ],
  },
  {
    id: 'observatory', name: 'Observatory Hill', draw: drawObservatory,
    diffs: [
      { x: 478, y: 92, r: 68, label: 'the planet lost its rings' },
      { x: 100, y: 96, r: 62, label: 'the comet sailed away' },
      { x: 332, y: 292, r: 64, label: 'the dome shutter closed' },
      { x: 370, y: 404, r: 42, label: 'an observatory window went dark' },
      { x: 452, y: 406, r: 44, label: 'a hill lamp went out' },
      { x: 118, y: 440, r: 52, label: 'the astronomer changed her coat' },
      { x: 486, y: 432, r: 54, label: 'the little rocket launched' },
    ],
  },
  {
    id: 'lodge', name: 'Ski Lodge', draw: drawSkiLodge,
    diffs: [
      { x: 298, y: 196, r: 56, label: 'a chairlift rider got off' },
      { x: 424, y: 428, r: 48, label: 'the slalom gate changed color' },
      { x: 144, y: 405, r: 46, label: 'a lodge window went dark' },
      { x: 478, y: 420, r: 56, label: 'the skier changed her jacket' },
      { x: 312, y: 472, r: 48, label: 'a pair of skis is missing' },
      { x: 366, y: 412, r: 62, label: 'the festival banner changed color' },
      { x: 556, y: 396, r: 44, label: 'the slope lamp went out' },
    ],
  },
  {
    id: 'gorge', name: 'Waterfall Gorge', draw: drawWaterfallGorge,
    diffs: [
      { x: 300, y: 356, r: 70, label: 'the rainbow faded' },
      { x: 478, y: 370, r: 44, label: 'the bridge lamp went out' },
      { x: 53, y: 212, r: 44, label: 'a cabin window went dark' },
      { x: 100, y: 466, r: 62, label: 'the deer left the pool' },
      { x: 324, y: 317, r: 42, label: 'the bridge pennant changed color' },
      { x: 520, y: 72, r: 46, label: 'the moon changed its face' },
      { x: 300, y: 292, r: 62, label: 'an ice curtain grew over the fall' },
    ],
  },
];
