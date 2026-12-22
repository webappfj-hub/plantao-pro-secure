import { isMuted, mixer } from './sfx';

/** Som da perseguição, sintetizado: motor com marchas, vento, sirene contínua, pneu e turbo. */
export function criarMotor() {
  const m = isMuted() ? null : mixer();
  if (!m) return { atualizar: () => {}, batida: () => {}, bip: () => {}, parar: () => {} };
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
  // Sirene contínua: a frequência sobe e desce, como o "wail".
  const volSirene = ganho(0.016), corpo = ctx.createBiquadFilter(); corpo.type = 'bandpass'; corpo.frequency.value = 1100; corpo.Q.value = 0.8; corpo.connect(volSirene);
  const sirene = osc('square', 900, corpo), vai = ctx.createGain(); vai.gain.value = 360; vai.connect(sirene.frequency);
  osc('sine', 0.34, vai);
  const alvo = (p: AudioParam, v: number, t = 0.08) => p.setTargetAtTime(v, ctx.currentTime, t);
  const tom = (type: OscillatorType, de: number, ate: number, dur: number, vol: number) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(geral); o.start(t); o.stop(t + dur);
  };
  return {
    /** v vai de 0 (parado) a 1 (turbo); derrapa de 0 a 1. */
    atualizar(v: number, comTurbo: boolean, derrapa: number) {
      alvo(geral.gain, isMuted() || document.hidden ? 0 : 1, 0.05);
      const marcha = Math.min(3, Math.floor(v * 4)), giro = Math.min(1, v * 4 - marcha);
      const f = 48 + marcha * 9 + giro * 46;
      alvo(o1.frequency, f); alvo(o2.frequency, f * 1.012); alvo(o3.frequency, f / 2); alvo(lfo.frequency, f / 2);
      alvo(passa.frequency, 220 + f * 4 + (comTurbo ? 500 : 0));
      alvo(volMotor.gain, 0.04 + v * 0.035);
      alvo(vento.g.gain, v * v * 0.1); alvo(vento.filtro.frequency, 300 + v * 900);
      alvo(pneu.g.gain, derrapa * 0.09, 0.04);
      alvo(turbo.g.gain, comTurbo ? 0.08 : 0, 0.12);
    },
    batida() {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
      s.buffer = ruido; f.type = 'lowpass'; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(200, t + 0.6);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); s.connect(f).connect(g).connect(geral); s.start(t); s.stop(t + 0.7);
      tom('sine', 140, 32, 0.45, 0.4);
      [523, 787, 1243].forEach((n) => tom('triangle', n, n * 0.8, 0.25, 0.05));
    },
    bip(final: boolean) { tom('square', final ? 880 : 440, final ? 880 : 440, final ? 0.4 : 0.15, 0.07); },
    parar() { fontes.splice(0).forEach((s) => s.stop()); geral.disconnect(); },
  };
}
