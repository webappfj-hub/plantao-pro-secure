/** Trânsito da perseguição. Distâncias em metros, `z` à frente da viatura. */
export const FAIXA = 3.4;
/** Centro do acostamento: para onde os carros abrem quando ouvem a sirene. */
export const ACOSTAMENTO = 6.3;
export interface Veic { z: number; x: number; alvoX: number; v: number; vBase: number; tipo: number; cor: number; reage: number; abrindo: boolean; pisca: number; batido: number; giro: number; passou: boolean }
/** Tipos: 0 carro pequeno, 1 carro maior, 2 caminhão ou ônibus, 3 moto, 4 motoneta, que anda sempre na beira. */
export const MOTO = 3, MOTONETA = 4, BEIRA = 7.45;
export interface Obra { z: number; x: number; batida: boolean }

export const novoVeic = (z: number, faixa: number, v: number, tipo: number, cor: number): Veic => ({ z, x: faixa * FAIXA, alvoX: faixa * FAIXA, v, vBase: v, tipo, cor, reage: 0.25 + Math.random() * 0.5, abrindo: false, pisca: 0, batido: 0, giro: 0, passou: false });
/** Metros que um caminhão ou ônibus tem a mais, para cada lado, do que um carro. */
export const sobra = (tipo: number) => (tipo === 2 ? 3.4 : 0);
const livre = (x: number, z: number, eu: Veic, todos: Veic[]) => !todos.some((o) => o !== eu && (Math.abs(o.alvoX - x) < 2 || Math.abs(o.x - x) < 1.9) && Math.abs(o.z - z) < 8.5 + sobra(o.tipo) + sobra(eu.tipo));

/**
 * Sirene ligada: quem está à frente liga o pisca e abre para o acostamento.
 * Desligada: ninguém dá passagem, e quem está perto fecha a faixa da viatura.
 */
export function guiarTransito(todos: Veic[], obras: Obra[], viaturaX: number, sirene: boolean, vViatura: number, dt: number) {
  for (const o of todos) {
    o.z += (o.v - vViatura) * dt;
    if (o.tipo === MOTONETA) { o.giro = 0; continue; }
    if (o.batido > 0) { o.v = Math.max(0, o.v - 9 * dt); o.x += (o.x > 0 ? 1 : -1) * Math.min(1, o.v / 8) * 1.6 * dt; continue; }
    o.reage -= dt; o.pisca = Math.max(0, o.pisca - dt);
    if (o.z > 6 && o.z < 92 && o.reage <= 0) {
      if (sirene) {
        if (!o.abrindo) {
          const lado = Math.abs(o.x) > 1 ? Math.sign(o.x) : viaturaX > 0.4 ? -1 : viaturaX < -0.4 ? 1 : Math.random() < 0.5 ? -1 : 1;
          const x = [lado, -lado].map((s) => s * ACOSTAMENTO).find((q) => livre(q, o.z, o, todos)) ?? lado * ACOSTAMENTO;
          o.alvoX = x; o.abrindo = true; o.pisca = 2.2;
        }
      } else if (o.z > 15 && o.z < 62) {
        const f = Math.max(-1, Math.min(1, Math.round(viaturaX / FAIXA))) * FAIXA;
        if (Math.abs(f - o.x) > 1 && Math.abs(f - o.x) < FAIXA * 1.4 && livre(f, o.z, o, todos)) { o.alvoX = f; o.pisca = 1.3; }
        o.reage = 1.1 + Math.random() * 1.3;
      }
    }
    // Sirene desligada: volta do acostamento para a faixa.
    if (!sirene && o.abrindo) { o.abrindo = false; o.alvoX = Math.sign(o.alvoX) * FAIXA; o.reage = 0.6; }
    // Obra na pista: troca de faixa ou freia, nunca atravessa os cones.
    const ob = obras.find((q) => Math.abs(q.x - o.alvoX) < 2 && q.z - o.z > -8 && q.z - o.z < 42);
    if (ob) { const x = [-1, 0, 1].map((f) => f * FAIXA).filter((q) => Math.abs(q - ob.x) > 2).sort((a, b) => Math.abs(a - o.x) - Math.abs(b - o.x)).find((q) => livre(q, o.z, o, todos)); if (x !== undefined) { o.alvoX = x; o.pisca = 1; } }
    const frente = todos.find((q) => q !== o && Math.abs(q.x - o.x) < 1.9 && q.z - o.z > 0 && q.z - o.z < 13 + sobra(q.tipo) + sobra(o.tipo));
    const quer = frente ? Math.min(frente.v - 1, o.vBase) : o.abrindo ? o.vBase * 0.62 : o.vBase;
    o.v += (Math.max(4, quer) - o.v) * Math.min(1, dt * 1.7);
    const passo = Math.min(Math.abs(o.alvoX - o.x), (o.abrindo ? 5.2 : 2.7) * dt); o.giro += ((passo / Math.max(dt, 0.001)) * Math.sign(o.alvoX - o.x) - o.giro) * Math.min(1, dt * 6); o.x += Math.sign(o.alvoX - o.x) * passo;
  }
}
