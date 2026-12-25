import { describe, expect, it } from 'vitest';
import { gravar, porErros, porTempo } from './plantao';
import { POINTS, apply as oncaApply, best, moves, start } from './onca';
import { newTable, release, step } from './pinball';
import { apply, bestMove, empate, jogar, legalMoves, newBoard, novaPartida } from './damas';
import { LEVELS, line, makePuzzle } from './caca';

describe('Damas', () => {
  it('abre com 7 lances e o computador responde', () => {
    const b = newBoard();
    expect(legalMoves(b, 1)).toHaveLength(7);
    expect(bestMove(apply(b, legalMoves(b, 1)[0]), -1, 4)).toBeDefined();
  });
  it('captura é obrigatória, vale para trás e pela maior quantidade', () => {
    const b = Array(64).fill(0);
    b[26] = 1; b[35] = -1; b[53] = -1; // pedra captura para trás, duas seguidas
    const m = legalMoves(b, 1);
    expect(m.every((x) => x.taken.length === 2)).toBe(true);
    expect(apply(b, m[0]).filter((p) => p < 0)).toHaveLength(0);
  });
});
describe('Damas: movimento livre', () => {
  it('com captura à vista, as outras peças continuam liberadas e a pedra volta', () => {
    const b = Array(64).fill(0) as number[];
    b[42] = 1; b[33] = -1; b[53] = 1; // a de 42 captura; a de 53 pode andar
    expect(new Set(legalMoves(b, 1).map((m) => m.from))).toEqual(new Set([42]));
    const m = legalMoves(b, 1, true);
    expect(m.some((x) => x.from === 42 && x.taken.length === 1)).toBe(true);
    expect(m.filter((x) => x.from === 53 && !x.taken.length)).toHaveLength(4);
    expect(m.some((x) => x.from === 42 && !x.taken.length)).toBe(true);
  });
  it('a sequência de capturas pode parar no meio', () => {
    const b = Array(64).fill(0) as number[];
    b[26] = 1; b[35] = -1; b[53] = -1;
    expect(legalMoves(b, 1, true).filter((m) => m.taken.length).map((m) => m.taken.length).sort()).toEqual([1, 2]);
  });
  it('o computador responde rápido no nível mais alto', () => {
    let p = novaPartida(), pior = 0;
    for (let k = 0; k < 16; k++) { const ms = legalMoves(p.board, p.turn, true); if (!ms.length) break; if (p.turn === 1) { p = jogar(p, ms[(k * 5) % ms.length]); continue; } const t = performance.now(), m = bestMove(p.board, -1, 6, true); pior = Math.max(pior, performance.now() - t); p = jogar(p, m!); }
    expect(pior).toBeLessThan(1500);
  }, 30000);
});
describe('Damas: fim de partida', () => {
  const vazio = () => Array(64).fill(0) as number[];
  it('a pedra que só passa pela última linha capturando continua pedra', () => {
    const b = vazio(); b[17] = 1; b[10] = -1; b[12] = -1; // chega à última linha e sai dela
    const m = legalMoves(b, 1);
    expect(m).toHaveLength(1);
    expect(m[0].path).toEqual([3, 21]);
    expect(apply(b, m[0])[21]).toBe(1);
  });
  it('dama contra dama empata em cinco lances de cada lado', () => {
    const b = vazio(); b[1] = 2; b[62] = -2; b[3] = 0;
    let p = novaPartida(b);
    const vai = (from: number, to: number) => { p = jogar(p, { from, path: [to], taken: [] }); };
    vai(1, 8); vai(62, 55); vai(8, 1); vai(55, 62);
    expect(empate(p)).toBeNull();
    vai(1, 8); vai(62, 55); vai(8, 1); vai(55, 62);
    expect(empate(p)).toMatch(/repetiu/);
    vai(1, 10); vai(62, 53);
    expect(empate(p)).toMatch(/cinco lances/);
  });
  it('mover pedra ou capturar zera a contagem de lances só de damas', () => {
    const p = { ...novaPartida(), calmos: 39 };
    expect(jogar(p, legalMoves(p.board, 1)[0]).calmos).toBe(0);
  });
  it('partidas inteiras terminam e as peças conferem', () => {
    for (let n = 0; n < 6; n++) {
      let p = novaPartida(), k = 0;
      for (; k < 400 && !empate(p); k++) { const ms = legalMoves(p.board, p.turn); if (!ms.length) break; p = jogar(p, ms[(k * 7 + n * 3) % ms.length]); expect(p.board.every((v, i) => !!v === !!p.ids[i])).toBe(true); }
      expect(k).toBeLessThan(400);
    }
  });
});
describe('Caça-palavras', () => {
  it('cada nível coloca todas as palavras no quadro', () => {
    for (const level of LEVELS) for (let n = 0; n < 5; n++) {
      const { grid, words, size } = makePuzzle(level);
      expect(words).toHaveLength(level.count);
      const all = new Set<string>();
      for (let a = 0; a < size * size; a++) for (let b = 0; b < size * size; b++) all.add(line(a, b, size).map((i) => grid[i]).join(''));
      for (const w of words) expect(all.has(w)).toBe(true);
    }
  });
});

describe('Jogo da Onça', () => {
  it('tem 31 pontos, 14 cercadores e a onça captura saltando', () => {
    expect(POINTS).toHaveLength(31);
    const g = start();
    expect(g.guards).toHaveLength(14);
    expect(moves(g).length).toBeGreaterThan(0);
    const jump = moves({ jaguar: 12, guards: [7], turn: 'onca', taken: 0 }).find((m) => m.taken.length);
    expect(jump).toEqual({ from: 12, to: 2, taken: [7] });
    expect(best(oncaApply(g, moves(g)[0]), 3)).toBeDefined();
  });
});
describe('Pinball', () => {
  it('a bola lançada entra na mesa, marca pontos e a partida termina', () => {
    const t = newTable();
    let entrou = false;
    for (let ball = 0; ball < 3; ball++) {
      t.charging = true; t.charge = 0.6; release(t);
      for (let i = 0; i < 60 * 90 && t.live; i++) { step(t, 1 / 60, () => {}); if (!t.inLane) entrou = true; expect(Number.isFinite(t.x + t.y)).toBe(true); }
    }
    expect(entrou).toBe(true);
    expect(t.score).toBeGreaterThan(0);
  });
});

describe('Plantão 24 horas', () => {
  it('guarda a melhor nota e calcula as estrelas', () => {
    const n = gravar(gravar({}, 'rendicao', 3), 'rendicao', 1);
    expect(n.rendicao).toBe(3);
    expect(porErros(0)).toBe(3);
    expect(porTempo(1, 45)).toBe(1);
  });
});
