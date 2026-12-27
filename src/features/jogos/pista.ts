import { instrumentos } from '@/lib/som';
import { quieto } from './pausa';
import { LINHA, VOLTA, type Rival } from './circuito';
import { volteia } from './derrota';
import { caixaDe, limites } from './cambio';
import { roncoDe } from './roncos';
import { isMuted, mixer } from './sfx';
import { criarVoz } from './sintese';

export interface Ouvinte { s: number; x: number; v: number }
/** Quanto da torcida se ouve: cheia na reta de chegada, um fundo no resto da volta. */
export const torcidaEm = (s: number) => { const r = (((s - LINHA) % VOLTA) + VOLTA) % VOLTA; return 0.22 + 0.78 * Math.exp(-Math.min(r, VOLTA - r) / 95); };
/** Efeito Doppler: mais agudo chegando, mais grave indo embora. `d` é a distância do rival à frente. */
export const doppler = (d: number, vMeu: number, vDele: number) => Math.max(0.8, Math.min(1.25, 1 + (Math.sign(d) * (vMeu - vDele) * 2.2) / 340));

/** Som em volta da corrida: o motor do rival mais perto de cada jogador, com lado e distância, o vento da ultrapassagem, a torcida e a chuva. */
export function criarPista(modelos: string[], lados: number[], chuva: boolean, topo: number) {
  const m = mixer();
  if (!m) return { passo: (_: Ouvinte[], __: Rival[]) => {}, vibrar: () => {}, parar: () => {} };
  const { ctx, out, eco, ruido } = m, geral = new GainNode(ctx, { gain: 0 }); geral.connect(out);
  const alvo = (p: AudioParam, v: number, t = 0.08) => p.setTargetAtTime(v, ctx.currentTime, t), fontes: AudioScheduledSourceNode[] = [];
  const lado = (pan: number): StereoPannerNode | null => { const p = ctx.createStereoPanner?.() ?? null; if (p) { p.pan.value = pan; p.connect(geral); } return p; };
  const chiado = (type: BiquadFilterType, frequency: number, Q: number) => {
    const s = new AudioBufferSourceNode(ctx, { buffer: ruido, loop: true }), f = new BiquadFilterNode(ctx, { type, frequency, Q }), g = new GainNode(ctx, { gain: 0 });
    s.connect(f).connect(g).connect(geral); s.start(0, Math.random()); fontes.push(s); return g;
  };
  // Torcida: vozes graves e agudas que sobem e descem fora de compasso.
  const gente = chiado('bandpass', 620, 0.9), gritos = chiado('bandpass', 1350, 1.6), agua = chuva ? chiado('highpass', 2600, 0.4) : null;
  const sala = new GainNode(ctx, { gain: 0.5 }); gente.connect(sala); gritos.connect(sala); sala.connect(eco);
  const vozes = lados.map(() => {
    const p = lado(0), g = new GainNode(ctx, { gain: 0 }), f = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 900, Q: 0.5 }); f.connect(g).connect(p ?? geral);
    // Uma voz por modelo que está na corrida; só a do rival mais perto soa.
    const todas = new Map([...new Set(modelos)].map((id) => { const R = roncoDe(id); if (R.tipo === 'queima') return [id, { queima: criarVoz(ctx, id, f, true), zumbe: null }] as const; if (!R.zumbe) return [id, { queima: null, zumbe: null }] as const; const o = new OscillatorNode(ctx, { type: 'triangle', frequency: 90 }), q = new GainNode(ctx, { gain: 0 }); o.connect(q).connect(f); o.start(); fontes.push(o); return [id, { queima: null, zumbe: { o, q } }] as const; }));
    return { p, g, f, todas };
  });
  const antes = new Map<string, number>(); let ultimo = -1, animo = 0;
  return {
    passo(quem: Ouvinte[], rivais: Rival[]) {
      const t = ctx.currentTime; if (!fontes.length || t - ultimo < 0.03) return;
      const dt = ultimo < 0 ? 0 : Math.min(0.2, t - ultimo); ultimo = t; alvo(geral.gain, isMuted() || quieto() ? 0 : 1, 0.05); animo = Math.max(0, animo - dt / 3.2);
      const perto = Math.min(1.6, Math.max(...quem.map((q) => torcidaEm(q.s))) + animo * 0.7), onda = 0.8 + 0.2 * Math.sin(t * 0.9) * Math.sin(t * 2.3);
      alvo(gente.gain, 0.05 * perto * onda, 0.25); alvo(gritos.gain, 0.022 * perto * perto * (0.7 + 0.3 * Math.sin(t * 1.7)), 0.2);
      if (agua) alvo(agua.gain, 0.016, 0.4);
      quem.forEach((q, i) => {
        const voz = vozes[i], o = rivais.reduce<Rival | null>((a, b) => (!a || Math.abs(volteia(b.s - q.s)) < Math.abs(volteia(a.s - q.s)) ? b : a), null); if (!o || !voz) return;
        const d = volteia(o.s - q.s), longe = Math.hypot(d, o.x - q.x), rel = Math.max(0, Math.min(1, o.v / topo)), dele = modelos[rivais.indexOf(o) % modelos.length], R = roncoDe(dele), n = Math.max(1, caixaDe(dele).marchas), lim = limites(n), i1 = lim.findIndex((k) => rel < k * 0.84), marcha = i1 < 0 ? n : i1 + 1, giro = Math.max(0.16, Math.min(0.92, (rel / lim[marcha - 1]) * 0.9)), dop = doppler(d, q.v, o.v);
        for (const [id, w] of voz.todas) { w.queima?.toca({ giro: giro * dop, carga: 1, marcha, nivel: id === dele ? 1 : 0, muda: 0.06 }); if (w.zumbe) { alvo(w.zumbe.q.gain, id === dele ? 1 : 0, 0.06); alvo(w.zumbe.o.frequency, (R.zumbe ? R.zumbe[0] + (R.zumbe[1] - R.zumbe[0]) * rel : 90) * dop, 0.06); } }
        // De longe só o grave chega; atrás soa mais abafado que na frente.
        alvo(voz.f.frequency, (5200 / (1 + longe / 16)) * (d < 0 ? 0.7 : 1) + 220);
        alvo(voz.g.gain, ((R.tipo === 'queima' ? 0.065 : 0.009) * (R.tipo === 'queima' ? 1 : R.vol)) / (1 + (longe / 11) ** 2), 0.1);
        if (voz.p) alvo(voz.p.pan, Math.max(-1, Math.min(1, lados[i] * 0.6 + (o.x - q.x) / (4 + Math.abs(d) * 0.5))), 0.08);
        // Passou ao lado: o vento cruza de um lado, na força da diferença de velocidade.
        for (const r of rivais) {
          const k = `${i}${r.nome}`, agora = volteia(r.s - q.s), era = antes.get(k); antes.set(k, agora); if (era === undefined || era * agora > 0 || Math.abs(agora) > 6 || Math.max(q.v, r.v) < 8 || isMuted()) continue;
          const p = lado(Math.max(-1, Math.min(1, lados[i] * 0.6 + (r.x - q.x) / 4)));
          instrumentos(m, p ?? geral).sopro({ f: 1500, ate: 420, dur: 0.42, vol: Math.min(0.12, 0.05 + Math.abs(q.v - r.v) * 0.008), ataque: 0.12, q: 0.9 }); if (p) window.setTimeout(() => p.disconnect(), 700);
        }
      });
    },
    /** Silêncio na pausa; o próximo passo devolve o som. */
    calar() { if (fontes.length) alvo(geral.gain, 0, 0.05); },
    /** A torcida levanta: largada, volta completa e chegada. */
    vibrar() { animo = 1; },
    parar() { if (!fontes.length) return; geral.gain.cancelScheduledValues(ctx.currentTime); alvo(geral.gain, 0, 0.25); for (const v of vozes) for (const w of v.todas.values()) w.queima?.parar(ctx.currentTime + 1.4); fontes.splice(0).forEach((s) => s.stop(ctx.currentTime + 1.4)); window.setTimeout(() => { geral.disconnect(); sala.disconnect(); }, 1500); },
  };
}
