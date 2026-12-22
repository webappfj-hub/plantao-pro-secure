/** Jogo da Onça (Adugo): uma onça contra 14 cercadores. A onça vence com 5 capturas. */
export const POINTS: [number, number][] = [
  ...Array.from({ length: 25 }, (_, i) => [i % 5, Math.floor(i / 5)] as [number, number]),
  [1, 5], [2, 5], [3, 5], [0, 6], [2, 6], [4, 6],
];
const id = (x: number, y: number) => POINTS.findIndex((p) => p[0] === x && p[1] === y);
export const EDGES: [number, number][] = [];
for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
  if (x < 4) EDGES.push([id(x, y), id(x + 1, y)]);
  if (y < 4) EDGES.push([id(x, y), id(x, y + 1)]);
  if (y < 4 && (x + y) % 2 === 0) { if (x < 4) EDGES.push([id(x, y), id(x + 1, y + 1)]); if (x > 0) EDGES.push([id(x, y), id(x - 1, y + 1)]); }
}
for (const path of [[[2, 4], [1, 5], [0, 6]], [[2, 4], [2, 5], [2, 6]], [[2, 4], [3, 5], [4, 6]], [[1, 5], [2, 5], [3, 5]], [[0, 6], [2, 6], [4, 6]]])
  for (let i = 0; i < path.length - 1; i++) EDGES.push([id(path[i][0], path[i][1]), id(path[i + 1][0], path[i + 1][1])]);
export const NEAR = POINTS.map((_, i) => EDGES.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));

export type Game = { jaguar: number; guards: number[]; turn: 'onca' | 'guarda'; taken: number };
export type Move = { from: number; to: number; taken: number[] };
export const start = (): Game => ({ jaguar: id(2, 2), guards: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14], turn: 'guarda', taken: 0 });

export function moves(g: Game): Move[] {
  const busy = new Set([g.jaguar, ...g.guards]);
  if (g.turn === 'guarda') return g.guards.flatMap((from) => NEAR[from].filter((to) => !busy.has(to)).map((to) => ({ from, to, taken: [] })));
  const out: Move[] = NEAR[g.jaguar].filter((to) => !busy.has(to)).map((to) => ({ from: g.jaguar, to, taken: [] }));
  const jump = (at: number, left: Set<number>, taken: number[]) => {
    for (const mid of NEAR[at]) {
      if (!left.has(mid)) continue;
      const x = 2 * POINTS[mid][0] - POINTS[at][0], y = 2 * POINTS[mid][1] - POINTS[at][1], to = id(x, y);
      if (to < 0 || !NEAR[mid].includes(to) || left.has(to)) continue;
      const rest = new Set(left); rest.delete(mid);
      out.push({ from: g.jaguar, to, taken: [...taken, mid] });
      jump(to, rest, [...taken, mid]);
    }
  };
  jump(g.jaguar, new Set(g.guards), []);
  return out;
}

export function apply(g: Game, m: Move): Game {
  if (g.turn === 'guarda') return { ...g, guards: g.guards.map((x) => (x === m.from ? m.to : x)), turn: 'onca' };
  return { jaguar: m.to, guards: g.guards.filter((x) => !m.taken.includes(x)), taken: g.taken + m.taken.length, turn: 'guarda' };
}
export const winner = (g: Game) => (g.taken >= 5 ? 'onca' : g.turn === 'onca' && !moves(g).length ? 'guarda' : null);

// Pontuação do ponto de vista da onça.
const score = (g: Game) => g.taken * 100 + moves({ ...g, turn: 'onca' }).length * 6;
function search(g: Game, depth: number, a: number, b: number): number {
  const w = winner(g);
  if (w) return w === 'onca' ? 10000 + depth : -10000 - depth;
  const list = moves(g);
  if (!depth || !list.length) return score(g);
  if (g.turn === 'onca') { for (const m of list) { a = Math.max(a, search(apply(g, m), depth - 1, a, b)); if (a >= b) break; } return a; }
  for (const m of list) { b = Math.min(b, search(apply(g, m), depth - 1, a, b)); if (a >= b) break; }
  return b;
}
export function best(g: Game, depth: number, rnd = Math.random): Move | undefined {
  const sign = g.turn === 'onca' ? 1 : -1;
  let top = -Infinity, pick: Move | undefined;
  for (const m of moves(g)) {
    const v = search(apply(g, m), depth - 1, -Infinity, Infinity) * sign + rnd() * 3;
    if (v > top) { top = v; pick = m; }
  }
  return pick;
}
