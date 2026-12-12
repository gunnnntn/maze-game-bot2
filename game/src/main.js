// Lentera Rimba — game state, movement, quest logic and the main loop.
import { generateMaze, placeQuest, pathBetween, cellKey } from './maze.js';
import { drawScene, boardGeometry, cellCenter, hitButtons, VIEW } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';

export const LEVELS = [
  { name: 'Rumpun Pertama', cols: 15, rows: 11, seed: 'rumpun-pertama' },
  { name: 'Kabut Tengah', cols: 19, rows: 13, seed: 'kabut-tengah' },
  { name: 'Jantung Rimba', cols: 23, rows: 15, seed: 'jantung-rimba' },
];

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const srStatus = document.getElementById('sr-status');
const params = new URLSearchParams(location.search);

const game = {
  screen: 'menu',
  levels: LEVELS,
  levelIndex: 0,
  seedLabel: '',
  maze: null,
  quest: null,
  player: { x: 0, y: 0 },
  playerCell: { x: 0, y: 0 },
  facing: { x: 1, y: 0 },
  moving: false,
  explored: new Set(),
  trail: new Set(),
  hasLantern: false,
  steps: 0,
  elapsed: 0,
  started: false,
  autoPath: [],
  message: '',
  messageUntil: 0,
  lastStars: 0,
  sound: new SoundBank(),
  bumpCooldownUntil: 0,
  gateWarnUntil: 0,
};

function announce(msg) { if (srStatus) srStatus.textContent = msg; }

function say(msg, now, ms) {
  game.message = msg;
  game.messageUntil = now + (ms || 2600);
  announce(msg);
}

function wallSegments() {
  const geo = boardGeometry(game);
  const segs = [];
  for (const c of game.maze.cells) {
    const x = geo.x + c.x * geo.cell, y = geo.y + c.y * geo.cell, s = geo.cell;
    if (c.walls.n) segs.push([x, y, x + s, y]);
    if (c.walls.w) segs.push([x, y, x, y + s]);
    if (c.y === game.maze.rows - 1 && c.walls.s) segs.push([x, y + s, x + s, y + s]);
    if (c.x === game.maze.cols - 1 && c.walls.e) segs.push([x + s, y, x + s, y + s]);
  }
  return segs;
}

function revealAround(cell) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const c = game.maze.at(cell.x + dx, cell.y + dy);
      if (c) game.explored.add(cellKey(c.x, c.y));
    }
  }
}

export function startLevel(index, seedOverride) {
  game.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
  const lv = LEVELS[game.levelIndex];
  const seed = seedOverride || params.get('seed') || lv.seed;
  game.seedLabel = String(seed);
  game.maze = generateMaze(lv.cols, lv.rows, seed + ':' + lv.cols + 'x' + lv.rows);
  game.quest = placeQuest(game.maze);
  const geo = boardGeometry(game);
  const startPx = cellCenter(geo, game.quest.start.x, game.quest.start.y);
  game.player = { x: startPx.x, y: startPx.y };
  game.playerCell = { x: game.quest.start.x, y: game.quest.start.y };
  game.facing = { x: 1, y: 0 };
  game.explored = new Set();
  game.trail = new Set([cellKey(game.playerCell.x, game.playerCell.y)]);
  revealAround(game.playerCell);
  game.hasLantern = false;
  game.steps = 0;
  game.elapsed = 0;
  game.started = false;
  game.autoPath = [];
  game.message = '';
  game.segments = wallSegments();
  game.screen = 'playing';
  announce(lv.name + ' dimulai. Cari lentera pusaka.');
}

function currentCell() {
  const geo = boardGeometry(game);
  const cx = Math.floor((game.player.x - geo.x) / geo.cell);
  const cy = Math.floor((game.player.y - geo.y) / geo.cell);
  return {
    x: Math.max(0, Math.min(game.maze.cols - 1, cx)),
    y: Math.max(0, Math.min(game.maze.rows - 1, cy)),
  };
}

function collides(x, y) {
  const geo = boardGeometry(game);
  const r = geo.cell * 0.27;
  const halfWall = Math.max(2.5, geo.cell * 0.085);
  for (const [x1, y1, x2, y2] of game.segments) {
    // Cheap reject before the exact distance.
    if (x < Math.min(x1, x2) - r - halfWall || x > Math.max(x1, x2) + r + halfWall) continue;
    if (y < Math.min(y1, y2) - r - halfWall || y > Math.max(y1, y2) + r + halfWall) continue;
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((x - x1) * dx + (y - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = x1 + t * dx, py = y1 + t * dy;
    if (Math.hypot(x - px, y - py) < r + halfWall) return true;
  }
  return false;
}

function tryMove(dx, dy, now) {
  const p = game.player;
  let moved = false;
  if (dx && !collides(p.x + dx, p.y)) { p.x += dx; moved = true; }
  if (dy && !collides(p.x, p.y + dy)) { p.y += dy; moved = true; }
  if (!moved && (dx || dy) && now > game.bumpCooldownUntil) {
    game.bumpCooldownUntil = now + 420;
    game.sound.bump();
  }
  return moved;
}

function onEnterCell(cell, now) {
  game.steps += 1;
  game.trail.add(cellKey(cell.x, cell.y));
  revealAround(cell);
  if (game.steps % 2 === 0) game.sound.step();
  checkQuest(cell, now);
}

function checkQuest(cell, now) {
  const geo = boardGeometry(game);
  if (!game.hasLantern && cell.x === game.quest.lantern.x && cell.y === game.quest.lantern.y) {
    game.hasLantern = true;
    game.sound.lantern();
    setTimeout(() => game.sound.gateOpen(), 260);
    say('🏮 Lentera pusaka ketemu! Gerbang kunang-kunang terbuka — lari ke ★!', now, 3400);
  }
  if (cell.x === game.quest.gate.x && cell.y === game.quest.gate.y) {
    if (game.hasLantern) {
      finishLevel(now);
    } else if (now > game.gateWarnUntil) {
      game.gateWarnUntil = now + 3000;
      game.sound.gateLocked();
      say('🔒 Gerbang terkunci. Bawa lentera pusaka dulu!', now, 3000);
    }
  }
  void geo;
}

function finishLevel(now) {
  const ratio = game.steps / Math.max(1, game.quest.parSteps);
  game.lastStars = ratio <= 1.25 ? 3 : ratio <= 1.9 ? 2 : 1;
  game.screen = 'win';
  game.autoPath = [];
  game.sound.win();
  say('Kamu keluar dari rimba!', now, 2000);
}

function walkToCell(target) {
  const from = game.maze.at(game.playerCell.x, game.playerCell.y);
  const to = game.maze.at(target.x, target.y);
  if (!from || !to) return;
  const path = pathBetween(game.maze, from, to);
  if (path && path.length > 1) {
    game.autoPath = path.slice(1);
    game.started = true;
  }
}

function update(dt, now) {
  if (game.screen !== 'playing') { game.moving = false; return; }
  if (game.started) game.elapsed += dt;
  const geo = boardGeometry(game);
  const speed = geo.cell * 3.9; // cells per second, scaled to pixels
  const dir = input.direction();
  let vx = 0, vy = 0;
  if (dir.x || dir.y) {
    game.autoPath = [];
    game.started = true;
    vx = dir.x * speed; vy = dir.y * speed;
    game.facing = { x: dir.x, y: dir.y };
  } else if (game.autoPath.length) {
    const targetCell = game.autoPath[0];
    const tp = cellCenter(geo, targetCell.x, targetCell.y);
    const dx = tp.x - game.player.x, dy = tp.y - game.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 3) {
      game.autoPath.shift();
    } else {
      vx = dx / dist * speed; vy = dy / dist * speed;
      game.facing = { x: dx / dist, y: dy / dist };
    }
  }
  game.moving = !!(vx || vy);
  if (game.moving) {
    // Sub-step so fast movement never tunnels through bamboo.
    const steps = Math.max(1, Math.ceil(Math.hypot(vx, vy) * dt / (geo.cell * 0.2)));
    for (let i = 0; i < steps; i++) {
      tryMove(vx * dt / steps, vy * dt / steps, now);
    }
    const cell = currentCell();
    if (cell.x !== game.playerCell.x || cell.y !== game.playerCell.y) {
      game.playerCell = cell;
      onEnterCell(cell, now);
    }
  }
}

function doAction(action) {
  const now = performance.now();
  if (action === 'mute') { game.sound.toggleMute(); return; }
  if (action === 'pause') {
    if (game.screen === 'playing') game.screen = 'paused';
    else if (game.screen === 'paused' || game.screen === 'help') game.screen = game.helpReturn || 'playing';
    return;
  }
  if (action === 'help') {
    if (game.screen === 'menu' || game.screen === 'playing') {
      game.helpReturn = game.screen;
      game.screen = 'help';
    }
    return;
  }
  if (action === 'restart' && (game.screen === 'playing' || game.screen === 'paused')) {
    startLevel(game.levelIndex, game.seedLabel);
    say('↻ Rimba diulang dari awal.', now);
    return;
  }
  if (action === 'confirm') {
    if (game.screen === 'menu') startLevel(game.levelIndex);
    else if (game.screen === 'win') startLevel(game.levelIndex >= 2 ? 0 : game.levelIndex + 1);
    else if (game.screen === 'paused' || game.screen === 'help') game.screen = game.helpReturn || 'playing';
    return;
  }
  if (action.startsWith('level')) {
    const idx = Number(action.slice(5)) - 1;
    if (game.screen === 'menu') { game.levelIndex = idx; startLevel(idx); game.screen = 'menu'; }
  }
}

function onTap(x, y) {
  const now = performance.now();
  for (const btn of hitButtons(game)) {
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
      game.sound.click();
      if (btn.id === 'start') startLevel(game.levelIndex);
      else if (btn.id.startsWith('level')) {
        game.levelIndex = Number(btn.id.slice(5)) - 1;
        const keep = game.levelIndex;
        startLevel(keep);
        game.screen = 'menu';
      } else if (btn.id === 'next') startLevel(game.levelIndex >= 2 ? 0 : game.levelIndex + 1);
      else if (btn.id === 'menu') { startLevel(game.levelIndex); game.screen = 'menu'; }
      else if (btn.id === 'resume') game.screen = game.helpReturn || 'playing';
      else if (btn.id === 'help') doAction('help');
      else if (btn.id === 'pause') doAction('pause');
      else if (btn.id === 'restart') doAction('restart');
      else if (btn.id === 'mute') doAction('mute');
      return;
    }
  }
  if (game.screen !== 'playing') return;
  const geo = boardGeometry(game);
  const cx = Math.floor((x - geo.x) / geo.cell);
  const cy = Math.floor((y - geo.y) / geo.cell);
  if (cx >= 0 && cy >= 0 && cx < game.maze.cols && cy < game.maze.rows) {
    walkToCell({ x: cx, y: cy });
    say('👣 Berjalan ke petak yang ditunjuk…', now, 1400);
  }
}

const input = new Input(canvas, {
  onFirstGesture: () => game.sound.ensure(),
  onAction: doAction,
  onTap,
});

// Stage a believable mid-run state for screenshots and demos:
// ?stage=menu|play|lantern|gate|win&level=1..3&seed=anything
function stageFromParams() {
  const level = Math.max(0, Math.min(2, Number(params.get('level') || 1) - 1));
  startLevel(level);
  game.segments = wallSegments();
  const stage = params.get('stage') || 'menu';
  if (stage === 'menu') { game.screen = 'menu'; return; }
  const geo = boardGeometry(game);
  const toLantern = pathBetween(game.maze, game.quest.start, game.quest.lantern);
  const toGate = pathBetween(game.maze, game.quest.lantern, game.quest.gate);
  const walk = (cells) => {
    for (const c of cells) {
      game.trail.add(cellKey(c.x, c.y));
      revealAround(c);
    }
  };
  if (stage === 'play') {
    const part = toLantern.slice(0, Math.max(3, Math.floor(toLantern.length * 0.55)));
    walk(part);
    const at = part[part.length - 1];
    const p = cellCenter(geo, at.x, at.y);
    game.player = { x: p.x, y: p.y };
    game.playerCell = { x: at.x, y: at.y };
    game.steps = part.length + 4;
    game.elapsed = 47;
    game.started = true;
    say('🏮 Ikuti cahaya — lentera pusaka menunggu di balik kabut!', performance.now(), 60000);
  } else if (stage === 'lantern' || stage === 'gate' || stage === 'win') {
    walk(toLantern);
    game.hasLantern = true;
    game.steps = toLantern.length + 6;
    game.elapsed = 83;
    game.started = true;
    if (stage === 'lantern') {
      const p = cellCenter(geo, game.quest.lantern.x, game.quest.lantern.y);
      game.player = { x: p.x, y: p.y };
      game.playerCell = { x: game.quest.lantern.x, y: game.quest.lantern.y };
      say('🏮 Lentera pusaka ketemu! Gerbang kunang-kunang terbuka — lari ke ★!', performance.now(), 60000);
    } else {
      const part = stage === 'win' ? toGate : toGate.slice(0, Math.max(3, Math.floor(toGate.length * 0.7)));
      walk(part);
      const at = part[part.length - 1];
      const p = cellCenter(geo, at.x, at.y);
      game.player = { x: p.x, y: p.y };
      game.playerCell = { x: at.x, y: at.y };
      game.steps += part.length;
      game.elapsed = stage === 'win' ? 129 : 112;
      if (stage === 'win') {
        game.lastStars = game.steps <= game.quest.parSteps * 1.25 ? 3 : 2;
        game.screen = 'win';
      } else {
        say('✨ Gerbang terbuka! Sedikit lagi keluar dari rimba!', performance.now(), 60000);
      }
    }
  }
  game.segments = wallSegments();
}

stageFromParams();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.segments) game.segments = wallSegments();
  update(dt, now);
  drawScene(ctx, game, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
canvas.focus();

// Small public handle for playtests and curious players in the console.
window.LenteraRimba = {
  game, startLevel, walkToCell, LEVELS,
  version: '1.0.0',
  view: VIEW,
};
