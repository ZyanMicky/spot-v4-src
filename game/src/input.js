// input.js — mouse and keyboard for Lantern Hollow.
// Clicks land on either twin panel, the scene chips, the buttons, or
// the win / gallery overlays; keys mirror the buttons (H, Z, R, 1–8).

import { PANELS, sceneChipRects, buttonRects, winButtonRects, galleryRects, VIEW_W, VIEW_H } from './render.js';

// Convert a browser event into the game's fixed 1280x800 coordinates,
// whatever size the canvas happens to be displayed at.
export function eventPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}

// Which panel (0 left, 1 right) a point is on, in panel coordinates.
export function panelHit(point) {
  for (let side = 0; side < PANELS.length; side++) {
    const panel = PANELS[side];
    if (inside(point, panel)) {
      return { side, x: point.x - panel.x, y: point.y - panel.y };
    }
  }
  return null;
}

export function attachInput(canvas, game) {
  canvas.addEventListener('pointermove', (event) => {
    game.mouse = eventPoint(canvas, event);
  });
  canvas.addEventListener('pointerleave', () => {
    game.mouse = { x: -999, y: -999 };
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = eventPoint(canvas, event);
    game.mouse = point;
    game.handleClick(point);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'h') game.useHint();
    else if (key === 'z') game.toggleZoom();
    else if (key === 'r') game.restartScene();
    else if (key === 'g') game.toggleGallery();
    else if (key === 'm') game.toggleSound();
    else if (key >= '1' && key <= '8') game.startScene(Number(key) - 1);
    else if (key === 'n' && game.mode === 'won') game.nextScene();
    else if (key === 'escape' && game.mode === 'gallery') game.toggleGallery();
  });
}

// Route one click: overlays first, then panels, chips and buttons.
export function routeClick(game, point) {
  if (game.mode === 'won' || game.mode === 'timeup') {
    for (const button of winButtonRects()) {
      if (inside(point, button)) return button.id;
    }
    return null;
  }
  if (game.mode === 'gallery') {
    for (const rect of galleryRects()) {
      if (inside(point, rect)) return `scene:${rect.index}`;
    }
    for (const button of buttonRects(game)) {
      if (inside(point, button)) return button.id;
    }
    return null;
  }
  const hit = panelHit(point);
  if (hit) return { panel: hit };
  for (const chip of sceneChipRects()) {
    if (inside(point, chip)) return `scene:${chip.index}`;
  }
  for (const button of buttonRects(game)) {
    if (inside(point, button)) return button.id;
  }
  return null;
}
