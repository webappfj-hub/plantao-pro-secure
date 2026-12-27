import { describe, expect, it } from 'vitest';
import { CARROS, familia, mesmaCor, MOTOS } from './garagem';

describe('cores dos dois jogadores', () => {
  it('seja qual for a cor do jogador 1, sobra uma diferente em todo veículo', () => { for (const lista of [CARROS, MOTOS]) for (const a of lista) for (const c of a.cores) for (const b of lista) expect(b.cores.some((k) => !mesmaCor(k.nome, c.nome))).toBe(true); });
  it('junta os nomes da mesma cor', () => { expect(mesmaCor('Vermelho', 'Vermelha')).toBe(true); expect(mesmaCor('Preta e verde', 'Verde')).toBe(true); expect(mesmaCor('Prata', 'Branco')).toBe(true); expect(familia('Azul')).not.toBe(familia('Preto')); });
});
