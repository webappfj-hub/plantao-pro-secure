import { describe, expect, it } from 'vitest';
import { emPassos } from './passo';

describe('Relógio dos jogos', () => {
  it('a 10 quadros por segundo a corrida anda o mesmo tempo que a 60', () => {
    const andar = (fps: number) => { let t = 0; for (let i = 0; i < fps; i++) emPassos(1 / fps, (dt) => { expect(dt).toBeLessThanOrEqual(0.034); t += dt; }); return t; };
    expect(andar(10)).toBeCloseTo(andar(60), 6); expect(andar(10)).toBeCloseTo(1, 6);
  });
  it('não tenta recuperar uma parada longa', () => { let t = 0; emPassos(9, (dt) => { t += dt; }); expect(t).toBeCloseTo(0.25, 6); });
});
