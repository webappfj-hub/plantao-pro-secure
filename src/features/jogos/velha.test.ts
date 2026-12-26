import { describe, expect, it } from 'vitest';
import { joga, lances, nova, NIVEIS, pensa, podeEm, resultado, vaiSumir, type Tipo, type Velha } from './velha';

const sequencia = (tipo: Tipo, casas: number[]) => casas.reduce(joga, nova(tipo));
const partida = (tipo: Tipo, a: number, b: number) => { let j: Velha = nova(tipo); while (!resultado(j)) { const i = pensa(j, j.vez === 1 ? a : b); expect(podeEm(j, i)).toBe(true); j = joga(j, i); } return resultado(j)!.v; };

describe('Jogo da Velha', () => {
  it('reconhece vitória e empate no clássico', () => {
    expect(resultado(sequencia('classico', [0, 3, 1, 4, 2]))).toEqual({ v: 1, linha: [0, 1, 2] });
    expect(resultado(sequencia('classico', [0, 1, 2, 4, 3, 5, 7, 6, 8]))).toEqual({ v: 0, linha: [] });
  });
  it('no infinito, a quarta marca apaga a mais antiga', () => {
    const j = sequencia('infinito', [0, 1, 4, 2, 5, 3]);
    expect(vaiSumir(j)).toBe(0);
    expect(podeEm(j, 0)).toBe(false);
    const k = joga(j, 7);
    expect(k.c[0]).toBe(0);
    expect(k.c.filter((x) => x === 1)).toHaveLength(3);
  });
  it('no grande, precisa de quatro em linha', () => {
    expect(resultado(sequencia('grande', [0, 5, 1, 6, 2]))).toBeNull();
    expect(resultado(sequencia('grande', [0, 5, 1, 6, 2, 7, 3]))?.linha).toEqual([0, 1, 2, 3]);
  });
  it('no super, a casa jogada manda o outro para o quadro', () => {
    const j = joga(nova('super'), 4 * 9 + 2);
    expect(j.alvo).toBe(2);
    expect(lances(j)).toEqual([18, 19, 20, 21, 22, 23, 24, 25, 26]);
    const g = { ...nova('super'), donos: [1, 0, 0, 0, 0, 0, 0, 0, 0] };
    expect(joga(g, 9).alvo).toBe(-1);
  });
  it('no difícil, o computador não perde no clássico e termina todos os tabuleiros', () => {
    for (let n = 0; n < 12; n++) expect(partida('classico', 0, 2)).not.toBe(1);
    for (const { tipo, dif } of NIVEIS) partida(tipo, 0, dif);
  }, 60000);
});
