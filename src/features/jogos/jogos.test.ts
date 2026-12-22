import { describe, expect, it } from 'vitest';
import { gravar, liberada, porErros, porTempo } from './plantao';
import { POINTS, apply as oncaApply, best, moves, start } from './onca';
import { newTable, release, step } from './pinball';
import { apply, bestMove, legalMoves, newBoard } from './damas';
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
  it('libera uma fase por vez e guarda a melhor nota', () => {
    expect(liberada({}, 0)).toBe(true);
    expect(liberada({}, 1)).toBe(false);
    const n = gravar(gravar({}, 'rendicao', 3), 'rendicao', 1);
    expect(n.rendicao).toBe(3);
    expect(liberada(n, 1)).toBe(true);
    expect(porErros(0)).toBe(3);
    expect(porTempo(1, 45)).toBe(1);
  });
});
