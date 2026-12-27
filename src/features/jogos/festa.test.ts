import { describe, expect, it } from 'vitest';
import { FESTA, comemorar, criarEmpinada, criarGestos } from './festa';

describe('comemoração', () => {
  it('começa e termina de frente, com a pose no lugar', () => {
    for (const moto of [true, false]) {
      const a = comemorar(0, moto), b = comemorar(moto ? FESTA.moto : FESTA.carro, moto);
      for (const q of [a, b]) { expect(Math.abs(q.empina)).toBeLessThan(0.001); expect(Math.abs(q.x)).toBeLessThan(0.001); expect(Math.abs(q.z)).toBeLessThan(0.001); expect(Math.cos(q.giro)).toBeCloseTo(1); expect(q.fumaca).toBe(0); }
      expect(a.bracos).toEqual([0, 0]); expect(b.bracos[0]).toBe(1); expect(b.vel).toBe(0);
    }
  });
  it('a moto empina e o carro dá cavalo de pau, sem saltos', () => {
    let alto = 0, antes = comemorar(0, true); for (let t = 0; t < FESTA.moto; t += 1 / 60) { const q = comemorar(t, true); alto = Math.max(alto, q.empina); expect(Math.abs(q.empina - antes.empina)).toBeLessThan(0.05); expect(Math.abs(q.giro - antes.giro)).toBeLessThan(0.12); antes = q; }
    expect(alto).toBeGreaterThan(0.7); expect(comemorar(FESTA.carro, false).giro).toBeCloseTo(Math.PI * 6);
  });
});

describe('empinada', () => {
  it('sai só em algumas arrancadas e nunca em duas seguidas', () => {
    let n = 7; const sorte = () => (n = (n * 16807) % 2147483647) / 2147483647, e = criarEmpinada(sorte), foi: boolean[] = [];
    for (let k = 0; k < 200; k++) { let sobe = false; for (let i = 0; i < 120; i++) sobe = e(true, true, 1 / 60) > 0 || sobe; e(false, true, 1 / 60); foi.push(sobe); }
    const q = foi.filter(Boolean).length; expect(q).toBeGreaterThan(40); expect(q).toBeLessThan(100); expect(foi.some((v, i) => v && foi[i + 1])).toBe(false);
  });
  it('desce ao largar o turbo ou entrar na curva', () => { const e = criarEmpinada(() => 0); expect(e(true, true, 0.1)).toBeGreaterThan(0); expect(e(true, false, 0.1)).toBe(0); expect(e(true, true, 0.1)).toBe(0); });
});

it('os gestos se revezam e um não atropela o outro', () => {
  const g = criarGestos(), tipos: string[] = []; expect(g.passo(0.1).ergue).toBe(0);
  for (let i = 0; i < 3; i++) { expect(g.faz()).toBe(true); expect(g.faz()).toBe(false); tipos.push(g.passo(0.7).tipo); expect(g.passo(1).ergue).toBe(0); } expect(new Set(tipos).size).toBe(3);
});
