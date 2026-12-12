// All drawing for Lentera Rimba: bamboo walls, night fog, fireflies,
// the explored-map panel, HUD and overlay screens. Pure canvas, no assets.
export const VIEW = { w: 1280, h: 720 };
export const BOARD = { x: 24, y: 92, w: 812, h: 604 };
export const PANEL = { x: 856, y: 92, w: 400, h: 604 };

const INK = '#f7ead2';
const GOLD = '#ffd682';
const LEAF = '#7fd08c';

export function boardGeometry(game) {
  const cell = Math.floor(Math.min(BOARD.w / game.maze.cols, BOARD.h / game.maze.rows));
  const w = cell * game.maze.cols;
  const h = cell * game.maze.rows;
  return {
    cell, w, h,
    x: BOARD.x + (BOARD.w - w) / 2,
    y: BOARD.y + (BOARD.h - h) / 2,
  };
}

export function cellCenter(geo, cx, cy) {
  return { x: geo.x + (cx + 0.5) * geo.cell, y: geo.y + (cy + 0.5) * geo.cell };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color || INK;
  ctx.font = (weight || 700) + ' ' + size + 'px "Trebuchet MS","Segoe UI",sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

// Buttons the pointer can hit, per screen. main.js uses the same list.
export function hitButtons(game) {
  const b = [];
  if (game.screen === 'menu') {
    b.push({ id: 'start', x: 440, y: 548, w: 400, h: 64, label: '▶  MULAI BERJALAN' });
    game.levels.forEach((lv, i) => {
      b.push({ id: 'level' + (i + 1), x: 290 + i * 240, y: 428, w: 220, h: 92, label: lv.name });
    });
    b.push({ id: 'help', x: 1086, y: 18, w: 170, h: 44, label: 'Cara Main' });
  } else if (game.screen === 'win') {
    b.push({ id: 'next', x: 440, y: 520, w: 400, h: 62, label: game.levelIndex >= 2 ? '▶  MAIN LAGI' : '▶  RIMBA BERIKUTNYA' });
    b.push({ id: 'menu', x: 520, y: 598, w: 240, h: 46, label: 'Menu Utama' });
  } else if (game.screen === 'paused' || game.screen === 'help') {
    b.push({ id: 'resume', x: 470, y: 500, w: 340, h: 58, label: '▶  LANJUT' });
    b.push({ id: 'menu', x: 520, y: 574, w: 240, h: 46, label: 'Menu Utama' });
  } else {
    b.push({ id: 'pause', x: PANEL.x + 18, y: 622, w: 112, h: 52, label: '⏸ Jeda' });
    b.push({ id: 'restart', x: PANEL.x + 144, y: 622, w: 112, h: 52, label: '↻ Ulang' });
    b.push({ id: 'mute', x: PANEL.x + 270, y: 622, w: 112, h: 52, label: game.sound.muted ? '🔇 Senyap' : '🔊 Suara' });
  }
  return b;
}

function drawButton(ctx, btn, primary, selected) {
  ctx.save();
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 14);
  ctx.fillStyle = primary ? '#e8a33d' : 'rgba(16,54,40,0.92)';
  ctx.fill();
  ctx.lineWidth = selected ? 4 : 2;
  ctx.strokeStyle = selected ? GOLD : 'rgba(255,214,130,0.55)';
  ctx.stroke();
  text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1,
    btn.h > 56 ? 25 : 19, primary ? '#2a1a05' : INK, 'center', 800);
  ctx.restore();
}

function drawBackdrop(ctx, now) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#0a2e22');
  g.addColorStop(0.55, '#06231a');
  g.addColorStop(1, '#03150e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Moon
  const moon = ctx.createRadialGradient(1178, 58, 4, 1178, 58, 90);
  moon.addColorStop(0, 'rgba(255,240,200,0.9)');
  moon.addColorStop(0.25, 'rgba(255,230,170,0.35)');
  moon.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(1060, 0, 220, 180);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(1178, 58, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(10,46,34,0.85)';
  ctx.beginPath(); ctx.arc(1166, 50, 20, 0, Math.PI * 2); ctx.fill();
  // Distant bamboo silhouettes
  ctx.fillStyle = 'rgba(4,26,18,0.8)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 53 + 17) % VIEW.w;
    const sway = Math.sin(now / 2400 + i * 1.7) * 3;
    ctx.fillRect(x + sway * 0.2, 0, 7, 96 + (i % 5) * 14);
  }
}

function drawHeader(ctx, game) {
  text(ctx, '🏮 LENTERA RIMBA', 28, 40, 34, GOLD, 'left', 900);
  text(ctx, 'Labirin Bambu — cari lentera, buka gerbang kunang-kunang, keluar sebelum kabut menutup.',
    28, 70, 16.5, 'rgba(247,234,210,0.85)', 'left', 600);
  if (game.screen === 'playing' || game.screen === 'paused') {
    text(ctx, game.levels[game.levelIndex].name, 1130, 36, 21, LEAF, 'right', 800);
    text(ctx, 'Benih rimba: ' + game.seedLabel, 1130, 64, 14, 'rgba(247,234,210,0.65)', 'right', 600);
  }
}

function drawFloor(ctx, game, geo) {
  for (const c of game.maze.cells) {
    const x = geo.x + c.x * geo.cell, y = geo.y + c.y * geo.cell;
    const explored = game.explored.has(c.x + ',' + c.y);
    const checker = (c.x + c.y) % 2 === 0;
    ctx.fillStyle = explored
      ? (checker ? '#1d5c3d' : '#1a5438')
      : (checker ? '#0e3826' : '#0c3322');
    ctx.fillRect(x, y, geo.cell, geo.cell);
    if (explored) {
      // Glowing footprint trail where the explorer has walked.
      if (game.trail.has(c.x + ',' + c.y)) {
        ctx.fillStyle = 'rgba(255,214,130,0.16)';
        ctx.beginPath();
        ctx.arc(x + geo.cell / 2, y + geo.cell / 2, geo.cell * 0.20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(190,255,200,0.10)';
      ctx.fillRect(x + 2, y + 2, geo.cell - 4, 3);
    }
  }
}

function bambooSegment(ctx, x1, y1, x2, y2, cell) {
  const thick = Math.max(5, cell * 0.17);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#2c6e3e';
  ctx.lineWidth = thick + 3;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = '#57a75a';
  ctx.lineWidth = thick;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = 'rgba(214,255,190,0.55)';
  ctx.lineWidth = Math.max(1.6, thick * 0.28);
  const off = thick * 0.22;
  const horiz = y1 === y2;
  ctx.beginPath();
  ctx.moveTo(x1 + (horiz ? 0 : -off), y1 + (horiz ? -off : 0));
  ctx.lineTo(x2 + (horiz ? 0 : -off), y2 + (horiz ? -off : 0));
  ctx.stroke();
  // Bamboo nodes
  ctx.strokeStyle = 'rgba(24,74,38,0.9)';
  ctx.lineWidth = 2;
  for (const t of [0.02, 0.5, 0.98]) {
    const nx = x1 + (x2 - x1) * t, ny = y1 + (y2 - y1) * t;
    ctx.beginPath();
    if (horiz) { ctx.moveTo(nx, ny - thick / 2); ctx.lineTo(nx, ny + thick / 2); }
    else { ctx.moveTo(nx - thick / 2, ny); ctx.lineTo(nx + thick / 2, ny); }
    ctx.stroke();
  }
}

function drawWalls(ctx, game, geo) {
  for (const c of game.maze.cells) {
    const x = geo.x + c.x * geo.cell, y = geo.y + c.y * geo.cell;
    const s = geo.cell;
    if (c.walls.n) bambooSegment(ctx, x, y, x + s, y, s);
    if (c.walls.w) bambooSegment(ctx, x, y, x, y + s, s);
    if (c.y === game.maze.rows - 1 && c.walls.s) bambooSegment(ctx, x, y + s, x + s, y + s, s);
    if (c.x === game.maze.cols - 1 && c.walls.e) bambooSegment(ctx, x + s, y, x + s, y + s, s);
  }
}

function drawLanternIcon(ctx, x, y, scale, now) {
  const flicker = 1 + Math.sin(now / 130) * 0.06;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 46 * scale);
  glow.addColorStop(0, 'rgba(255,205,92,0.75)');
  glow.addColorStop(1, 'rgba(255,205,92,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 46 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * flicker, scale);
  ctx.fillStyle = '#8a4b16';
  ctx.fillRect(-11, -17, 22, 5);
  ctx.fillRect(-11, 12, 22, 5);
  const body = ctx.createLinearGradient(0, -14, 0, 14);
  body.addColorStop(0, '#ffe9a8'); body.addColorStop(0.5, '#ffb84d'); body.addColorStop(1, '#ff8a2a');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(138,75,22,0.8)'; ctx.lineWidth = 1.6;
  for (const dx of [-8, -4, 0, 4, 8]) {
    ctx.beginPath(); ctx.moveTo(dx, -13); ctx.quadraticCurveTo(dx * 1.35, 0, dx, 13); ctx.stroke();
  }
  ctx.fillStyle = '#c23b2e';
  ctx.fillRect(-2, 17, 4, 10);
  ctx.restore();
}

function drawGate(ctx, game, geo, now) {
  const p = cellCenter(geo, game.quest.gate.x, game.quest.gate.y);
  const s = geo.cell;
  const open = game.hasLantern;
  // Beacon of light so the way out is always worth finding.
  const beam = ctx.createLinearGradient(0, p.y - s * 2.4, 0, p.y);
  beam.addColorStop(0, 'rgba(255,230,150,0)');
  beam.addColorStop(1, open ? 'rgba(255,230,150,0.45)' : 'rgba(170,220,255,0.22)');
  ctx.fillStyle = beam;
  ctx.fillRect(p.x - s * 0.34, p.y - s * 2.4, s * 0.68, s * 2.4);
  const pulse = 1 + Math.sin(now / 300) * 0.05;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = open ? '#ffd682' : '#9fc6d8';
  ctx.fillRect(-s * 0.42, -s * 0.46, s * 0.84, s * 0.13);
  ctx.fillRect(-s * 0.34, -s * 0.24, s * 0.68, s * 0.09);
  ctx.fillStyle = open ? '#b9741f' : '#5d7f8c';
  ctx.fillRect(-s * 0.36, -s * 0.46, s * 0.12, s * 0.92);
  ctx.fillRect(s * 0.24, -s * 0.46, s * 0.12, s * 0.92);
  ctx.fillStyle = open ? 'rgba(255,240,190,0.95)' : 'rgba(190,225,245,0.75)';
  ctx.beginPath(); ctx.arc(0, s * 0.08, s * 0.17, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  text(ctx, open ? 'GERBANG TERBUKA!' : 'GERBANG KELUAR', p.x, p.y - s * 0.72,
    Math.max(13, s * 0.34), open ? GOLD : '#bfe6ff', 'center', 900);
}

function drawExplorer(ctx, game, geo, now) {
  const p = game.player;
  const bob = game.moving ? Math.abs(Math.sin(now / 110)) * 3 : Math.sin(now / 600) * 1.2;
  const r = geo.cell * 0.30;
  // Lantern light pool
  const lightR = geo.cell * (game.hasLantern ? 3.1 : 2.2);
  const light = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, lightR);
  light.addColorStop(0, 'rgba(255,214,130,0.34)');
  light.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.arc(p.x, p.y, lightR, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, r * 0.95 + bob, r * 0.8, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  // Body: teal explorer jacket
  ctx.fillStyle = '#147d8a';
  ctx.beginPath(); ctx.ellipse(0, r * 0.35, r * 0.72, r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a33d';
  ctx.fillRect(-r * 0.72, r * 0.42, r * 1.44, r * 0.2);
  // Head + woven hat
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(0, -r * 0.42, r * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a94f';
  ctx.beginPath(); ctx.ellipse(0, -r * 0.72, r * 0.95, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b97f26';
  ctx.beginPath(); ctx.ellipse(0, -r * 0.86, r * 0.5, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  // Eyes look toward travel
  const look = game.facing;
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.arc(-r * 0.2 + look.x * 3, -r * 0.4 + look.y * 2, r * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(r * 0.2 + look.x * 3, -r * 0.4 + look.y * 2, r * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (game.hasLantern) {
    drawLanternIcon(ctx, p.x + r * 1.45, p.y + r * 0.45 - bob, Math.max(0.55, geo.cell / 62), now);
  }
}

function drawFogAndFireflies(ctx, game, geo, now) {
  // Night fog: unexplored cells stay dim, explored ones clear.
  for (const c of game.maze.cells) {
    if (game.explored.has(c.x + ',' + c.y)) continue;
    ctx.fillStyle = 'rgba(3,18,24,0.52)';
    ctx.fillRect(geo.x + c.x * geo.cell, geo.y + c.y * geo.cell, geo.cell, geo.cell);
  }
  for (let i = 0; i < 46; i++) {
    const fx = geo.x + ((i * 173.3 + Math.sin(now / 1700 + i * 2.1) * 26) % geo.w + geo.w) % geo.w;
    const fy = geo.y + ((i * 97.7 + Math.cos(now / 2100 + i * 1.3) * 20) % geo.h + geo.h) % geo.h;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(now / 480 + i * 1.9));
    ctx.fillStyle = 'rgba(255,240,160,' + (0.75 * tw).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMinimap(ctx, game) {
  const box = { x: PANEL.x + 18, y: 150, w: PANEL.w - 36, h: 252 };
  rr(ctx, box.x - 6, box.y - 34, box.w + 12, box.h + 46, 14);
  ctx.fillStyle = 'rgba(8,38,27,0.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,130,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'PETA RIMBA — terisi sambil berjalan', box.x + box.w / 2, box.y - 16, 16.5, GOLD, 'center', 800);
  const cw = box.w / game.maze.cols, ch = box.h / game.maze.rows;
  const cell = Math.min(cw, ch);
  const ox = box.x + (box.w - cell * game.maze.cols) / 2;
  const oy = box.y + (box.h - cell * game.maze.rows) / 2;
  ctx.fillStyle = '#04180f';
  ctx.fillRect(ox, oy, cell * game.maze.cols, cell * game.maze.rows);
  for (const c of game.maze.cells) {
    if (!game.explored.has(c.x + ',' + c.y)) continue;
    const x = ox + c.x * cell, y = oy + c.y * cell;
    ctx.fillStyle = game.trail.has(c.x + ',' + c.y) ? '#3f9e5f' : '#256b45';
    ctx.fillRect(x, y, cell, cell);
    ctx.strokeStyle = 'rgba(190,255,200,0.75)';
    ctx.lineWidth = Math.max(1, cell * 0.14);
    ctx.beginPath();
    if (c.walls.n) { ctx.moveTo(x, y); ctx.lineTo(x + cell, y); }
    if (c.walls.w) { ctx.moveTo(x, y); ctx.lineTo(x, y + cell); }
    if (c.walls.s) { ctx.moveTo(x, y + cell); ctx.lineTo(x + cell, y + cell); }
    if (c.walls.e) { ctx.moveTo(x + cell, y); ctx.lineTo(x + cell, y + cell); }
    ctx.stroke();
  }
  // Gate star always marked: the way out is worth finding.
  const gx = ox + (game.quest.gate.x + 0.5) * cell;
  const gy = oy + (game.quest.gate.y + 0.5) * cell;
  text(ctx, '★', gx, gy, Math.max(15, cell * 1.15), game.hasLantern ? GOLD : '#bfe6ff', 'center', 900);
  if (!game.hasLantern && game.explored.has(game.quest.lantern.x + ',' + game.quest.lantern.y)) {
    const lx = ox + (game.quest.lantern.x + 0.5) * cell;
    const ly = oy + (game.quest.lantern.y + 0.5) * cell;
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(4, cell * 0.34), 0, Math.PI * 2); ctx.fill();
  }
  const px = ox + (game.playerCell.x + 0.5) * cell;
  const py = oy + (game.playerCell.y + 0.5) * cell;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px, py, Math.max(4.5, cell * 0.36), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 2.5; ctx.stroke();
}

function drawPanel(ctx, game, now) {
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  ctx.fillStyle = 'rgba(6,32,23,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,130,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  drawMinimap(ctx, game);
  const exploredPct = Math.round(100 * game.explored.size / game.maze.cells.length);
  const rows = [
    ['⏱ Waktu', formatTime(game.elapsed)],
    ['👣 Langkah', String(game.steps) + '  (par ' + game.quest.parSteps + ')'],
    ['🏮 Lentera', game.hasLantern ? 'Sudah di tangan!' : 'Belum ketemu'],
    ['🌿 Peta terbuka', exploredPct + '%'],
  ];
  rows.forEach((row, i) => {
    const y = 456 + i * 32;
    text(ctx, row[0], PANEL.x + 24, y, 19, 'rgba(247,234,210,0.9)', 'left', 700);
    text(ctx, row[1], PANEL.x + PANEL.w - 24, y, 21,
      i === 2 && game.hasLantern ? GOLD : INK, 'right', 900);
  });
  const goal = game.hasLantern
    ? 'Gerbang terbuka — lari ke cahaya ★ di peta!'
    : 'Temukan lentera dulu, gerbang baru terbuka.';
  rr(ctx, PANEL.x + 18, 574, PANEL.w - 36, 40, 12);
  ctx.fillStyle = game.hasLantern ? 'rgba(232,163,61,0.25)' : 'rgba(20,70,52,0.9)';
  ctx.fill();
  text(ctx, goal, PANEL.x + PANEL.w / 2, 594, 16.5, game.hasLantern ? GOLD : LEAF, 'center', 800);
  for (const btn of hitButtons(game)) {
    if (btn.y > 600) drawButton(ctx, btn, false, false);
  }
  void now;
}

function drawBoard(ctx, game, now) {
  const geo = boardGeometry(game);
  rr(ctx, BOARD.x - 6, BOARD.y - 6, BOARD.w + 12, BOARD.h + 12, 16);
  ctx.fillStyle = 'rgba(4,24,16,0.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(127,208,140,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  rr(ctx, geo.x, geo.y, geo.w, geo.h, 8);
  ctx.clip();
  drawFloor(ctx, game, geo);
  drawWalls(ctx, game, geo);
  drawFogAndFireflies(ctx, game, geo, now);
  if (!game.hasLantern) {
    const lp = cellCenter(geo, game.quest.lantern.x, game.quest.lantern.y);
    drawLanternIcon(ctx, lp.x, lp.y, Math.max(0.8, geo.cell / 46), now);
    text(ctx, 'LENTERA', lp.x, lp.y - geo.cell * 0.62, Math.max(12, geo.cell * 0.3), GOLD, 'center', 900);
  }
  drawGate(ctx, game, geo, now);
  drawExplorer(ctx, game, geo, now);
  ctx.restore();
  if (game.message && now < game.messageUntil) {
    const w = Math.min(760, 30 + game.message.length * 11);
    rr(ctx, BOARD.x + (BOARD.w - w) / 2, BOARD.y + 14, w, 48, 24);
    ctx.fillStyle = 'rgba(10,40,28,0.94)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, game.message, BOARD.x + BOARD.w / 2, BOARD.y + 39, 20, GOLD, 'center', 800);
  }
  text(ctx, 'WASD / panah untuk berjalan • klik atau sentuh tujuan untuk jalan otomatis • P jeda • R ulang • M suara',
    BOARD.x + BOARD.w / 2, 712, 15, 'rgba(247,234,210,0.75)', 'center', 600);
}

function overlay(ctx, title, lines, startY) {
  ctx.fillStyle = 'rgba(2,14,10,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  rr(ctx, 300, 96, 680, 528, 22);
  ctx.fillStyle = 'rgba(8,42,30,0.97)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,130,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, title, 640, 152, 40, GOLD, 'center', 900);
  lines.forEach((line, i) => {
    text(ctx, line, 640, (startY || 206) + i * 36, 20, INK, 'center', 650);
  });
}

function drawMenu(ctx, game, now) {
  drawBoard(ctx, game, now);
  drawPanel(ctx, game, now);
  ctx.fillStyle = 'rgba(2,14,10,0.74)';
  ctx.fillRect(0, 84, VIEW.w, VIEW.h - 84);
  text(ctx, 'LENTERA RIMBA', 640, 168, 76, GOLD, 'center', 900);
  text(ctx, 'Labirin Bambu', 640, 228, 40, LEAF, 'center', 800);
  text(ctx, 'Malam turun di hutan bambu. Lentera pusaka hilang di tengah labirin,',
    640, 286, 21, INK, 'center', 650);
  text(ctx, 'dan gerbang kunang-kunang hanya terbuka bagi yang membawanya.',
    640, 318, 21, INK, 'center', 650);
  text(ctx, 'Jalanmu menyalakan peta. Waktu dan langkahmu dihitung — jalan buntu itu mahal!',
    640, 356, 19, 'rgba(247,234,210,0.85)', 'center', 650);
  game.levels.forEach((lv, i) => {
    const btn = hitButtons(game).find((b) => b.id === 'level' + (i + 1));
    drawButton(ctx, { ...btn, label: '' }, false, game.levelIndex === i);
    text(ctx, (i + 1) + '. ' + lv.name, btn.x + btn.w / 2, btn.y + 28, 19, GOLD, 'center', 900);
    text(ctx, lv.cols + '×' + lv.rows + ' petak', btn.x + btn.w / 2, btn.y + 58, 16, INK, 'center', 650);
  });
  for (const btn of hitButtons(game)) {
    if (btn.id === 'start') drawButton(ctx, btn, true, false);
    if (btn.id === 'help') drawButton(ctx, btn, false, false);
  }
  drawLanternIcon(ctx, 150, 300, 1.7, now);
  drawLanternIcon(ctx, 1130, 300, 1.7, now + 400);
}

function drawWin(ctx, game, now) {
  drawBoard(ctx, game, now);
  drawPanel(ctx, game, now);
  const stars = game.lastStars;
  overlay(ctx, game.levelIndex >= 2 ? '🏆 RIMBA TERAKHIR TAKLUK!' : '🎉 KAMU KELUAR DARI RIMBA!', [
    game.levels[game.levelIndex].name + ' selesai',
    '⏱ Waktu: ' + formatTime(game.elapsed) + '     👣 Langkah: ' + game.steps +
      ' (par ' + game.quest.parSteps + ')',
    'Peta terbuka: ' + Math.round(100 * game.explored.size / game.maze.cells.length) + '%',
    stars === 3 ? 'Nyaris tanpa jalan buntu. Penjaga rimba kagum!'
      : stars === 2 ? 'Bagus! Sedikit lagi menuju jalur sempurna.'
      : 'Keluar juga akhirnya — coba jalur yang lebih ramping.',
  ], 312);
  // Big stars
  text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), 640, 248, 58, GOLD, 'center', 900);
  for (const btn of hitButtons(game)) drawButton(ctx, btn, btn.id === 'next', false);
}

function drawPauseOrHelp(ctx, game, now) {
  drawBoard(ctx, game, now);
  drawPanel(ctx, game, now);
  if (game.screen === 'paused') {
    overlay(ctx, '⏸ JEDA DI TENGAH RIMBA', [
      'Kabut menunggu. Lentera tetap menyala.',
      '⏱ ' + formatTime(game.elapsed) + '   •   👣 ' + game.steps + ' langkah',
      game.hasLantern ? '🏮 Lentera di tangan — gerbang terbuka!' : '🏮 Lentera belum ketemu.',
    ]);
  } else {
    overlay(ctx, '🏮 CARA MAIN', [
      '1. Berjalan dengan WASD / tombol panah,',
      '   atau klik / sentuh petak tujuan.',
      '2. Ambil lentera pusaka — gerbang terkunci tanpanya.',
      '3. Keluar lewat gerbang kunang-kunang ★.',
      'Peta di kanan terisi petak yang sudah kamu lewati.',
      'Waktu + langkah menentukan bintangmu. P jeda, R ulang, M suara.',
    ]);
  }
  for (const btn of hitButtons(game)) drawButton(ctx, btn, btn.id === 'resume', false);
}

export function drawScene(ctx, game, now) {
  drawBackdrop(ctx, now);
  drawHeader(ctx, game);
  if (game.screen === 'menu') drawMenu(ctx, game, now);
  else if (game.screen === 'win') drawWin(ctx, game, now);
  else if (game.screen === 'paused' || game.screen === 'help') drawPauseOrHelp(ctx, game, now);
  else { drawBoard(ctx, game, now); drawPanel(ctx, game, now); }
}
