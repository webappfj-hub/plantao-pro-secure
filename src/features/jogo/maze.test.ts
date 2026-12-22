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
