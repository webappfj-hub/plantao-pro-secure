import { describe, expect, it } from 'vitest';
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
