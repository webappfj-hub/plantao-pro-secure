/** Sons sintetizados no aparelho: não há arquivo para baixar. */
const KEY = 'plantaopro_som_v1';
let ctx: AudioContext | null = null;
let out: AudioNode;

/** Celular só libera o áudio dentro de um toque; por isso o motor é criado no primeiro gesto. */
function engine() {
  if (typeof AudioContext === 'undefined') return null;
  if (!ctx) {
    ctx = new AudioContext();
    // iPhone: toca como mídia, mesmo com a chave do silencioso ligada (Safari recente).
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    const master = ctx.createGain(), comp = ctx.createDynamicsCompressor();
    master.gain.value = 3; // alto-falante de celular é fraco
    master.connect(comp).connect(ctx.destination);
    out = master;
  }
  if (ctx.state !== 'running') void ctx.resume();
  return ctx;
}
if (typeof document !== 'undefined') for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(ev, () => {
  if (isMuted() || ctx?.state === 'running') return;
  const c = engine();
  if (!c) return;
  const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start();
}, true);
export const isMuted = () => { try { return localStorage.getItem(KEY) === '0'; } catch { return false; } };
export const setMuted = (m: boolean) => { try { localStorage.setItem(KEY, m ? '0' : '1'); } catch { /* vale até fechar */ } };

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.12, to = freq, delay = 0) {
  const t = ctx!.currentTime + delay, o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur);
}
function noise(dur: number, vol = 0.12, freq = 2500) {
  const n = Math.floor(ctx!.sampleRate * dur), b = ctx!.createBuffer(1, n, ctx!.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(out); s.start();
}
const SOUNDS = {
  card: () => noise(0.09, 0.35, 3200),
  place: () => { noise(0.05, 0.3, 1400); tone(360, 0.07, 'triangle', 0.08); },
  no: () => tone(300, 0.16, 'square', 0.06, 220),
  move: () => { tone(320, 0.08, 'triangle', 0.14, 200); noise(0.04, 0.15, 900); },
  take: () => { noise(0.14, 0.3, 700); tone(330, 0.2, 'sawtooth', 0.1, 170); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, f, i * 0.13)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, f, i * 0.18)),
  flip: () => { noise(0.05, 0.4, 1100); tone(240, 0.06, 'square', 0.06); },
  bumper: () => { tone(700, 0.12, 'square', 0.07, 1400); tone(350, 0.1, 'sine', 0.1); },
  sling: () => tone(260, 0.1, 'sawtooth', 0.08, 520),
  target: () => { tone(880, 0.1, 'sine', 0.14); tone(1320, 0.14, 'sine', 0.1, 1320, 0.07); },
  launch: () => tone(260, 0.4, 'sawtooth', 0.09, 1200),
  drain: () => tone(600, 0.6, 'sawtooth', 0.09, 180),
  uivo: () => { tone(210, 0.35, 'sawtooth', 0.07, 430); setTimeout(() => { tone(430, 1.05, 'sawtooth', 0.09, 300); tone(434, 1.05, 'triangle', 0.09, 304); }, 300); noise(0.4, 0.12, 500); },
  urro: () => { tone(120, 0.9, 'sawtooth', 0.13, 48); tone(78, 1, 'square', 0.05, 36); noise(0.7, 0.3, 300); },
  chiado: () => { noise(0.5, 0.35, 4200); tone(640, 0.35, 'sawtooth', 0.06, 190); tone(910, 0.22, 'square', 0.03, 300, 0.1); },
  assombro: () => { tone(420, 1.1, 'sine', 0.09, 760); tone(437, 1.1, 'sine', 0.07, 640, 0.08); noise(0.9, 0.12, 1700); },
  sumiu: () => { tone(900, 0.7, 'sine', 0.1, 110); noise(0.5, 0.25, 2600); },
  tombo: () => { tone(150, 0.5, 'sawtooth', 0.12, 32); noise(0.35, 0.5, 240); },
  pancada: () => { noise(0.12, 0.6, 420); tone(130, 0.16, 'triangle', 0.22, 48); },
  bloqueio: () => { noise(0.1, 0.5, 1500); tone(240, 0.22, 'triangle', 0.16, 120); },
  dor: () => { noise(0.18, 0.5, 260); tone(210, 0.28, 'sawtooth', 0.1, 80); },
  jato: () => noise(0.75, 0.55, 3400),
  siren: () => [0, 0.25, 0.5].forEach((d) => tone(650, 0.24, 'square', 0.06, 980, d)),
};
/** Para sons contínuos (motor, sirene): o mesmo contexto e volume geral. */
export const mixer = () => { const c = engine(); return c ? { ctx: c, out } : null; };
export function play(name: keyof typeof SOUNDS) {
  if (!isMuted() && engine()) SOUNDS[name]();
}
