import { describe, expect, it } from 'vitest';
import { AGENDA, assign, newShift, rest, step as turno } from './plantao';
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
  it('tem a rotina pedida e termina entregue quando tudo é atendido', () => {
    const titles = AGENDA.map((d) => d.title);
    for (const t of ['Café da manhã', 'Almoço', 'Janta', 'Ceia', 'Medicação', 'Escola', 'Atendimento técnico', 'Conselho disciplinar', 'Solário', 'Revista estrutural', 'Saída externa', 'Lavagem da viatura', 'Irrigação da horta', 'Educação física', 'Ronda noturna', 'Rendição do plantão']) expect(titles).toContain(t);
    const s = newShift(1);
    for (let i = 0; i < 20000 && !s.over; i++) {
      s.agents.forEach((a, n) => { if (a.task === null && a.energy < 30) rest(s, n); });
      s.tasks.filter((t) => t.agent === null).forEach((t) => assign(s, t.id));
      turno(s, 0.05);
    }
    expect(s.over).toBe(true);
    expect(s.rotina).toBeGreaterThan(0);
    expect(s.seguranca).toBeGreaterThan(0);
    console.log('plantao', s.done, s.lost, AGENDA.length, Math.round(s.t));
  });
  it('sem ninguém atender, a unidade sofre intervenção', () => {
    const s = newShift(1);
    for (let i = 0; i < 20000 && !s.over; i++) turno(s, 0.05);
    expect(Math.min(s.rotina, s.seguranca)).toBe(0);
  });
});
