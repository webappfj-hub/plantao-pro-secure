import type { Rival } from './circuito';

/** Disputa de pista: batida entre veículos, força perdida e rivais que atacam. Nada além disso tira força do motor. */
const PISO = 40;
/** Força que sobra depois da pancada, de 40 a 100. */
export const sofrer = (vida: number, dano: number) => Math.max(PISO, vida - dano);
/** Quanto da velocidade máxima resta: mesmo no pior dano, pouco mais de 90%. */
export const forcaDe = (vida: number) => 1 - (100 - vida) * 0.0014;
/** Balanço da traseira de quem levou a pancada; `t` cai de 1 a 0. */
export const rodopio = (t: number) => (t > 0 ? Math.sin(t * 8.5) * t * 0.55 : 0);

/** Rival que levou a pancada perde força como quem joga. */
export const machucar = (o: Rival, dano: number) => { o.vida = sofrer(o.vida, dano); o.semDano = 0; };

export interface Corpo { s: number; x: number; /** Velocidade para os lados. */ vx: number }
export interface Batida { tipo: 'lado' | 'frente' | 'tras'; /** Lado em que está o outro: 1 é a direita. */ lado: number; /** Quanto cada um recua para não se atravessarem. */ recuo: number; /** Quem jogou o veículo em cima. */ culpa: 'eu' | 'outro' }
export function contato(eu: Corpo, o: Corpo, duas: boolean): Batida | null {
  const dz = o.s - eu.s, dx = o.x - eu.x, lado = Math.sign(dx) || 1;
  if (Math.abs(dz) > (duas ? 2.2 : 4.4) || Math.abs(dx) > (duas ? 0.86 : 1.86)) return null;
  if (Math.abs(dz) < (duas ? 1.5 : 3) || Math.abs(dx) > (duas ? 0.6 : 1.3)) return { tipo: 'lado', lado, recuo: ((duas ? 0.88 : 1.88) - Math.abs(dx)) / 2, culpa: -o.vx * lado > eu.vx * lado + 0.3 ? 'outro' : 'eu' };
  return { tipo: dz > 0 ? 'frente' : 'tras', lado, recuo: 0, culpa: dz > 0 ? 'eu' : 'outro' };
}

/** Rivais de carro que jogam em cima: um por vez, sempre com descanso entre um ataque e outro. */
export function criarDisputa(nivel: number, sorte: () => number = Math.random) {
  let paz = 6;
  return {
    passo(rivais: Rival[], dt: number) {
      paz -= dt;
      for (const o of rivais) { o.descanso -= dt; if (o.caca > 0) { o.caca -= dt; if (o.caca <= 0) { o.caca = 0; o.descanso = 4; } } }
      if (paz > 0 || rivais.some((o) => o.caca > 0)) return null;
      // Os rivais também batem entre si: quem joga não é o único alvo.
      if (sorte() > 0.5) {
        for (const a of rivais) { const b = rivais.find((q) => q !== a && a.fim === null && q.fim === null && !q.queda && Math.abs(q.s - a.s) < 9 && Math.abs(q.x - a.x) < 3.2); if (!b) continue; const lado = Math.sign(b.x - a.x) || 1; machucar(b, 9); b.tonto = 0.9; b.roda = 1; b.ladoRoda = lado; b.alvoX = Math.max(-6, Math.min(6, b.x + lado * 2)); b.reage = 0.8; a.alvoX = Math.max(-6, Math.min(6, a.x + lado * 0.8)); break; }
        paz = 3; return null;
      }
      const o = rivais.filter((q) => q.fim === null && q.descanso <= 0 && q.tonto <= 0 && q.z > -26 && q.z < 22).sort((p, q) => Math.abs(p.z) - Math.abs(q.z))[0];
      if (!o) return null; o.caca = 4.5; return o;
    },
    /** Depois do choque, todos respiram. */
    bateu(o: Rival) { o.caca = 0; o.descanso = 7 + sorte() * 4; paz = Math.max(2.5, 7 - nivel * 1.6); },
  };
}

/** Afasta dois veículos encostados aos poucos: jogar a posição de uma vez, quadro após quadro, fazia os dois tremerem. `dz` é quanto o outro está à frente; `novo` marca a primeira pancada. */
export function apartar(eu: Corpo & { vel: number }, o: { s: number; x: number; v: number }, b: Batida, dz: number, vao: number, dt: number, novo: boolean) {
  if (b.tipo === 'lado') { const r = Math.min(b.recuo, dt * 6); eu.x -= b.lado * r; o.x += b.lado * r; const quer = -b.lado * 2.4; if (eu.vx * b.lado > -2.4) eu.vx += (quer - eu.vx) * (novo ? 1 : Math.min(1, dt * 14)); return; }
  const r = Math.min(Math.max(0, vao - Math.abs(dz)), dt * 6), frente = b.tipo === 'frente';
  o.s += frente ? r : -r;
  if (frente) { eu.vel = Math.min(eu.vel, Math.max(0, o.v - 1.5)); if (novo) o.v += 1.5; } else { o.v = Math.max(0, Math.min(o.v, eu.vel - 2)); if (novo) eu.vel += 1.5; }
}
