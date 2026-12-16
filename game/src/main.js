// main.js — Lantern Hollow game state and rules.
// Eight alpine scenes, seven differences each: click either twin
// picture to mark a find, build a streak for bonus points, spend
// hints when stuck, and beat the clock for three stars.

import { SCENES } from './scenes.js';
import { paintScenePanels, drawFrame, PANELS } from './render.js';
import { attachInput, routeClick } from './input.js';
import {
  setSoundEnabled, playFind, playWrong, playHint, playClick, playWin, playTimeUp,
} from './audio.js';

export const DIFFICULTIES = [
  { id: 'cozy', label: 'COZY 6:00', seconds: 360, hintCost: 25 },
  { id: 'classic', label: 'CLASSIC 4:00', seconds: 240, hintCost: 50 },
  { id: 'expert', label: 'EXPERT 2:30', seconds: 150, hintCost: 100 },
];

const WRONG_PENALTY_SECONDS = 10;
const FIND_POINTS = 100;
const STREAK_BONUS = 25;

class LanternHollow {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.difficultyIndex = 1;
    this.completed = new Map(); // scene id -> best stars
    this.soundOn = true;
    this.zoomOn = false;
    this.mouse = { x: -999, y: -999 };
    this.mode = 'play';
    this.thumbs = SCENES.map((scene) => paintScenePanels(scene)[0]);
    this.startScene(0);
    attachInput(canvas, this);
  }

  get difficulty() {
    return DIFFICULTIES[this.difficultyIndex];
  }

  get scene() {
    return SCENES[this.sceneIndex];
  }

  totalStars() {
    let total = 0;
    for (const stars of this.completed.values()) total += stars;
    return total;
  }

  startScene(index) {
    this.sceneIndex = ((index % SCENES.length) + SCENES.length) % SCENES.length;
    this.panels = paintScenePanels(this.scene);
    this.found = new Set();
    this.foundAt = {};
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.mistakes = 0;
    this.hintsUsed = 0;
    this.timeLeft = this.difficulty.seconds;
    this.mode = 'play';
    this.hintIndex = -1;
    this.hintUntil = 0;
    this.shakeSide = -1;
    this.shakeUntil = 0;
    this.wrongMarks = [];
    this.floaters = [];
    this.particles = [];
    this.starsEarned = 0;
    this.lowTimeWarned = false;
    this.message = `${this.scene.name}: seven things changed between the pictures. Good hunting!`;
    this.messageKind = 'info';
  }

  restartScene() {
    playClick();
    this.startScene(this.sceneIndex);
  }

  nextScene() {
    playClick();
    this.startScene(this.sceneIndex + 1);
  }

  toggleZoom() {
    this.zoomOn = !this.zoomOn;
    playClick();
    this.message = this.zoomOn
      ? 'Zoom lens on — glide over a picture to inspect it up close.'
      : 'Zoom lens off.';
    this.messageKind = 'info';
  }

  toggleSound() {
    this.soundOn = !this.soundOn;
    setSoundEnabled(this.soundOn);
    if (this.soundOn) playClick();
    this.message = this.soundOn ? 'Sound on.' : 'Sound off.';
    this.messageKind = 'info';
  }

  toggleGallery() {
    playClick();
    this.mode = this.mode === 'gallery' ? 'play' : 'gallery';
  }

  cycleDifficulty() {
    this.difficultyIndex = (this.difficultyIndex + 1) % DIFFICULTIES.length;
    playClick();
    this.startScene(this.sceneIndex);
    this.message = `Difficulty: ${this.difficulty.label}. The clock is ticking!`;
  }

  useHint() {
    if (this.mode !== 'play') return;
    const remaining = this.scene.diffs
      .map((_, i) => i)
      .filter((i) => !this.found.has(i));
    if (remaining.length === 0) return;
    this.hintIndex = remaining[Math.floor(Math.random() * remaining.length)];
    this.hintUntil = performance.now() + 2800;
    this.hintsUsed += 1;
    this.score = Math.max(0, this.score - this.difficulty.hintCost);
    playHint();
    this.message = `Hint: watch the golden ring (−${this.difficulty.hintCost} pts).`;
    this.messageKind = 'info';
  }

  // One click on a panel, in panel coordinates. Nearest difference
  // inside its radius wins, so overlapping targets stay fair.
  clickPanel(side, x, y) {
    if (this.mode !== 'play') return 'ignored';
    const now = performance.now();
    let best = -1, bestDist = Infinity;
    this.scene.diffs.forEach((diff, i) => {
      if (this.found.has(i)) return;
      const dist = Math.hypot(x - diff.x, y - diff.y);
      if (dist <= diff.r && dist < bestDist) { best = i; bestDist = dist; }
    });
    if (best >= 0) return this.markFound(best, side, now);
    // Clicking a difference already ringed is never punished.
    for (const index of this.found) {
      const diff = this.scene.diffs[index];
      if (Math.hypot(x - diff.x, y - diff.y) <= diff.r) {
        this.message = `Already found: ${diff.label}. ${this.scene.diffs.length - this.found.size} to go.`;
        this.messageKind = 'info';
        playClick();
        return 'already';
      }
    }
    return this.markWrong(side, x, y, now);
  }

  markFound(index, side, now) {
    const diff = this.scene.diffs[index];
    this.found.add(index);
    this.foundAt[index] = now;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const points = FIND_POINTS + (this.streak - 1) * STREAK_BONUS;
    this.score += points;
    if (this.hintIndex === index) this.hintIndex = -1;
    playFind(this.streak);
    const panel = PANELS[side];
    this.floaters.push({
      x: panel.x + diff.x, y: panel.y + diff.y - diff.r * 0.7,
      text: `+${points}`, color: '#7dffb0', until: now + 1100,
    });
    const colors = ['#ffd76a', '#7dffb0', '#ffffff', '#ff8fab'];
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2 + s * 0.4;
        this.particles.push({
          side: s, x: diff.x, y: diff.y,
          vx: Math.cos(angle) * (46 + (i % 5) * 14),
          vy: Math.sin(angle) * (46 + (i % 5) * 14) - 26,
          color: colors[i % colors.length],
          life: 780, until: now + 780,
        });
      }
    }
    const left = this.scene.diffs.length - this.found.size;
    this.message = left === 0
      ? `Found: ${diff.label}. That was the last one!`
      : `Found: ${diff.label}. ${left} to go.`;
    this.messageKind = 'good';
    if (left === 0) this.winScene(now);
    return 'found';
  }

  markWrong(side, x, y, now) {
    this.mistakes += 1;
    this.streak = 0;
    this.timeLeft = Math.max(0, this.timeLeft - WRONG_PENALTY_SECONDS);
    this.shakeSide = side;
    this.shakeUntil = now + 380;
    this.wrongMarks.push({ side, x, y, until: now + 650 });
    const panel = PANELS[side];
    this.floaters.push({
      x: panel.x + x, y: panel.y + y - 26,
      text: `−${WRONG_PENALTY_SECONDS}s`, color: '#ff8a8a', until: now + 1100,
    });
    playWrong();
    this.message = `Not there — that spot is identical. −${WRONG_PENALTY_SECONDS} seconds!`;
    this.messageKind = 'bad';
    if (this.timeLeft <= 0) this.timeUp();
    return 'wrong';
  }

  winScene(now) {
    const timeBonus = Math.round(this.timeLeft) * 2;
    this.score += timeBonus;
    this.starsEarned = this.mistakes === 0 && this.hintsUsed === 0 ? 3
      : this.mistakes <= 2 && this.hintsUsed <= 1 ? 2 : 1;
    const previous = this.completed.get(this.scene.id) || 0;
    this.completed.set(this.scene.id, Math.max(previous, this.starsEarned));
    this.mode = 'won';
    this.floaters.push({
      x: 640, y: 330, text: `TIME BONUS +${timeBonus}`, color: '#ffd76a', until: now + 1400,
    });
    playWin();
  }

  timeUp() {
    this.mode = 'timeup';
    this.message = 'The lanterns dimmed before you found them all.';
    this.messageKind = 'bad';
    playTimeUp();
  }

  handleClick(point) {
    const action = routeClick(this, point);
    if (!action) return;
    if (typeof action === 'object') {
      this.clickPanel(action.panel.side, action.panel.x, action.panel.y);
      return;
    }
    if (action.startsWith('scene:')) {
      playClick();
      this.startScene(Number(action.slice(6)));
      return;
    }
    if (action === 'hint') this.useHint();
    else if (action === 'zoom') this.toggleZoom();
    else if (action === 'sound') this.toggleSound();
    else if (action === 'restart' || action === 'replay') this.restartScene();
    else if (action === 'difficulty') this.cycleDifficulty();
    else if (action === 'gallery') this.toggleGallery();
    else if (action === 'next') this.nextScene();
  }

  tick(now, dtSeconds) {
    if (this.mode === 'play' && !this.frozen) {
      this.timeLeft -= dtSeconds;
      if (this.timeLeft <= 30 && !this.lowTimeWarned && this.timeLeft > 0) {
        this.lowTimeWarned = true;
        this.message = 'Thirty seconds left — the lanterns are dimming!';
        this.messageKind = 'bad';
        playHint();
      }
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.timeUp();
      }
    }
    this.wrongMarks = this.wrongMarks.filter((m) => now <= m.until);
    this.floaters = this.floaters.filter((f) => now <= f.until);
    this.particles = this.particles.filter((p) => now <= p.until);
    drawFrame(this.ctx, this, this.panels, this.thumbs, now);
  }
}

// Screenshot staging: ?shot=cover|market|zoom|won poses the game in a
// mid-hunt state (markers down, counter showing, lens/hint up) with
// the clock frozen, so the maker's screenshots show real gameplay.
function stageScreenshot(game, shot) {
  game.frozen = true;
  const now = performance.now();
  const pose = (sceneIndex, foundIndexes, score, timeLeft, streak, message) => {
    game.startScene(sceneIndex);
    game.frozen = true;
    for (const i of foundIndexes) {
      game.found.add(i);
      game.foundAt[i] = now - 900;
    }
    game.score = score;
    game.timeLeft = timeLeft;
    game.streak = streak;
    game.bestStreak = streak;
    game.message = message;
    game.messageKind = 'good';
  };
  if (shot.startsWith('scene')) {
    const index = Math.min(7, Math.max(0, Number(shot.slice(5)) - 1 || 0));
    pose(index, [0, 2], 225, 172, 2, 'Two found — five still hiding in the lamplight.');
  } else if (shot === 'gallery') {
    pose(0, [], 0, 240, 0, 'Pick a scene.');
    game.completed.set('village', 3);
    game.completed.set('lake', 2);
    game.completed.set('station', 3);
    game.mode = 'gallery';
  } else if (shot === 'cover') {
    pose(0, [0, 3, 4, 6], 475, 187, 4, 'Found: the bakery awning changed color. 3 to go.');
  } else if (shot === 'market') {
    pose(4, [2, 5], 225, 154, 2, 'Found: a paper lantern went dark. 5 to go.');
    game.completed.set('village', 3);
    game.completed.set('lake', 2);
  } else if (shot === 'zoom') {
    pose(5, [0, 1, 6], 350, 201, 3, 'Hint: watch the golden ring (−50 pts).');
    game.zoomOn = true;
    game.hintIndex = 2;
    game.hintUntil = now + 60000;
    game.hintsUsed = 1;
    game.mouse = { x: 656 + 332, y: 104 + 292 };
  } else if (shot === 'won') {
    pose(6, [0, 1, 2, 3, 4, 5, 6], 1125, 96, 7, 'Found: the slope lamp went out. That was the last one!');
    game.completed.set('village', 3);
    game.completed.set('lake', 3);
    game.completed.set('forest', 2);
    game.completed.set('station', 3);
    game.completed.set('market', 2);
    game.completed.set('observatory', 3);
    game.completed.set('lodge', 3);
    game.starsEarned = 3;
    game.mode = 'won';
  }
}

// Headless self-test (?selftest): plays every scene through the real
// click path — all seven differences, a wrong click, a repeat click,
// a hint — and writes a one-line verdict into the page title.
function runSelfTest(game) {
  const failures = [];
  game.frozen = true;
  for (let s = 0; s < SCENES.length; s++) {
    game.startScene(s);
    game.frozen = true;
    const before = game.timeLeft;
    if (game.clickPanel(0, 560, 505) !== 'wrong') failures.push(`${game.scene.id}:wrong`);
    if (game.timeLeft !== before - WRONG_PENALTY_SECONDS) failures.push(`${game.scene.id}:penalty`);
    game.scene.diffs.forEach((diff, i) => {
      if (game.clickPanel(i % 2, diff.x, diff.y) !== 'found') failures.push(`${game.scene.id}:diff${i}`);
    });
    if (game.found.size !== 7 || game.mode !== 'won') failures.push(`${game.scene.id}:win`);
    if (game.clickPanel(0, game.scene.diffs[0].x, game.scene.diffs[0].y) !== 'ignored') {
      failures.push(`${game.scene.id}:after-win`);
    }
  }
  game.startScene(0);
  game.frozen = true;
  game.clickPanel(1, game.scene.diffs[0].x, game.scene.diffs[0].y);
  if (game.clickPanel(1, game.scene.diffs[0].x, game.scene.diffs[0].y) !== 'already') failures.push('already');
  if (game.mistakes !== 0) failures.push('already-penalty');
  game.useHint();
  if (game.hintsUsed !== 1 || game.hintIndex < 0) failures.push('hint');
  game.toggleZoom();
  if (!game.zoomOn) failures.push('zoom');
  game.startScene(0);
  const verdict = failures.length === 0
    ? 'SELFTEST PASS 8 scenes x 7 diffs, wrong/already/hint/zoom ok'
    : `SELFTEST FAIL ${failures.join(',')}`;
  document.title = verdict;
  document.body.dataset.selftest = verdict;
  return verdict;
}

const canvas = document.getElementById('game');
const game = new LanternHollow(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) stageScreenshot(game, shot);
if (params.has('selftest')) runSelfTest(game);

// Playtest hooks: drive the real click path from a headless browser.
window.__spot = {
  game,
  scenes: SCENES.map((s) => ({ id: s.id, name: s.name, diffs: s.diffs })),
  clickDiff(index, side = 1) {
    const diff = game.scene.diffs[index];
    return game.clickPanel(side, diff.x, diff.y);
  },
  clickWrong() {
    return game.clickPanel(0, 560, 505);
  },
  startScene(index) { game.startScene(index); },
  state() {
    return {
      scene: game.scene.id, mode: game.mode, found: game.found.size,
      score: game.score, streak: game.streak, mistakes: game.mistakes,
      timeLeft: Math.round(game.timeLeft), stars: game.starsEarned,
    };
  },
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  game.tick(now, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
