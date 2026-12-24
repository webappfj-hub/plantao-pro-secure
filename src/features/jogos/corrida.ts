import { soar, type Timbre } from '@/lib/som';
import { isMuted, mixer } from './sfx';

/** Som de quem anda a pé: passos, respiração, vento, pulo, tropeço, rádio e tonfa. */
export function criarCorrida(piso: 'terra' | 'cimento' = 'terra') {
  const m = mixer();
  if (!m) return { passo: () => {}, folego: () => {}, pulo: () => {}, tropeco: () => {}, radio: () => {}, metal: () => {}, golpe: () => {}, vento: () => {}, parar: () => {} };
  const { ctx, out, ruido } = m, geral = ctx.createGain(); geral.connect(out);
  const som = (n: Timbre, ganho = 1) => { if (!isMuted()) soar(m, n, ganho, 1, geral); };
  const ar = ctx.createBufferSource(), arF = ctx.createBiquadFilter(), arG = ctx.createGain();
  ar.buffer = ruido; ar.loop = true; arF.type = 'bandpass'; arF.frequency.value = 420; arF.Q.value = 0.5; arG.gain.value = 0; ar.connect(arF).connect(arG).connect(geral); ar.start();
  let vivo = true;
  return {
    /** Bota no chão. Os dois pés têm peso um pouco diferente. */
    passo(forte: boolean) { som(piso === 'terra' ? 'passoTerra' : 'passoPiso', forte ? 1 : 0.82); },
    folego(cansado: number, solta: boolean) { som(solta ? 'solta' : 'respira', 0.3 + cansado * 0.7); },
    pulo() { som('pulo'); }, tropeco() { som('tropeco'); }, radio() { som('radio'); }, metal() { som('metal'); }, golpe() { som('golpe'); },
    vento(v: number) { arG.gain.setTargetAtTime(document.hidden || isMuted() ? 0 : v * 0.02, ctx.currentTime, 0.25); },
    parar() { if (!vivo) return; vivo = false; geral.gain.setTargetAtTime(0, ctx.currentTime, 0.12); ar.stop(ctx.currentTime + 0.7); window.setTimeout(() => geral.disconnect(), 800); },
  };
}
