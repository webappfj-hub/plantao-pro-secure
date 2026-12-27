import { describe, expect, it } from 'vitest';
import { CARROS, MOTOS, PROVAS } from '@/features/jogos/garagem';
import { caixaDe, criarCambio, limites, torque } from '@/features/jogos/cambio';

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
  it('no automático nenhum veículo encosta no vermelho, passa por todas as marchas e não fica trocando à toa', () => {
    for (const q of [...CARROS, ...MOTOS]) for (const turbo of [false, true]) {
      const c = criarCambio(q.id); if (c.marchas < 2) continue; const topo = 100, alvo = turbo ? 100 : 74.4; let vel = 0, maior = 0, trocas = 0, antes = 1; const vistas = new Set<number>();
      for (let t = 0; t < 20; t += DT) { c.passo(DT, { vel, topo, acelera: true, freia: false, manual: false }); vel += (alvo - vel) * Math.min(1, DT * 1.05); maior = Math.max(maior, c.giro); if (c.marcha !== antes) trocas++; antes = c.marcha; vistas.add(c.marcha); if (!turbo && t > 12) expect(c.giro).toBeLessThan(0.72); }
      expect(maior).toBeLessThan(0.87); expect(vistas.size).toBe(c.marchas); expect(trocas).toBe(c.marchas - 1);
      for (let t = 0; t < 12; t += DT) { c.passo(DT, { vel, topo, acelera: false, freia: true, manual: false }); vel = Math.max(0, vel - 14 * DT); expect(c.giro).toBeLessThan(0.87); } expect(c.marcha).toBe(1);
    }
  });
  it('no limite da marcha o motor corta, mas a de cima entra sozinha e ninguém fica preso', () => {
    let cortou = false; const { c, vel } = correr('cb650', 16, true, (q) => { cortou ||= q.corta; }); expect(cortou).toBe(true); expect(c.marcha).toBeGreaterThan(3); expect(vel).toBeGreaterThan(30);
  });
  it('nenhuma marcha deixa a força abaixo da do automático', () => { for (let u = 0; u < 1.3; u += 0.05) expect(torque(u)).toBeGreaterThanOrEqual(1); });
  it('trocar na hora certa chega antes do automático', () => {
    const boas: string[] = [], m = correr('cb650', 14, true, (c) => { if (c.dica === 1) boas.push(c.sobe()); }), a = correr('cb650', 14, false);
    expect(boas.length).toBeGreaterThan(2); expect(boas.every((b) => b === 'perfeita')).toBe(true); expect(m.quando).toBeLessThan(a.quando);
  });
  it('marcha alta em baixa velocidade engasga e pede para reduzir', () => {
    const c = criarCambio('serie3'); for (let i = 0; i < 4; i++) c.sobe();
    for (let i = 0; i < 30; i++) c.passo(DT, { vel: 15, topo: 49, acelera: true, freia: false, manual: true });
    expect(c.afoga).toBe(true); expect(c.dica).toBe(-1); expect(c.forca).toBeGreaterThanOrEqual(1);
  });
  it('no fim de qualquer marcha dá para reduzir uma, da segunda para cima da primeira', () => {
    for (const id of ['gt3', 'popular', 'biz']) { const c = criarCambio(id), l = limites(c.marchas); for (let i = 1; i < c.marchas; i++) c.sobe(); for (let i = c.marchas - 1; i > 1; i--) expect(c.desce(l[i] * 49 * 0.95, 49)).toBe('reduziu'); }
  });
  it('não reduz quando estouraria o giro', () => {
    const c = criarCambio('serie3'); c.sobe(); c.sobe(); expect(c.desce(40, 49)).toBe('alta'); expect(c.marcha).toBe(3); expect(c.desce(18, 49)).toBe('reduziu'); expect(c.desce(10, 49)).toBe('reduziu'); expect(c.desce(10, 49)).toBe('primeira');
  });
  it('elétrica não tem marcha para trocar', () => { const c = criarCambio('gts'); expect(c.sobe()).toBe('direta'); expect(correr('gts', 6, true).c.corta).toBe(false); });
});
