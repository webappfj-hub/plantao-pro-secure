import { describe, expect, it } from 'vitest';
import { abalo, balanco, criarRelogio, criarTurbo, emPassos } from './passo';

describe('Relógio dos jogos', () => {
  it('a 10 quadros por segundo a corrida anda o mesmo tempo que a 60', () => {
    const andar = (fps: number) => { let t = 0; for (let i = 0; i < fps; i++) emPassos(1 / fps, (dt) => { expect(dt).toBeLessThanOrEqual(0.034); t += dt; }); return t; };
    expect(andar(10)).toBeCloseTo(andar(60), 6); expect(andar(10)).toBeCloseTo(1, 6);
  });
  it('não tenta recuperar uma parada longa', () => { let t = 0; emPassos(9, (dt) => { t += dt; }); expect(t).toBeCloseTo(0.25, 6); });
});

describe('Corrida sem tremer', () => {
  it('quadros desiguais viram passos parecidos, sem perder tempo', () => {
    const r = criarRelogio(), q: number[] = Array.from({ length: 600 }, (_, i) => (i % 3 === 1 ? 0.033 : 0.0167)); q[300] = 0.12; let soma = 0, salto = 0, antes = 0;
    q.forEach((s, i) => { const d = r(s); soma += d; if (i > 60 && (i < 298 || i > 360)) salto = Math.max(salto, Math.abs(d - antes)); antes = d; expect(d).toBeGreaterThanOrEqual(0); });
    expect(salto).toBeLessThan(0.0055); expect(Math.abs(soma - q.reduce((a, b) => a + b))).toBeLessThan(0.05);
  });
  it('em tela estável o tempo passa sem alteração', () => { const r = criarRelogio(); let d = 0; for (let i = 0; i < 300; i++) d = r(1 / 60); expect(d).toBeCloseTo(1 / 60, 4); });
  it('o balanço é lento em qualquer velocidade e o abalo começa e termina em zero', () => {
    for (const v of [30, 90]) { let viradas = 0, sobe = false, antes = balanco(0, v); for (let t = 8; t < 5000; t += 8) { const b = balanco(t, v); if (b > antes !== sobe) { viradas++; sobe = !sobe; } antes = b; expect(Math.abs(b)).toBeLessThan(0.005); } expect(viradas / 10).toBeLessThan(2); }
    expect(abalo(123, 0)).toBe(0); for (let t = 0; t < 500; t++) expect(Math.abs(abalo(t, 1))).toBeLessThanOrEqual(0.5);
  });
});

describe('Turbo no fim do tanque', () => {
  const segurar = (quadros: number, solta = -1) => { const sopra = criarTurbo(); let tanque = 1, trocas = 0, antes = false, religou = 0; for (let i = 0; i < quadros; i++) { const on = sopra(i !== solta, tanque); tanque = Math.max(0, Math.min(1, tanque + (on ? -0.36 : 0.055) / 60)); if (on !== antes) { trocas++; if (on && i) religou = tanque; } antes = on; } return { trocas, religou }; };
  it('segurar o botão com o tanque vazio não liga e desliga sem parar', () => { const { trocas, religou } = segurar(600); expect(trocas).toBeLessThanOrEqual(4); expect(religou === 0 || religou > 0.3).toBe(true); });
  it('soltar e apertar de novo usa o que já recarregou', () => { expect(segurar(260, 250).religou).toBeGreaterThan(0.02); });
});
