import { LEVANTA } from './duelo';
import { forcaDe, sofrer } from './disputa';
import { criarTurbo } from './passo';
import { paraFora } from './tracados';

/** Pilotagem da corrida de dois jogadores: o mesmo jeito de dirigir da corrida de um, sem tela nem som, para cada jogador ter a sua. */
export interface Comando { esq: boolean; dir: boolean; gas: boolean; nitro: boolean; freio: boolean; ultima: number }
export const PARADO: Comando = { esq: false, dir: false, gas: false, nitro: false, freio: false, ultima: 0 };
export interface Ficha { /** Velocidade de cruzeiro da prova para a categoria, em m/s. */ vel: number; esc: number; giro: number; nitro: number; duas: boolean; /** Até onde a moto deita. */ maxima?: number; chuva: boolean; x: number; curvaDe: (s: number) => number }
export type Aviso = 'embalo' | 'defensa' | 'volta';
const LIMITE = 7;

export function criarPiloto(q: Ficha) {
  const { esc, duas } = q, maxima = q.maxima ?? 0.84, sopra = criarTurbo();
  const p = {
    x: q.x, vx: 0, s: 0, vel: 0, leme: 0, nitro: 1, curva: 0, /** Força do motor, de 40 a 100. */ vida: 100, semDano: 0, protege: 0,
    desliza: 0, carga: 0, /** Para onde a curva está levando, em metros por segundo: soma com `vx`. */ sai: 0, embalo: 0, deita: 0, raspa: 0, /** Tempo rodando depois de uma pancada. */ roda: 0, ladoRoda: 1, tombo: 0, ladoTombo: 1, turbo: false, freia: false, /** Sem acelerar: o motor segura até parar. */ solto: true, fim: null as number | null,
    /** Pancada de um competidor: tira um pouco de força e solta a traseira. */
    ferir(dano: number, lado: number) { p.vida = sofrer(p.vida, dano); p.semDano = 0; p.protege = 1.3; p.roda = duas ? 0.6 : 1; p.ladoRoda = lado; p.vx += lado * 5; p.vel *= 0.94; p.carga = 0; },
    passo(dt: number, comando: Comando): Aviso[] {
      const l: Aviso[] = [], acabou = p.fim !== null, caido = p.tombo > 0, c = acabou || caido ? PARADO : comando, topo = q.vel * forcaDe(p.vida);
      p.protege -= dt; p.raspa -= dt; p.embalo -= dt; p.semDano += dt; p.roda = Math.max(0, p.roda - dt); if (p.semDano > 6) p.vida = Math.min(100, p.vida + dt * 1.2);
      p.turbo = sopra(c.nitro, p.nitro) && !c.freio; p.freia = c.freio || acabou; p.solto = !acabou && !p.turbo && (!c.gas || c.freio); p.nitro = Math.max(0, Math.min(1, p.nitro + (p.turbo ? (-dt * 0.36) / q.nitro : dt * 0.055)));
      const deriva = c.freio && Math.abs(p.leme) > 0.34 && p.vel > 19 * esc && p.roda <= 0; p.desliza += ((deriva ? Math.sign(p.leme) : 0) - p.desliza) * Math.min(1, dt * 7);
      if (deriva) p.carga = Math.min(1, p.carga + dt * 0.95); else if (p.carga > 0) { if (p.carga >= 0.45 && !c.freio) { p.embalo = 0.5 + p.carga * 0.9; p.nitro = Math.min(1, p.nitro + p.carga * 0.24); l.push('embalo'); } p.carga = 0; }
      if (caido) { p.vel = Math.max(0, p.vel - 17 * dt); p.leme = 0; p.tombo += dt; if (Math.abs(p.x) < 6) p.x += p.ladoTombo * p.vel * 0.12 * dt; if (p.tombo >= LEVANTA) { p.tombo = 0; p.protege = 2; p.vel = 9 * esc; l.push('volta'); } }
      else { const alvo = acabou ? 9 : deriva ? topo * 0.84 : c.freio ? 15 * esc : topo + ((p.turbo ? 15 : 0) + (p.embalo > 0 ? 9 : 0)) * esc; if (p.solto && !deriva) p.vel = Math.max(0, p.vel - (c.freio ? 17 : 2.4 + p.vel * 0.06) * dt); else p.vel += (alvo - p.vel) * Math.min(1, dt * (acabou ? 0.9 : deriva ? 0.7 : c.freio ? 1.9 : p.embalo > 0 ? 1.8 : p.turbo ? 1.1 : p.vel > alvo ? 0.5 : 1.05)); }
      p.s += p.vel * dt; p.curva = q.curvaDe(p.s);
      const tecla = c.esq && c.dir ? c.ultima : (c.dir ? 1 : 0) - (c.esq ? 1 : 0), pega = Math.min(1, p.vel / (22 * esc)) * (q.chuva ? 0.88 : 1) * (1 - p.roda * 0.45), solta = 1 + Math.abs(p.desliza) * 0.22;
      if (duas) {
        p.leme += (tecla - p.leme) * Math.min(1, dt * (tecla ? (p.leme * tecla < 0 ? 9 : 4.6) : 6.5));
        p.deita += (p.leme * maxima * pega * (caido ? 0 : 1) - p.deita) * Math.min(1, dt * 6.4 * q.giro * (q.chuva ? 0.8 : 1) * (c.freio ? 1.15 : 1)); p.vx += (Math.tan(p.deita) * (9.2 / Math.tan(maxima)) * q.giro * solta - p.vx) * Math.min(1, dt * 11);
      } else {
        if (!tecla) p.leme -= p.leme * Math.min(1, dt * 14); else { if (p.leme * tecla < 0.5) p.leme = tecla * 0.5; p.leme = Math.max(-1, Math.min(1, p.leme + tecla * dt * 2.6)); }
        p.vx += (p.leme * 10.6 * solta * q.giro * pega - p.vx) * Math.min(1, dt * (tecla ? 6.8 : 8.5) * (q.chuva ? 0.75 : 1));
      }
      p.sai = acabou ? 0 : -paraFora(p.curva, p.vel / q.vel);
      if (acabou) p.x -= p.x * Math.min(1, dt * 0.6);
      else p.x += (p.vx + p.sai) * dt;
      if (Math.abs(p.x) > LIMITE) { const s = Math.sign(p.x); p.x = s * LIMITE; p.vx = -s * 2.2; if (!acabou) p.vel *= 1 - dt * 0.9; /* raspar custa caro */ if (p.raspa <= 0) { p.raspa = 0.45; l.push('defensa'); if (p.roda > 0.2) p.vel *= 0.74; } }
      return l;
    },
  };
  return p;
}
export type Piloto = ReturnType<typeof criarPiloto>;
