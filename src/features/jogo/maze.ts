/** Mapas do jogo Ronda Noturna: labirinto, postos, pilhas e tempo de cada nível. */
export const LEVELS = 20;
export interface Cell { x: number; y: number }
export type TipoSala = 'alojamento' | 'aula' | 'refeitorio' | 'enfermaria' | 'controle' | 'deposito';
/** Sala de três por três células; `x` e `y` são o canto. */
export interface Sala extends Cell { tipo: TipoSala }
/** Célula de porta. `eixo` diz para onde se atravessa. */
export interface Porta extends Cell { eixo: 'x' | 'y'; sala: number }
export interface Level {
  n: number; size: number; w: number; h: number; wall: boolean[][];
  start: Cell; exit: Cell; posts: Cell[]; packs: Cell[]; salas: Sala[]; portas: Porta[];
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

const TIPOS: TipoSala[] = ['alojamento', 'enfermaria', 'aula', 'controle', 'deposito', 'refeitorio'];
/** Abre salas no labirinto. Cada passagem do contorno vira porta; as que sobram são fechadas sem isolar nada. */
function abrirSalas(wall: boolean[][], w: number, h: number, n: number, r: () => number) {
  const quer = Math.min(6, 2 + Math.floor(n / 4)), salas: Sala[] = [], portas: Porta[] = [], op: Cell[] = [];
  for (let y = 1; y + 2 < h - 1; y += 2) for (let x = 1; x + 2 < w - 1; x += 2) if (x > 3 || y > 3) op.push({ x, y });
  for (let i = op.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [op[i], op[k]] = [op[k], op[i]]; }
  for (const c of op) { if (salas.length >= quer) break; if (salas.every((s) => Math.abs(s.x - c.x) >= 6 || Math.abs(s.y - c.y) >= 6)) salas.push({ ...c, tipo: TIPOS[(salas.length + n) % TIPOS.length] }); }
  const inteiro = () => { const d = distances(wall, { x: 1, y: 1 }); for (let y = 1; y < h; y += 2) for (let x = 1; x < w; x += 2) if (d[y][x] < 0) return false; return true; };
  // Primeiro abre todas; só depois fecha o que sobra, para uma sala não contar com atalho que a outra tampou.
  const voltas = salas.map((s, i) => {
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) wall[s.y + y][s.x + x] = false;
    const volta: Porta[] = []; for (let k = -1; k < 4; k++) for (const [x, y, eixo] of [[s.x - 1, s.y + k, 'x'], [s.x + 3, s.y + k, 'x'], [s.x + k, s.y - 1, 'y'], [s.x + k, s.y + 3, 'y']] as const) { if (wall[y][x]) continue; if (k === 0 || k === 2) volta.push({ x, y, eixo, sala: i }); else wall[y][x] = true; }
    return volta;
  });
  for (const volta of voltas) { let abertas = volta.length; for (const p of volta) { if (abertas > 2) { wall[p.y][p.x] = true; if (inteiro()) { abertas--; continue; } wall[p.y][p.x] = false; } portas.push(p); } }
  return { salas, portas };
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
  const { salas, portas } = abrirSalas(wall, w, h, n, r);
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
  const emSala = (c: Cell) => salas.some((s) => c.x >= s.x && c.x < s.x + 3 && c.y >= s.y && c.y < s.y + 3);
  for (const c of rooms) if (!emSala(c) && d0[c.y][c.x] > d0[far.y][far.x] && ![...posts, ...packs].some((p) => p.x === c.x && p.y === c.y)) far = c;
  for (const p of posts) { steps += distances(wall, at)[p.y][p.x]; at = p; }
  steps += distances(wall, at)[far.y][far.x];
  const slack = Math.max(1.55, 2.9 - n * 0.07);
  return { n, size, w, h, wall, start, exit: far, posts, packs, salas, portas, ordered: n >= 5, battery: Math.round((steps / TILES_PER_SECOND) * slack + 8 + 24 + salas.length * 4 + Math.min(20, n) * 2.5) };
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
