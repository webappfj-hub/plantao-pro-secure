import type { Rival } from './circuito';
import { machucar } from './disputa';

/** Disputa corpo a corpo nas motos: empurrão, equilíbrio e tombo, dos dois lados. Tempos em segundos. */
export const TOMBO = 2.5, LEVANTA = 3.1, ALCANCE = 2.7, VAO = 2.5;
const AVISA = 0.75, RECARGA = 0.65;
/** Chute do começo ao fim: joelho sobe, perna estica, encosta em `CONTATO` e recolhe. */
export const GOLPE = 0.6, CONTATO = 0.15;
const suave = (a: number, b: number, t: number) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Pose da perna: quanto está armada, quanto está esticada e quanto o corpo acompanha. `mira` é o rival já com o pé armado. */
export function poseChute(resta: number, mira = 0) {
  if (resta <= 0) { const arma = mira > 0 ? suave(0, 0.3, AVISA - mira) : 0; return { arma, estica: 0, corpo: -arma * 0.3 }; }
  const t = GOLPE - resta, volta = suave(0.27, 0.5, t), estica = suave(0.05, CONTATO, t) * (1 - volta), arma = suave(0, 0.08, t) * (1 - suave(0.05, CONTATO, t)) + 0.6 * suave(0.27, 0.42, t) * (1 - suave(0.4, GOLPE, t));
  return { arma, estica, corpo: estica - arma * 0.3 };
}
/** Tranco de quem levou o chute: pende para fora no contato e volta balançando. `t` guarda o tempo que falta e o lado no sinal. */
export const TRANCO = 0.9;
export const tranco = (t: number) => { const s = TRANCO - Math.abs(t) - CONTATO; return t && s > 0 ? -Math.sign(t) * 0.46 * Math.exp(-s * 4.6) * Math.sin(s * 10.5) : 0; };
export type Lance = { que: 'mira' | 'acertou' | 'derrubou' | 'levou' | 'caiu' | 'escapou'; quem: Rival | null; lado: number };

export function criarDuelo(nivel: number, sorte: () => number = Math.random) {
  const d = {
    /** Equilíbrio de quem joga, de 0 a 1. Zerou, caiu. */
    equil: 1, tombo: 0, ladoTombo: 1, derrubados: 0, chute: 0, ladoChute: 1, recarga: 0, imune: 5,
    /** Rival ao alcance do empurrão, o mais perto de lado. */
    vizinho: (rivais: Rival[], x: number) => rivais.filter((o) => !o.queda && !o.imune && Math.abs(o.z) < ALCANCE && Math.abs(o.x - x) < VAO).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] as Rival | undefined,
    /** Tira equilíbrio de um rival; se zerar, ele cai para o lado de fora. */
    abalar(o: Rival, forca: number, lado: number): Lance | null {
      if (o.queda || o.imune) return null;
      o.equil -= forca; machucar(o, 5); o.tonto = Math.max(o.tonto, 0.35); o.mira = 0; o.tranco = lado * TRANCO;
      if (o.equil > 0) return { que: 'acertou', quem: o, lado };
      o.queda = 0.001; o.caca = 0; o.ladoQueda = lado; d.derrubados++; return { que: 'derrubou', quem: o, lado };
    },
    /** Empurrão com o pé. Sem ninguém do lado, só estica a perna. Revidar na hora da ameaça derruba direto. */
    empurrar(rivais: Rival[], x: number): Lance | null {
      if (d.recarga > 0 || d.tombo > 0) return null;
      const o = d.vizinho(rivais, x); d.recarga = RECARGA; d.chute = GOLPE; if (!o) return null;
      const lado = Math.sign(o.x - x) || 1; d.ladoChute = lado; o.alvoX = Math.max(-6.2, Math.min(6.2, o.x + lado * 2.2)); o.reage = 0.8;
      return d.abalar(o, o.mira > 0 ? 1 : 0.55, lado);
    },
    /** Golpe que chega em quem joga. */
    levar(forca: number, lado: number, quem: Rival | null): Lance {
      d.equil -= forca; if (d.equil > 0) return { que: 'levou', quem, lado };
      d.equil = 0; d.tombo = 0.001; d.ladoTombo = lado; return { que: 'caiu', quem, lado };
    },
    passo(rivais: Rival[], x: number, dt: number): Lance[] {
      const l: Lance[] = []; d.recarga -= dt; d.chute = Math.max(0, d.chute - dt); d.imune = Math.max(0, d.imune - dt); if (!d.tombo) d.equil = Math.min(1, d.equil + dt * 0.07);
      // Um rival por vez vem atrás de quem joga: o mais perto entre os que já descansaram.
      if (!d.tombo && !d.imune && !rivais.some((o) => o.caca > 0 || o.mira > 0)) { const o = rivais.filter((q) => !q.queda && !q.imune && q.fim === null && q.descanso <= 0 && q.z > -45 && q.z < 30).sort((p, q) => Math.abs(p.z) - Math.abs(q.z))[0]; if (o) o.caca = 7; }
      for (const o of rivais) {
        if (o.caca > 0) { o.caca -= dt; if (o.queda || d.tombo) o.caca = 0; else if (o.caca <= 0) { o.caca = 0; o.descanso = 3; } }
        o.imune = Math.max(0, o.imune - dt); o.descanso -= dt; o.chute = Math.max(0, o.chute - dt); o.tranco = Math.sign(o.tranco) * Math.max(0, Math.abs(o.tranco) - dt); if (!o.queda) o.equil = Math.min(1, o.equil + dt * 0.07);
        const dx = x - o.x, lado = Math.sign(dx) || 1, junto = Math.abs(o.z) < ALCANCE && Math.abs(dx) < VAO + 0.9;
        if (o.queda || o.fim !== null) { o.mira = 0; continue; }
        if (o.mira > 0) {
          // Ameaça: encosta e arma o pé; quem joga tem esse tempo para sair, frear ou revidar.
          o.alvoX = x - lado * 1.15; o.reage = 0.4; o.ladoChute = lado; o.mira -= dt; if (o.mira > 0) continue;
          o.mira = o.caca = 0; o.descanso = 6 + sorte() * 4 - nivel * 0.2; o.chute = GOLPE - 0.08; o.ladoChute = lado;
          if (d.tombo || d.imune > 0 || Math.abs(o.z) > ALCANCE || Math.abs(dx) > VAO) { l.push({ que: 'escapou', quem: o, lado }); continue; }
          l.push(d.levar(0.46 + nivel * 0.02, lado, o));
        } else if (junto && !d.tombo && !d.imune && Math.abs(o.z) < 1.9 && o.descanso <= 0 && !rivais.some((q) => q.mira > 0) && sorte() < dt * (1.6 + nivel * 0.2)) { o.mira = AVISA; l.push({ que: 'mira', quem: o, lado }); }
      }
      return l;
    },
  };
  return d;
}
/** Rival caído: escorrega para fora da pista, para, levanta e volta a acelerar. */
export function cair(o: Rival, dt: number) {
  o.queda += dt; o.v = Math.max(0, o.v - 15 * dt); o.s += o.v * dt; const lado = o.ladoQueda; if (Math.abs(o.x) < 6.3 || o.x * lado < 0) o.x += lado * Math.min(3.2, o.v * 0.2) * dt; o.alvoX = o.x; o.giro = 0;
  if (o.queda >= LEVANTA) { o.queda = 0; o.equil = 1; o.imune = 2.5; o.v = 9; o.descanso = 6; o.alvoX = Math.max(-3.4, Math.min(3.4, o.x)); }
}
