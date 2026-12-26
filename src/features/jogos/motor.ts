import { soar } from '@/lib/som';
import { isMuted, mixer } from './sfx';

/** Volume da sirene em destaque. */
const SIR = 0.05;
export const SIRENES = ['Contínua', 'Rápida', 'Dois tons', 'Desligada'] as const;

/** Som da perseguição: motor com marchas, sirene de três toques com eco, freio, buzina, trânsito e rádio. O motor é a base; o resto fica por cima sem encobrir. */
/** `timbre` acima de 1 deixa o ronco mais agudo: moto gira mais que carro. `forca` baixa é motor elétrico; zero é bicicleta. */
export function criarMotor(timbre = 1, forca = 1) {
  const m = mixer();
  if (!m) return { atualizar: () => {}, batida: () => {}, bip: () => {}, buzina: () => {}, passagem: () => {}, sirene: () => {}, radio: () => {}, parar: () => {} };
  const { ctx, out, eco: sala, ruido } = m;
  const geral = ctx.createGain(); geral.gain.value = 1; geral.connect(out);
  const fontes: AudioScheduledSourceNode[] = [];
  const ganho = (v: number, para: AudioNode = geral) => { const g = ctx.createGain(); g.gain.value = v; g.connect(para); return g; };
  const osc = (type: OscillatorType, f: number, para: AudioNode) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(para); o.start(); fontes.push(o); return o; };
  const chiado = (type: BiquadFilterType, f: number, q: number) => {
    const s = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), g = ganho(0);
    s.buffer = ruido; s.loop = true; filtro.type = type; filtro.frequency.value = f; filtro.Q.value = q; s.connect(filtro).connect(g); s.start(); fontes.push(s);
    return { filtro, g };
  };
  // Motor: graves distorcidos, com o "pulsar" dos cilindros.
  const volMotor = ganho(0.05), corpo = ctx.createBiquadFilter(), passa = ctx.createBiquadFilter(), satura = ctx.createWaveShaper(), pulso = ctx.createGain();
  satura.curve = Float32Array.from({ length: 256 }, (_, i) => Math.tanh((i / 128 - 1) * 1.8));
  passa.type = 'lowpass'; passa.Q.value = 0.9; corpo.type = 'peaking'; corpo.frequency.value = 135; corpo.Q.value = 0.9; corpo.gain.value = 7; pulso.gain.value = 0.7; pulso.connect(satura).connect(passa).connect(corpo).connect(volMotor);
  const o1 = osc('sawtooth', 55, pulso), o2 = osc('sawtooth', 55.6, pulso), o3 = osc('square', 27.5, pulso);
  const lfoG = ganho(0.3, pulso.gain as unknown as AudioNode), lfo = osc('sine', 27, lfoG);
  const vento = chiado('bandpass', 500, 0.4), pneu = chiado('bandpass', 1250, 3.5), turbo = chiado('bandpass', 2300, 1.1);
  // Sirene: duas ondas numa corneta estreita, com eco de rua.
  const volSirene = ganho(0), corneta = ctx.createBiquadFilter(), brilho = ctx.createBiquadFilter();
  corneta.type = 'bandpass'; corneta.frequency.value = 900; corneta.Q.value = 0.8; brilho.type = 'lowpass'; brilho.frequency.value = 2100; brilho.Q.value = 0.5;
  corneta.connect(brilho).connect(volSirene);
  const eco = ctx.createDelay(0.6), volta = ctx.createGain(), abafa = ctx.createBiquadFilter(), volEco = ganho(0.4);
  eco.delayTime.value = 0.21; volta.gain.value = 0.36; abafa.type = 'lowpass'; abafa.frequency.value = 1500;
  volSirene.connect(eco); eco.connect(abafa).connect(volta).connect(eco); abafa.connect(volEco);
  const s1 = osc('triangle', 700, corneta), s2 = osc('sawtooth', 705, ganho(0.3, corneta)); { const e = ctx.createGain(); e.gain.value = 0.35; volSirene.connect(e).connect(sala); }
  let toque = 0, marchaAntes = 0, ligada = ctx.currentTime;
  // Freio: guincho do pneu com dois assobios instáveis e o arrasto grave.
  const guincho = chiado('bandpass', 1500, 9), arrasto = chiado('lowpass', 420, 0.8);
  const alvo = (p: AudioParam, v: number, t = 0.08) => p.setTargetAtTime(v, ctx.currentTime, t);
  const lado = (pan: number) => { const p = ctx.createStereoPanner?.(); if (!p) return geral as AudioNode; p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(geral); return p as AudioNode; };
  const sopro = (tipo: BiquadFilterType, de: number, ate: number, dur: number, vol: number, saida: AudioNode, q = 0.8, atraso = 0) => {
    const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + atraso;
    n.buffer = ruido; fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(de, t); fl.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(fl).connect(g).connect(saida); n.start(t, Math.random()); n.stop(t + dur + 0.02);
  };
  /** Buzina de duas cornetas; a do trânsito passa mais fina e de lado, caindo de tom. */
  const corneteiro = (notas: number[], dur: number, vol: number, saida: AudioNode, queda = 1) => {
    const t = ctx.currentTime, g = ctx.createGain(), fl = ctx.createBiquadFilter();
    fl.type = 'lowpass'; fl.frequency.value = 1700; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + dur - 0.05); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    fl.connect(g).connect(saida);
    for (const n of notas) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(n, t); o.frequency.linearRampToValueAtTime(n * queda, t + dur); o.connect(fl); o.start(t); o.stop(t + dur); }
  };
  return {
    /** v vai de 0 (parado) a 1 (turbo); derrapa de 0 a 1. */
    atualizar(v: number, comTurbo: boolean, derrapa: number, freio = 0) {
      if (!fontes.length) return;
      alvo(geral.gain, isMuted() || document.hidden ? 0 : 1, 0.05);
      const marcha = Math.min(3, Math.floor(v * 4)), giro = Math.min(1, v * 4 - marcha);
      if (marcha !== marchaAntes) { if (marcha > marchaAntes && forca > 0.5) soar(m, 'marcha', 1, 1, geral); marchaAntes = marcha; }
      const t = ctx.currentTime, w = t % 1000;
      const freq = toque === 0 ? 620 + 760 * Math.sin(((w * 0.27) % 1) * Math.PI) ** 0.7 : toque === 1 ? 700 + 850 * (1 - ((w * 3.6) % 1)) : (w * 1.7) % 1 < 0.5 ? 960 : 700;
      alvo(s1.frequency, freq, toque === 2 ? 0.004 : 0.015); alvo(s2.frequency, freq * 1.007, toque === 2 ? 0.004 : 0.015);
      // Três segundos em destaque; depois recua para trás do motor.
      alvo(volSirene.gain, toque === 3 ? 0 : t - ligada < 3 ? SIR : SIR * 0.55, t - ligada < 3 ? 0.08 : 0.8);
      const g = freio * Math.min(1, v * 1.6);
      alvo(guincho.g.gain, g * 0.13, 0.07); alvo(guincho.filtro.frequency, 1150 + v * 420 + Math.sin(t * 23) * 60, 0.03); alvo(arrasto.g.gain, g * 0.045, 0.06);
      const f = (48 + marcha * 9 + giro * 46) * timbre;
      alvo(o1.frequency, f); alvo(o2.frequency, f * 1.012); alvo(o3.frequency, f / 2); alvo(lfo.frequency, f / 2);
      alvo(passa.frequency, 220 + f * 4 + (comTurbo ? 500 : 0));
      alvo(volMotor.gain, (0.012 + v * 0.009) * forca);
      alvo(vento.g.gain, v * v * 0.025); alvo(vento.filtro.frequency, 300 + v * 900);
      alvo(pneu.g.gain, derrapa * 0.05, 0.06);
      alvo(turbo.g.gain, comTurbo ? 0.022 : 0, 0.2);
    },
    batida() { if (fontes.length) soar(m, 'batida', 1, 1, geral); },
    buzina() { if (fontes.length) corneteiro([370, 440], 0.5, 0.05, geral); },
    /** Carro ultrapassado: vento que cai de tom, do lado em que ele está; às vezes buzina de volta. */
    passagem(pan: number, perto: boolean) {
      if (!fontes.length) return;
      const p = lado(pan * 0.9);
      sopro('bandpass', 1500, 380, 0.5, perto ? 0.13 : 0.08, p, 0.9);
      if (perto) corneteiro([440, 554], 0.5, 0.02, p, 0.86);
    },
    sirene(n: number) { toque = n; ligada = ctx.currentTime; },
    radio() { if (fontes.length) soar(m, 'radio', 1, 1, geral); },
    bip(final: boolean) { if (fontes.length) soar(m, final ? 'largada' : 'contagem', 1, 1, geral); },
    parar() { if (!fontes.length) return; geral.gain.cancelScheduledValues(ctx.currentTime); alvo(geral.gain, 0, 0.06); fontes.splice(0).forEach((s) => s.stop(ctx.currentTime + 0.4)); window.setTimeout(() => geral.disconnect(), 500); },
  };
}
