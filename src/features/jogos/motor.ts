import { isMuted, mixer } from './sfx';

export const SIRENES = ['Contínua', 'Rápida', 'Dois tons', 'Desligada'] as const;

/** Som da perseguição, sintetizado: motor com marchas, sirene de três toques com eco, freio, buzina, trânsito e rádio. */
export function criarMotor() {
  const m = isMuted() ? null : mixer();
  if (!m) return { atualizar: () => {}, batida: () => {}, bip: () => {}, buzina: () => {}, passagem: () => {}, sirene: () => {}, radio: () => {}, parar: () => {} };
  const { ctx, out } = m;
  const geral = ctx.createGain(); geral.gain.value = 1; geral.connect(out);
  const fontes: AudioScheduledSourceNode[] = [];
  const ganho = (v: number, para: AudioNode = geral) => { const g = ctx.createGain(); g.gain.value = v; g.connect(para); return g; };
  const osc = (type: OscillatorType, f: number, para: AudioNode) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(para); o.start(); fontes.push(o); return o; };
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = ruido.getChannelData(0);
  for (let i = 0, ant = 0; i < d.length; i++) { ant = ant * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = ant * 2; }
  const chiado = (type: BiquadFilterType, f: number, q: number) => {
    const s = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), g = ganho(0);
    s.buffer = ruido; s.loop = true; filtro.type = type; filtro.frequency.value = f; filtro.Q.value = q; s.connect(filtro).connect(g); s.start(); fontes.push(s);
    return { filtro, g };
  };
  // Motor: graves distorcidos, com o "pulsar" dos cilindros.
  const volMotor = ganho(0.05), passa = ctx.createBiquadFilter(), satura = ctx.createWaveShaper(), pulso = ctx.createGain();
  satura.curve = Float32Array.from({ length: 256 }, (_, i) => Math.tanh((i / 128 - 1) * 3));
  passa.type = 'lowpass'; passa.Q.value = 3; pulso.gain.value = 0.7; pulso.connect(satura).connect(passa).connect(volMotor);
  const o1 = osc('sawtooth', 55, pulso), o2 = osc('sawtooth', 55.6, pulso), o3 = osc('square', 27.5, pulso);
  const lfoG = ganho(0.3, pulso.gain as unknown as AudioNode), lfo = osc('sine', 27, lfoG);
  const vento = chiado('bandpass', 500, 0.4), pneu = chiado('bandpass', 1900, 9), turbo = chiado('highpass', 2600, 0.7);
  // Sirene: duas ondas numa corneta estreita, com eco de rua.
  const volSirene = ganho(0.06), corneta = ctx.createBiquadFilter(), brilho = ctx.createBiquadFilter();
  corneta.type = 'bandpass'; corneta.frequency.value = 1050; corneta.Q.value = 0.9; brilho.type = 'peaking'; brilho.frequency.value = 2300; brilho.Q.value = 1.4; brilho.gain.value = 9;
  corneta.connect(brilho).connect(volSirene);
  const eco = ctx.createDelay(0.6), volta = ctx.createGain(), abafa = ctx.createBiquadFilter(), volEco = ganho(0.4);
  eco.delayTime.value = 0.21; volta.gain.value = 0.36; abafa.type = 'lowpass'; abafa.frequency.value = 1500;
  volSirene.connect(eco); eco.connect(abafa).connect(volta).connect(eco); abafa.connect(volEco);
  const s1 = osc('sawtooth', 700, corneta), s2 = osc('square', 705, ganho(0.45, corneta));
  let toque = 0, marchaAntes = 0;
  // Freio: guincho do pneu com dois assobios instáveis e o arrasto grave.
  const guincho = chiado('bandpass', 2700, 16), arrasto = chiado('lowpass', 420, 0.8);
  const alvo = (p: AudioParam, v: number, t = 0.08) => p.setTargetAtTime(v, ctx.currentTime, t);
  const tom = (type: OscillatorType, de: number, ate: number, dur: number, vol: number, atraso = 0) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + atraso;
    o.type = type; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(geral); o.start(t); o.stop(t + dur);
  };
  const lado = (pan: number) => { const p = ctx.createStereoPanner?.(); if (!p) return geral as AudioNode; p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(geral); return p as AudioNode; };
  const sopro = (tipo: BiquadFilterType, de: number, ate: number, dur: number, vol: number, saida: AudioNode, q = 0.8, atraso = 0) => {
    const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + atraso;
    n.buffer = ruido; fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(de, t); fl.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(fl).connect(g).connect(saida); n.start(t, Math.random()); n.stop(t + dur);
  };
  /** Buzina de duas cornetas; a do trânsito passa mais fina e de lado, caindo de tom. */
  const corneteiro = (notas: number[], dur: number, vol: number, saida: AudioNode, queda = 1) => {
    const t = ctx.currentTime, g = ctx.createGain(), fl = ctx.createBiquadFilter();
    fl.type = 'lowpass'; fl.frequency.value = 2600; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + dur - 0.05); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    fl.connect(g).connect(saida);
    for (const n of notas) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(n, t); o.frequency.linearRampToValueAtTime(n * queda, t + dur); o.connect(fl); o.start(t); o.stop(t + dur); }
  };
  return {
    /** v vai de 0 (parado) a 1 (turbo); derrapa de 0 a 1. */
    atualizar(v: number, comTurbo: boolean, derrapa: number, freio = 0) {
      if (!fontes.length) return;
      alvo(geral.gain, isMuted() || document.hidden ? 0 : 1, 0.05);
      const marcha = Math.min(3, Math.floor(v * 4)), giro = Math.min(1, v * 4 - marcha);
      if (marcha !== marchaAntes) { if (marcha > marchaAntes) { tom('sine', 95, 45, 0.12, 0.16); sopro('highpass', 3200, 1800, 0.16, 0.05, geral); } marchaAntes = marcha; }
      const t = ctx.currentTime, w = t % 1000;
      const freq = toque === 0 ? 620 + 760 * Math.sin(((w * 0.27) % 1) * Math.PI) ** 0.7 : toque === 1 ? 700 + 850 * (1 - ((w * 3.6) % 1)) : (w * 1.7) % 1 < 0.5 ? 960 : 700;
      alvo(s1.frequency, freq, toque === 2 ? 0.004 : 0.015); alvo(s2.frequency, freq * 1.007, toque === 2 ? 0.004 : 0.015);
      alvo(volSirene.gain, toque === 3 ? 0 : 0.06, 0.05);
      const g = freio * Math.min(1, v * 1.6);
      alvo(guincho.g.gain, g * 0.8, 0.05); alvo(guincho.filtro.frequency, 2150 + v * 900 + Math.sin(t * 37) * 130, 0.02); alvo(arrasto.g.gain, g * 0.16, 0.05);
      const f = 48 + marcha * 9 + giro * 46;
      alvo(o1.frequency, f); alvo(o2.frequency, f * 1.012); alvo(o3.frequency, f / 2); alvo(lfo.frequency, f / 2);
      alvo(passa.frequency, 220 + f * 4 + (comTurbo ? 500 : 0));
      alvo(volMotor.gain, 0.026 + v * 0.024);
      alvo(vento.g.gain, v * v * 0.1); alvo(vento.filtro.frequency, 300 + v * 900);
      alvo(pneu.g.gain, derrapa * 0.09, 0.04);
      alvo(turbo.g.gain, comTurbo ? 0.08 : 0, 0.12);
    },
    batida() {
      if (!fontes.length) return;
      sopro('highpass', 5200, 2600, 0.5, 0.16, geral, 0.7, 0.05); // vidro
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
      s.buffer = ruido; f.type = 'lowpass'; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(200, t + 0.6);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); s.connect(f).connect(g).connect(geral); s.start(t); s.stop(t + 0.7);
      tom('sine', 140, 32, 0.45, 0.4);
      [523, 787, 1243].forEach((n) => tom('triangle', n, n * 0.8, 0.25, 0.05));
    },
    buzina() { if (fontes.length) corneteiro([392, 494], 0.6, 0.15, geral); },
    /** Carro ultrapassado: vento que cai de tom, do lado em que ele está; às vezes buzina de volta. */
    passagem(pan: number, perto: boolean) {
      if (!fontes.length) return;
      const p = lado(pan * 0.9);
      sopro('bandpass', 1500, 380, 0.5, perto ? 0.3 : 0.17, p, 0.9);
      if (perto) corneteiro([466, 587], 0.6, 0.06, p, 0.82);
    },
    sirene(n: number) { toque = n; },
    /** Chamada de rádio: apito, voz abafada sem palavras e apito de fim. */
    radio() {
      if (!fontes.length) return;
      tom('square', 1300, 1300, 0.07, 0.025);
      for (let i = 0; i < 7; i++) { const at = 0.12 + i * 0.13; sopro('bandpass', 900 + Math.random() * 900, 700 + Math.random() * 900, 0.13, 0.07, geral, 5, at); tom('sawtooth', 130 + Math.random() * 50, 110 + Math.random() * 40, 0.11, 0.012, at); }
      tom('square', 950, 950, 0.09, 0.025, 1.1);
    },
    bip(final: boolean) { tom('square', final ? 880 : 440, final ? 880 : 440, final ? 0.4 : 0.15, 0.07); },
    parar() { fontes.splice(0).forEach((s) => s.stop()); geral.disconnect(); },
  };
}
