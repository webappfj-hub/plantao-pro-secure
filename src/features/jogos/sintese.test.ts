import { describe, expect, it } from 'vitest';
import { caixaDe } from '@/features/jogos/cambio';
import { RONCOS } from '@/features/jogos/roncos';
import { explosoes, laco, rotacoes, TAXA, vozDaMarcha } from '@/features/jogos/sintese';

const QUEIMA = Object.keys(RONCOS).filter((id) => RONCOS[id].tipo === 'queima');
const semente = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
/** Quanto do som está no agudo: diferença entre amostras vizinhas sobre o nível. */
const agudo = (x: Float32Array) => { let d = 0, e = 0; for (let i = 1; i < x.length; i++) { d += (x[i] - x[i - 1]) ** 2; e += x[i] ** 2; } return Math.sqrt(d / e); };
describe('som do motor', () => {
  it('grava da marcha lenta ao fim do conta-giros, em ciclos inteiros', () => {
    for (const id of QUEIMA) {
      const r = rotacoes(id); expect(r[0] / RONCOS[id].lenta).toBeCloseTo(1, 2); expect(r[r.length - 1] / (caixaDe(id).mil * 1000)).toBeCloseTo(1, 2);
      for (const rpm of [r[0], r[4]]) { const n = (laco(RONCOS[id], rpm, true).length * rpm) / (120 * TAXA); expect(Math.abs(n - Math.round(n)), id).toBeLessThan(1e-3); }
    }
  });
  it('cada cilindro explode uma vez por ciclo', () => { for (const id of QUEIMA) expect(explosoes(RONCOS[id])).toHaveLength(RONCOS[id].cil); });
  it('acelerando é mais aberto que aliviando, sem estalo na emenda nem estouro de volume', () => {
    for (const id of QUEIMA) { const rpm = rotacoes(id)[3], on = laco(RONCOS[id], rpm, true, semente()), off = laco(RONCOS[id], rpm, false, semente()); expect(agudo(on), id).toBeGreaterThan(agudo(off)); expect(Math.max(...on.map(Math.abs))).toBeLessThan(1.5); let salto = 0; for (let i = 1; i < on.length; i++) salto = Math.max(salto, Math.abs(on[i] - on[i - 1])); expect(Math.abs(on[0] - on[on.length - 1]), id).toBeLessThanOrEqual(salto * 1.1); }
  });
  it('cada marcha tem a sua voz: a curta mais aberta, a longa mais cheia', () => { for (let m = 2; m <= 6; m++) { const a = vozDaMarcha(m - 1, 6), b = vozDaMarcha(m, 6); expect(b.brilho).toBeLessThan(a.brilho); expect(b.cheio).toBeGreaterThan(a.cheio); expect(b.dentes).toBeLessThan(a.dentes); } });
});
