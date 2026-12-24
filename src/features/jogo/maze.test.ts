import { beforeEach, describe, expect, it } from 'vitest';
import { LEVELS, buildLevel, distances, readStars, saveStars, starsFor } from './maze';

describe('Ronda Noturna', () => {
  beforeEach(() => localStorage.clear());
  it('todos os níveis têm solução: postos, pilhas e saída são alcançáveis', () => {
    for (let n = 1; n <= LEVELS; n++) {
      const l = buildLevel(n), d = distances(l.wall, l.start);
      expect(l.posts.length).toBeGreaterThanOrEqual(2);
      for (const c of [...l.posts, ...l.packs, l.exit]) expect(d[c.y][c.x]).toBeGreaterThan(0);
      expect(new Set([...l.posts, ...l.packs, l.exit].map((c) => `${c.x},${c.y}`)).size).toBe(l.posts.length + l.packs.length + 1);
    }
  });
  it('toda sala tem de uma a duas portas de verdade, com passagem dos dois lados', () => {
    for (const aspect of [0.6, 1, 2.2]) for (let n = 1; n <= LEVELS; n++) {
      const l = buildLevel(n, aspect), d = distances(l.wall, l.start);
      expect(l.salas.length).toBeGreaterThan(0);
      l.salas.forEach((s, i) => {
        const p = l.portas.filter((q) => q.sala === i); expect(p.length).toBeGreaterThan(0);
        for (let y = -1; y < 4; y++) for (let x = -1; x < 4; x++) { const dentro = x >= 0 && x < 3 && y >= 0 && y < 3, livre = !l.wall[s.y + y][s.x + x]; expect(livre).toBe(dentro || p.some((q) => q.x === s.x + x && q.y === s.y + y)); }
        expect(l.exit.x >= s.x && l.exit.x < s.x + 3 && l.exit.y >= s.y && l.exit.y < s.y + 3).toBe(false);
      });
      for (const p of l.portas) { const [a, b] = p.eixo === 'x' ? [1, 0] : [0, 1]; for (const k of [-1, 1]) expect(d[p.y + b * k][p.x + a * k]).toBeGreaterThanOrEqual(0); for (const k of [-1, 1]) expect(l.wall[p.y + a * k][p.x + b * k]).toBe(true); }
    }
  });
  it('fica mais difícil e repete o mesmo mapa', () => {
    expect(buildLevel(20).size).toBeGreaterThan(buildLevel(1).size);
    expect(buildLevel(7)).toEqual(buildLevel(7));
  });
  it('guarda a melhor marca', () => {
    expect(starsFor(50, 100)).toBe(3); expect(starsFor(25, 100)).toBe(2); expect(starsFor(1, 100)).toBe(1);
    saveStars(2, 3); saveStars(2, 1);
    expect(readStars()).toEqual([0, 3]);
  });
});

describe('Ronda Noturna em tela larga ou em pé', () => {
  it('o mapa acompanha a janela e continua com solução', () => {
    for (const aspect of [0.6, 2.2]) for (let n = 1; n <= LEVELS; n++) {
      const l = buildLevel(n, aspect), d = distances(l.wall, l.start);
      expect(aspect > 1 ? l.w > l.h : l.h > l.w).toBe(true);
      for (const c of [...l.posts, ...l.packs, l.exit]) expect(d[c.y][c.x]).toBeGreaterThan(0);
      expect(l.posts.length).toBeGreaterThanOrEqual(2);
    }
  });
});
