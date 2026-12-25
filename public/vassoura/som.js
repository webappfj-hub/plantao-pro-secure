// Som da vassoura e do bolo: música e efeitos gerados na hora (WebAudio), sem arquivo de áudio.
let C = null, saida, fx, mus, ruido, eco, ligado = true, tema = null, passo = 0, prox = 0, corre = 0, mudoEl = null;
const R = Math.random, hz = (n) => 440 * 2 ** ((n - 69) / 12);
/** No iPhone, o botão de silencioso corta o WebAudio: avisa que é mídia e, nos aparelhos antigos, mantém um áudio vazio tocando. */
export function destrava() {
  try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch { /* segue para o plano B */ }
  if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return;
  if (!mudoEl) { const n = 8000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), s = (p, t) => [...t].forEach((c, i) => { b[p + i] = c.charCodeAt(0); }); s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); mudoEl = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); mudoEl.loop = true; mudoEl.setAttribute('playsinline', ''); }
  if (mudoEl.paused) mudoEl.play().catch(() => {});
}
export function liga() {
  destrava(); if (C) { if (C.state !== 'running') C.resume().catch(() => {}); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A();
  const lim = C.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; saida = C.createGain(); saida.gain.value = ligado ? 0.85 : 0; saida.connect(lim).connect(C.destination);
  fx = C.createGain(); fx.gain.value = 0.95; fx.connect(saida); mus = C.createGain(); mus.gain.value = 0.2; mus.connect(saida);
  const L = Math.floor(C.sampleRate * 0.9), b = C.createBuffer(2, L, C.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (R() * 2 - 1) * (1 - i / L) ** 3; } eco = C.createConvolver(); eco.buffer = b; const g = C.createGain(); g.gain.value = 0.22; eco.connect(g).connect(saida);
  ruido = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
  if (C.state !== 'running') C.resume().catch(() => {}); setInterval(toca, 50);
}
export function mudo(v) { ligado = !v; if (saida) saida.gain.setTargetAtTime(v ? 0 : 0.85, C.currentTime, 0.03); }
const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function tom(f, t, d, v, { tipo = 'triangle', ate, a = 0.004, dest = fx, filtro, molha = 0, treme = 0 } = {}) {
  const o = C.createOscillator(), g = C.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + d); env(g, t, a, v, d); let n = o;
  if (treme) { const l = C.createOscillator(), k = C.createGain(); l.frequency.value = 7; k.gain.value = f * treme; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + a + d); }
  if (filtro) { const l = C.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = filtro; n = o.connect(l); } n.connect(g); g.connect(dest); if (molha) { const m = C.createGain(); m.gain.value = molha; g.connect(m).connect(eco); } o.start(t); o.stop(t + a + d + 0.05);
}
function sopro(t, d, v, { f = 1200, ate, tipo = 'bandpass', q = 1, a = 0.004, dest = fx } = {}) { const s = C.createBufferSource(), l = C.createBiquadFilter(), g = C.createGain(); s.buffer = ruido; s.loop = true; l.type = tipo; l.frequency.setValueAtTime(f, t); if (ate) l.frequency.exponentialRampToValueAtTime(ate, t + d); l.Q.value = q; env(g, t, a, v, d); s.connect(l).connect(g).connect(dest); s.start(t, R()); s.stop(t + a + d + 0.05); }
/** Voz de desenho: corda vocal sintética passando por duas ressonâncias de vogal. */
function voz(t, d, f, ate, [f1, f2], v = 0.3) { const o = C.createOscillator(), g = C.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ate, t + d); env(g, t, 0.02, v, d); for (const [k, q, m] of [[f1, 6, 1], [f2, 9, 0.6]]) { const b = C.createBiquadFilter(), n = C.createGain(); b.type = 'bandpass'; b.frequency.value = k; b.Q.value = q; n.gain.value = m * 2.2; o.connect(b).connect(n).connect(g); } g.connect(fx); o.start(t); o.stop(t + d + 0.1); }
const AA = [900, 1500], IH = [420, 2500], EE = [600, 2100], OO = [500, 950];
/** Altura da voz de cada jogador: Sophia, Enzo, Isabela. */
const TIMBRE = [1.12, 0.86, 1.28];
const E = {
  botao: (t) => { tom(640, t, 0.07, 0.16, { ate: 960 }); },
  passo: (t) => { sopro(t, 0.05, 0.16, { f: 420 + R() * 260, tipo: 'lowpass' }); tom(150 + R() * 30, t, 0.05, 0.07, { tipo: 'sine', ate: 80 }); },
  conta: (t) => { tom(523, t, 0.18, 0.2, { tipo: 'square', filtro: 2200, molha: 0.5 }); tom(262, t, 0.18, 0.16); },
  vai: (t) => { for (const f of [784, 988, 1175]) tom(f, t, 0.5, 0.12, { tipo: 'square', filtro: 3000, molha: 0.5 }); sopro(t, 0.4, 0.16, { f: 1500, ate: 5000 }); },
  golpe: (t) => { sopro(t, 0.24, 0.55, { f: 450, ate: 2600, q: 1.3 }); sopro(t + 0.05, 0.16, 0.2, { f: 5200, ate: 2600, q: 0.8 }); },
  pancada: (t) => { tom(210, t, 0.16, 0.5, { tipo: 'sine', ate: 62 }); sopro(t, 0.08, 0.5, { f: 1500, ate: 500 }); tom(520, t + 0.01, 0.3, 0.16, { ate: 300, treme: 0.12 }); for (let i = 0; i < 4; i++) sopro(t + 0.05 + i * 0.035, 0.05, 0.13, { f: 4200 - i * 500, q: 2 }); },
  ai: (t, i) => { voz(t + 0.04, 0.34, 470 * TIMBRE[i], 300 * TIMBRE[i], AA, 0.34); },
  ri: (t, i) => { for (let k = 0; k < 4; k++) voz(t + k * 0.12, 0.08, (430 - k * 16) * TIMBRE[i], (370 - k * 16) * TIMBRE[i], k % 2 ? IH : EE, 0.24); },
  oba: (t, i) => { voz(t, 0.12, 330 * TIMBRE[i], 400 * TIMBRE[i], OO, 0.26); voz(t + 0.14, 0.26, 460 * TIMBRE[i], 540 * TIMBRE[i], AA, 0.28); },
  hum: (t, i) => { voz(t + 0.16, 0.22, 270 * TIMBRE[i], 330 * TIMBRE[i], [320, 900], 0.3); },
  disparo: (t) => { sopro(t, 0.4, 0.38, { f: 700, ate: 3000 }); tom(200, t, 0.3, 0.13, { tipo: 'sawtooth', ate: 640, filtro: 1500 }); },
  troca: (t) => { tom(494, t, 0.13, 0.16, { tipo: 'square', filtro: 2600 }); tom(659, t + 0.1, 0.13, 0.16, { tipo: 'square', filtro: 2600 }); tom(988, t + 0.2, 0.3, 0.16, { tipo: 'square', filtro: 2600, molha: 0.5 }); },
  tomou: (t) => { sopro(t, 0.14, 0.34, { f: 900, ate: 3200 }); tom(420, t, 0.16, 0.2, { ate: 1100 }); tom(1100, t + 0.14, 0.2, 0.13, { ate: 1400, molha: 0.5 }); },
  pegou: (t) => { [523, 659, 880].forEach((f, k) => tom(f, t + k * 0.07, 0.22, 0.2, { molha: 0.4 })); },
  mordida: (t) => { for (const k of [0, 0.12, 0.23]) { sopro(t + k, 0.055, 0.55, { f: 2300 + R() * 900, ate: 700, q: 1.4 }); sopro(t + k + 0.03, 0.05, 0.3, { f: 700, tipo: 'lowpass' }); } },
  acabou: (t) => { [523, 494, 440, 392].forEach((f, k) => tom(f, t + k * 0.13, 0.22, 0.18, { treme: 0.03, molha: 0.4 })); },
  bolo: (t) => { [523, 659, 784, 1047].forEach((f, k) => tom(f, t + k * 0.08, 0.4, 0.15, { molha: 0.7 })); for (let k = 0; k < 5; k++) tom(2100 + R() * 1400, t + 0.3 + k * 0.06, 0.25, 0.05, { tipo: 'sine', molha: 0.8 }); },
  fatia: (t) => { tom(740, t, 0.08, 0.2, { ate: 980 }); sopro(t, 0.06, 0.14, { f: 1500 }); },
  prato: (t, n) => { for (let k = 0; k < (n || 1); k++) { tom(660 + k * 165, t + k * 0.09, 0.2, 0.2, { molha: 0.4 }); tom(2637 + k * 200, t + k * 0.09, 0.32, 0.07, { tipo: 'sine', molha: 0.5 }); } },
  defesa: (t) => { sopro(t, 0.26, 0.55, { f: 520, ate: 240, tipo: 'lowpass' }); tom(170, t, 0.28, 0.24, { tipo: 'sine', ate: 260, treme: 0.1 }); },
  item: (t) => { [784, 1047, 1319, 1568].forEach((f, k) => tom(f, t + k * 0.05, 0.2, 0.14, { molha: 0.5 })); },
  sabao: (t) => { for (let k = 0; k < 5; k++) tom(420 + R() * 500, t + k * 0.05, 0.08, 0.15, { tipo: 'sine', ate: 1100 + R() * 500 }); },
  escorrega: (t) => { tom(1300, t, 0.62, 0.22, { tipo: 'sine', ate: 230, treme: 0.03 }); tom(130, t + 0.6, 0.2, 0.42, { tipo: 'sine', ate: 48 }); sopro(t + 0.6, 0.14, 0.34, { f: 500, tipo: 'lowpass' }); },
  dobro: (t) => { for (const k of [0, 0.14, 0.28]) { tom(784, t + k, 0.09, 0.15, { tipo: 'square', filtro: 2800 }); tom(1175, t + k + 0.07, 0.09, 0.15, { tipo: 'square', filtro: 2800 }); } },
  tique: (t) => { tom(1500, t, 0.05, 0.2, { tipo: 'square', filtro: 3500 }); tom(750, t + 0.02, 0.06, 0.1); },
  apito: (t) => { tom(2350, t, 0.6, 0.15, { tipo: 'square', filtro: 3200, treme: 0.025 }); },
  vitoria: (t) => { [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]].forEach((a, i) => a.forEach((n) => tom(hz(n), t + i * 0.17, i === 3 ? 1.3 : 0.24, 0.1, { tipo: 'sawtooth', filtro: 2600, molha: 0.5 }))); for (let k = 0; k < 14; k++) sopro(t + 0.5 + k * 0.07 + R() * 0.04, 0.05, 0.16, { f: 1200 + R() * 1200, q: 1.5 }); },
  derrota: (t) => { [64, 62, 60, 55].forEach((n, i) => tom(hz(n), t + i * 0.2, i === 3 ? 0.9 : 0.26, 0.2, { tipo: 'sawtooth', filtro: 1100, treme: i === 3 ? 0.03 : 0 })); },
};
/** Volume de cada efeito, medido para todos ficarem acima da música. */
const V = { botao: 7.37, passo: 7.41, conta: 3.48, vai: 2.03, golpe: 5.77, pancada: 2.87, ai: 2.26, ri: 2.74, oba: 1.84, hum: 2.26, disparo: 6.14, troca: 1.16, tomou: 2.55, pegou: 1.63, mordida: 3.27, acabou: 1.69, bolo: 1.59, fatia: 5.47, prato: 4.81, defesa: 2.93, item: 2.3, sabao: 2.51, escorrega: 0.9, dobro: 1.93, tique: 4.02, apito: 2.23, vitoria: 1.58, derrota: 1.27 };
const ultimo = {};
export function som(n, x, q = 0) { if (!C || !ligado || !E[n] || C.state !== 'running') return; const t = C.currentTime + q; if (t - (ultimo[n] || -1) < 0.05) return; ultimo[n] = t; const base = fx; fx = C.createGain(); fx.gain.value = V[n] || 1; fx.connect(base); E[n](t + 0.002, x); fx = base; }
// Música: cada jogo tem a sua. Baixo, acorde picado, melodia e bateria; acelera nos últimos segundos.
const T = {
  vassoura: { bpm: 148, ac: [[48, 60, 64, 67], [45, 60, 64, 69], [50, 57, 62, 65], [43, 59, 62, 67]], mel: [[76, 0, 79, 0, 76, 74, 72, 0], [81, 0, 79, 0, 76, 0, 72, 74], [77, 0, 76, 74, 0, 74, 77, 0], [79, 77, 74, 0, 71, 0, 74, 0]], inst: 'square' },
  bolo: { bpm: 126, ac: [[53, 57, 60, 65], [50, 57, 62, 65], [46, 58, 62, 65], [48, 58, 60, 64]], mel: [[72, 0, 0, 77, 0, 76, 74, 72], [74, 0, 77, 0, 81, 0, 77, 0], [79, 0, 77, 74, 0, 70, 0, 74], [72, 74, 76, 0, 79, 0, 0, 0]], inst: 'triangle' },
};
export function musica(n, rapido = 0) { corre = rapido; if (tema === (T[n] || null)) return; tema = T[n] || null; passo = 0; if (C) prox = C.currentTime + 0.05; }
function toca() {
  if (!C || !tema || !ligado || C.state !== 'running') return; if (prox < C.currentTime) prox = C.currentTime + 0.03; const P = 30 / (tema.bpm * (corre ? 1.24 : 1));
  while (prox < C.currentTime + 0.4) { const c = Math.floor(passo / 8) % 4, k = passo % 8, t = prox + (k % 2 ? P * 0.12 : 0), a = tema.ac[c], volta = Math.floor(passo / 32) % 2, m = tema.mel[c][k], o = { dest: mus };
    if (k % 4 === 0) tom(hz(a[0]), t, P * 1.5, 0.5, { ...o, ate: hz(a[0]) * 0.995 }); if (k === 3 || k === 6) tom(hz(a[0] + 7), t, P, 0.34, o);
    if (k % 4 === 2) for (const n of a.slice(1)) tom(hz(n), t, 0.13, 0.13, { ...o, tipo: 'sawtooth', filtro: 1700 }); if (m) tom(hz(m + (volta && tema.inst === 'triangle' ? 12 : 0)), t, P * 1.3, tema.inst === 'square' ? 0.12 : 0.24, { ...o, tipo: tema.inst, filtro: 2600, molha: 0.25 });
    if (k % 4 === 0) tom(140, t, 0.13, 0.6, { ...o, tipo: 'sine', ate: 46 }); if (k % 4 === 2) { sopro(t, 0.12, 0.3, { f: 1900, q: 0.7, dest: mus }); } sopro(t, 0.03, k % 2 ? 0.16 : 0.09, { f: 8000, tipo: 'highpass', dest: mus }); passo++; prox += P; }
}
