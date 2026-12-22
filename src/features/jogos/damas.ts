/** Damas, regra brasileira: captura obrigatória e pela maior quantidade, dama "voadora". */
export type Side = 1 | -1; // 1 = jogador (sobe), -1 = computador (desce)
export type Board = number[]; // 64 casas: 0 vazia, ±1 pedra, ±2 dama
export type Move = { from: number; path: number[]; taken: number[] };
const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const;
const at = (r: number, c: number) => (r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : -1);

export function newBoard(): Board {
  return Array.from({ length: 64 }, (_, i) => {
    const r = Math.floor(i / 8);
    if ((r + (i % 8)) % 2 === 0) return 0;
    return r < 3 ? -1 : r > 4 ? 1 : 0;
  });
}

function captures(b: Board, from: number, pos: number, path: number[], taken: number[], out: Move[]) {
  const piece = b[from], king = Math.abs(piece) === 2;
  let more = false;
  for (const [dr, dc] of DIRS) {
    let r = Math.floor(pos / 8) + dr, c = (pos % 8) + dc;
    if (king) while (at(r, c) >= 0 && (b[at(r, c)] === 0 || at(r, c) === from)) { r += dr; c += dc; }
    const victim = at(r, c);
    if (victim < 0 || b[victim] * piece >= 0 || taken.includes(victim)) continue;
    for (let lr = r + dr, lc = c + dc; at(lr, lc) >= 0; lr += dr, lc += dc) {
      const land = at(lr, lc);
      if (b[land] !== 0 && land !== from) break;
      more = true;
      captures(b, from, land, [...path, land], [...taken, victim], out);
      if (!king) break;
    }
  }
  if (!more && taken.length) out.push({ from, path, taken });
}

export function legalMoves(b: Board, side: Side): Move[] {
  const jumps: Move[] = [], steps: Move[] = [];
  for (let i = 0; i < 64; i++) {
    if (b[i] * side <= 0) continue;
    captures(b, i, i, [], [], jumps);
    const king = Math.abs(b[i]) === 2;
    for (const [dr, dc] of DIRS) {
      if (!king && dr !== -side) continue;
      for (let r = Math.floor(i / 8) + dr, c = (i % 8) + dc; at(r, c) >= 0 && b[at(r, c)] === 0; r += dr, c += dc) {
        steps.push({ from: i, path: [at(r, c)], taken: [] });
        if (!king) break;
      }
    }
  }
  if (!jumps.length) return steps;
  const most = Math.max(...jumps.map((m) => m.taken.length));
  return jumps.filter((m) => m.taken.length === most);
}

export function apply(b: Board, m: Move): Board {
  const n = b.slice(), to = m.path[m.path.length - 1];
  let piece = n[m.from];
  n[m.from] = 0;
  for (const t of m.taken) n[t] = 0;
  if (Math.abs(piece) === 1 && Math.floor(to / 8) === (piece > 0 ? 0 : 7)) piece *= 2;
  n[to] = piece;
  return n;
}

const score = (b: Board) => b.reduce((s, p, i) => {
  if (!p) return s;
  const r = Math.floor(i / 8), advance = p > 0 ? 7 - r : r;
  return s + Math.sign(p) * (Math.abs(p) === 2 ? 320 : 100 + advance * 4 + (i % 8 === 0 || i % 8 === 7 ? 5 : 0));
}, 0);

function search(b: Board, side: Side, depth: number, a: number, z: number): number {
  const moves = legalMoves(b, side);
  if (!moves.length) return -10000 - depth;
  // Só avalia em posição calma, para não parar no meio de uma troca de peças.
  if (depth <= 0 && (!moves[0].taken.length || depth <= -4)) return score(b) * side;
  for (const m of moves) {
    a = Math.max(a, -search(apply(b, m), -side as Side, depth - 1, -z, -a));
    if (a >= z) break;
  }
  return a;
}

export function bestMove(b: Board, side: Side, depth: number): Move | undefined {
  let best: Move | undefined, top = -Infinity;
  for (const m of legalMoves(b, side)) {
    const v = -search(apply(b, m), -side as Side, depth - 1, -Infinity, -top + 1) + Math.random() * 0.5;
    if (v > top) { top = v; best = m; }
  }
  return best;
}
