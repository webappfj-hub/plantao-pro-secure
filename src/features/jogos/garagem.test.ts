import { describe, expect, it } from 'vitest';
import { CARROS, familia, mesmaCor, MOTOS, nomesRivais } from './garagem';

describe('cores dos dois jogadores', () => {
  it('seja qual for a cor do jogador 1, sobra uma diferente em todo veículo', () => { for (const lista of [CARROS, MOTOS]) for (const a of lista) for (const c of a.cores) for (const b of lista) expect(b.cores.some((k) => !mesmaCor(k.nome, c.nome))).toBe(true); });
  it('junta os nomes da mesma cor', () => { expect(mesmaCor('Vermelho', 'Vermelha')).toBe(true); expect(mesmaCor('Preta e verde', 'Verde')).toBe(true); expect(mesmaCor('Prata', 'Branco')).toBe(true); expect(familia('Azul')).not.toBe(familia('Preto')); });
});

describe('nomes dos rivais', () => {
  it('cada rival leva o nome do próprio veículo, sem repetir e sem nome de cidade', () => { for (const lista of [CARROS, MOTOS]) for (const q of lista) for (const leve of [true, false]) { const n = nomesRivais(lista, q, leve); expect(new Set(n).size).toBe(5); expect(n[0]).toBe(`${q.nome} 27`); expect(n.join()).not.toMatch(/Juruá|Purus|Aquiri|Feijó|Brasiléia/); } });
});
