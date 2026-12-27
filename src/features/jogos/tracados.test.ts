import { describe, expect, it } from 'vitest';
import { criarPiloto, PARADO } from './pilotagem';
import { LINHA, mapa, tracado, VOLTA } from './circuito';
import { PROVAS } from './garagem';
import { TRACADOS, volanteDoMouse } from './tracados';

const pontos = (n: number) => Array.from({ length: 280 }, (_, i) => tracado(LINHA + i * 5, n));
describe('Traçado das pistas', () => {
  it('cada prova tem o seu desenho, com curva para os dois lados', () => { expect(TRACADOS.length).toBe(PROVAS.length); expect(new Set(TRACADOS.map((t) => JSON.stringify(t))).size).toBe(PROVAS.length); PROVAS.forEach((_, n) => { const c = pontos(n); expect(Math.max(...c)).toBeGreaterThan(1.3); expect(Math.min(...c)).toBeLessThan(-0.6); }); });
  it('as pistas só de curvas quase não têm reta', () => PROVAS.forEach((p, n) => { const reta = pontos(n).filter((c) => Math.abs(c) < 0.15).length / 280; if (/só curvas/.test(p.nome)) expect(reta).toBeLessThan(0.12); else expect(reta).toBeGreaterThan(0.12); }));
  it('a curva entra e sai aos poucos e se repete em toda volta', () => PROVAS.forEach((_, n) => { const c = pontos(n); c.forEach((v, i) => expect(Math.abs(v - c[(i + 1) % 280])).toBeLessThan(0.75)); expect(tracado(LINHA + 333, n)).toBeCloseTo(tracado(LINHA + 333 + VOLTA * 2, n), 6); }));
  it('o mapa fecha a volta', () => PROVAS.forEach((_, n) => { const m = mapa(n), a = m[0], b = m[m.length - 1]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(6); }));
});

describe('quem guia é quem joga', () => {
  const novo = (fase: number, duas: boolean, giro: number, chuva = false, esc = 1.35) => criarPiloto({ vel: 34 * esc, esc, giro, nitro: 1, duas, maxima: 0.84, chuva, x: 0, curvaDe: (s) => tracado(s, fase) });
  const guiando = (p: ReturnType<typeof criarPiloto>, nitro = false) => { const mira = p.x + (p.vx + p.sai) * 0.22; return { esq: mira > 0.5, dir: mira < -0.5, gas: true, freio: false, nitro, ultima: 0 }; };
  const rodar = (p: ReturnType<typeof criarPiloto>, vira: boolean) => { let bateu = 0; for (let i = 0; i < 6000 && p.s < LINHA + VOLTA; i++) for (const a of p.passo(1 / 60, vira ? guiando(p) : { ...PARADO, gas: true })) if (a === 'defensa') bateu++; return bateu; };
  it.each([false, true])('sem virar, o veículo sai da pista em todas elas e perde tempo (motos: %s)', (duas) => {
    TRACADOS.forEach((_, fase) => { const p = novo(fase, duas, 1.1), g = novo(fase, duas, 1.1); let t = 0; for (; g.s < LINHA + VOLTA && t < 6000; t++) { g.passo(1 / 60, guiando(g)); p.passo(1 / 60, { ...PARADO, gas: true }); } expect({ fase, atras: g.s - p.s > 60 }).toEqual({ fase, atras: true }); expect(rodar(novo(fase, duas, 1.1), false)).toBeGreaterThan(1); });
  });
  it.each([[false, 0.98, false], [true, 0.98, false], [false, 1.04, true], [true, 1.04, true], [true, 1.2, false]])('virando no teclado, dá para fazer toda curva sem encostar (motos: %s, direção %s, chuva: %s)', (duas, giro, chuva) => {
    TRACADOS.forEach((_, fase) => expect({ fase, bateu: rodar(novo(fase, duas, giro, chuva), true) }).toEqual({ fase, bateu: 0 }));
  });
  it('o mouse parado no meio não vira', () => { expect(volanteDoMouse(0.03)).toBeCloseTo(0); expect(volanteDoMouse(-1)).toBe(-1); expect(volanteDoMouse(0.3)).toBeCloseTo(0.5); });
});
