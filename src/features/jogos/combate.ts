import { FAIXA, type Veic } from './transito';

/** Perseguição em três fases. Distâncias em metros, `z` à frente da viatura. */
export type Tipo = 'tacha' | 'gas' | 'bomba';
export interface Foguete { z: number; x: number }
export interface Armadilha { tipo: Tipo; z: number; x: number; t: number; v: number; usada: boolean }
export interface Fugitivo { d: number; x: number; alvoX: number; v: number; /** segundos até poder desviar de novo */ esquiva: number; /** segundos preso à faixa do desvio */ desvio: number; tonto: number; /** segundos sem poder ser atingido outra vez */ escudo: number }
export type Evento = { x: number; z: number } & ({ que: 'fase' | 'acerto' | 'abatido' | 'errou' | 'esquivou' | 'furou' } | { que: 'largou'; tipo: Tipo } | { que: 'bomba'; dano: number } | { que: 'carro'; carro: Veic });

/** Velocidade do foguete em relação ao chão. */
const V_FOGUETE = 98;
export const MUNICAO = 3, PERTO = 50, RAIO_BOMBA = 2.6;

export function criarCombate(nivel: number, sorte: () => number = Math.random) {
  const defesa = 3 + Math.floor(nivel / 2);
  const foguetes: Foguete[] = [], armadilhas: Armadilha[] = [];
  const c = {
    /** 1 aproximar, 2 quebrar a defesa, 3 prender. */
    etapa: 1, defesa, resta: defesa, municao: MUNICAO, foguetes, armadilhas,
    /** De 0 a 1: quanto o gás tapa a visão. */
    cego: 0,
    disparar(x: number) { if (c.municao < 1) return false; c.municao -= 1; foguetes.push({ z: 3.6, x }); return true; },
    /** Um acerto (foguete ou cerco completo). Na fase 3, prende. */
    acertar(f: Fugitivo): Evento[] {
      const aqui = { x: f.x, z: f.d };
      if (c.etapa === 3) return [{ que: 'abatido', ...aqui }];
      if (f.escudo > 0) return []; f.escudo = 3.4; f.tonto = 0.7; f.v *= 0.9; c.etapa = 2; c.resta -= 1;
      if (c.resta > 0) return [{ que: 'acerto', ...aqui }];
      c.etapa = 3; espera = 2.6; return [{ que: 'acerto', ...aqui }, { que: 'fase', ...aqui }];
    },
    passo(dt: number, f: Fugitivo, x: number, vel: number, carros: Veic[]): Evento[] {
      const ev: Evento[] = [];
      c.municao = Math.min(MUNICAO, c.municao + dt / 3.2);
      f.escudo -= dt; f.esquiva -= dt; f.desvio -= dt; f.tonto = Math.max(0, f.tonto - dt);
      if (c.etapa === 1 && f.d < PERTO) { c.etapa = 2; ev.push({ que: 'fase', x: f.x, z: f.d }); }

      for (let i = foguetes.length - 1; i >= 0; i--) {
        const g = foguetes[i], antes = g.z; g.z += (V_FOGUETE - vel) * dt;
        const mira = f.d - g.z; if (mira > 0 && Math.abs(f.x - g.x) < 3) g.x += Math.max(-1, Math.min(1, f.x - g.x)) * 1.7 * dt;
        // Ele vê o foguete chegando pelo retrovisor e troca de faixa. De perto não dá tempo.
        if (mira > 3 && mira < 52 && f.esquiva <= 0 && f.tonto <= 0 && Math.abs(f.x - g.x) < 1.9) {
          f.esquiva = 2.7 - nivel * 0.15;
          if (sorte() < 0.68 + nivel * 0.045) { const op = [-1, 0, 1].map((q) => q * FAIXA).filter((q) => Math.abs(q - g.x) > 2 && !carros.some((o) => Math.abs(o.x - q) < 2 && Math.abs(o.z - f.d) < 12)).sort((a, b) => Math.abs(a - f.x) - Math.abs(b - f.x)); if (op.length) { f.alvoX = op[0]; f.desvio = 0.9; ev.push({ que: 'esquivou', x: f.x, z: f.d }); } }
        }
        const carro = carros.find((o) => !o.batido && o.tipo < 3 && Math.abs(o.x - g.x) < 1.25 && o.z - 2 <= g.z && o.z + 2 >= antes);
        if (carro && carro.z < f.d) { foguetes.splice(i, 1); ev.push({ que: 'carro', x: g.x, z: carro.z, carro }); continue; }
        if (antes <= f.d && g.z >= f.d - 2 && Math.abs(g.x - f.x) < 1.6 && (f.escudo <= 0 || c.etapa === 3)) { foguetes.splice(i, 1); ev.push(...c.acertar(f)); continue; }
        if (g.z > f.d + 24) { foguetes.splice(i, 1); ev.push({ que: 'errou', x: g.x, z: g.z }); }
      }

      // Armadilhas: uma de cada vez, sempre com faixa livre. Só joga na pista com distância para a viatura reagir.
      espera -= dt;
      if (espera <= 0 && f.tonto <= 0 && f.d < 120) {
        const longe = f.d > 27, op: Tipo[] = c.etapa === 1 ? ['tacha'] : c.etapa === 2 ? ['tacha', 'gas', 'tacha'] : ['bomba', 'gas', 'bomba', 'tacha'];
        const tipo = longe ? op[Math.floor(sorte() * op.length)] : 'gas';
        if (longe || c.etapa > 1) { armadilhas.push({ tipo, z: f.d - 3.4, x: f.x, t: 0, v: tipo === 'gas' ? 24 : 7, usada: false }); ev.push({ que: 'largou', tipo, x: f.x, z: f.d - 3.4 }); espera = 6.4 - nivel * 0.28 + sorte() * 2.4 + (longe ? 0 : 1.6); } else espera = 0.6;
      }
      let gas = 0;
      for (let i = armadilhas.length - 1; i >= 0; i--) {
        const a = armadilhas[i]; a.t += dt; a.v = Math.max(0, a.v - dt * (a.tipo === 'gas' ? 9 : 14)); a.z -= (vel - a.v) * dt;
        const lado = Math.abs(a.x - x);
        if (a.tipo === 'gas') { if (a.z < 11 && a.z > -9 && lado < 4.6) gas = 1; }
        else if (!a.usada && a.tipo === 'tacha' && a.z < 2.2 && a.z > -2.2 && lado < 1.95) { a.usada = true; ev.push({ que: 'furou', x: a.x, z: a.z }); }
        else if (!a.usada && a.tipo === 'bomba' && a.z < 3.5) { a.usada = true; ev.push({ que: 'bomba', x: a.x, z: a.z, dano: lado < RAIO_BOMBA ? 16 : 0 }); }
        if (a.z < -26 || (a.tipo === 'bomba' && a.usada)) armadilhas.splice(i, 1);
      }
      c.cego = Math.max(0, Math.min(1, c.cego + (gas ? dt * 4 : -dt * 0.75)));
      return ev;
    },
  };
  let espera = 5;
  return c;
}
export type Combate = ReturnType<typeof criarCombate>;
