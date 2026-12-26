import { describe, expect, it } from 'vitest';
import { CARROS, MOTOS } from '@/features/jogos/garagem';
import { disparos, RONCOS, roncoDe } from '@/features/jogos/roncos';

const TODOS = [...CARROS, ...MOTOS];
describe('motores e categorias', () => {
  it('cada veículo tem a sua própria voz', () => {
    for (const q of TODOS) expect(RONCOS[q.id], q.id).toBeDefined();
    expect(new Set(TODOS.map((q) => JSON.stringify(roncoDe(q.id)))).size).toBe(TODOS.length);
  });
  it('bicicletas e elétricas não têm ronco de combustão', () => { for (const id of ['gts', 'eletrica', 'mtb']) { expect(roncoDe(id).tipo).not.toBe('queima'); expect(disparos(id, 1)).toBe(0); } });
  it('quatro cilindros canta mais agudo que monocilíndrico no mesmo ponto do giro', () => { expect(disparos('cb650', 0.8)).toBeGreaterThan(disparos('titan', 0.8) * 4); expect(disparos('titan', 0.9)).toBeGreaterThan(disparos('titan', 0.3)); });
  it('rivais são da mesma categoria e com velocidade parecida', () => {
    for (const q of TODOS) for (const id of q.rivais) { const r = TODOS.find((o) => o.id === id)!; expect(r.categoria, `${q.id} x ${id}`).toBe(q.categoria); expect(Math.abs(r.max - q.max) / q.max).toBeLessThan(0.2); }
  });
  it('mais rápido de verdade anda mais rápido no jogo', () => { const motos = MOTOS.filter((q) => q.categoria !== 'Bicicletas').sort((a, b) => a.max - b.max); motos.slice(1).forEach((q, i) => expect(q.esc).toBeGreaterThan(motos[i].esc)); });
});
