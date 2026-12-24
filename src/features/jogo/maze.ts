/** Mapas do jogo Ronda Noturna: labirinto, postos, pilhas e tempo de cada nível. */
export const LEVELS = 20;
export interface Cell { x: number; y: number }
export interface Level {
  n: number; size: number; w: number; h: number; wall: boolean[][];
  start: Cell; exit: Cell; posts: Cell[]; packs: Cell[];
  /** A partir do nível 5 os postos seguem a ordem numerada. */
  ordered: boolean;
  /** Segundos de lanterna, já com a folga para as fugas e as ameaças da noite. */
  battery: number;
}

/** Gerador previsível: o mesmo nível tem sempre o mesmo mapa, e o tempo pode ser comparado. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Distância em passos de uma célula a todas as outras (-1 quando não há caminho). */
export function distances(wall: boolean[][], from: Cell): number[][] {
  const d = wall.map((r) => r.map(() => -1));
  const q = [from];
  d[from.y][from.x] = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    for (const [dx, dy] of DIRS) {
      const x = c.x + dx, y = c.y + dy;
      if (wall[y]?.[x] === false && d[y][x] < 0) { d[y][x] = d[c.y][c.x] + 1; q.push({ x, y }); }
    }
  }
  return d;
}

export const TILES_PER_SECOND = 4.6;

/** `aspect` (largura/altura da tela) molda o mapa para ele ocupar a janela inteira. */
export function buildLevel(n: number, aspect = 1): Level {
  const r = rng(n * 7919 + 17);
  const size = Math.min(27, 11 + 2 * Math.floor((n - 1) / 2));
  const shape = Math.sqrt(Math.max(0.6, Math.min(2.4, aspect)));
  const odd = (v: number) => Math.max(7, Math.round((v - 1) / 2) * 2 + 1);
  const w = odd(size * shape), h = odd(size / shape);
  const wall = Array.from({ length: h }, () => Array<boolean>(w).fill(true));
  const stack: Cell[] = [{ x: 1, y: 1 }];
  wall[1][1] = false;
  while (stack.length) {
    const c = stack[stack.length - 1];
    const opts = DIRS.filter(([dx, dy]) => wall[c.y + dy * 2]?.[c.x + dx * 2] === true && c.x + dx * 2 > 0 && c.y + dy * 2 > 0 && c.x + dx * 2 < w - 1 && c.y + dy * 2 < h - 1);
    if (!opts.length) { stack.pop(); continue; }
    const [dx, dy] = opts[Math.floor(r() * opts.length)];
    wall[c.y + dy][c.x + dx] = false;
    wall[c.y + dy * 2][c.x + dx * 2] = false;
    stack.push({ x: c.x + dx * 2, y: c.y + dy * 2 });
  }
  // Abre atalhos para o mapa ter voltas, como corredores de verdade.
  for (let i = 0; i < size; i++) {
    const x = 1 + Math.floor(r() * (w - 2)), y = 1 + Math.floor(r() * (h - 2));
    if (wall[y][x] && ((!wall[y][x - 1] && !wall[y][x + 1]) !== (!wall[y - 1][x] && !wall[y + 1][x]))) wall[y][x] = false;
  }
  const start = { x: 1, y: 1 };
  const rooms: Cell[] = [];
  for (let y = 1; y < h; y += 2) for (let x = 1; x < w; x += 2) if (x > 3 || y > 3) rooms.push({ x, y });
  for (let i = rooms.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [rooms[i], rooms[k]] = [rooms[k], rooms[i]]; }
  const spread = (count: number, from: Cell[], gap: number) => {
    const out: Cell[] = [];
    for (const c of rooms) {
      if (out.length >= count) break;
      if ([...from, ...out].every((o) => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) >= gap)) out.push(c);
    }
    return out;
  };
  const posts = spread(Math.min(8, 2 + Math.floor(n / 2)), [start], 4);
  const packs = n >= 3 ? spread(Math.min(4, 1 + Math.floor(n / 6)), [start, ...posts], 3) : [];
  let far = start, steps = 0, at = start;
  const d0 = distances(wall, start);
  for (const c of rooms) if (d0[c.y][c.x] > d0[far.y][far.x] && ![...posts, ...packs].some((p) => p.x === c.x && p.y === c.y)) far = c;
  for (const p of posts) { steps += distances(wall, at)[p.y][p.x]; at = p; }
  steps += distances(wall, at)[far.y][far.x];
  const slack = Math.max(1.55, 2.9 - n * 0.07);
  return { n, size, w, h, wall, start, exit: far, posts, packs, ordered: n >= 5, battery: Math.round((steps / TILES_PER_SECOND) * slack + 8 + 24 + Math.min(20, n) * 2.5) };
}

/** Estrelas pela carga que sobrou: 3 com metade ou mais, 2 com um quarto ou mais. */
export const starsFor = (left: number, total: number) => (left >= total * 0.5 ? 3 : left >= total * 0.25 ? 2 : 1);

const KEY = 'plantaopro_ronda_noturna_v1';
export function readStars(): number[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.map(Number) : []; } catch { return []; }
}
export function saveStars(n: number, stars: number): number[] {
  const v = readStars();
  for (let i = v.length; i < n; i++) v[i] = 0;
  v[n - 1] = Math.max(v[n - 1] ?? 0, stars);
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* sem armazenamento: vale só nesta partida */ }
  return v;
}
