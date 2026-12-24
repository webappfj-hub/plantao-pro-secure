/** Mesa de som do site inteiro: um só contexto, um eco de ambiente e um limitador. Tudo é sintetizado, sem arquivo para baixar. */
export interface Mesa { ctx: BaseAudioContext; /** Entrada direta. */ out: AudioNode; /** Entrada do eco de ambiente. */ eco: AudioNode; ruido: AudioBuffer }

/** Monta a mesa num contexto qualquer (o do aparelho ou um de medição). */
export function montar(ctx: BaseAudioContext): Mesa {
  const out = ctx.createGain(), grave = ctx.createBiquadFilter(), cola = ctx.createDynamicsCompressor(), teto = ctx.createDynamicsCompressor(), saida = ctx.createGain();
  // Abaixo de 45 Hz o alto-falante só distorce.
  grave.type = 'highpass'; grave.frequency.value = 45;
  cola.threshold.value = -20; cola.knee.value = 12; cola.ratio.value = 2.5; cola.attack.value = 0.008; cola.release.value = 0.18;
  teto.threshold.value = -8; teto.knee.value = 0; teto.ratio.value = 20; teto.attack.value = 0.001; teto.release.value = 0.09; saida.gain.value = 0.62;
  out.connect(grave).connect(cola).connect(teto).connect(saida).connect(ctx.destination);
  const sr = ctx.sampleRate, ruido = ctx.createBuffer(1, sr * 2, sr), d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Eco: sala de alvenaria, 1,1 s, escurecendo enquanto some.
  const eco = ctx.createGain(), sala = ctx.createConvolver(), volta = ctx.createGain(), n = Math.floor(sr * 1.1), ir = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const k = i / n, a = 0.55 * (1 - k) ** 1.5 + 0.06; y += a * (Math.random() * 2 - 1 - y); x[i] = i < sr * 0.012 ? 0 : y * Math.exp(-5.2 * k); } }
  sala.buffer = ir; volta.gain.value = 0.8; eco.connect(sala).connect(volta).connect(out);
  return { ctx, out, eco, ruido };
}

export interface Nota { f: number; /** Tom em que termina. */ ate?: number; t?: number; dur: number; vol: number; tipo?: OscillatorType; ataque?: number; /** Filtro que tira o brilho áspero. */ corte?: number; eco?: number }
export interface Sopro { f: number; ate?: number; t?: number; dur: number; vol: number; filtro?: BiquadFilterType; q?: number; ataque?: number; eco?: number }
export interface Voz { /** Contorno do tom: [segundos, Hz]. */ curva: [number, number][]; vol: number; t?: number; /** Cavidades da garganta em Hz. */ boca: number[]; vibrato?: number; /** Aspereza de rosnado, 0 a 1. */ rouco?: number; ar?: number; eco?: number }

/** Os sons são marcados um instante à frente, para o ataque não ser cortado se o navegador atrasar. */
const FOLGA = 0.008;
/** Os instrumentos da mesa. `destino` permite um volume próprio por jogo; `solta` varia o tom, para batidas repetidas não soarem iguais. */
export function instrumentos({ ctx, out, eco, ruido }: Mesa, destino: AudioNode = out) {
  const envia = (g: AudioNode, k = 0) => { g.connect(destino); if (k > 0) { const e = new GainNode(ctx, { gain: k }); g.connect(e).connect(eco); } };
  const envelope = (t: number, dur: number, vol: number, ataque: number) => { const g = new GainNode(ctx, { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.setTargetAtTime(0, t + ataque, Math.max(0.004, (dur - ataque) / 5)); return g; };
  const nota = ({ f, ate = f, t = 0, dur, vol, tipo = 'sine', ataque = 0.004, corte, eco: k }: Nota) => {
    const em = ctx.currentTime + FOLGA + t, o = ctx.createOscillator(), g = envelope(em, dur, vol, ataque); o.type = tipo; o.frequency.setValueAtTime(f, em); if (ate !== f) o.frequency.exponentialRampToValueAtTime(ate, em + dur * 0.8);
    if (corte) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = corte; o.connect(l).connect(g); } else o.connect(g);
    envia(g, k); o.start(em); o.stop(em + dur + 0.05);
  };
  const sopro = ({ f, ate = f, t = 0, dur, vol, filtro = 'bandpass', q = 0.8, ataque = 0.003, eco: k }: Sopro) => {
    const em = ctx.currentTime + FOLGA + t, s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = envelope(em, dur, vol, ataque); s.buffer = ruido; s.loop = true; l.type = filtro; l.Q.value = q; l.frequency.setValueAtTime(f, em); if (ate !== f) l.frequency.exponentialRampToValueAtTime(ate, em + dur);
    s.connect(l).connect(g); envia(g, k); s.start(em, Math.random() * 1.5); s.stop(em + dur + 0.05);
  };
  /** Barra de madeira ou metal macio: fundamental mais harmônicos que somem antes. É a voz de todos os avisos. */
  const barra = (f: number, t: number, vol: number, dur = 0.5, k = 0.25) => { nota({ f, t, dur, vol, eco: k }); nota({ f: f * 2, t, dur: dur * 0.6, vol: vol * 0.22 }); nota({ f: f * 3.93, t, dur: dur * 0.22, vol: vol * 0.12 }); };
  /** Garganta de bicho: corda vocal passando pelas cavidades da boca. */
  const voz = ({ curva, vol, t = 0, boca, vibrato = 0, rouco = 0, ar = 0, eco: k = 0.5 }: Voz) => {
    const em = ctx.currentTime + FOLGA + t, dur = curva[curva.length - 1][0], g = new GainNode(ctx, { gain: 0 }), aspero = ctx.createGain(), fonte = ctx.createGain(), fontes: AudioScheduledSourceNode[] = [];
    g.gain.setValueAtTime(0, em); g.gain.linearRampToValueAtTime(vol, em + dur * 0.16); g.gain.setValueAtTime(vol, em + dur * 0.62); g.gain.linearRampToValueAtTime(0, em + dur);
    for (const desvio of [0, 7]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = desvio; curva.forEach(([s, f], i) => (i ? o.frequency.linearRampToValueAtTime(f, em + s) : o.frequency.setValueAtTime(f, em + s))); if (vibrato) { const l = ctx.createOscillator(), p = ctx.createGain(); l.frequency.value = 5.2; p.gain.setValueAtTime(0, em); p.gain.linearRampToValueAtTime(vibrato, em + dur * 0.5); l.connect(p).connect(o.detune); fontes.push(l); } o.connect(fonte); fontes.push(o); }
    if (ar) { const s = ctx.createBufferSource(), a = ctx.createGain(); s.buffer = ruido; s.loop = true; a.gain.value = ar; s.connect(a).connect(fonte); fontes.push(s); }
    if (rouco) { const l = ctx.createOscillator(), p = ctx.createGain(); l.type = 'triangle'; l.frequency.setValueAtTime(34, em); l.frequency.linearRampToValueAtTime(23, em + dur); aspero.gain.value = 1 - rouco / 2; p.gain.value = rouco / 2; l.connect(p).connect(aspero.gain); fontes.push(l); }
    boca.forEach((f, i) => { const b = ctx.createBiquadFilter(), a = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 2.2 + i; a.gain.value = 1 / (1 + i * 0.9); fonte.connect(b).connect(a).connect(aspero); }); aspero.connect(g); envia(g, k);
    for (const s of fontes) { s.start(em); s.stop(em + dur + 0.05); }
  };
  return { nota, sopro, barra, voz };
}
export type Instrumentos = ReturnType<typeof instrumentos>;
