import { describe, expect, it } from 'vitest';
import { criarCombate, type Fugitivo } from './combate';
import { EQUIPES, guiarRivais, largar, LINHA, naVolta, posicao, tabela, VOLTA } from './circuito';

const fuga = (d: number, x = 0): Fugitivo => ({ d, x, alvoX: x, v: 34, esquiva: 0, desvio: 0, tonto: 0, escudo: 0 });
const anda = (f: Fugitivo, dt: number) => { f.x += Math.sign(f.alvoX - f.x) * Math.min(Math.abs(f.alvoX - f.x), 5.6 * dt); };
describe('perseguição em fases', () => {
  it('de perto e alinhado o foguete acerta; de longe o fugitivo desvia', () => {
    for (const [d, acerta] of [[13, true], [45, false]] as const) { const c = criarCombate(0, () => 0), f = fuga(d); c.etapa = 2; c.disparar(0); let ok = false; for (let i = 0; i < 90; i++) { ok ||= c.passo(0.02, f, 0, 34, []).some((e) => e.que === 'acerto'); anda(f, 0.02); } expect(ok).toBe(acerta); }
  });
  it('quebra a defesa, passa para a fase 3 e o acerto seguinte prende', () => {
    const c = criarCombate(4), f = fuga(20); expect(c.defesa).toBe(5); for (let i = 0; i < 4; i++) { f.escudo = 0; c.acertar(f); } expect(c.acertar(f)).toEqual([]); f.escudo = 0; expect(c.etapa).toBe(2);
    expect(c.acertar(f).some((e) => e.que === 'fase')).toBe(true); expect(c.etapa).toBe(3); expect(c.acertar(f)[0].que).toBe('abatido');
  });
  it('três foguetes por vez, com recarga', () => {
    const c = criarCombate(0); expect([1, 2, 3, 4].map(() => c.disparar(0))).toEqual([true, true, true, false]); for (let i = 0; i < 200; i++) c.passo(0.02, fuga(200), 0, 34, []); expect(c.disparar(0)).toBe(true);
  });
  it('tachinha fura só quem passa por cima; bomba fere só quem está perto', () => {
    for (const [tipo, que] of [['tacha', 'furou'], ['bomba', 'bomba']] as const) for (const x of [0, 3.4]) { const c = criarCombate(0), f = fuga(300); c.armadilhas.push({ tipo, z: 30, x: 0, t: 0, v: 0, usada: false }); const ev = Array.from({ length: 100 }, () => c.passo(0.02, f, x, 34, [])).flat().filter((e) => e.que === que); if (tipo === 'tacha') expect(ev.length).toBe(x ? 0 : 1); else expect(ev.map((e) => (e.que === 'bomba' ? e.dano : 0))).toEqual([x ? 0 : 16]); }
  });
  it('nunca joga tachinha ou bomba sem distância para reagir', () => {
    const c = criarCombate(7), f = fuga(20); c.etapa = 3; for (let i = 0; i < 3000; i++) for (const e of c.passo(0.02, f, 0, 34, [])) if (e.que === 'largou') expect(e.tipo).toBe('gas');
  });
});
describe('corrida em circuito', () => {
  it('conta voltas a partir da linha', () => { expect(naVolta(0, 3).volta).toBe(1); expect(naVolta(LINHA + VOLTA * 1.5, 3)).toEqual({ volta: 2, parte: 0.5 }); expect(naVolta(LINHA + VOLTA * 9, 3).volta).toBe(3); });
  it('rivais completam a prova sem atravessar uns aos outros nem a obra', () => {
    const r = largar(37, 3), fim = LINHA + VOLTA * 3, eu = { s: 0, x: 0, v: 36 }; let t = 0;
    while (r.some((o) => o.fim === null) && t < 300) { t += 0.02; eu.s += eu.v * 0.02; guiarRivais(r, eu, [], fim, t, 0.02); for (const a of r) for (const b of r) if (a !== b) expect(Math.abs(a.s - b.s) < 2.6 && Math.abs(a.x - b.x) < 1.2).toBe(false); }
    expect(t).toBeLessThan(200); expect(tabela(r, 118, fim)).toHaveLength(EQUIPES.length + 1); expect(posicao(r, 1e6)).toBe(1);
  });
});
