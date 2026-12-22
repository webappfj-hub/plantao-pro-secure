/** Sons sintetizados no aparelho: não há arquivo para baixar. */
const KEY = 'plantaopro_som_v1';
let ctx: AudioContext | null = null;
export const isMuted = () => { try { return localStorage.getItem(KEY) === '0'; } catch { return false; } };
export const setMuted = (m: boolean) => { try { localStorage.setItem(KEY, m ? '0' : '1'); } catch { /* vale até fechar */ } };

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.12, to = freq, delay = 0) {
  const t = ctx!.currentTime + delay, o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + dur);
}
function noise(dur: number, vol = 0.12, freq = 2500) {
  const n = Math.floor(ctx!.sampleRate * dur), b = ctx!.createBuffer(1, n, ctx!.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(ctx!.destination); s.start();
}
const SOUNDS = {
  card: () => noise(0.09, 0.35, 3200),
  place: () => { noise(0.05, 0.3, 1400); tone(180, 0.07, 'triangle', 0.08); },
  no: () => tone(150, 0.16, 'square', 0.06, 110),
  move: () => { tone(320, 0.08, 'triangle', 0.14, 200); noise(0.04, 0.15, 900); },
  take: () => { noise(0.14, 0.3, 700); tone(130, 0.2, 'sawtooth', 0.1, 70); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, f, i * 0.13)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, f, i * 0.18)),
  flip: () => { noise(0.05, 0.3, 500); tone(110, 0.06, 'square', 0.06); },
  bumper: () => { tone(700, 0.12, 'square', 0.07, 1400); tone(350, 0.1, 'sine', 0.1); },
  sling: () => tone(260, 0.1, 'sawtooth', 0.08, 520),
  target: () => { tone(880, 0.1, 'sine', 0.14); tone(1320, 0.14, 'sine', 0.1, 1320, 0.07); },
  launch: () => tone(120, 0.4, 'sawtooth', 0.09, 900),
  drain: () => tone(400, 0.6, 'sawtooth', 0.09, 60),
  siren: () => [0, 0.25, 0.5].forEach((d) => tone(650, 0.24, 'square', 0.06, 980, d)),
};
export function play(name: keyof typeof SOUNDS) {
  if (isMuted() || typeof AudioContext === 'undefined') return;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  SOUNDS[name]();
}
