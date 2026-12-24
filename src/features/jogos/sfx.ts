import { ligar, tocar, type Timbre } from '@/lib/som';

/** Som dos jogos: a mesa do site, com a chave de som própria dos jogos. */
const KEY = 'plantaopro_som_v1';

/** Celular só libera o áudio dentro de um toque; por isso o motor é criado no primeiro gesto. */
function engine() {
  const m = ligar();
  // iPhone: toca como mídia, mesmo com a chave do silencioso ligada (Safari recente).
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (m && session && session.type !== 'playback') session.type = 'playback';
  return m;
}
let liberado = false;
if (typeof document !== 'undefined') for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(ev, () => {
  if (isMuted()) return;
  if (liberado && ligar()?.ctx.state === 'running') return;
  const c = engine()?.ctx;
  if (!c) return;
  liberado = true; const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start();
}, true);
export const isMuted = () => { try { return localStorage.getItem(KEY) === '0'; } catch { return false; } };
export const setMuted = (m: boolean) => { try { localStorage.setItem(KEY, m ? '0' : '1'); } catch { /* vale até fechar */ } };

/** Para sons contínuos (motor, sirene): a mesma mesa e o mesmo volume geral. */
export const mixer = engine;
export function play(name: Timbre) {
  if (!isMuted() && engine()) tocar(name);
}
