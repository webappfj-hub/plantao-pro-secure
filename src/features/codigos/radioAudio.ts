import { instrumentos } from '@/lib/som';
import { isMuted, mixer } from '@/features/jogos/sfx';
import { pronuncia, type Fala } from './codes';

/** Chiado, bipes e voz do rádio. A voz é a do próprio aparelho, em português. */
let volume = 0.7;
export const setVolume = (v: number) => { volume = v; };

const ruido = (dur: number, vol: number, freq: number, laco = false) => {
  const m = !isMuted() && volume > 0 && mixer(); if (!m) return () => {};
  const { ctx, out, ruido: b } = m;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; s.loop = laco; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.7; g.gain.value = vol * volume;
  s.connect(f).connect(g).connect(out); s.start(0, Math.random()); if (!laco) s.stop(ctx.currentTime + dur);
  return () => { g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); s.stop(ctx.currentTime + 0.2); };
};
const bipe = (freq: number, dur: number, atraso = 0, vol = 0.45) => {
  const m = !isMuted() && volume > 0 && mixer(); if (!m) return;
  instrumentos(m).nota({ f: freq, t: atraso, dur: dur + 0.03, vol: vol * volume, tipo: 'triangle', corte: 2600, ataque: 0.006 });
};
export const clique = () => { ruido(0.03, 0.8, 2300); };
export const tecla = () => bipe(1174.66, 0.05);
export const alarme = () => [0, 0.16, 0.32, 0.48].forEach((d, i) => bipe(i % 2 ? 880 : 698.46, 0.14, d, 0.34));
export const temVoz = () => typeof speechSynthesis !== 'undefined' && speechSynthesis.getVoices().some((v) => /^pt/i.test(v.lang));

let vez = 0;
export function calar() { vez++; try { speechSynthesis.cancel(); } catch { /* aparelho sem voz */ } }
const pausa = (ms: number) => new Promise<void>((r) => { window.setTimeout(r, ms); });

function voz(quem: Fala['quem'], texto: string) {
  // Sem voz em português (ou com o som desligado) o texto fica na tela pelo tempo da fala.
  const lendo = 700 + texto.length * 62;
  if (isMuted() || volume <= 0 || !temVoz()) return pausa(lendo);
  return new Promise<void>((fim) => {
    const u = new SpeechSynthesisUtterance(pronuncia(texto)), pt = speechSynthesis.getVoices().filter((v) => /^pt/i.test(v.lang)).sort((a, b) => Number(/BR/i.test(b.lang)) - Number(/BR/i.test(a.lang)));
    const br = pt.filter((v) => v.lang === pt[0].lang);
    u.voice = quem === 'base' ? br[0] : br[1] ?? br[0]; u.lang = u.voice.lang; u.volume = Math.min(1, volume * 1.2);
    u.pitch = quem === 'base' ? 0.82 : 1.12; u.rate = 1.02;
    // Alguns navegadores não avisam o fim da fala.
    const t = window.setTimeout(fim, lendo * 2.5), ok = () => { window.clearTimeout(t); fim(); };
    u.onend = ok; u.onerror = ok; speechSynthesis.speak(u);
  });
}

/** Transmite as falas em sequência, com clique de abertura, chiado de fundo e bipe de fim. Devolve falso se foi interrompido. */
export async function transmitir(falas: Fala[], aoFalar: (i: number) => void) {
  calar(); const minha = vez;
  for (let i = 0; i < falas.length; i++) {
    aoFalar(i); clique(); const chiado = ruido(1.5, 0.035, 1900, true);
    await pausa(160); if (vez === minha) await voz(falas[i].quem, falas[i].texto);
    chiado(); if (vez !== minha) return false;
    bipe(1174.66, 0.07, 0, 0.2); bipe(880, 0.09, 0.09, 0.2); await pausa(380); if (vez !== minha) return false;
  }
  aoFalar(-1); return true;
}
