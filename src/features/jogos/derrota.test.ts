import { describe, expect, it } from 'vitest';
import { guiarRivais, largar, LINHA, VOLTA } from './circuito';
import { distancia, julgar, volteia } from './derrota';
import { criarPiloto, PARADO } from './pilotagem';

const DT = 1 / 60, ficha = { vel: 45, esc: 1.3, giro: 1.1, nitro: 1, duas: false, chuva: false, x: 5, curvaDe: () => 0 }, topo = 45 + 6 * 1.3;
/** Fica parado `espera` segundos e depois corre; devolve quando perdeu, ou quanto demorou para alcançar alguém. */
const correr = (espera: number, voltas: number) => {
  const r = largar(45, 0), p = criarPiloto(ficha), fimS = LINHA + VOLTA * voltas; let parado = 0;
  for (let t = 0; t < 600; t += DT) {
    p.passo(DT, t < espera ? PARADO : { ...PARADO, gas: true, nitro: p.nitro > 0.5 || p.turbo }); parado = p.vel < 2 ? parado + DT : 0; guiarRivais(r, { s: p.s, x: p.x, v: p.vel }, [], fimS, t, DT);
    const d = julgar({ s: p.s, topo, parado }, r.map((o) => ({ nome: o.nome, s: o.s, v: o.ritmo, chegou: o.fim !== null })), fimS); if (d) return { perdeu: t, d };
    if (t > espera + 1 && r.some((o) => o.s < p.s)) return { alcancou: t - espera }; if (p.s >= fimS) return { chegou: t };
  } return {};
};
describe('quem fica parado', () => {
  it('perde quando leva uma volta e não alcança mais ninguém', () => { const q = correr(999, 3); expect(q.perdeu).toBeGreaterThan(25); expect(q.perdeu).toBeLessThan(50); expect(q.d!.voltas).toBe(1); expect(q.d!.motivo).toContain('1 volta'); });
  it('com muitas voltas pela frente ainda tem chance depois de levar uma', () => { expect(correr(999, 8).perdeu).toBeGreaterThan(correr(999, 3).perdeu!); });
  it('quanto mais tempo parado, mais demora para alcançar', () => { const a = correr(3, 8).alcancou ?? 999, b = correr(10, 8).alcancou ?? 999; expect(b).toBeGreaterThan(a * 1.5); expect(b).toBeGreaterThan(30); });
  it('o último que continua correndo não é tirado da corrida', () => { const q = correr(0, 3); expect(q.perdeu).toBeUndefined(); });
  it('os rivais desviam de quem está parado quando dão a volta nele', () => {
    const r = largar(45, 0), eu = { s: 0, x: 0, v: 0 }; let batidas = 0; for (let t = 0; t < 120; t += DT) { guiarRivais(r, eu, [], 1e9, t, DT); for (const o of r) { expect(o.v).toBeGreaterThanOrEqual(0); if (t > 5 && Math.abs(o.z) < 4 && Math.abs(o.x) < 1.6) batidas++; } } expect(r.every((o) => o.s > VOLTA * 2)).toBe(true); expect(batidas).toBeLessThan(10);
  });
});
describe('distância com voltas', () => { it('desconta as voltas e diz quantas são', () => { expect(volteia(VOLTA + 20)).toBe(20); expect(volteia(-VOLTA + 20)).toBe(20); expect(distancia(VOLTA + 200)).toBe('1 volta e 200 m à frente'); expect(distancia(-30)).toBe('30 m atrás'); }); });
