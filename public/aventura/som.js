// Som do jogo: tudo é gerado na hora (WebAudio), sem arquivo de áudio.
let C = null, saida, fx, mus, eco, ruido, ligado = true, tema = null, passo = 0, prox = 0, relogio = 0, tensao = 0, mudoEl = null, quieto = false;
const R = Math.random, nota = (n) => 440 * 2 ** ((n - 69) / 12);
/** No iPhone, o botão de silencioso corta o WebAudio: avisa que é mídia e, nos aparelhos antigos, mantém um áudio vazio tocando. */
function destrava() {
  try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch { /* segue para o plano B */ }
  if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return;
  if (!mudoEl) { const n = 8000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), s = (p, t) => [...t].forEach((c, i) => { b[p + i] = c.charCodeAt(0); }); s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); mudoEl = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); mudoEl.loop = true; mudoEl.setAttribute('playsinline', ''); }
  if (mudoEl.paused) mudoEl.play().catch(() => {});
}
export function liga() {
  destrava(); if (C) { if (C.state !== 'running' && !quieto) C.resume().catch(() => {}); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A();
  const lim = C.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 5; saida = C.createGain(); saida.gain.value = ligado ? 0.72 : 0; saida.connect(lim).connect(C.destination);
  fx = C.createGain(); fx.gain.value = 0.8; fx.connect(saida); mus = C.createGain(); mus.gain.value = 0.36; mus.connect(saida);
  const L = C.sampleRate * 2.4, b = C.createBuffer(2, L, C.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (R() * 2 - 1) * (1 - i / L) ** 2.8; }
  eco = C.createConvolver(); eco.buffer = b; const g = C.createGain(); g.gain.value = 0.3; eco.connect(g).connect(saida); mus.connect(eco);
  ruido = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
  relogio = setInterval(toca, 60);
}
export function mudo(v) { ligado = !v; if (saida) saida.gain.setTargetAtTime(v ? 0 : 0.72, C.currentTime, 0.05); }
export function pausa(v) { quieto = v; if (C) v ? C.suspend() : C.resume(); }
const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function tom(f, t, d, v, { tipo = 'sine', ate, a = 0.005, dest = fx, filtro, molha = 0, q = 1 } = {}) { const o = C.createOscillator(), g = C.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + d); env(g, t, a, v, d); let n = o; if (filtro) { const l = C.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = filtro; l.Q.value = q; n = o.connect(l); } n.connect(g); g.connect(dest); if (molha) { const m = C.createGain(); m.gain.value = molha; g.connect(m).connect(eco); } o.start(t); o.stop(t + a + d + 0.05); }
function sopro(t, d, v, { f = 1200, ate, tipo = 'bandpass', q = 1, a = 0.004, dest = fx, molha = 0 } = {}) { const s = C.createBufferSource(), l = C.createBiquadFilter(), g = C.createGain(); s.buffer = ruido; s.loop = true; l.type = tipo; l.frequency.setValueAtTime(f, t); if (ate) l.frequency.exponentialRampToValueAtTime(ate, t + d); l.Q.value = q; env(g, t, a, v, d); s.connect(l).connect(g).connect(dest); if (molha) { const m = C.createGain(); m.gain.value = molha; g.connect(m).connect(eco); } s.start(t, R()); s.stop(t + a + d + 0.05); }
const E = {
  passo: (t) => { sopro(t, 0.05, 0.07, { f: 500 + R() * 300, tipo: 'lowpass' }); }, pulo: (t) => { sopro(t, 0.16, 0.12, { f: 500, ate: 1500 }); tom(240, t, 0.12, 0.05, { ate: 420 }); }, cai: (t) => { tom(110, t, 0.12, 0.2, { ate: 55 }); sopro(t, 0.1, 0.12, { f: 600, tipo: 'lowpass' }); },
  carga: (t) => { tom(180, t, 0.34, 0.1, { tipo: 'sawtooth', ate: 420, filtro: 1400, a: 0.05, molha: 0.4 }); tom(720, t, 0.3, 0.05, { ate: 1300, a: 0.05, molha: 0.6 }); },
  gelo: (t) => { [1760, 2217, 2637].forEach((f, i) => tom(f, t + i * 0.05, 0.5, 0.05, { tipo: 'sine', molha: 0.8 })); sopro(t, 0.3, 0.16, { f: 5200, ate: 2400, q: 2 }); }, esquiva: (t) => { sopro(t, 0.22, 0.24, { f: 700, ate: 2600, q: 1.2 }); },
  uniao: (t) => { [262, 330, 392, 523, 659, 784].forEach((f, i) => tom(f, t + i * 0.07, 1.4, 0.09, { tipo: 'sawtooth', ate: f * 1.01, filtro: 2600, molha: 0.8 })); sopro(t + 0.4, 1.2, 0.3, { f: 400, ate: 4200, molha: 0.6 }); tom(65, t + 0.45, 1.1, 0.4, { tipo: 'sine', ate: 40 }); },
  flecha: (t) => { sopro(t, 0.2, 0.26, { f: 3200, ate: 900, q: 1.6 }); tom(900, t, 0.09, 0.09, { tipo: 'triangle', ate: 260 }); tom(1500, t, 0.35, 0.035, { molha: 0.6 }); }, chuva: (t) => { for (let i = 0; i < 6; i++) { sopro(t + i * 0.05, 0.2, 0.14, { f: 3600, ate: 1100, q: 2, molha: 0.4 }); tom(1100 + i * 170, t + i * 0.05, 0.3, 0.05, { molha: 0.8 }); } },
  escudo: (t) => { sopro(t, 0.13, 0.22, { f: 700, ate: 300 }); tom(170, t, 0.16, 0.24, { ate: 70 }); }, metal: (t) => { for (const f of [523, 811, 1267, 1930]) tom(f * (0.98 + R() * 0.04), t, 0.4, 0.06, { tipo: 'triangle', molha: 0.4 }); sopro(t, 0.05, 0.2, { f: 4000 }); }, barreira: (t) => { tom(220, t, 0.8, 0.12, { ate: 440, tipo: 'sawtooth', filtro: 1200, a: 0.06, molha: 0.6 }); tom(660, t, 0.9, 0.06, { a: 0.1, molha: 0.8 }); },
  raio: (t) => { for (let i = 0; i < 5; i++) sopro(t + i * 0.028 + R() * 0.01, 0.045, 0.22, { f: 2400 + R() * 3200, q: 3 }); tom(120, t, 0.18, 0.12, { tipo: 'sawtooth', ate: 60, filtro: 1500 }); }, orbe: (t) => { tom(160, t, 1, 0.14, { tipo: 'sawtooth', ate: 90, filtro: 900, a: 0.05, molha: 0.5 }); for (let i = 0; i < 8; i++) sopro(t + i * 0.09, 0.05, 0.1, { f: 3000 + R() * 3000, q: 4 }); },
  bate: (t) => { sopro(t, 0.09, 0.26, { f: 900, ate: 300 }); tom(150, t, 0.1, 0.22, { ate: 60 }); }, some: (t) => { sopro(t, 0.45, 0.18, { f: 1400, ate: 260, molha: 0.5 }); tom(420, t, 0.4, 0.07, { ate: 110, molha: 0.4 }); }, dor: (t) => { tom(300, t, 0.2, 0.17, { tipo: 'triangle', ate: 130 }); sopro(t, 0.12, 0.2, { f: 700 }); },
  gema: (t) => { tom(1175, t, 0.14, 0.09, { molha: 0.5 }); tom(1760, t + 0.055, 0.3, 0.085, { molha: 0.6 }); }, cura: (t) => { [659, 784, 988, 1319].forEach((f, i) => tom(f, t + i * 0.06, 0.4, 0.07, { molha: 0.6 })); }, ponto: (t) => { [523, 659, 784, 1047].forEach((f, i) => tom(f, t + i * 0.09, 0.8, 0.08, { tipo: 'triangle', molha: 0.8 })); }, troca: (t) => { sopro(t, 0.18, 0.14, { f: 900, ate: 2800, q: 2 }); tom(700, t, 0.16, 0.06, { ate: 1050, molha: 0.5 }); },
  quebra: (t) => { sopro(t, 0.6, 0.4, { f: 900, ate: 150, tipo: 'lowpass', molha: 0.3 }); for (let i = 0; i < 6; i++) tom(90 + R() * 130, t + i * 0.05, 0.12, 0.16, { ate: 45 }); }, maquina: (t) => { tom(60, t, 1.3, 0.24, { tipo: 'sawtooth', ate: 130, filtro: 700, a: 0.1 }); for (let i = 0; i < 6; i++) { sopro(t + i * 0.14, 0.04, 0.16, { f: 2600, q: 4 }); tom(330 + i * 40, t + i * 0.14, 0.07, 0.06, { tipo: 'square', filtro: 1800 }); } }, porta: (t) => { sopro(t, 1.2, 0.25, { f: 220, ate: 120, tipo: 'lowpass', a: 0.1 }); tom(52, t, 1.2, 0.24, { ate: 40, a: 0.1 }); },
  latido: (t) => { tom(260, t, 0.13, 0.2, { tipo: 'sawtooth', ate: 110, filtro: 900, q: 4 }); sopro(t, 0.12, 0.2, { f: 700, q: 2 }); }, rosna: (t) => { tom(78, t, 0.6, 0.18, { tipo: 'sawtooth', ate: 62, filtro: 420, a: 0.08 }); }, corvo: (t) => { for (const k of [0, 0.17]) tom(720, t + k, 0.12, 0.08, { tipo: 'sawtooth', ate: 440, filtro: 1900, q: 5 }); },
  sombra: (t) => { tom(330, t, 0.4, 0.1, { tipo: 'triangle', ate: 190, molha: 0.8 }); sopro(t, 0.4, 0.08, { f: 600, ate: 1700, molha: 0.6 }); }, bruxa: (t) => { [622, 587, 554, 466].forEach((f, i) => tom(f, t + i * 0.13, 0.17, 0.12, { tipo: 'sawtooth', ate: f * 0.9, filtro: 1500, q: 6, molha: 0.8 })); }, espinho: (t) => { sopro(t, 0.32, 0.32, { f: 260, ate: 1300, tipo: 'lowpass' }); tom(80, t, 0.3, 0.24, { ate: 180 }); },
  rugido: (t) => { for (const [f, d] of [[92, 1.7], [69, 1.9], [138, 1.4]]) tom(f, t, d, 0.24, { tipo: 'sawtooth', ate: f * 0.5, filtro: 760, q: 3, a: 0.16, molha: 0.5 }); sopro(t, 1.5, 0.36, { f: 520, ate: 210, q: 0.7, a: 0.16, molha: 0.5 }); }, fogo: (t) => { sopro(t, 0.5, 0.2, { f: 420, ate: 900, tipo: 'lowpass', a: 0.06 }); sopro(t, 0.4, 0.06, { f: 3500 }); }, impacto: (t) => { tom(95, t, 0.5, 0.42, { ate: 32 }); sopro(t, 0.4, 0.34, { f: 500, ate: 120, tipo: 'lowpass', molha: 0.3 }); }, agua: (t) => { sopro(t, 0.5, 0.28, { f: 1700, ate: 420, molha: 0.3 }); tom(420, t + 0.05, 0.2, 0.09, { ate: 130 }); },
  letra: (t) => { tom(520 + R() * 60, t, 0.025, 0.02, { tipo: 'triangle' }); }, botao: (t) => { tom(620, t, 0.07, 0.08, { tipo: 'triangle', ate: 880 }); }, nega: (t) => { tom(190, t, 0.12, 0.1, { tipo: 'square', filtro: 700, ate: 140 }); }, vitoria: (t) => { [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]].forEach((a, i) => a.forEach((n) => { tom(nota(n), t + i * 0.24, i === 3 ? 1.8 : 0.32, 0.09, { tipo: 'sawtooth', filtro: 2200, a: 0.02, molha: 0.6 }); })); }, derrota: (t) => { [62, 58, 55, 50].forEach((n, i) => tom(nota(n), t + i * 0.26, 0.8, 0.13, { tipo: 'triangle', molha: 0.7 })); },
};
/** Volume de cada efeito, medido para todos ficarem acima da música. */
const V = { passo: 16, pulo: 15.03, cai: 4.59, gelo: 4.91, esquiva: 16, uniao: 1.13, flecha: 12.23, chuva: 4.63, escudo: 5.78, metal: 8.31, barreira: 3.04, raio: 13.29, orbe: 3.42, bate: 8.24, some: 10.17, dor: 8.54, gema: 3.42, cura: 4.0, ponto: 3.31, troca: 16, quebra: 2.66, maquina: 1.51, porta: 1.03, latido: 9.87, rosna: 2.68, corvo: 7.02, sombra: 10.21, bruxa: 3.75, espinho: 4.07, rugido: 1.22, fogo: 10.97, impacto: 3.0, agua: 5.3, letra: 16, botao: 16, nega: 12.62, vitoria: 2.26, derrota: 2.29, carga: 5.42 };
const ultimo = {};
export function som(n, v = 1) { if (!C || !ligado || !E[n] || C.state !== 'running') return; const t = C.currentTime; if (t - (ultimo[n] || -1) < 0.045) return; ultimo[n] = t; const base = fx; fx = C.createGain(); fx.gain.value = v * (V[n] || 1); fx.connect(base); E[n](t + 0.002); fx = base; }
// Música: acordes, harpa, cordas, melodia e tambores; a batalha acrescenta percussão.
const TEMAS = {
  menu: { bpm: 76, ac: [[50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 60, 64]], mel: [74, 0, 77, 76, 0, 74, 72, 0, 69, 0, 72, 74, 0, 0, 0, 0], tambor: 0 },
  mata: { bpm: 104, ac: [[50, 57, 62, 66], [55, 59, 62, 67], [47, 54, 59, 62], [45, 57, 61, 64]], mel: [74, 0, 78, 0, 81, 0, 78, 76, 74, 0, 76, 78, 71, 0, 0, 0], tambor: 1 },
  mar: { bpm: 112, ac: [[53, 60, 65, 69], [48, 55, 60, 64], [50, 57, 62, 65], [46, 58, 62, 65]], mel: [77, 0, 72, 77, 79, 0, 81, 0, 79, 77, 0, 74, 72, 0, 0, 0], tambor: 1 },
  gruta: { bpm: 88, ac: [[45, 52, 57, 60], [41, 53, 57, 60], [43, 50, 55, 59], [40, 52, 56, 59]], mel: [76, 0, 0, 72, 0, 0, 71, 0, 69, 0, 0, 71, 0, 0, 0, 0], tambor: 0.6 },
  ceu: { bpm: 108, ac: [[48, 55, 60, 64], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]], mel: [79, 0, 76, 0, 72, 74, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0], tambor: 1 },
  luta: { bpm: 138, ac: [[38, 50, 57, 62], [38, 50, 58, 62], [41, 53, 57, 60], [45, 52, 57, 61]], mel: [74, 74, 0, 77, 76, 0, 74, 0, 73, 0, 74, 0, 69, 0, 0, 0], tambor: 2 },
};
export function musica(n) { if (tema === TEMAS[n]) return; tema = TEMAS[n] || null; passo = 0; if (C) prox = C.currentTime + 0.1; }
export const perigo = (v) => { tensao = v; };
function toca() {
  if (!tema || !C || C.state !== 'running') return; if (prox < C.currentTime) prox = C.currentTime + 0.05; const s = 60 / tema.bpm / 2;
  while (prox < C.currentTime + 0.4) {
    const t = prox, i = passo % 16, comp = Math.floor(passo / 8), ac = tema.ac[comp % 4], v = comp % 16 >= 4, tb = Math.max(tema.tambor, tensao ? 1.8 : 0);
    if (passo % 8 === 0) for (const [k, n] of ac.entries()) { const o = C.createOscillator(), g = C.createGain(), l = C.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = nota(n) * (1 + (k - 1.5) * 0.0015); l.type = 'lowpass'; l.frequency.value = 620 + tb * 260; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + s * 2); g.gain.linearRampToValueAtTime(0.0001, t + s * 8.6); o.connect(l).connect(g).connect(mus); o.start(t); o.stop(t + s * 9); }
    tom(nota(ac[[0, 1, 2, 3, 2, 1, 2, 3][passo % 8]] + 12), t, 0.7, 0.085, { tipo: 'triangle', dest: mus }); if (passo % 4 === 0) tom(nota(ac[0] - 12), t, s * 3, 0.17, { tipo: 'triangle', dest: mus });
    const m = tema.mel[Math.floor(passo / 1) % 16]; if (v && m) { tom(nota(m), t, s * 2.2, 0.085, { dest: mus, a: 0.05 }); tom(nota(m) * 2.002, t, s * 1.4, 0.02, { dest: mus, a: 0.04 }); }
    if (tb) { if (i % 8 === 0 || (tb > 1.5 && i % 8 === 3) || (tb >= 1 && i % 8 === 6)) tom(88, t, 0.24, 0.3 * Math.min(1, tb), { ate: 42, dest: mus }); if (i % 8 === 4) sopro(t, 0.13, 0.12 * Math.min(1.3, tb), { f: 1500, dest: mus }); if (tb > 1.5) sopro(t, 0.035, 0.05, { f: 7000, tipo: 'highpass', dest: mus }); }
    passo++; prox += s;
  }
}
