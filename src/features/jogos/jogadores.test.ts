import { describe, expect, it } from 'vitest';
import { nomear } from '@/features/jogos/jogadores';

describe('nomes dos jogadores', () => {
  it('sem nome usa o padrão, e com nome tira os espaços das pontas', () => { expect(nomear(['', ''], false)[0]).toBe('Você'); expect(nomear(['', '  '], true)).toEqual(['Jogador 1', 'Jogador 2']); expect(nomear([' Ana ', 'Rui'], true)).toEqual(['Ana', 'Rui']); });
  it('não repete nome de jogador nem de rival', () => { expect(nomear(['Ana', 'ana'], true)).toEqual(['Ana', 'ana 2']); expect(nomear(['Onça 8', ''], true, ['Onça 8'])).toEqual(['Onça 8 2', 'Jogador 2']); });
});
