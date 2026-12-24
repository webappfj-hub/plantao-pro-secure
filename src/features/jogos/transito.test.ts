import { describe, expect, it } from 'vitest';
import { FAIXA, guiarTransito, novoVeic, type Veic } from './transito';

const rodar = (c: Veic[], sirene: boolean, s: number, x = 0) => { for (let t = 0; t < s; t += 0.02) guiarTransito(c, [], x, sirene, 20, 0.02); };
describe('trânsito da perseguição', () => {
  it('com a sirene, os três carros da frente liberam a faixa do meio', () => {
    for (let n = 0; n < 40; n++) { const c = [novoVeic(40, 0, 20, 0, 0), novoVeic(58, 1, 20, 0, 0), novoVeic(76, -1, 20, 0, 0)]; rodar(c, true, 4); expect(c.every((o) => Math.abs(o.x) > 3)).toBe(true); }
  });
  it('sem a sirene, o carro da faixa ao lado fecha a passagem', () => {
    const c = [novoVeic(45, 1, 20, 0, 0)]; rodar(c, false, 4); expect(Math.abs(c[0].x)).toBeLessThan(0.3);
  });
  it('ao desligar a sirene, quem abriu volta para a pista', () => {
    const c = [novoVeic(40, 1, 20, 0, 0)]; rodar(c, true, 3); expect(c[0].x).toBeGreaterThan(5); rodar(c, false, 0.5); expect(c[0].alvoX).toBe(FAIXA);
  });
  it('desvia da obra antes dos cones', () => {
    const c = [novoVeic(20, 1, 20, 0, 0)], ob = [{ z: 50, x: FAIXA, batida: false }]; for (let t = 0; t < 1.6; t += 0.02) { guiarTransito(c, ob, 0, false, 20, 0.02); ob[0].z -= 20 * 0.02; } expect(Math.abs(c[0].x - FAIXA)).toBeGreaterThan(2);
  });
});
