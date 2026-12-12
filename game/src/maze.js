// Maze generation and solving: a spanning tree, so every cell is reachable
// and exactly one route joins any two clearings.
import { makeRng, shuffled } from './rng.js';

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { name: 'east', dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { name: 'south', dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { name: 'west', dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

export function cellKey(x, y) { return x + ',' + y; }

export function generateMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];
  // Iterative depth-first carve (recursive backtracker).
  const stack = [at(0, 0)];
  stack[0].seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = shuffled(rng, DIRS).filter((d) => {
      const n = at(cur.x + d.dx, cur.y + d.dy);
      return n && !n.seen;
    });
    if (!options.length) { stack.pop(); continue; }
    const dir = options[0];
    const next = at(cur.x + dir.dx, cur.y + dir.dy);
    cur.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.seen = true;
    stack.push(next);
  }
  // Knock out a few extra walls so wrong turns loop back instead of
  // always ending in a dead stop; the maze stays fully connected.
  const loops = Math.floor(cols * rows / 22);
  for (let i = 0; i < loops; i++) {
    const c = cells[Math.floor(rng() * cells.length)];
    const dir = DIRS[Math.floor(rng() * DIRS.length)];
    const n = at(c.x + dir.dx, c.y + dir.dy);
    if (n) { c.walls[dir.wall] = false; n.walls[dir.opposite] = false; }
  }
  return { cols, rows, cells, at };
}

export function neighbours(maze, cell) {
  const out = [];
  for (const d of DIRS) {
    if (cell.walls[d.wall]) continue;
    const n = maze.at(cell.x + d.dx, cell.y + d.dy);
    if (n) out.push(n);
  }
  return out;
}

// Breadth-first distances from a cell; also yields the parent tree.
export function bfsFrom(maze, start) {
  const dist = new Map([[cellKey(start.x, start.y), 0]]);
  const parent = new Map();
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d0 = dist.get(cellKey(cur.x, cur.y));
    for (const n of neighbours(maze, cur)) {
      const k = cellKey(n.x, n.y);
      if (!dist.has(k)) {
        dist.set(k, d0 + 1);
        parent.set(k, cur);
        queue.push(n);
      }
    }
  }
  return { dist, parent };
}

export function pathBetween(maze, from, to) {
  const { dist, parent } = bfsFrom(maze, from);
  if (!dist.has(cellKey(to.x, to.y))) return null;
  const path = [to];
  let cur = to;
  while (!(cur.x === from.x && cur.y === from.y)) {
    cur = parent.get(cellKey(cur.x, cur.y));
    if (!cur) return null;
    path.push(cur);
  }
  return path.reverse();
}

function farthestCell(maze, from, banned) {
  const { dist } = bfsFrom(maze, from);
  let best = from, bestD = -1;
  for (const c of maze.cells) {
    if (banned && banned.has(cellKey(c.x, c.y))) continue;
    const d = dist.get(cellKey(c.x, c.y)) ?? -1;
    if (d > bestD) { bestD = d; best = c; }
  }
  return { cell: best, distance: bestD };
}

// Pick start, lantern and gate so the route start -> lantern -> gate is
// long and forces real exploring: gate far from start, lantern far from both.
export function placeQuest(maze) {
  const start = maze.at(0, maze.rows - 1);
  const gatePick = farthestCell(maze, start, null);
  const gate = gatePick.cell;
  const banned = new Set([cellKey(start.x, start.y), cellKey(gate.x, gate.y)]);
  const fromStart = bfsFrom(maze, start).dist;
  const fromGate = bfsFrom(maze, gate).dist;
  let lantern = start, bestScore = -1;
  for (const c of maze.cells) {
    if (banned.has(cellKey(c.x, c.y))) continue;
    const score = Math.min(fromStart.get(cellKey(c.x, c.y)) ?? 0,
      fromGate.get(cellKey(c.x, c.y)) ?? 0);
    const deadEndBonus = neighbours(maze, c).length === 1 ? 2 : 0;
    if (score + deadEndBonus > bestScore) {
      bestScore = score + deadEndBonus;
      lantern = c;
    }
  }
  const legA = pathBetween(maze, start, lantern).length - 1;
  const legB = pathBetween(maze, lantern, gate).length - 1;
  return { start, lantern, gate, parSteps: legA + legB };
}
