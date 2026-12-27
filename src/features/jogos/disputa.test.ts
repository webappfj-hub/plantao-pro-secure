import { describe, expect, it } from 'vitest';
import { DIFICULDADE, guiarRivais, largar, LINHA, posicao, tabela, tracado, VOLTA } from '@/features/jogos/circuito';
import { acabouCopa, classificacao, CORRIDAS, novaCopa, somar } from '@/features/jogos/copa';
import { contato, criarDisputa, forcaDe, sofrer } from '@/features/jogos/disputa';
import { criarPiloto, PARADO, type Comando } from '@/features/jogos/pilotagem';

const DT = 1 / 60, ficha = { vel: 45, esc: 1.3, giro: 1.1, nitro: 1, duas: false, chuva: false, x: 0, curvaDe: () => 0 };
const ACELERA: Comando = { ...PARADO, gas: true };
const andar = (p: ReturnType<typeof criarPiloto>, t: number, c: Comando = ACELERA) => { for (let i = 0; i < t / DT; i++) p.passo(DT, c); };

describe('força do veículo', () => {
  it('sozinho na pista ninguém perde força, nem encostando na defensa', () => {
    for (const duas of [false, true]) { const p = criarPiloto({ ...ficha, duas }); andar(p, 10); const v = p.vel; andar(p, 20, { ...ACELERA, dir: true, ultima: 1 }); expect(p.vida).toBe(100); expect(p.vel).toBeGreaterThanOrEqual(v - 0.5); }
  });
  it('pancada de rival tira pouco e a força volta aos poucos', () => {
    const p = criarPiloto(ficha); andar(p, 14); const v = p.vel; p.ferir(9, 1); expect(p.vida).toBe(91); expect(p.roda).toBeGreaterThan(0); andar(p, 4); expect(p.vel).toBeLessThan(v); expect(p.vel).toBeGreaterThan(v * 0.95); andar(p, 14); expect(p.vida).toBe(100);
  });
  it('mesmo no pior dano sobram mais de 90% da velocidade', () => { let v = 100; for (let i = 0; i < 50; i++) v = sofrer(v, 12); expect(forcaDe(v)).toBeGreaterThan(0.9); expect(forcaDe(100)).toBe(1); });
});
describe('aceleração na mão', () => {
  it('quem não acelera fica parado na largada', () => { for (const duas of [false, true]) { const p = criarPiloto({ ...ficha, duas }); andar(p, 20, PARADO); expect(p.s).toBe(0); expect(p.vel).toBe(0); andar(p, 5); expect(p.s).toBeGreaterThan(50); } });
  it('ao soltar o acelerador o veículo perde velocidade até parar, e o freio para antes', () => { const p = criarPiloto(ficha), f = criarPiloto(ficha); andar(p, 10); andar(f, 10); const v = p.vel; andar(p, 3, PARADO); andar(f, 3, { ...PARADO, freio: true }); expect(p.vel).toBeLessThan(v); expect(f.vel).toBeLessThan(p.vel); andar(p, 40, PARADO); expect(p.vel).toBe(0); });
});
describe('batida', () => {
  it('a culpa é de quem jogou o veículo em cima', () => {
    expect(contato({ s: 0, x: 0, vx: 0 }, { s: 1, x: 1.7, vx: -4 }, false)).toMatchObject({ tipo: 'lado', lado: 1, culpa: 'outro' });
    expect(contato({ s: 0, x: 0, vx: 5 }, { s: 1, x: 1.7, vx: 0 }, false)?.culpa).toBe('eu');
    expect(contato({ s: 0, x: 0, vx: 0 }, { s: -4, x: 0.2, vx: 0 }, false)).toMatchObject({ tipo: 'tras', culpa: 'outro' });
    expect(contato({ s: 0, x: 0, vx: 0 }, { s: 4, x: 0.2, vx: 0 }, false)).toMatchObject({ tipo: 'frente', culpa: 'eu' });
    expect(contato({ s: 0, x: 0, vx: 0 }, { s: 1, x: 3, vx: 0 }, false)).toBeNull();
  });
  it('rival de carro ataca de verdade, um por vez, e depois descansa', () => {
    const r = largar(45, 0), d = criarDisputa(1, () => 0), eu = { s: 20, x: 0, v: 45 }; let bateu = 0;
    for (let t = 0; t < 60; t += DT) { eu.s += eu.v * DT; guiarRivais(r, eu, [], 1e9, t, DT); d.passo(r, DT); expect(r.filter((o) => o.caca > 0).length).toBeLessThan(2); for (const o of r) { const c = contato({ s: eu.s, x: eu.x, vx: 0 }, { s: o.s, x: o.x, vx: o.giro }, false); if (c && o.caca > 0) { if (c.culpa === 'outro') bateu++; o.x += c.lado * 1.2; d.bateu(o); } } }
    expect(bateu).toBeGreaterThan(1); expect(bateu).toBeLessThan(12);
  });
});
describe('competição', () => {
  it('quem só acelera não ganha no médio; quem usa bem o turbo disputa a frente', () => {
    const correr = (turbo: boolean, ajuste: number) => { const r = largar(45, 0, ajuste), p = criarPiloto({ ...ficha, curvaDe: (s) => tracado(s, 0) * 0.6 }), fim = LINHA + VOLTA * 3; for (let t = 0; p.s < fim && t < 300; t += DT) { p.passo(DT, { ...ACELERA, dir: p.x < -0.4, esq: p.x > 0.4, nitro: turbo && (p.nitro > 0.5 || p.turbo) }); guiarRivais(r, { s: p.s, x: p.x, v: p.vel }, [], fim, t, DT); } return posicao(r, p.s); };
    expect(correr(false, DIFICULDADE[1].ritmo)).toBeGreaterThan(3); expect(correr(true, DIFICULDADE[1].ritmo)).toBeLessThanOrEqual(3); expect(correr(true, DIFICULDADE[0].ritmo)).toBeLessThanOrEqual(correr(true, DIFICULDADE[2].ritmo));
  });
  it('com dois jogadores, cada rival disputa com o mais perto e a tabela tem os sete', () => {
    const r = largar(45, 0); r[0].s = 500; r[1].s = 10; r[0].caca = r[1].caca = 5; for (let i = 0; i < 200; i++) guiarRivais(r, { s: 0, x: -4, v: 0 }, [], 1e9, 1, 0.0001, [{ s: 500, x: 4, v: 0 }]);
    expect(r[0].alvoX).toBeGreaterThan(0); expect(r[1].alvoX).toBeLessThan(0);
    const t = tabela(r, 100, 4000, [{ nome: 'Jogador 1', tempo: 90 }, { nome: 'Jogador 2', tempo: 95 }]); expect(t).toHaveLength(7); expect(t.slice(0, 2).map((l) => l.nome)).toEqual(['Jogador 1', 'Jogador 2']);
  });
  it('a copa soma os pontos de quatro corridas', () => {
    let c = novaCopa(); for (let i = 0; i < CORRIDAS; i++) { expect(acabouCopa(c)).toBe(false); c = somar(c, i < 3 ? ['Você', 'Purus', 'Feijó'] : ['Purus', 'Feijó', 'Você']); }
    expect(acabouCopa(c)).toBe(true); expect(classificacao(c)).toEqual([{ nome: 'Você', pontos: 35 }, { nome: 'Purus', pontos: 31 }, { nome: 'Feijó', pontos: 22 }]);
  });
});
