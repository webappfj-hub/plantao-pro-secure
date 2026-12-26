import { describe, expect, it } from 'vitest';
import { CARROS, MOTOS, PROVAS } from '@/features/jogos/garagem';
import { caixaDe, criarCambio, limites } from '@/features/jogos/cambio';

const DT = 1 / 60;
/** Anda como o jogo: a velocidade busca o topo da pista e respeita a marcha. */
function correr(id: string, s: number, manual: boolean, piloto: (c: ReturnType<typeof criarCambio>) => void = () => {}, turbo = false) {
  const c = criarCambio(id), topo = 49, alvo = turbo ? topo : 34; let vel = 8, quando = 99;
  for (let t = 0; t < s; t += DT) { c.passo(DT, { vel, topo, acelera: true, freia: false, manual }); piloto(c); vel += (alvo - vel) * Math.min(1, DT * 0.75 * c.forca); if (manual && vel > c.limite) vel += (c.limite - vel) * Math.min(1, DT * 3); if (vel > alvo * 0.93) quando = Math.min(quando, t); }
  return { c, vel, quando };
}

describe('câmbio', () => {
  it('cada marcha tem o seu limite, sempre maior que o da anterior', () => {
    for (const n of [4, 5, 6, 7]) { const l = limites(n); expect(l).toHaveLength(n); l.slice(1).forEach((v, i) => expect(v).toBeGreaterThan(l[i])); expect(l[n - 1]).toBeCloseTo(1); }
  });
  it('todo veículo do menu tem caixa', () => { for (const q of [...CARROS, ...MOTOS]) expect(caixaDe(q.id)).toBeDefined(); expect(PROVAS.length).toBeGreaterThan(0); });
  it('o automático troca sozinho e não perde para o ritmo dos rivais', () => {
    const { c, vel } = correr('naked', 12, false); expect(vel).toBeGreaterThan(33); expect(c.marcha).toBeGreaterThan(3); expect(c.corta).toBe(false);
  });
  it('sem trocar, o manual fica preso na primeira, corta e esquenta', () => {
    const { c, vel } = correr('cb650', 8, true); expect(c.marcha).toBe(1); expect(vel).toBeLessThan(49 * 0.32); expect(c.corta).toBe(true); expect(c.quente).toBe(true); expect(c.dica).toBe(1);
  });
  it('trocar na hora certa chega antes do automático', () => {
    const boas: string[] = [], m = correr('cb650', 14, true, (c) => { if (c.dica === 1) boas.push(c.sobe()); }), a = correr('cb650', 14, false);
    expect(boas.length).toBeGreaterThan(2); expect(boas.every((b) => b === 'perfeita')).toBe(true); expect(m.quando).toBeLessThan(a.quando);
  });
  it('marcha alta em baixa velocidade engasga e pede para reduzir', () => {
    const c = criarCambio('serie3'); for (let i = 0; i < 4; i++) c.sobe();
    for (let i = 0; i < 30; i++) c.passo(DT, { vel: 15, topo: 49, acelera: true, freia: false, manual: true });
    expect(c.afoga).toBe(true); expect(c.dica).toBe(-1); expect(c.forca).toBeLessThan(0.65);
  });
  it('não reduz quando estouraria o giro', () => {
    const c = criarCambio('serie3'); c.sobe(); c.sobe(); expect(c.desce(40, 49)).toBe('alta'); expect(c.marcha).toBe(3); expect(c.desce(18, 49)).toBe('reduziu'); expect(c.desce(10, 49)).toBe('reduziu'); expect(c.desce(10, 49)).toBe('primeira');
  });
  it('elétrica não tem marcha para trocar', () => { const c = criarCambio('gts'); expect(c.sobe()).toBe('direta'); expect(correr('gts', 6, true).c.corta).toBe(false); });
});
