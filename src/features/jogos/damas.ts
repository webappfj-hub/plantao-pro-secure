/** Damas. Regra brasileira: captura obrigatória e pela maior quantidade, dama "voadora".
 * Modo livre: a pedra anda para a frente e para trás, e capturar (e até onde seguir) é escolha de quem joga. */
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

function captures(b: Board, from: number, pos: number, path: number[], taken: number[], out: Move[], livre = false) {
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
      captures(b, from, land, [...path, land], [...taken, victim], out, livre);
      if (!king) break;
    }
  }
  if ((livre || !more) && taken.length) out.push({ from, path, taken });
}

/** Capturas de uma peça, sem comparar com as das outras. */
export function capturasDe(b: Board, i: number): Move[] { const out: Move[] = []; captures(b, i, i, [], [], out); return out; }

export function legalMoves(b: Board, side: Side, livre = false): Move[] {
  const jumps: Move[] = [], steps: Move[] = [];
  for (let i = 0; i < 64; i++) {
    if (b[i] * side <= 0) continue;
    captures(b, i, i, [], [], jumps, livre);
    const king = Math.abs(b[i]) === 2;
    for (const [dr, dc] of DIRS) {
      if (!king && !livre && dr !== -side) continue;
      for (let r = Math.floor(i / 8) + dr, c = (i % 8) + dc; at(r, c) >= 0 && b[at(r, c)] === 0; r += dr, c += dc) {
        steps.push({ from: i, path: [at(r, c)], taken: [] });
        if (!king) break;
      }
    }
  }
  if (livre) return [...jumps.sort((x, y) => y.taken.length - x.taken.length), ...steps];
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

function search(b: Board, side: Side, depth: number, a: number, z: number, livre: boolean): number {
  const moves = legalMoves(b, side, livre);
  if (!moves.length) return -10000 - depth;
  // Só avalia em posição calma, para não parar no meio de uma troca de peças.
  if (depth <= 0 && (!moves[0].taken.length || depth <= -4)) return score(b) * side;
  // No modo livre ninguém é obrigado a trocar: parar aqui também é uma opção.
  if (livre && depth <= 0) a = Math.max(a, score(b) * side);
  if (a >= z) return a;
  for (const m of moves) {
    if (depth <= 0 && !m.taken.length) break;
    a = Math.max(a, -search(apply(b, m), -side as Side, depth - 1, -z, -a, livre));
    if (a >= z) break;
  }
  return a;
}

export function bestMove(b: Board, side: Side, depth: number, livre = false): Move | undefined {
  let best: Move | undefined, top = -Infinity;
  for (const m of legalMoves(b, side, livre)) {
    const v = -search(apply(b, m), -side as Side, depth - 1, -Infinity, -top + 1, livre) + Math.random() * 0.5;
    if (v > top) { top = v; best = m; }
  }
  return best;
}

/** Uma partida: `ids` acompanha cada peça para a tela poder mostrá-la andando. */
export type Partida = { board: Board; ids: number[]; turn: Side; vistas: string[]; calmos: number; finais: number; ultimo: Move | null };
const chave = (b: Board, s: Side) => `${s}:${b.join('')}`;

export function novaPartida(board: Board = newBoard(), turn: Side = 1): Partida {
  return { board, ids: board.map((p, i) => (p ? i + 1 : 0)), turn, vistas: [chave(board, turn)], calmos: 0, finais: 0, ultimo: null };
}

/** Finais em que a vantagem não basta: uma ou duas damas contra dama, ou contra dama e pedra. */
function finalCurto(b: Board) {
  const n = (v: number) => b.filter((p) => p === v).length;
  const lados = [[n(2), n(1)], [n(-2), n(-1)]].map(([d, p]) => `${d}${p}`).sort().join('-');
  return ['20-20', '10-20', '11-20', '10-10', '10-11'].includes(lados);
}

export function jogar(p: Partida, m: Move): Partida {
  const board = apply(p.board, m), ids = p.ids.slice(), to = m.path[m.path.length - 1], id = ids[m.from], turn = -p.turn as Side;
  ids[m.from] = 0;
  for (const t of m.taken) ids[t] = 0;
  ids[to] = id;
  const calmo = !m.taken.length && Math.abs(p.board[m.from]) === 2;
  return {
    board, ids, turn, ultimo: m,
    vistas: [...(calmo ? p.vistas : []), chave(board, turn)],
    calmos: calmo ? p.calmos + 1 : 0,
    finais: finalCurto(board) ? (m.taken.length ? 0 : p.finais + 1) : 0,
  };
}

/** Motivo do empate, ou null. Um lance vale a jogada dos dois lados. */
export function empate(p: Partida): string | null {
  if (p.calmos >= 40) return 'Vinte lances só de damas, sem captura.';
  if (p.finais >= 10) return 'Final de poucas peças: cinco lances sem vencedor.';
  const agora = p.vistas[p.vistas.length - 1];
  return p.vistas.filter((v) => v === agora).length >= 3 ? 'A mesma posição se repetiu três vezes.' : null;
}
