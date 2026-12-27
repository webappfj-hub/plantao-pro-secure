import { describe, expect, it } from 'vitest';
import { criarPiloto } from './pilotagem';
import { LINHA, mapa, tracado, VOLTA } from './circuito';
import { PROVAS } from './garagem';
import { TRACADOS } from './tracados';

const pontos = (n: number) => Array.from({ length: 280 }, (_, i) => tracado(LINHA + i * 5, n));
describe('Traçado das pistas', () => {
  it('cada prova tem o seu desenho, com curva para os dois lados', () => { expect(TRACADOS.length).toBe(PROVAS.length); expect(new Set(TRACADOS.map((t) => JSON.stringify(t))).size).toBe(PROVAS.length); PROVAS.forEach((_, n) => { const c = pontos(n); expect(Math.max(...c)).toBeGreaterThan(1.3); expect(Math.min(...c)).toBeLessThan(-0.6); }); });
  it('as pistas só de curvas quase não têm reta', () => PROVAS.forEach((p, n) => { const reta = pontos(n).filter((c) => Math.abs(c) < 0.15).length / 280; if (/só curvas/.test(p.nome)) expect(reta).toBeLessThan(0.12); else expect(reta).toBeGreaterThan(0.12); }));
  it('a curva entra e sai aos poucos e se repete em toda volta', () => PROVAS.forEach((_, n) => { const c = pontos(n); c.forEach((v, i) => expect(Math.abs(v - c[(i + 1) % 280])).toBeLessThan(0.75)); expect(tracado(LINHA + 333, n)).toBeCloseTo(tracado(LINHA + 333 + VOLTA * 2, n), 6); }));
  it('o mapa fecha a volta', () => PROVAS.forEach((_, n) => { const m = mapa(n), a = m[0], b = m[m.length - 1]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(6); }));
});

describe('dirigir nas curvas', () => {
  it.each([false, true])('dá para completar toda pista no teclado, sem encostar na defensa (motos: %s)', (duas) => {
    TRACADOS.forEach((_, fase) => {
      const p = criarPiloto({ vel: 46, esc: 1, giro: 1, nitro: 1, duas, maxima: duas ? 0.84 : 0.84, chuva: false, x: 0, curvaDe: (s) => tracado(s, fase) }); let bateu = 0, longe = 0;
      for (let i = 0; i < 60 * 45; i++) { const mira = p.x + p.vx * 0.25; for (const a of p.passo(1 / 60, { esq: mira > 0.6, dir: mira < -0.6, gas: true, freio: false, nitro: false, ultima: 0 })) if (a === 'defensa') bateu++; longe = Math.max(longe, Math.abs(p.x)); }
      expect({ fase, bateu }).toEqual({ fase, bateu: 0 }); expect(longe).toBeLessThan(5);
    });
  });
});
