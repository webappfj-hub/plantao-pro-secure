import { describe, expect, it } from 'vitest';
import { guiarRivais, largar, LINHA, posicao, tabela, VOLTA } from './circuito';
import { julgar } from './derrota';
import { criarPiloto, PARADO } from './pilotagem';
import { criarProva, DURACOES, nomeDuracao } from './prova';

const DT = 1 / 60;
const correr = (duracao: number, anda: boolean) => {
  const q = criarProva(duracao), r = largar(45, 0), p = criarPiloto({ vel: 45, esc: 1.3, giro: 1.1, nitro: 1, duas: false, chuva: false, x: 0, curvaDe: () => 0 }); let zerou = 0, parado = 0;
  for (let t = 0; t < 900; t += DT) {
    p.passo(DT, anda ? { ...PARADO, gas: true, nitro: p.nitro > 0.5 || p.turbo } : PARADO); parado = p.vel < 2 ? parado + DT : 0; guiarRivais(r, { s: p.s, x: p.x, v: p.vel }, [], q.fim, t, DT);
    const lider = r.reduce((a, b) => (b.s > a.s ? b : a)), s = Math.max(lider.s, p.s); if (q.passo(t, s)) zerou = t;
    if (p.s >= q.fim) return { t, zerou, q, r, p }; const d = julgar({ s: p.s, topo: 53, parado }, r.map((o) => ({ nome: o.nome, s: o.s, v: o.ritmo, chegou: o.fim !== null })), q.previsto(t, s, lider.ritmo)); if (d) return { t, zerou, q, r, p, d };
  } throw new Error('a corrida não acabou');
};
describe('duração da corrida', () => {
  it('por voltas, a chegada já é conhecida na largada', () => { const q = criarProva(10); expect(q.fim).toBe(LINHA + VOLTA * 10); expect(q.voltas).toBe(10); expect(q.passo(9999, 50)).toBe(false); expect(q.fim).toBe(LINHA + VOLTA * 10); });
  it.each([[-5, 300], [-10, 600]])('por tempo (%s), o relógio zera na hora e a corrida acaba na volta em curso do líder', (d, s) => {
    const f = correr(d, true); expect(f.d).toBeUndefined(); expect(f.zerou).toBeGreaterThanOrEqual(s); expect(f.zerou).toBeLessThan(s + 0.1); expect(f.t - s).toBeLessThan(VOLTA / 45 + 8);
    expect((f.q.fim - LINHA) % VOLTA).toBe(0); expect(f.q.naVolta(f.p.s).volta).toBe(f.q.voltas); const l = tabela(f.r, f.t, f.q.fim); expect(l.every((i) => Number.isFinite(i.tempo))).toBe(true); expect(1 + l.findIndex((i) => i.eu)).toBe(posicao(f.r, f.p.s));
  });
  it('por tempo, quem não anda é avisado de que perdeu', () => { const f = correr(-5, false); expect(f.d).toBeDefined(); expect(Number.isFinite(f.q.previsto(f.t, 9000, 40))).toBe(true); });
  it('antes de zerar, conta as voltas sem limite', () => { const q = criarProva(-5); expect(q.voltas).toBe(0); expect(q.naVolta(LINHA + VOLTA * 40.5)).toEqual({ volta: 41, parte: 0.5 }); expect(q.resta(100)).toBe(200); });
  it('há corrida de 5 minutos e nenhuma com menos de 5 voltas', () => { expect(DURACOES.some(([d]) => d === -5)).toBe(true); expect(DURACOES.every(([d]) => d < 0 || d >= 5)).toBe(true); expect(nomeDuracao(-5)).toBe('5 minutos'); });
});
