import { isMuted, mixer } from './sfx';

/** Som da corrida a pé, sintetizado: passos, respiração, vento, pulo, tropeço e rádio. */
export function criarCorrida() {
  const m = mixer();
  if (!m) return { passo: () => {}, folego: () => {}, pulo: () => {}, tropeco: () => {}, radio: () => {}, metal: () => {}, golpe: () => {}, vento: () => {}, parar: () => {} };
  const { ctx, out } = m;
  const geral = ctx.createGain(); geral.gain.value = 1.7; geral.connect(out);
  const ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const sopro = (tipo: BiquadFilterType, f: number, dur: number, vol: number, ataque = 0.004, q = 0.8) => {
    if (isMuted()) return;
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = ruido; fl.type = tipo; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(g).connect(geral); s.start(t, Math.random() * 0.5); s.stop(t + dur);
  };
  const tom = (tipo: OscillatorType, de: number, ate: number, dur: number, vol: number, atraso = 0) => {
    if (isMuted()) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + atraso;
    o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(geral); o.start(t); o.stop(t + dur);
  };
  const ar = ctx.createBufferSource(), arF = ctx.createBiquadFilter(), arG = ctx.createGain();
  ar.buffer = ruido; ar.loop = true; arF.type = 'bandpass'; arF.frequency.value = 420; arF.Q.value = 0.5; arG.gain.value = 0; ar.connect(arF).connect(arG).connect(geral); ar.start();
  let vivo = true;
  return {
    /** Bota no chão: baque grave mais o arrasto da terra. */
    passo(forte: boolean) { tom('triangle', forte ? 190 : 165, 70, 0.09, 0.24); sopro('bandpass', forte ? 1700 : 1400, 0.1, 0.5); },
    folego(cansado: number, solta: boolean) { sopro('bandpass', solta ? 900 : 1500, 0.26, 0.012 + cansado * 0.03, 0.09, 1.4); },
    pulo() { sopro('highpass', 900, 0.24, 0.05, 0.05); },
    tropeco() { sopro('lowpass', 900, 0.35, 0.4); tom('sine', 130, 38, 0.3, 0.32); },
    radio() { tom('square', 1250, 1250, 0.08, 0.08); sopro('bandpass', 2200, 0.4, 0.3, 0.02, 2); tom('square', 880, 880, 0.1, 0.08, 0.4); },
    /** Tonfa na porta de aço: pancada e ressonância. */
    metal() { sopro('bandpass', 2600, 0.06, 0.5, 0.002, 1.2); [218, 431, 763, 1187, 1920].forEach((n, i) => tom(i ? 'sine' : 'triangle', n, n * 0.985, 1.1 - i * 0.17, 0.16 / (1 + i * 0.6))); },
    golpe() { sopro('bandpass', 700, 0.2, 0.16, 0.06, 0.9); },
    vento(v: number) { arG.gain.setTargetAtTime(document.hidden || isMuted() ? 0 : v * 0.05, ctx.currentTime, 0.15); },
    parar() { if (!vivo) return; vivo = false; ar.stop(); window.setTimeout(() => geral.disconnect(), 700); },
  };
}
