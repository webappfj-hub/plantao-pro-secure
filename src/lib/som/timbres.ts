import type { Instrumentos } from './mesa';

/** Escala única (ré maior; ré menor para perigo): todo som afinado do site combina com os outros. */
const RE4 = 293.66, FAS4 = 369.99, LA4 = 440, SI4 = 493.88, RE5 = 587.33, MI5 = 659.26, FAS5 = 739.99, LA5 = 880, RE6 = 1174.66, FA4 = 349.23, FA5 = 698.46;
/** Variação de ±5% para batidas repetidas. */
const v = () => 0.95 + Math.random() * 0.1;
type Toca = (i: Instrumentos, tom: number) => void;

export const TIMBRES = {
  /* ---------- Cartas e tabuleiro ---------- */
  card: ({ sopro }) => { const k = v(); sopro({ f: 2600 * k, ate: 1500 * k, dur: 0.09, vol: 0.5, q: 0.7, ataque: 0.012 }); sopro({ f: 5200, dur: 0.03, vol: 0.12, t: 0.05 }); },
  place: ({ sopro, nota }) => { const k = v(); nota({ f: 210 * k, ate: 150 * k, dur: 0.09, vol: 0.5 }); sopro({ f: 1500 * k, dur: 0.045, vol: 0.4 }); },
  move: ({ sopro, nota }) => { const k = v(); nota({ f: 330 * k, ate: 250 * k, dur: 0.1, vol: 0.45 }); nota({ f: 870 * k, dur: 0.05, vol: 0.16 }); sopro({ f: 2100 * k, dur: 0.03, vol: 0.35, eco: 0.15 }); },
  take: ({ sopro, nota }) => { const k = v(); [0, 0.085].forEach((t, n) => { nota({ f: (n ? 260 : 340) * k, ate: 200 * k, t, dur: 0.12, vol: 0.45, eco: 0.15 }); sopro({ f: 1900 * k, t, dur: 0.035, vol: 0.35 }); }); },
  /* ---------- Resultado ---------- */
  no: ({ nota }) => { nota({ f: LA4 / 2, dur: 0.12, vol: 0.4, tipo: 'triangle', corte: 900, ataque: 0.008 }); nota({ f: FA4 / 2, t: 0.1, dur: 0.18, vol: 0.4, tipo: 'triangle', corte: 800, ataque: 0.008 }); },
  target: ({ barra }) => { barra(LA5, 0, 0.3, 0.3); barra(RE6, 0.08, 0.3, 0.5); },
  dama: ({ barra, sopro }) => { [LA4, RE5, FAS5].forEach((f, n) => barra(f, n * 0.07, 0.3, n === 2 ? 0.9 : 0.4, 0.35)); sopro({ f: 3200, t: 0.14, dur: 0.08, vol: 0.12 }); },
  win: ({ barra, nota }) => { [RE5, FAS5, LA5, RE6].forEach((f, n) => barra(f, n * 0.12, 0.3, n === 3 ? 1.3 : 0.6, 0.4)); [RE4, FAS4, LA4].forEach((f) => nota({ f, t: 0.36, dur: 1.5, vol: 0.1, ataque: 0.06, tipo: 'triangle', corte: 1400, eco: 0.4 })); },
  lose: ({ barra, nota }) => { [LA4, FA4, RE4].forEach((f, n) => barra(f, n * 0.2, 0.3, n === 2 ? 1.2 : 0.6, 0.45)); nota({ f: RE4 / 2, t: 0.4, dur: 1.3, vol: 0.2, ataque: 0.05, eco: 0.3 }); },
  /* ---------- Fliperama ---------- */
  flip: ({ sopro, nota }) => { const k = v(); nota({ f: 170 * k, ate: 95 * k, dur: 0.07, vol: 0.6 }); sopro({ f: 1700 * k, dur: 0.025, vol: 0.5 }); },
  bumper: ({ sopro, barra, nota }) => { const k = v(); nota({ f: 190 * k, ate: 90, dur: 0.08, vol: 0.5 }); sopro({ f: 2200, dur: 0.02, vol: 0.4 }); barra([RE5, FAS5, LA5][Math.floor(Math.random() * 3)], 0.005, 0.2, 0.3, 0.2); },
  sling: ({ nota, sopro }) => { const k = v(); nota({ f: 240 * k, ate: 420 * k, dur: 0.12, vol: 0.4, tipo: 'triangle', corte: 1300 }); sopro({ f: 1300, dur: 0.03, vol: 0.4 }); },
  launch: ({ nota, sopro }) => { sopro({ f: 500, ate: 2400, dur: 0.45, vol: 0.35, ataque: 0.12, q: 1.4 }); nota({ f: 120, ate: 260, dur: 0.3, vol: 0.4 }); },
  drain: ({ nota, sopro }) => { nota({ f: RE5, ate: RE4 / 2, dur: 0.7, vol: 0.3, tipo: 'triangle', corte: 1200, eco: 0.35 }); sopro({ f: 900, ate: 240, dur: 0.5, vol: 0.25 }); },
  siren: ({ nota }) => [0, 0.3, 0.6].forEach((t) => { nota({ f: RE5, ate: LA5, t, dur: 0.3, vol: 0.18, tipo: 'triangle', corte: 1900, ataque: 0.03, eco: 0.3 }); nota({ f: RE5 * 1.006, ate: LA5 * 1.006, t, dur: 0.3, vol: 0.06, tipo: 'sawtooth', corte: 1500, ataque: 0.03 }); }),
  /* ---------- Patrulha: criaturas ---------- */
  uivo: ({ voz }) => { voz({ curva: [[0, 235], [0.4, 440], [0.62, 520], [1.5, 505], [2.2, 330]], vol: 0.5, boca: [560, 1050, 2300], vibrato: 28, ar: 0.12, eco: 0.9 }); voz({ curva: [[0, 95], [0.35, 118], [0.7, 80]], vol: 0.35, boca: [300, 720], rouco: 0.9, ar: 0.3, eco: 0.3 }); },
  urro: ({ voz, sopro }) => { voz({ curva: [[0, 78], [0.25, 124], [1.2, 54]], vol: 0.7, boca: [340, 760, 1500], rouco: 0.85, ar: 0.35, eco: 0.6 }); sopro({ f: 300, ate: 140, dur: 0.9, vol: 0.2, ataque: 0.1 }); },
  chiado: ({ voz, sopro, nota }) => { sopro({ f: 3400, ate: 1900, dur: 0.55, vol: 0.3, ataque: 0.05, q: 1.6, eco: 0.35 }); voz({ curva: [[0, 520], [0.12, 690], [0.5, 210]], vol: 0.3, boca: [1100, 2300], rouco: 0.8, ar: 0.5, eco: 0.5 }); for (let n = 0; n < 5; n++) nota({ f: 1700 + Math.random() * 500, t: 0.1 + n * 0.055, dur: 0.02, vol: 0.12 }); },
  assombro: ({ voz, nota }) => { voz({ curva: [[0, FA4], [0.6, LA4], [1.5, RE4]], vol: 0.3, boca: [480, 950], vibrato: 45, ar: 0.6, eco: 1.1 }); nota({ f: RE4 / 2, dur: 1.5, vol: 0.18, ataque: 0.5, eco: 0.6 }); nota({ f: FA4 / 2, dur: 1.5, vol: 0.14, ataque: 0.5, eco: 0.6 }); },
  sumiu: ({ sopro, nota }) => { sopro({ f: 2600, ate: 350, dur: 0.8, vol: 0.4, ataque: 0.04, q: 1.2, eco: 0.8 }); nota({ f: LA5, ate: RE4, dur: 0.7, vol: 0.14, ataque: 0.03, eco: 0.8 }); },
  /* ---------- Patrulha: combate ---------- */
  tombo: ({ sopro, nota }) => { nota({ f: 105, ate: 48, dur: 0.4, vol: 0.9 }); sopro({ f: 420, ate: 160, dur: 0.3, vol: 0.7, filtro: 'lowpass', eco: 0.4 }); sopro({ f: 1100, t: 0.09, dur: 0.18, vol: 0.2, ataque: 0.02 }); },
  pancada: ({ sopro, nota }) => { const k = v(); nota({ f: 150 * k, ate: 62, dur: 0.15, vol: 0.8 }); sopro({ f: 780 * k, dur: 0.06, vol: 0.7, q: 0.6, eco: 0.25 }); sopro({ f: 2800, dur: 0.016, vol: 0.4 }); },
  bloqueio: ({ sopro, nota }) => { const k = v(); nota({ f: 185 * k, ate: 120, dur: 0.16, vol: 0.6 }); nota({ f: 610 * k, dur: 0.2, vol: 0.16, eco: 0.35 }); nota({ f: 1430 * k, dur: 0.11, vol: 0.07, eco: 0.3 }); sopro({ f: 1700, dur: 0.035, vol: 0.5 }); },
  dor: ({ voz, nota }) => { nota({ f: 115, ate: 58, dur: 0.2, vol: 0.6 }); voz({ curva: [[0, 175], [0.06, 190], [0.3, 118]], vol: 0.4, boca: [520, 1150], ar: 0.35, rouco: 0.3, eco: 0.15 }); },
  jato: ({ sopro }) => { sopro({ f: 2400, ate: 1500, dur: 0.85, vol: 0.32, ataque: 0.04, q: 0.5, eco: 0.25 }); sopro({ f: 420, dur: 0.7, vol: 0.3, ataque: 0.03 }); },
  /* ---------- Corrida a pé e patrulha ---------- */
  passoTerra: ({ sopro, nota }) => { const k = v(); nota({ f: 98 * k, ate: 58, dur: 0.08, vol: 0.6 }); sopro({ f: 900 * k, ate: 500, dur: 0.1, vol: 0.32, ataque: 0.008, q: 0.6 }); sopro({ f: 3000 * k, t: 0.03, dur: 0.06, vol: 0.07, ataque: 0.012 }); },
  passoPiso: ({ sopro, nota }) => { const k = v(); nota({ f: 122 * k, ate: 72, dur: 0.07, vol: 0.55, eco: 0.2 }); sopro({ f: 1250 * k, dur: 0.035, vol: 0.4, q: 0.7, eco: 0.35 }); sopro({ f: 700 * k, t: 0.06, dur: 0.05, vol: 0.14, eco: 0.2 }); },
  respira: ({ sopro }) => sopro({ f: 1300, ate: 1700, dur: 0.34, vol: 0.3, ataque: 0.13, q: 1.6 }),
  solta: ({ sopro }) => sopro({ f: 1050, ate: 620, dur: 0.38, vol: 0.34, ataque: 0.09, q: 1.3 }),
  pulo: ({ sopro }) => sopro({ f: 500, ate: 1300, dur: 0.24, vol: 0.4, ataque: 0.07, q: 0.9 }),
  tropeco: ({ sopro, nota }) => { nota({ f: 120, ate: 52, dur: 0.22, vol: 0.8 }); sopro({ f: 700, ate: 260, dur: 0.32, vol: 0.5, q: 0.5 }); sopro({ f: 1700, t: 0.1, dur: 0.2, vol: 0.16, ataque: 0.03 }); },
  golpe: ({ sopro }) => sopro({ f: 520, ate: 1500 * v(), dur: 0.2, vol: 0.5, ataque: 0.08, q: 1.5 }),
  /** Porta de aço: baque e chapa vibrando. */
  metal: ({ sopro, nota }) => { const k = v(); nota({ f: 108 * k, ate: 66, dur: 0.2, vol: 0.7 }); sopro({ f: 1500, dur: 0.045, vol: 0.5, eco: 0.3 }); [196, 331, 527, 812].forEach((f, n) => nota({ f: f * k, dur: 0.75 - n * 0.14, vol: 0.2 / (1 + n * 0.8), eco: 0.5 })); },
  /* ---------- Rádio e viatura ---------- */
  radio: ({ sopro, nota }) => { nota({ f: RE6, dur: 0.09, vol: 0.2, ataque: 0.005 }); for (let n = 0; n < 6; n++) { const t = 0.13 + n * 0.12 + Math.random() * 0.02; sopro({ f: 800 + Math.random() * 700, ate: 700 + Math.random() * 700, t, dur: 0.12, vol: 0.4, ataque: 0.03, q: 4 }); nota({ f: 125 + Math.random() * 40, t, dur: 0.12, vol: 0.16, tipo: 'sawtooth', corte: 1100, ataque: 0.02 }); } sopro({ f: 1900, dur: 0.95, vol: 0.05, ataque: 0.02 }); nota({ f: LA5, t: 0.92, dur: 0.12, vol: 0.18, ataque: 0.005 }); },
  marcha: ({ sopro, nota }) => { nota({ f: 88, ate: 52, dur: 0.1, vol: 0.5 }); sopro({ f: 1300, ate: 700, dur: 0.14, vol: 0.2, ataque: 0.03 }); },
  batida: ({ sopro, nota }) => { nota({ f: 92, ate: 46, dur: 0.45, vol: 0.9 }); sopro({ f: 2600, ate: 240, dur: 0.5, vol: 0.7, filtro: 'lowpass', eco: 0.4 }); [287, 463, 741].forEach((f) => nota({ f, ate: f * 0.93, dur: 0.3, vol: 0.09, eco: 0.35 })); for (let n = 0; n < 6; n++) nota({ f: 2100 + Math.random() * 1700, t: 0.07 + Math.random() * 0.35, dur: 0.07, vol: 0.05, eco: 0.3 }); },
  /* ---------- Foguetes ---------- */
  foguete: ({ sopro, nota }) => { nota({ f: 150, ate: 70, dur: 0.16, vol: 0.6 }); sopro({ f: 700, ate: 3200, dur: 0.5, vol: 0.5, ataque: 0.03, q: 0.9 }); sopro({ f: 380, ate: 180, t: 0.05, dur: 0.75, vol: 0.45, ataque: 0.05, filtro: 'lowpass', eco: 0.3 }); },
  explosao: ({ sopro, nota }) => { const k = v(); nota({ f: 78 * k, ate: 30, dur: 0.9, vol: 1 }); nota({ f: 140 * k, ate: 48, dur: 0.22, vol: 0.6 }); sopro({ f: 2400, ate: 140, dur: 1.1, vol: 0.9, filtro: 'lowpass', eco: 0.6 }); sopro({ f: 3000, dur: 0.05, vol: 0.5 }); for (let n = 0; n < 7; n++) sopro({ f: 900 + Math.random() * 1500, t: 0.18 + Math.random() * 0.6, dur: 0.05, vol: 0.13, eco: 0.3 }); },
  /** Catraca da algema: três cliques e o fecho. */
  algema: ({ sopro, nota }) => { [0, 0.055, 0.105, 0.24, 0.29, 0.335].forEach((t, n) => { sopro({ f: 5200, t, dur: 0.018, vol: 0.5, q: 1.4 }); nota({ f: 2300 + n * 120, t, dur: 0.03, vol: 0.16 }); }); nota({ f: 1480, t: 0.36, dur: 0.16, vol: 0.2, eco: 0.3 }); sopro({ f: 2600, t: 0.36, dur: 0.05, vol: 0.55, eco: 0.25 }); },
  latido: ({ sopro, nota }) => { [0, 0.24].forEach((t) => { const k = v(); nota({ f: 430 * k, ate: 210 * k, t, dur: 0.13, vol: 0.7, tipo: 'sawtooth', corte: 1500, ataque: 0.008, eco: 0.25 }); nota({ f: 215 * k, ate: 120 * k, t, dur: 0.13, vol: 0.5, tipo: 'square', corte: 700, ataque: 0.008 }); sopro({ f: 1100 * k, ate: 600, t, dur: 0.1, vol: 0.4, q: 1.1 }); }); },
  estouro: ({ sopro, nota }) => { nota({ f: 210, ate: 80, dur: 0.12, vol: 0.8 }); sopro({ f: 1900, dur: 0.05, vol: 0.8, eco: 0.3 }); for (let n = 0; n < 6; n++) nota({ f: 96, ate: 62, t: 0.13 + n * 0.09, dur: 0.07, vol: 0.4 - n * 0.045 }); },
  contagem: ({ barra }) => barra(LA4, 0, 0.35, 0.3, 0.15),
  largada: ({ barra }) => { barra(LA5, 0, 0.32, 0.8, 0.3); barra(RE5, 0, 0.2, 0.8, 0.3); },
  /* ---------- Botões e avisos do site ---------- */
  clique: ({ nota, sopro }, k) => { nota({ f: 620 * k, ate: 480 * k, dur: 0.045, vol: 0.3 }); sopro({ f: 2400, dur: 0.012, vol: 0.18 }); },
  passar: ({ nota }, k) => nota({ f: 740 * k, dur: 0.03, vol: 0.2, ataque: 0.006 }),
  escolher: ({ barra }, k) => { barra(FAS5 * k, 0, 0.26, 0.2, 0.12); barra(LA5 * k, 0.055, 0.26, 0.3, 0.15); },
  tema: ({ barra }, k) => [RE5, FAS5, LA5].forEach((f, n) => barra(f * k, n * 0.045, 0.24, 0.6, 0.3)),
  aviso: ({ barra }) => { barra(FAS5, 0, 0.3, 0.35); barra(LA5, 0.11, 0.3, 0.7, 0.3); },
  sucesso: ({ barra }) => { barra(RE5, 0, 0.28, 0.3); barra(LA5, 0.09, 0.28, 0.6, 0.3); },
  erro: ({ barra }) => { barra(LA4, 0, 0.3, 0.25, 0.15); barra(FA4, 0.11, 0.3, 0.4, 0.2); },
  negado: ({ barra }) => { barra(RE5, 0, 0.3, 0.25, 0.2); barra(RE5, 0.13, 0.22, 0.2, 0.2); barra(LA4, 0.26, 0.3, 0.5, 0.25); },
  inicio: ({ barra }) => [RE5, FAS5, LA5].forEach((f, n) => barra(f, n * 0.13, 0.3, 0.6, 0.3)),
  fim: ({ barra }) => [LA5, FAS5, RE5].forEach((f, n) => barra(f, n * 0.13, 0.3, 0.6, 0.3)),
  estado: ({ barra }) => { barra(SI4, 0, 0.28, 0.2, 0.12); barra(MI5, 0.08, 0.28, 0.35, 0.2); },
  tique: ({ sopro, nota }) => { nota({ f: 980, dur: 0.02, vol: 0.2 }); sopro({ f: 3200, dur: 0.01, vol: 0.2 }); },
  squelch: ({ sopro }) => sopro({ f: 2100, dur: 0.07, vol: 0.3, q: 0.9 }),
  tatico: ({ nota, barra }) => { nota({ f: RE6, dur: 0.06, vol: 0.16 }); nota({ f: LA5, t: 0.07, dur: 0.06, vol: 0.18 }); barra(RE6, 0.17, 0.22, 0.4, 0.2); },
  chamado: ({ sopro, barra }) => { sopro({ f: 2100, dur: 0.1, vol: 0.2, q: 0.9 }); barra(LA5, 0.11, 0.3, 0.5, 0.2); },
  sino: ({ barra }) => [RE5, FAS5, LA5, RE6].forEach((f, n) => barra(f, n * 0.11, 0.26, 0.8, 0.35)),
  alerta: ({ barra }) => [LA5, FA5, LA5].forEach((f, n) => barra(f, n * 0.15, 0.34, 0.35, 0.2)),
  urgente: ({ barra, nota }) => { for (let n = 0; n < 4; n++) { barra(n % 2 ? FA5 : LA5, n * 0.14, 0.36, 0.22, 0.15); nota({ f: (n % 2 ? FA5 : LA5) / 2, t: n * 0.14, dur: 0.13, vol: 0.14, tipo: 'triangle', corte: 2000 }); } },
  ronda: ({ barra }) => { barra(LA5, 0, 0.36, 0.28, 0.2); barra(RE6, 0.1, 0.3, 0.35, 0.25); },
  sirene: ({ nota }) => [0, 0.42].forEach((t) => { nota({ f: LA4, ate: LA5, t, dur: 0.42, vol: 0.32, tipo: 'triangle', corte: 2400, ataque: 0.04, eco: 0.2 }); nota({ f: LA4 * 1.005, ate: LA5 * 1.005, t, dur: 0.42, vol: 0.1, tipo: 'sawtooth', corte: 1900, ataque: 0.04 }); }),
} satisfies Record<string, Toca>;
export type Timbre = keyof typeof TIMBRES;
