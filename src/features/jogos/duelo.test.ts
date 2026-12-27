import { describe, expect, it } from 'vitest';
import { EQUIPES, guiarRivais, largar } from '@/features/jogos/circuito';
import { criarDuelo, LEVANTA, CONTATO, GOLPE, poseChute, TRANCO, tranco } from '@/features/jogos/duelo';

const cena = () => { const r = largar(34, 0); r.forEach((o, i) => { o.z = i ? 40 + i * 9 : 0; o.x = i ? 0 : 1.6; o.v = 30; o.descanso = 99; }); const d = criarDuelo(0, () => 0); d.imune = 0; return { r, d }; };

describe('duelo de motos', () => {
  it('derruba o rival no segundo empurrão e ele volta à corrida', () => {
    const { r, d } = cena();
    expect(d.empurrar(r, 0)?.que).toBe('acertou');
    expect(d.empurrar(r, 0)).toBeNull(); // ainda recarregando
    d.passo(r, 0, 0.7);
    expect(d.empurrar(r, 0)?.que).toBe('derrubou');
    expect(d.derrubados).toBe(1);
    const s = r[0].s; for (let t = 0; t < LEVANTA + 0.2; t += 0.05) guiarRivais(r, { s, x: -5, v: 30 }, [], 9999, t, 0.05);
    expect(r[0].queda).toBe(0); expect(r[0].imune).toBeGreaterThan(0); expect(r[0].s - s).toBeLessThan(45);
    expect(Math.abs(r[0].x)).toBeLessThan(7);
  });
  it('revidar durante a ameaça derruba direto', () => { const { r, d } = cena(); r[0].mira = 0.4; expect(d.empurrar(r, 0)?.que).toBe('derrubou'); });
  it('o rival avisa antes de empurrar e quem não reage perde o equilíbrio até cair', () => {
    const { r, d } = cena(), tudo: string[] = [];
    for (let i = 0; i < 400 && !d.tombo; i++) { r[0].descanso = Math.min(r[0].descanso, 0); r[0].z = 0; r[0].x = 1.6; tudo.push(...d.passo(r, 0, 0.05).map((l) => l.que)); }
    expect(tudo[0]).toBe('mira'); expect(tudo).toContain('levou'); expect(tudo[tudo.length - 1]).toBe('caiu');
  });
  it('sair de perto escapa do empurrão', () => { const { r, d } = cena(); r[0].mira = 0.05; expect(d.passo(r, -5, 0.1)[0].que).toBe('escapou'); expect(d.equil).toBe(1); });
  it('não acerta quem está longe nem quem já caiu', () => { const { r, d } = cena(); r[0].z = 6; expect(d.empurrar(r, 0)).toBeNull(); r[0].z = 0; r[0].queda = 1; d.recarga = 0; expect(d.empurrar(r, 0)).toBeNull(); expect(r).toHaveLength(EQUIPES.length); });
  it('o chute é um movimento só: começa e acaba parado, estica no contato e nunca dá salto', () => {
    expect(poseChute(GOLPE).estica).toBe(0); expect(poseChute(GOLPE - CONTATO).estica).toBeCloseTo(1, 5); expect(poseChute(0)).toEqual({ arma: 0, estica: 0, corpo: -0 });
    let a = poseChute(GOLPE); for (let t = GOLPE; t > 0; t -= 1 / 120) { const b = poseChute(t); expect(Math.abs(b.estica - a.estica)).toBeLessThan(0.14); expect(Math.abs(b.arma - a.arma)).toBeLessThan(0.18); a = b; } expect(a.arma + a.estica).toBeLessThan(0.01);
  });
  it('quem leva balança para fora só depois do contato e volta ao prumo', () => { expect(tranco(TRANCO)).toBe(0); expect(tranco(TRANCO - CONTATO - 0.1)).toBeLessThan(-0.1); expect(tranco(-(TRANCO - CONTATO - 0.1))).toBeGreaterThan(0.1); expect(Math.abs(tranco(0.001))).toBeLessThan(0.03); });
});
