import { soar } from '@/lib/som';
import { quieto } from './pausa';
import { roncoDe } from './roncos';
import { isMuted, mixer } from './sfx';
import { criarVoz } from './sintese';

/** Volume da sirene em destaque. */
const SIR = 0.05;
/** Volume do motor de quem joga. */
const MOTOR = 0.125;
export const SIRENES = ['Contínua', 'Rápida', 'Dois tons', 'Desligada'] as const;

/** Som da perseguição: motor com marchas, sirene de três toques com eco, freio, buzina, trânsito e rádio. O motor é a base; o resto fica por cima sem encobrir. */
/** O ronco vem do veículo: cilindros, escapamento, turbina, zumbido elétrico ou corrente de bicicleta. */
/** Só viatura tem sirene. Em dupla, cada motor sai do lado da tela do seu jogador. */
export function criarMotor(id: string, { viatura = false, pan = 0, volume = 1 }: { viatura?: boolean; pan?: number; volume?: number } = {}) {
  const m = mixer(), R = roncoDe(id), queima = R.tipo === 'queima';
  if (!m) return { atualizar: () => {}, batida: () => {}, estalo: (_?: number) => {}, arranha: () => {}, bip: () => {}, buzina: () => {}, passagem: () => {}, sirene: () => {}, radio: () => {}, parar: () => {} };
  const { ctx, out, eco: sala, ruido } = m;
  const geral = ctx.createGain(); geral.gain.value = volume; const meuLado = pan ? ctx.createStereoPanner?.() : null; if (meuLado) { meuLado.pan.value = pan; geral.connect(meuLado).connect(out); } else geral.connect(out);
  const fontes: AudioScheduledSourceNode[] = [];
  const ganho = (v: number, para: AudioNode = geral) => { const g = ctx.createGain(); g.gain.value = v; g.connect(para); return g; };
  const osc = (type: OscillatorType, f: number, para: AudioNode) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(para); o.start(); fontes.push(o); return o; };
  const chiado = (type: BiquadFilterType, f: number, q: number) => {
    const s = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), g = ganho(0);
    s.buffer = ruido; s.loop = true; filtro.type = type; filtro.frequency.value = f; filtro.Q.value = q; s.connect(filtro).connect(g); s.start(); fontes.push(s);
    return { filtro, g };
  };
  // Motor: as explosões gravadas em laços, por giro e por acelerador (veja `sintese.ts`).
  const voz = queima ? criarVoz(ctx, id, geral) : null; let carga = 0, blip = 0, troca = 0, pipoco = 0;
  // Peças em volta do motor: válvulas, turbina, zumbido elétrico, corrente e a catraca da bicicleta.
  const metal = chiado('bandpass', R.metal?.[0] ?? 2000, 2.2), turbina = ganho(0), assobio = osc('sine', 2000, turbina), eletrico = ganho(0), z1 = osc('sine', 200, eletrico), z2 = osc('triangle', 300, ganho(0.35, eletrico)), z3 = osc('sine', 900, ganho(0.16, eletrico));
  let catraca: { s: AudioBufferSourceNode; g: GainNode } | null = null;
  if (R.buzina === 'sino') { const n = Math.floor(ctx.sampleRate * 0.5), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let k = 0; k < 10; k++) for (let i = 0, o = Math.floor((k * n) / 10); i < 420 && o + i < n; i++) d[o + i] = (Math.random() * 2 - 1) * Math.exp(-i / 70) * (k % 2 ? 0.8 : 1); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ganho(0); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 4200; f.Q.value = 1.6; s.connect(f).connect(g); s.start(); fontes.push(s); catraca = { s, g }; }
  const vento = chiado('bandpass', 500, 0.4), pneu = chiado('bandpass', 1250, 3.5), turbo = chiado('bandpass', 2300, 1.1);
  // Sirene: duas ondas numa corneta estreita, com eco de rua.
  const volSirene = ganho(0), corneta = ctx.createBiquadFilter(), brilho = ctx.createBiquadFilter();
  corneta.type = 'bandpass'; corneta.frequency.value = 900; corneta.Q.value = 0.8; brilho.type = 'lowpass'; brilho.frequency.value = 2100; brilho.Q.value = 0.5;
  corneta.connect(brilho).connect(volSirene);
  const eco = ctx.createDelay(0.6), volta = ctx.createGain(), abafa = ctx.createBiquadFilter(), volEco = ganho(0.4);
  eco.delayTime.value = 0.21; volta.gain.value = 0.36; abafa.type = 'lowpass'; abafa.frequency.value = 1500;
  volSirene.connect(eco); eco.connect(abafa).connect(volta).connect(eco); abafa.connect(volEco);
  const s1 = viatura ? osc('triangle', 700, corneta) : null, s2 = viatura ? osc('sawtooth', 705, ganho(0.3, corneta)) : null; if (viatura) { const e = ctx.createGain(); e.gain.value = 0.35; volSirene.connect(e).connect(sala); }
  let toque = viatura ? 0 : 3, marchaAntes = 0, ultimo = ctx.currentTime, turboAntes = false, ligada = ctx.currentTime;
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
    atualizar(v: number, comTurbo: boolean, derrapa: number, freio = 0, caixa?: { giro: number; marcha: number; corta: boolean; afoga: boolean; acelera: boolean }) {
      if (!fontes.length) return;
      alvo(geral.gain, isMuted() || quieto() ? 0 : volume, 0.05);
      const marcha = caixa?.marcha ?? Math.min(3, Math.floor(v * 4)), giro = caixa?.giro ?? Math.min(1, v * 4 - marcha);
      const t = ctx.currentTime, dt = Math.min(0.1, Math.max(0, t - ultimo)); ultimo = t;
      // Subir corta o motor por um instante e o giro cai; reduzir pede uma acelerada curta para casar o giro, e ele sobe.
      if (marcha !== marchaAntes) {
        if (queima && marchaAntes > 0 && marcha > 0) { if (marcha > marchaAntes) { troca = t + 0.09; soar(m, 'marcha', 1, 1, geral); if (R.pipoca && giro > 0.6) sopro('lowpass', 700, 150, 0.08, 0.07, geral, 1.2, 0.07); } else { blip = t + 0.2; soar(m, 'marcha', 0.6, 0.8, geral); } }
        marchaAntes = marcha;
      }
      // Turbo: a pressão entra com um sopro que sobe e, ao soltar, a válvula alivia.
      if (comTurbo !== turboAntes) { turboAntes = comTurbo; if (comTurbo) sopro('bandpass', 420, 2600, 0.5, 0.07, geral, 1.2); else if (queima) { sopro('bandpass', 3400, 1300, 0.26, 0.06, geral, 1.6); sopro('bandpass', 2600, 1100, 0.16, 0.035, geral, 1.6, 0.17); } }
      const w = t % 1000;
      if (s1 && s2) { const freq = toque === 0 ? 620 + 760 * Math.sin(((w * 0.27) % 1) * Math.PI) ** 0.7 : toque === 1 ? 700 + 850 * (1 - ((w * 3.6) % 1)) : (w * 1.7) % 1 < 0.5 ? 960 : 700;
      alvo(s1.frequency, freq, toque === 2 ? 0.004 : 0.015); alvo(s2.frequency, freq * 1.007, toque === 2 ? 0.004 : 0.015);
      // Três segundos em destaque; depois recua para trás do motor.
      alvo(volSirene.gain, toque === 3 ? 0 : t - ligada < 3 ? SIR : SIR * 0.55, t - ligada < 3 ? 0.08 : 0.8); }
      const g = freio * Math.min(1, v * 1.6);
      alvo(guincho.g.gain, g * 0.13, 0.07); alvo(guincho.filtro.frequency, 1150 + v * 420 + Math.sin(t * 23) * 60, 0.03); alvo(arrasto.g.gain, g * 0.045, 0.06);
      const puxa = caixa ? caixa.acelera : true;
      if (voz) {
        const noBlip = t < blip, noCorte = t < troca, quer = noCorte ? 0 : noBlip ? 0.85 : caixa?.corta ? ((t * 14) % 1 < 0.45 ? 0 : 1) : puxa ? (comTurbo ? 1 : 0.86) : 0;
        // O acelerador abre depressa e fecha um pouco mais devagar.
        carga += (quer - carga) * Math.min(1, dt * (noCorte || caixa?.corta ? 60 : quer > carga ? 16 : 10));
        const treme = caixa?.afoga ? Math.sin(t * 46) * 0.018 : 0, g2 = Math.max(0, Math.min(1.02, giro + treme + (noBlip ? Math.sin(((blip - t) / 0.2) * Math.PI) * 0.07 : 0)));
        voz.toca({ giro: g2, carga: caixa?.afoga ? 0.7 + Math.sin(t * 46) * 0.3 : carga, marcha: Math.max(1, marcha), nivel: MOTOR * (noCorte ? 0.55 : 1) * (comTurbo ? 1.12 : 1), muda: noCorte || caixa?.corta ? 0.012 : 0.035 });
        // Pé fora em giro alto: sobra combustível no escapamento, e ele pipoca.
        if (R.pipoca && !puxa && !noBlip && giro > 0.45 && v > 0.1 && t > pipoco) { pipoco = t + (0.4 + Math.random() * 1.2) / R.pipoca; const f = 0.4 + Math.random() * 0.6; sopro('lowpass', 1100, 190, 0.05 + Math.random() * 0.04, 0.07 * f, geral, 1.3); }
        alvo(assobio.frequency, 1500 + giro * 4200, 0.18); alvo(turbina.gain, (R.turbina ?? 0) * giro * giro * carga * (comTurbo ? 1.7 : 1), puxa ? 0.2 : 0.05);
      } else {
        if (R.zumbe) { /* solto, o motor vira gerador: mais fino e mais fraco */ const e = R.zumbe[0] + (R.zumbe[1] - R.zumbe[0]) * v; alvo(z1.frequency, e * (puxa ? 1 : 0.94), 0.05); alvo(z2.frequency, e * R.banco * (puxa ? 1 : 1.32), 0.07); alvo(z3.frequency, e * (puxa ? 4.07 : 5.4), 0.07); alvo(eletrico.gain, R.vol * (puxa ? 0.012 + v * 0.012 : 0.0075 * Math.min(1, v * 4)) * (comTurbo ? 1.4 : 1), 0.09); }
        // Corrente enquanto pedala; ao parar de pedalar, a catraca estala no ritmo da roda.
        alvo(metal.g.gain, (R.metal?.[1] ?? 0) * v * (R.tipo === 'pedal' ? 0.7 + Math.sin(t * (9 + v * 7)) * 0.5 : 1));
        if (catraca) { alvo(catraca.s.playbackRate, 0.35 + v * 2.1, 0.05); alvo(catraca.g.gain, v < 0.03 ? 0 : puxa ? 0.006 : 0.09, 0.04); }
      }
      alvo(vento.g.gain, v * v * 0.025); alvo(vento.filtro.frequency, 300 + v * 900);
      alvo(pneu.g.gain, derrapa * 0.05, 0.06);
      alvo(turbo.g.gain, comTurbo ? 0.022 : 0, 0.2);
    },
    /** Estalo do escapamento na troca em giro alto e no corte. */
    estalo(vol = 1) { if (fontes.length && queima) { sopro('lowpass', 900, 160, 0.09, 0.16 * vol, geral, 1.4); sopro('bandpass', 1800, 500, 0.05, 0.05 * vol, geral, 0.8, 0.05); } },
    /** Marcha que não entra. */
    arranha() { if (fontes.length) sopro('bandpass', 2600, 1700, 0.16, 0.07, geral, 6); },
    batida() { if (fontes.length) soar(m, 'batida', 1, 1, geral); },
    buzina() {
      if (!fontes.length) return;
      if (R.buzina === 'sino') { for (const atraso of [0, 0.16]) { const t = ctx.currentTime + atraso; for (const [n, g0, d] of [[2350, 0.05, 0.9], [3920, 0.022, 0.5], [6100, 0.01, 0.25]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = n; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(geral); o.start(t); o.stop(t + d + 0.02); } } return; }
      corneteiro(R.buzina === 'pesado' ? [262, 330] : R.buzina === 'moto' ? [466] : R.buzina === 'bip' ? [620] : [370, 440], R.buzina === 'bip' ? 0.22 : 0.5, R.buzina === 'bip' || R.buzina === 'moto' ? 0.04 : 0.05, geral);
    },
    /** Carro ultrapassado: vento que cai de tom, do lado em que ele está; às vezes buzina de volta. */
    passagem(pan: number, perto: boolean) {
      if (!fontes.length) return;
      const p = lado(pan * 0.9);
      sopro('bandpass', 1500, 380, 0.5, perto ? 0.13 : 0.08, p, 0.9);
      if (perto) corneteiro([440, 554], 0.5, 0.02, p, 0.86);
    },
    sirene(n: number) { if (!viatura) return; toque = n; ligada = ctx.currentTime; },
    radio() { if (fontes.length) soar(m, 'radio', 1, 1, geral); },
    bip(final: boolean) { if (fontes.length) soar(m, final ? 'largada' : 'contagem', 1, 1, geral); },
    parar() { if (!fontes.length) return; geral.gain.cancelScheduledValues(ctx.currentTime); alvo(geral.gain, 0, 0.06); voz?.parar(ctx.currentTime + 0.4); fontes.splice(0).forEach((s) => s.stop(ctx.currentTime + 0.4)); window.setTimeout(() => geral.disconnect(), 500); },
  };
}
