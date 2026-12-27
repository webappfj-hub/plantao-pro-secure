import { describe, expect, it } from 'vitest';
import { DIFICULDADE, guiarRivais, largar, LINHA, posicao, tabela, tracado, VOLTA } from '@/features/jogos/circuito';
import { acabouCopa, classificacao, CORRIDAS, novaCopa, somar } from '@/features/jogos/copa';
import { apartar, contato, criarDisputa, forcaDe, sofrer } from '@/features/jogos/disputa';
import { criarPiloto, PARADO, type Comando } from '@/features/jogos/pilotagem';

const DT = 1 / 60, ficha = { vel: 45, esc: 1.3, giro: 1.1, nitro: 1, duas: false, chuva: false, x: 0, curvaDe: () => 0 };
const ACELERA: Comando = { ...PARADO, gas: true };
const andar = (p: ReturnType<typeof criarPiloto>, t: number, c: Comando = ACELERA) => { for (let i = 0; i < t / DT; i++) p.passo(DT, c); };

describe('força do veículo', () => {
  it('sozinho na pista ninguém perde força, mas raspar na defensa custa velocidade', () => {
    for (const duas of [false, true]) { const p = criarPiloto({ ...ficha, duas }); andar(p, 10); const v = p.vel; andar(p, 20, { ...ACELERA, dir: true, ultima: 1 }); expect(p.vida).toBe(100); expect(p.vel).toBeLessThan(v * 0.8); andar(p, 12); expect(p.vel).toBeGreaterThan(v * 0.98); }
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
  /** Corrida inteira; devolve a colocação de quem joga. */
  const correr = (turbo: boolean, pericia: number, fase = 0, vel = 45) => { const esc = vel / 34, r = largar(vel, fase, pericia, [], esc), p = criarPiloto({ ...ficha, vel, esc, curvaDe: (s) => tracado(s, fase) }), fim = LINHA + VOLTA * 3; for (let t = 0; p.s < fim && t < 300; t += DT) { p.passo(DT, { ...ACELERA, dir: p.x < -0.4, esq: p.x > 0.4, nitro: turbo && (p.nitro > 0.5 || p.turbo) }); guiarRivais(r, { s: p.s, x: p.x, v: p.vel }, [], fim, t, DT); } return posicao(r, p.s); };
  const media = (turbo: boolean, n: number) => { let q = 0; for (let f = 0; f < 10; f++) q += correr(turbo, DIFICULDADE[n].pericia, f, f % 2 ? 45 : 65) / 10; return q; };
  it('a dificuldade só muda a habilidade: no médio há chance até sem turbo, e com turbo se disputa a vitória', () => {
    expect(media(false, 1)).toBeLessThan(5.6); expect(media(true, 1)).toBeLessThan(2.5); expect(media(true, 2)).toBeLessThan(3.5); expect(media(true, 0)).toBeLessThanOrEqual(media(true, 2));
  });
  it('todos largam na mesma linha, com o mesmo carro e o tanque cheio', () => { for (const dupla of [false, true]) for (const o of largar(45, 0, 1, [], 1.3, dupla)) { expect(o.s).toBe(0); expect(o.motor).toBe(45); expect(o.nitro).toBe(1); expect(o.ritmo).toBeLessThanOrEqual(45); } });
  it('rival nenhum passa da velocidade que quem joga também alcança, nem quando fica para trás', () => {
    const v = 45, esc = v / 34, p = criarPiloto({ ...ficha, vel: v, esc }); let topo = 0; for (let t = 0; t < 12; t += DT) { p.passo(DT, { ...ACELERA, nitro: true }); topo = Math.max(topo, p.vel); }
    const r = largar(v, 0, 1, [], esc), eu = { s: 400, x: 0, v }; let gasto = 0, maior = 0; for (let t = 0; t < 90; t += DT) { eu.s += v * DT; const antes = r.map((o) => o.nitro); guiarRivais(r, eu, [], 1e9, t, DT); r.forEach((o, i) => { maior = Math.max(maior, o.v); gasto += Math.max(0, antes[i] - o.nitro); }); }
    expect(maior).toBeLessThan(topo + 3); expect(gasto).toBeGreaterThan(2);
  });
  it('rival que leva pancada também perde força, e eles brigam entre si', () => {
    const r = largar(45, 0), d = criarDisputa(1, () => 0.9); r.forEach((o) => { o.z = 0; }); for (let t = 0; t < 12; t += DT) d.passo(r, DT); expect(r.some((o) => o.caca > 0)).toBe(false); expect(r.some((o) => o.vida < 100)).toBe(true);
  });
  it('com dois jogadores, cada rival disputa com o mais perto e a tabela tem os sete', () => {
    const r = largar(45, 0); r[0].s = 500; r[1].s = 10; r[0].x = r[1].x = 0; r[0].caca = r[1].caca = 5; for (let i = 0; i < 200; i++) guiarRivais(r, { s: 0, x: -4, v: 45 }, [], 1e9, 1, 0.0001, [{ s: 500, x: 4, v: 45 }]);
    expect(r[0].alvoX).toBeGreaterThan(0); expect(r[1].alvoX).toBeLessThan(0);
    const t = tabela(r, 100, 4000, [{ nome: 'Jogador 1', tempo: 90 }, { nome: 'Jogador 2', tempo: 95 }]); expect(t).toHaveLength(7); expect(t.slice(0, 2).map((l) => l.nome)).toEqual(['Jogador 1', 'Jogador 2']);
  });
  it('a copa soma os pontos de quatro corridas', () => {
    let c = novaCopa(); for (let i = 0; i < CORRIDAS; i++) { expect(acabouCopa(c)).toBe(false); c = somar(c, i < 3 ? ['Você', 'Purus', 'Feijó'] : ['Purus', 'Feijó', 'Você']); }
    expect(acabouCopa(c)).toBe(true); expect(classificacao(c)).toEqual([{ nome: 'Você', pontos: 35 }, { nome: 'Purus', pontos: 31 }, { nome: 'Feijó', pontos: 22 }]);
  });
});

describe('Toque sem tremedeira', () => {
  it('encostados, os carros se afastam aos poucos e não ficam batendo e voltando', () => {
    for (const [ox, oz] of [[1.2, 0.5], [0.2, 3.6], [0.2, -3.6]]) {
      const eu = { s: 100, x: 0, vx: 0, vel: 50 }, o = { s: 100 + oz, x: ox, v: 50 }, dt = 1 / 60; let vaos = 0, protege = 0;
      for (let i = 0; i < 120; i++) {
        const antes = { d: o.s - eu.s, x: o.x - eu.x }, b = contato(eu, { s: o.s, x: o.x, vx: 0 }, false); protege -= dt;
        if (b) { apartar(eu, o, b, o.s - eu.s, 4.45, dt, protege <= 0); if (protege <= 0) { protege = 0.6; vaos++; } }
        expect(Math.abs(o.s - eu.s - antes.d)).toBeLessThan(0.11); expect(Math.abs(o.x - eu.x - antes.x)).toBeLessThan(0.21);
        eu.s += eu.vel * dt; o.s += o.v * dt; eu.x += eu.vx * dt; eu.vx *= 0.96;
      }
      expect(vaos).toBe(1); expect(contato(eu, { s: o.s, x: o.x, vx: 0 }, false)).toBeNull();
    }
  });
});
