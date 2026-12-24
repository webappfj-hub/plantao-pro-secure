import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T } from '@/features/jogos/tres';
import { esculpir, espelhar, espelharOssos, pelagem, pele, type Corpo, type Volume } from './escultura';

export type Especie = 'vulto' | 'rastejador' | 'bruto' | 'colosso';
/** O que o monstro está fazendo, para a animação. */
export interface Gesto { estado: 'caca' | 'arma' | 'golpe' | 'salto' | 'tonto' | 'some'; /** Progresso do gesto, de 0 a 1. */ k: number; vel: number; flash: number; /** Uivo antes de investir. */ uivo?: boolean }
export interface Monstro { g: T.Group; alto: number; anima: (q: Gesto, dt: number, t: number) => void; fechar: () => void }

const OSSO = 0xcdbd98, CARNE = 0x7a2f28, PELO = 0x4d443e, DORSO = 0x2a2523, PEITO = 0x75685c, COURO = 0x1b1716;
const dentes = (z: number, y: number, r: number, osso: string, para: number, n = 4): Volume[] => Array.from({ length: n }, (_, i) => { const a = 0.18 + (i / (n - 1)) * 1.1; return { a: [-Math.sin(a) * r, y, z - Math.cos(a) * r] as [number, number, number], b: [-Math.sin(a) * r * 0.97, y + para * (i % 2 ? 0.055 : 0.08), z - Math.cos(a) * r * 1.04] as [number, number, number], r: 0.015, r2: 0.003, osso, k: 0.006, cor: OSSO }; });

/** Lobisomem: peito largo sob a juba, cintura fina, focinho com presas, garras longas e pernas de lobo. */
const LOBISOMEM: Corpo = {
  min: [-1.02, -0.02, -0.92], max: [1.02, 2.44, 0.86], grao: 0.022, rugas: 0.002,
  ossos: espelharOssos({
    quadril: { em: [0, 1.02, 0.14] }, tronco: { em: [0, 1.24, 0.1], pai: 'quadril' }, peito: { em: [0, 1.56, 0], pai: 'tronco' }, cabeca: { em: [0, 1.86, -0.24], pai: 'peito' }, queixo: { em: [0, 1.8, -0.36], pai: 'cabeca' }, rabo: { em: [0, 1.06, 0.26], pai: 'quadril' },
    ombroE: { em: [-0.42, 1.76, -0.02], pai: 'peito' }, cotoveloE: { em: [-0.62, 1.28, 0.08], pai: 'ombroE' }, maoE: { em: [-0.62, 0.8, -0.14], pai: 'cotoveloE' },
    coxaE: { em: [-0.17, 1.0, 0.14], pai: 'quadril' }, joelhoE: { em: [-0.25, 0.6, -0.08], pai: 'coxaE' }, peE: { em: [-0.25, 0.3, 0.24], pai: 'joelhoE' },
  }),
  volumes: espelhar([
    // Tronco: quadril estreito, costelas largas, juba nos ombros
    { a: [0, 1.02, 0.14], b: [0, 1.26, 0.09], r: 0.155, r2: 0.145, osso: 'quadril', k: 0.1, cor: PELO, pelo: 0.75 }, { a: [0, 1.28, 0.08], b: [0, 1.46, 0.02], r: 0.15, r2: 0.22, osso: 'tronco', k: 0.12, cor: PELO, pelo: 0.6 },
    { a: [-0.12, 1.6, -0.04], r: 0.235, osso: 'peito', k: 0.1, cor: PELO, pelo: 0.75 }, { a: [-0.115, 1.6, -0.2], r: 0.1, osso: 'peito', k: 0.06, cor: PEITO, pelo: 0.55 }, { a: [-0.05, 1.36, -0.09], r: 0.062, osso: 'tronco', k: 0.05, cor: PEITO, pelo: 0.4 }, { a: [-0.05, 1.25, -0.045], r: 0.055, osso: 'tronco', k: 0.05, cor: PEITO, pelo: 0.4 },
    { a: [0, 1.8, 0.1], r: 0.235, osso: 'peito', k: 0.14, cor: DORSO, pelo: 1 }, { a: [-0.2, 1.82, 0.03], r: 0.15, osso: 'peito', k: 0.1, cor: DORSO, pelo: 1 }, { a: [0, 1.72, -0.2], b: [0, 1.55, -0.24], r: 0.1, r2: 0.05, osso: 'peito', k: 0.08, cor: PEITO, pelo: 1 },
    ...[0, 1, 2, 3, 4].map((i): Volume => ({ a: [0, 2.0 - i * 0.17, 0.24 - i * 0.022], b: [0, 1.94 - i * 0.17, 0.42 - i * 0.045], r: 0.075, r2: 0.012, osso: i < 3 ? 'peito' : 'tronco', k: 0.06, cor: DORSO, pelo: 1 })), ...[0, 1, 2].map((i): Volume => ({ a: [-0.2 - i * 0.09, 1.95 - i * 0.05, 0.08], b: [-0.27 - i * 0.12, 1.99 - i * 0.1, 0.24], r: 0.06, r2: 0.01, osso: 'peito', k: 0.05, cor: DORSO, pelo: 1 })),
    // Braços longos, com tufos no cotovelo
    { a: [-0.42, 1.76, -0.02], r: 0.155, osso: 'ombroE', k: 0.09, cor: DORSO, pelo: 1 }, { a: [-0.45, 1.68, -0.02], b: [-0.61, 1.3, 0.07], r: 0.108, r2: 0.075, osso: 'ombroE', k: 0.06, cor: PELO, pelo: 0.7 }, { a: [-0.49, 1.55, -0.06], r: 0.078, osso: 'ombroE', k: 0.05, cor: PELO, pelo: 0.6 },
    { a: [-0.62, 1.28, 0.08], b: [-0.63, 1.08, 0], r: 0.076, r2: 0.097, osso: 'cotoveloE', k: 0.05, cor: PELO, pelo: 0.85 }, { a: [-0.63, 1.08, 0], b: [-0.62, 0.84, -0.12], r: 0.095, r2: 0.058, osso: 'cotoveloE', k: 0.05, cor: PELO, pelo: 0.85 }, { a: [-0.63, 1.27, 0.12], b: [-0.65, 1.13, 0.25], r: 0.052, r2: 0.008, osso: 'cotoveloE', k: 0.04, cor: DORSO, pelo: 1 },
    { a: [-0.62, 0.8, -0.14], b: [-0.62, 0.69, -0.18], r: 0.07, r2: 0.074, osso: 'maoE', k: 0.04, cor: DORSO, pelo: 0.35 },
    ...[-0.062, -0.021, 0.021, 0.062].flatMap((q, i): Volume[] => [{ a: [-0.615 + q, 0.66, -0.2], b: [-0.615 + q * 1.4, 0.52 + Math.abs(i - 1.5) * 0.018, -0.24], r: 0.028, r2: 0.023, osso: 'maoE', k: 0.016, cor: COURO }, { a: [-0.615 + q * 1.4, 0.525 + Math.abs(i - 1.5) * 0.018, -0.24], b: [-0.615 + q * 1.55, 0.37 + Math.abs(i - 1.5) * 0.024, -0.34], r: 0.021, r2: 0.005, osso: 'maoE', k: 0.01, cor: OSSO }]), { a: [-0.545, 0.75, -0.18], b: [-0.49, 0.64, -0.26], r: 0.028, r2: 0.02, osso: 'maoE', k: 0.02, cor: COURO }, { a: [-0.49, 0.64, -0.26], b: [-0.475, 0.55, -0.33], r: 0.018, r2: 0.005, osso: 'maoE', k: 0.01, cor: OSSO },
    // Pernas de lobo: joelho para a frente, jarrete para trás, apoio nos dedos
    { a: [-0.17, 1, 0.13], b: [-0.245, 0.64, -0.06], r: 0.165, r2: 0.092, osso: 'coxaE', k: 0.08, cor: PELO, pelo: 0.85 }, { a: [-0.25, 0.61, -0.08], b: [-0.25, 0.46, 0.08], r: 0.088, r2: 0.078, osso: 'joelhoE', k: 0.05, cor: PELO, pelo: 0.8 }, { a: [-0.25, 0.46, 0.08], b: [-0.25, 0.31, 0.23], r: 0.076, r2: 0.048, osso: 'joelhoE', k: 0.05, cor: PELO, pelo: 0.8 }, { a: [-0.25, 0.34, 0.26], b: [-0.25, 0.27, 0.36], r: 0.04, r2: 0.008, osso: 'joelhoE', k: 0.03, cor: DORSO, pelo: 1 },
    { a: [-0.25, 0.3, 0.24], b: [-0.25, 0.09, 0.07], r: 0.05, r2: 0.05, osso: 'peE', k: 0.04, cor: DORSO, pelo: 0.4 }, { a: [-0.25, 0.075, 0.06], b: [-0.255, 0.062, -0.09], r: 0.064, r2: 0.062, osso: 'peE', k: 0.04, cor: DORSO, pelo: 0.3 }, ...[-0.055, 0, 0.055].flatMap((q): Volume[] => [{ a: [-0.255 + q, 0.055, -0.1], b: [-0.255 + q * 1.35, 0.045, -0.19], r: 0.036, r2: 0.03, osso: 'peE', k: 0.02, cor: COURO }, { a: [-0.255 + q * 1.35, 0.05, -0.2], b: [-0.255 + q * 1.5, 0.012, -0.29], r: 0.018, r2: 0.005, osso: 'peE', k: 0.01, cor: OSSO }]),
    // Cauda
    { a: [0, 1.08, 0.26], b: [0, 0.92, 0.46], r: 0.055, r2: 0.082, osso: 'rabo', k: 0.05, cor: DORSO, pelo: 1 }, { a: [0, 0.92, 0.46], b: [0, 0.6, 0.6], r: 0.082, r2: 0.016, osso: 'rabo', k: 0.05, cor: DORSO, pelo: 1 },
    // Cabeça: pescoço grosso, testa, focinho comprido, orelhas em pé
    { a: [0, 1.8, -0.1], b: [0, 1.9, -0.26], r: 0.17, r2: 0.135, osso: 'cabeca', k: 0.08, cor: DORSO, pelo: 1 }, { a: [0, 1.955, -0.33], r: 0.128, osso: 'cabeca', k: 0.05, cor: PELO, pelo: 0.5 }, { a: [-0.095, 1.87, -0.29], b: [-0.175, 1.78, -0.2], r: 0.07, r2: 0.015, osso: 'cabeca', k: 0.05, cor: PELO, pelo: 1 },
    { a: [0, 1.905, -0.41], b: [0, 1.862, -0.64], r: 0.082, r2: 0.052, osso: 'cabeca', k: 0.045, cor: PELO, pelo: 0.22 }, { a: [-0.028, 1.846, -0.5], b: [-0.024, 1.835, -0.655], r: 0.045, r2: 0.036, osso: 'cabeca', k: 0.03, cor: PELO, pelo: 0.15 }, { a: [0, 1.885, -0.69], r: 0.034, osso: 'cabeca', k: 0.015, cor: 0x0d0b0b }, { a: [-0.012, 1.996, -0.43], b: [-0.088, 2.012, -0.385], r: 0.03, r2: 0.024, osso: 'cabeca', k: 0.025, cor: DORSO, pelo: 0.35 },
    ...[0, 1, 2].map((i): Volume => ({ a: [-0.012, 1.935 - i * 0.012, -0.5 - i * 0.045], b: [-0.05, 1.918 - i * 0.012, -0.485 - i * 0.045], r: 0.0135, osso: 'cabeca', k: 0.012, cor: DORSO, pelo: 0.1 })),
    { a: [-0.078, 2.03, -0.29], b: [-0.128, 2.25, -0.26], r: 0.056, r2: 0.012, osso: 'cabeca', k: 0.025, cor: DORSO, pelo: 0.35 }, { a: [-0.09, 2.07, -0.36], b: [-0.126, 2.2, -0.315], r: 0.036, r2: 0.008, osso: 'cabeca', corta: true, k: 0.012 },
    { a: [-0.06, 1.966, -0.462], r: 0.027, osso: 'cabeca', corta: true, k: 0.014 }, { a: [-0.02, 1.885, -0.722], r: 0.01, osso: 'cabeca', corta: true, k: 0.006 }, { a: [0, 1.785, -0.43], b: [0, 1.785, -0.7], r: 0.034, r2: 0.042, osso: 'cabeca', corta: true, k: 0.012 },
    { a: [-0.042, 1.755, -0.38], b: [-0.018, 1.705, -0.61], r: 0.042, r2: 0.03, osso: 'queixo', k: 0.03, cor: PELO, pelo: 0.25 }, { a: [0, 1.72, -0.42], b: [0, 1.66, -0.38], r: 0.045, r2: 0.012, osso: 'queixo', k: 0.04, cor: PEITO, pelo: 0.9 }, { a: [0, 1.764, -0.4], b: [0, 1.736, -0.59], r: 0.022, r2: 0.015, osso: 'queixo', k: 0.012, cor: 0xa03a34 },
  ]),
};

/** Rastejador: magro, quatro patas longas com o cotovelo acima do dorso, boca que abre em três. */
const pata = (n: 'F' | 'T', ox: number, oz: number, cx: number, cz: number, px: number, pz: number): Volume[] => [
  { a: [-ox, 0.62, oz], b: [-cx, 0.98, cz], r: 0.075, r2: 0.045, osso: `ombro${n}E`, k: 0.05, cor: 0x6b5a55 }, { a: [-cx, 0.98, cz], r: 0.058, osso: `cotovelo${n}E`, k: 0.03, cor: 0x84706a }, { a: [-cx, 0.98, cz], b: [-px, 0.12, pz], r: 0.047, r2: 0.03, osso: `cotovelo${n}E`, k: 0.03, cor: 0x5b4a47 },
  ...[-0.055, 0, 0.055].flatMap((q): Volume[] => [{ a: [-px, 0.1, pz], b: [-px + q * 1.7, 0.045, pz - 0.1], r: 0.028, r2: 0.019, osso: `mao${n}E`, k: 0.02, cor: 0x4b3b39 }, { a: [-px + q * 1.7, 0.045, pz - 0.1], b: [-px + q * 2.2, 0.012, pz - 0.2], r: 0.018, r2: 0.01, osso: `mao${n}E`, k: 0.01, cor: OSSO }]),
];
const RASTEJADOR: Corpo = {
  min: [-0.86, -0.02, -1.1], max: [0.86, 1.14, 1.2], grao: 0.022, rugas: 0.005,
  ossos: espelharOssos({
    tronco: { em: [0, 0.62, 0.1] }, bacia: { em: [0, 0.62, 0.38], pai: 'tronco' }, rabo: { em: [0, 0.6, 0.62], pai: 'bacia' }, cabeca: { em: [0, 0.64, -0.38], pai: 'tronco' }, queixo: { em: [0, 0.57, -0.52], pai: 'cabeca' }, presaE: { em: [-0.07, 0.6, -0.54], pai: 'cabeca' },
    ombroFE: { em: [-0.16, 0.62, -0.16], pai: 'tronco' }, cotoveloFE: { em: [-0.52, 0.98, -0.2], pai: 'ombroFE' }, maoFE: { em: [-0.62, 0.12, -0.52], pai: 'cotoveloFE' },
    ombroTE: { em: [-0.14, 0.62, 0.42], pai: 'bacia' }, cotoveloTE: { em: [-0.5, 0.98, 0.5], pai: 'ombroTE' }, maoTE: { em: [-0.6, 0.12, 0.78], pai: 'cotoveloTE' },
  }),
  volumes: espelhar([
    { a: [0, 0.62, -0.16], b: [0, 0.6, 0.2], r: 0.17, r2: 0.12, osso: 'tronco', k: 0.09, cor: 0x75625b }, { a: [0, 0.6, 0.22], b: [0, 0.6, 0.45], r: 0.105, r2: 0.13, osso: 'bacia', k: 0.08, cor: 0x6b5a55 }, { a: [0, 0.58, 0.5], b: [0, 0.62, 0.8], r: 0.07, r2: 0.035, osso: 'rabo', k: 0.05, cor: 0x5b4a47 }, { a: [0, 0.62, 0.8], b: [0, 0.76, 1.12], r: 0.035, r2: 0.004, osso: 'rabo', k: 0.03, cor: OSSO },
    ...[0, 1, 2, 3].map((i): Volume => ({ a: [-0.03, 0.74 - i * 0.008, -0.14 + i * 0.1], b: [-0.165 + i * 0.012, 0.56, -0.18 + i * 0.1], r: 0.021, r2: 0.014, osso: 'tronco', k: 0.022, cor: 0x9d877a })), { a: [0, 0.52, 0], r: 0.09, osso: 'tronco', k: 0.07, cor: CARNE, brasa: 0.55 },
    ...[0, 1, 2, 3, 4, 5].map((i): Volume => ({ a: [0, 0.77 - i * 0.012, -0.22 + i * 0.13], b: [0, 0.86 - i * 0.012, -0.17 + i * 0.13], r: 0.03, r2: 0.004, osso: i < 4 ? 'tronco' : 'bacia', k: 0.02, cor: OSSO })),
    ...pata('F', 0.16, -0.16, 0.52, -0.2, 0.62, -0.52), ...pata('T', 0.14, 0.42, 0.5, 0.5, 0.6, 0.78),
    { a: [0, 0.65, -0.28], b: [0, 0.68, -0.46], r: 0.085, r2: 0.1, osso: 'cabeca', k: 0.06, cor: 0x75625b }, { a: [0, 0.71, -0.5], b: [0, 0.665, -0.68], r: 0.1, r2: 0.05, osso: 'cabeca', k: 0.05, cor: 0x94807a }, { a: [0, 0.6, -0.55], b: [0, 0.6, -0.78], r: 0.05, r2: 0.062, osso: 'cabeca', corta: true, k: 0.02 }, { a: [0, 0.58, -0.46], r: 0.045, osso: 'cabeca', k: 0.02, cor: CARNE, brasa: 1 },
    { a: [-0.05, 0.725, -0.63], r: 0.022, osso: 'cabeca', corta: true, k: 0.012 }, { a: [-0.082, 0.74, -0.565], r: 0.017, osso: 'cabeca', corta: true, k: 0.01 },
    { a: [0, 0.55, -0.48], b: [0, 0.51, -0.7], r: 0.045, r2: 0.028, osso: 'queixo', k: 0.03, cor: 0x75625b }, { a: [-0.075, 0.6, -0.5], b: [-0.1, 0.575, -0.7], r: 0.036, r2: 0.022, osso: 'presaE', k: 0.02, cor: 0x84706a }, { a: [-0.1, 0.575, -0.7], b: [-0.03, 0.57, -0.82], r: 0.02, r2: 0.002, osso: 'presaE', k: 0.01, cor: OSSO },
    ...dentes(-0.58, 0.645, 0.075, 'cabeca', -1), ...dentes(-0.58, 0.535, 0.065, 'queixo', 1, 3),
  ]),
};

/** Caveira e mãos descarnadas do vulto. */
const CAVEIRA: Corpo = {
  min: [-0.2, 1.36, -0.32], max: [0.2, 1.86, 0.2], grao: 0.0125, rugas: 0.0015, ossos: { osso: { em: [0, 1.6, 0] } },
  volumes: espelhar([
    { a: [0, 1.7, 0.02], b: [0, 1.7, -0.06], r: 0.115, r2: 0.105, osso: 'osso', k: 0.05 }, { a: [-0.05, 1.67, -0.13], b: [-0.075, 1.67, -0.1], r: 0.034, osso: 'osso', k: 0.03 }, { a: [-0.062, 1.585, -0.12], r: 0.032, osso: 'osso', k: 0.03 }, { a: [0, 1.555, -0.13], r: 0.045, osso: 'osso', k: 0.04 }, { a: [-0.068, 1.55, -0.04], b: [-0.03, 1.425, -0.13], r: 0.024, r2: 0.022, osso: 'osso', k: 0.02 }, { a: [0, 1.42, -0.14], r: 0.028, osso: 'osso', k: 0.03 },
    { a: [-0.045, 1.635, -0.185], r: 0.036, osso: 'osso', corta: true, k: 0.014 }, { a: [-0.01, 1.58, -0.19], b: [0, 1.605, -0.19], r: 0.014, osso: 'osso', corta: true, k: 0.008 }, { a: [-0.09, 1.61, -0.05], r: 0.03, osso: 'osso', corta: true, k: 0.02 },
    ...[0.012, 0.034, 0.053].flatMap((x, i): Volume[] => [{ a: [-x, 1.53, -0.168 + i * 0.012], b: [-x, 1.503, -0.166 + i * 0.012], r: 0.0095, osso: 'osso', k: 0.004 }, { a: [-x, 1.442, -0.158 + i * 0.012], b: [-x, 1.466, -0.16 + i * 0.012], r: 0.009, osso: 'osso', k: 0.004 }]),
  ]),
};
const GARRA: Corpo = {
  min: [-0.1, -0.09, -0.86], max: [0.1, 0.09, 0.03], grao: 0.0115, rugas: 0.001, ossos: { osso: { em: [0, 0, 0] } },
  volumes: [{ a: [0, 0, 0], b: [0, -0.01, -0.5], r: 0.022, r2: 0.017, osso: 'osso' }, { a: [0, -0.01, -0.5], b: [0, 0, -0.58], r: 0.03, r2: 0.036, osso: 'osso', k: 0.02 }, ...[-0.045, -0.016, 0.014, 0.042].flatMap((x, i): Volume[] => [{ a: [x * 0.7, 0, -0.57], b: [x * 1.3, 0.022, -0.69], r: 0.0135, r2: 0.012, osso: 'osso', k: 0.01 }, { a: [x * 1.3, 0.022, -0.69], b: [x * 1.5, -0.035, -0.81 + Math.abs(i - 1.5) * 0.02], r: 0.012, r2: 0.002, osso: 'osso', k: 0.006 }]), { a: [0.03, -0.01, -0.53], b: [0.075, -0.05, -0.62], r: 0.014, r2: 0.003, osso: 'osso', k: 0.01 }],
};

const cache = new Map<string, ReturnType<typeof esculpir>>();
const forma = (nome: string, c: Corpo) => { let f = cache.get(nome); if (!f) cache.set(nome, f = esculpir(c)); return f; };
/** Esculpe um por vez, com folga entre eles, para não travar a tela. */
export const prepararMonstros = async () => { for (const [n, c] of [['caveira', CAVEIRA], ['garra', GARRA], ['rastejador', RASTEJADOR], ['lobisomem', LOBISOMEM], ['pelagem', { ...LOBISOMEM, grao: 0.042, rugas: 0 }]] as const) { forma(n, c); await new Promise((r) => setTimeout(r, 30)); } };

const olhos = (pai: T.Object3D, lugares: [number, number, number, number][], cor: number) => { const m = new T.MeshBasicMaterial({ color: cor, toneMapped: false }); for (const [x, y, z, r] of lugares) for (const q of [-1, 1]) { const o = new T.Mesh(new T.SphereGeometry(r, 12, 10), m); o.position.set(q * x, y, z); pai.add(o); } return m; };
/** Valores da pose que correm atrás do alvo: nenhum gesto começa ou termina de estalo. */
const mola = <K extends string>(nomes: readonly K[]) => { const v = Object.fromEntries(nomes.map((n) => [n, 0])) as Record<K, number>; return (n: K, alvo: number, sobe: number, desce: number, dt: number) => (v[n] += (alvo - v[n]) * (1 - Math.exp(-dt * (alvo > v[n] ? sobe : desce)))); };
const PARTES = ['arma', 'bate', 'tonto', 'voa', 'salta', 'recuo'] as const;
const onda = (x: number) => Math.sin(x), suave = (a: number, b: number, v: number) => T.MathUtils.smoothstep(v, a, b);

/** Presas em cones, nítidas de perto. `para` −1 aponta para baixo. */
const arcada = (l: [number, number, number, number, number][], para: number) => mergeGeometries(l.flatMap(([x, y, z, alto, r]) => [-1, 1].map((q) => new T.ConeGeometry(r, alto, 8).rotateX(para < 0 ? Math.PI : 0).rotateZ(q * 0.08 * para).translate(q * x, y + (para * alto) / 2, z))));
const presas: { cima?: T.BufferGeometry; baixo?: T.BufferGeometry } = {};

const criarBruto = (colosso: boolean): Monstro => {
  const { m: mat, un } = pele(0.62), corpo = forma('lobisomem', LOBISOMEM), { m, ossos: o } = corpo.novo(mat), g = new T.Group(), fios = pelagem(un, matchMedia('(pointer: coarse)').matches ? 4 : 6), manto = forma('pelagem', { ...LOBISOMEM, grao: 0.042, rugas: 0 }).geo; g.add(m);
  // As cascas de pelo dobram com o mesmo esqueleto
  for (const k of fios) { const c = new T.SkinnedMesh(manto, k); c.bind(m.skeleton, m.bindMatrix); c.frustumCulled = false; c.receiveShadow = true; m.add(c); }
  presas.cima ??= arcada([[0.034, -0.033, -0.41, 0.092, 0.015], [0.013, -0.036, -0.434, 0.036, 0.009], [0.052, -0.045, -0.35, 0.042, 0.011], [0.057, -0.045, -0.31, 0.05, 0.012], [0.06, -0.043, -0.265, 0.042, 0.012], [0.062, -0.04, -0.22, 0.036, 0.011]], -1);
  presas.baixo ??= arcada([[0.026, -0.083, -0.255, 0.078, 0.013], [0.01, -0.08, -0.272, 0.032, 0.008], [0.034, -0.066, -0.21, 0.036, 0.01], [0.039, -0.054, -0.165, 0.04, 0.011], [0.043, -0.042, -0.12, 0.034, 0.011]], 1);
  const marfim = new T.MeshStandardMaterial({ color: 0xe9dcbc, roughness: 0.3 }); o.cabeca.add(new T.Mesh(presas.cima, marfim)); o.queixo.add(new T.Mesh(presas.baixo, marfim));
  un.uCor.value.set(1, 0.16, 0.05); for (const k of [mat, ...fios]) k.color.set(colosso ? 0x8d95a5 : 0xb5aaa0); if (colosso) { m.scale.setScalar(1.12); }
  const luz = olhos(o.cabeca, [[0.06, 0.106, -0.215, 0.0165]], colosso ? 0xff3322 : 0xffc02e), base = Object.fromEntries(Object.entries(o).map(([n, b]) => [n, b.position.clone()])); let f = Math.random() * 6, corre = 0, anda = 0, uiva = 0, lado = 1, antes = ''; const v = mola(PARTES);
  return { g, alto: colosso ? 2.62 : 2.4, anima(q, dt, t) {
    const s = t / 1000, investe = q.estado === 'salto' ? 1 : 0; corre += (investe - corre) * Math.min(1, dt * 9); anda += ((q.vel > 0.15 ? 1 : 0) - anda) * Math.min(1, dt * 7); f += q.vel * dt * (2.7 - corre * 0.7);
    const p = anda * (0.5 + corre * 0.35), ar = onda(s * 2.1) * (1 - anda * 0.6), arma = v('arma', q.estado === 'arma' ? suave(0, 0.6, q.k) : 0, 11, q.estado === 'golpe' ? 26 : 9, dt), bate = v('bate', q.estado === 'golpe' ? (q.k < 0.62 ? 1.12 : 0.35) : 0, 24, 6.5, dt), tonto = v('tonto', q.estado === 'tonto' ? 1 : 0, 12, 5, dt), recuo = v('recuo', q.flash > 0.5 ? 1 : 0, 34, 7, dt);
    if (q.estado !== antes) { if (q.estado === 'arma') lado = Math.random() < 0.5 ? -1 : 1; antes = q.estado; } const varre = lado * (arma * 0.55 - bate * 0.85);
    o.quadril.position.y = base.quadril.y - 0.05 * anda + Math.abs(onda(f)) * 0.055 * anda - corre * 0.1; o.quadril.rotation.set(-0.06 - corre * 0.4 + bate * -0.3 + recuo * 0.22, onda(f) * 0.12 * anda + varre * 0.35, onda(f) * 0.07 * anda);
    o.tronco.rotation.set(-0.04 + ar * 0.025 + arma * 0.32 - bate * 0.62 + recuo * 0.4, -onda(f) * 0.14 * anda + varre * 0.6, onda(s * 7) * 0.12 * tonto); o.peito.rotation.set(ar * 0.03 + arma * 0.12 - bate * 0.2, -onda(f) * 0.1 * anda, 0); o.peito.scale.setScalar(1 + ar * 0.014);
    o.cabeca.rotation.set(0.12 + corre * 0.42 + arma * 0.1 + bate * 0.6 - tonto * 0.4 + recuo * 0.45 + onda(f * 2) * 0.05 * anda, onda(s * 0.9) * 0.16 * (1 - anda) + onda(s * 6) * 0.3 * tonto, onda(s * 1.3) * 0.06); uiva += ((q.uivo ? 1 : 0) - uiva) * Math.min(1, dt * 9); o.cabeca.rotation.x += uiva * 0.95; o.peito.rotation.x += uiva * 0.2; o.rabo.rotation.set(0.12 + corre * 0.9 - uiva * 0.2 + ar * 0.05, onda(s * 2.3 + f) * 0.32, 0); o.queixo.rotation.x = -0.1 - Math.max(arma, corre, tonto * 0.4) * 0.55 - Math.max(0, onda(s * 1.7)) * 0.1;
    for (const l of ['E', 'D']) { const w = l === 'E' ? 1 : -1, c = onda(f) * w, mais = w === lado ? 1 : 0.42; // um braço puxa o golpe; braço contrário à perna do mesmo lado
      o[`coxa${l}`].rotation.x = 0.08 + c * p; o[`joelho${l}`].rotation.x = -0.05 - Math.max(0, -onda(f + 0.7) * w) * p * 1.5; o[`pe${l}`].rotation.x = Math.max(0, onda(f + 2.4) * w) * p * 0.5;
      o[`ombro${l}`].rotation.set(-c * p * 0.62 + arma * 2.35 * mais + bate * (1.25 * mais - 0.2) - corre * 0.25 - recuo * 0.3, 0, w * -(0.04 + arma * 0.3 * mais - bate * 0.42 * mais + ar * 0.02 + tonto * 0.15)); o[`cotovelo${l}`].rotation.x = 0.16 + Math.max(0, -c) * p * 0.5 + arma * 0.8 * mais - bate * 0.1 + corre * 0.5; o[`mao${l}`].rotation.x = arma * -0.4 + bate * 0.5;
    }
    un.uBrasa.value = 0; un.uFlash.value = q.flash; un.uSome.value = q.estado === 'some' ? q.k : 0; g.rotation.x = q.estado === 'some' ? q.k * 0.5 : 0; g.position.y = q.estado === 'some' ? -q.k * 0.45 : 0; marfim.visible = !(q.estado === 'some' && q.k > 0.35); if (!marfim.visible) luz.color.setScalar(0);
  }, fechar() { mat.dispose(); fios.forEach((k) => k.dispose()); marfim.dispose(); luz.dispose(); m.skeleton.dispose(); } };
};

const criarRastejador = (): Monstro => {
  const { m: mat, un } = pele(0.33), { m, ossos: o } = forma('rastejador', RASTEJADOR).novo(mat), g = new T.Group(); g.add(m); un.uCor.value.set(1, 0.1, 0.04);
  const luz = olhos(o.cabeca, [[0.05, 0.083, -0.246, 0.013], [0.082, 0.098, -0.182, 0.01]], 0xff3a22), y0 = o.tronco.position.y, v = mola(PARTES); let f = Math.random() * 6, anda = 0;
  return { g, alto: 1.35, anima(q, dt, t) {
    const s = t / 1000, arma = v('arma', q.estado === 'arma' ? suave(0, 0.8, q.k) : 0, 13, 22, dt), salta = v('salta', q.estado === 'salto' ? Math.sin(Math.min(1, q.k) * Math.PI) : 0, 40, 26, dt), voa = v('voa', q.estado === 'salto' ? 1 : 0, 24, 9, dt), tonto = v('tonto', q.estado === 'tonto' ? 1 : 0, 12, 5, dt), recuo = v('recuo', q.flash > 0.5 ? 1 : 0, 34, 7, dt); anda += ((q.vel > 0.15 ? 1 : 0) - anda) * Math.min(1, dt * 10); f += q.vel * dt * 3.1;
    o.tronco.position.y = y0 + 0.08 + Math.abs(onda(f)) * 0.04 * anda + onda(s * 3) * 0.012 - arma * 0.24 + salta * 0.55; o.tronco.rotation.set(arma * 0.14 + salta * 0.35 + recuo * 0.5, onda(f) * 0.11 * anda, onda(f * 0.5) * 0.06 + tonto * onda(s * 11) * 0.16); o.bacia.rotation.set(0, -onda(f) * 0.2 * anda, 0); o.rabo.rotation.set(0.25 + arma * 0.8 + onda(s * 2) * 0.1, onda(s * 3.1) * 0.5, 0);
    o.cabeca.rotation.set(0.05 - arma * 0.1 + salta * 0.2, onda(s * 1.7) * 0.18 * (1 - arma), onda(s * 2.3) * 0.22); const abre = Math.max(arma, voa, 0.12 + Math.max(0, onda(s * 4.3)) * 0.14); o.queixo.rotation.x = -abre * 0.75; o.presaE.rotation.y = abre * 0.65; o.presaD.rotation.y = -abre * 0.65;
    for (const par of ['F', 'T'] as const) for (const l of ['E', 'D']) { const w = l === 'E' ? 1 : -1, fase = f + ((par === 'F') === (l === 'E') ? 0 : Math.PI), c = onda(fase) * anda, sobe = Math.max(0, Math.cos(fase)) * anda;
      o[`ombro${par}${l}`].rotation.set(c * 0.34 + (par === 'F' ? voa * 0.95 : -voa * 0.8), w * -c * 0.3, w * (-0.06 - sobe * 0.2 + arma * 0.18)); o[`cotovelo${par}${l}`].rotation.set(-c * 0.16 + (par === 'F' ? voa * 0.7 : -voa * 0.6), 0, w * (0.05 + sobe * 0.16 - arma * 0.16)); o[`mao${par}${l}`].rotation.x = -c * 0.2;
    }
    un.uBrasa.value = 0.55 + arma * 1.6 + voa * 1.4 + onda(s * 5) * 0.12; un.uFlash.value = q.flash; un.uSome.value = q.estado === 'some' ? q.k : 0; g.rotation.z = q.estado === 'some' ? q.k * 2.4 : 0; g.position.y = 0; if (q.estado === 'some' && q.k > 0.35) luz.color.setScalar(0);
  }, fechar() { mat.dispose(); luz.dispose(); m.skeleton.dispose(); } };
};

const RUIDO = 'float h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float r3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }';
let manto: T.BufferGeometry | null = null;
/** Vulto: manto rasgado aberto na frente, caveira e garras por dentro da névoa. */
const criarVulto = (): Monstro => {
  if (!manto) { const p: T.Vector2[] = []; for (let i = 0; i <= 44; i++) { const k = i / 44; p.push(k < 0.24 ? new T.Vector2(Math.sin((k / 0.24) * Math.PI * 0.5) * 0.19, 1.93 - (1 - Math.cos((k / 0.24) * Math.PI * 0.5)) * 0.3) : new T.Vector2(0.19 + Math.sin(((k - 0.24) / 0.76) * 1.45) * 0.3 + Math.exp(-(((k - 0.36) / 0.07) ** 2)) * 0.05, 1.63 - ((k - 0.24) / 0.76) * 1.6)); } manto = new T.LatheGeometry(p, 72); }
  const un = { t: { value: Math.random() * 9 }, some: { value: 1 }, dano: { value: 0 }, ira: { value: 0 } }, g = new T.Group();
  const pano = new T.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: true, side: T.DoubleSide,
    vertexShader: 'uniform float t; uniform float ira; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float dob; void main(){ vec3 p = position; float baixo = smoothstep(1.55, .1, p.y), a = atan(p.z, p.x); dob = sin(a * 9. + sin(p.y * 4. + t) * 1.2) * .6 + sin(a * 17. - t * .8 + p.y * 3.) * .4; p.xz *= 1. + dob * (.05 + baixo * .16) + baixo * ira * .25; p.x += baixo * .16 * sin(t * 1.3 + p.y * 2.6); p.z += baixo * (.2 + .1 * sin(t * 1.9 + p.y * 3.)); vP = position; vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float t; uniform float some; uniform float dano; uniform float ira; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float dob; ${RUIDO} void main(){ float n = r3(vP * vec3(9., 3.2, 9.) + vec3(0., t * .35, 0.)) * .65 + r3(vP * 24.) * .35; float frente = smoothstep(.55, .98, -normalize(vP.xz + 1e-4).y) * smoothstep(1.15, 1.45, vP.y) * smoothstep(1.86, 1.7, vP.y); if (frente > .42 + n * .3) discard; float barra = smoothstep(.95, .02, vP.y); if (n < barra * .62) discard; if (r3(vP * 13.) < some * 1.05) discard; float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2); vec3 c = mix(vec3(.012, .02, .03), vec3(.05, .1, .13), .5 + dob * .5) * (.5 + n); c += vec3(.25, .72, .9) * f * (.5 + ira * .8) + vec3(.3, .85, 1.) * smoothstep(.07, 0., n - barra * .62) * step(.02, barra) * .8; c = mix(c, vec3(1., .75, .35), clamp(dano, 0., 1.) * (.35 + f)); c += vec3(.5, .95, 1.) * smoothstep(.1, 0., r3(vP * 13.) - some * 1.05) * step(.01, some) * 1.5; gl_FragColor = vec4(c, mix(.96, .45, barra)); }` });
  const osso = new T.ShaderMaterial({ uniforms: un, vertexShader: 'attribute vec3 color; varying vec3 vN; varying vec3 vP; varying float ao; void main(){ ao = color.r; vP = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float some; uniform float dano; uniform float ira; uniform float t; varying vec3 vN; varying vec3 vP; varying float ao; ${RUIDO} void main(){ float q = r3(vP * 40.); if (q < some * 1.05) discard; float l = .28 + .72 * max(0., dot(normalize(vN), normalize(vec3(-.35, .5, .8)))), s = smoothstep(.02, .11, ao); vec3 c = vec3(.62, .72, .7) * l * s * (.55 + q * .6) + vec3(.1, .4, .5) * (1. - s) * (.25 + ira * .6); c = mix(c, vec3(1., .8, .45), dano * .6); gl_FragColor = vec4(c, 1.); }` });
  const corpo = new T.Mesh(manto, pano); corpo.renderOrder = 2; const caveira = new T.Group(), cv = new T.Mesh(forma('caveira', CAVEIRA).geo, osso); cv.position.y = -1.6; caveira.position.set(0, 1.62, -0.02); caveira.scale.setScalar(1.12); caveira.add(cv); const luz = olhos(caveira, [[0.045, 0.035, -0.15, 0.012]], 0x9ff2ff);
  const garras = [-1, 1].map((q) => { const b = new T.Group(); b.add(new T.Mesh(forma('garra', GARRA).geo, osso)); b.position.set(q * 0.24, 1.38, -0.06); b.scale.x = q; g.add(b); return b; }); g.add(corpo, caveira); const v = mola(PARTES); let mao = 0, antes = '';
  return { g, alto: 2.12, anima(q, dt, t) {
    const s = t / 1000, arma = v('arma', q.estado === 'arma' || q.estado === 'salto' ? suave(0, 0.7, q.k) : 0, 11, 16, dt), bate = v('bate', q.estado === 'golpe' ? (q.k < 0.6 ? 1.1 : 0.3) : 0, 26, 7, dt), recuo = v('recuo', q.flash > 0.6 ? 1 : 0, 30, 6, dt); if (q.estado !== antes) { if (q.estado === 'arma') mao = 1 - mao; antes = q.estado; } un.t.value += dt * (q.estado === 'tonto' ? 0.4 : 1 + arma * 2); un.dano.value = q.flash; un.ira.value += (arma - un.ira.value) * Math.min(1, dt * 8); if (q.estado === 'some') { un.some.value = q.k; if (q.k > 0.4) luz.color.setScalar(0); } else un.some.value = Math.max(0, un.some.value - dt * 1.3);
    g.rotation.x = -Math.min(0.28, q.vel * 0.1) - bate * 0.22 + recuo * 0.3 + arma * 0.1; caveira.rotation.set(arma * 0.25 - bate * 0.2 + recuo * 0.4 + onda(s * 1.1) * 0.06, onda(s * 0.8) * 0.14, onda(s * 1.4) * 0.12 + (q.estado === 'tonto' ? onda(s * 14) * 0.2 : 0)); garras.forEach((b, i) => { const w = i ? 1 : -1, mais = i === mao ? 1 : 0.35; b.rotation.set(-0.42 + arma * 1.75 * mais - bate * 0.75 * mais + onda(s * 1.6 + i) * 0.09, w * (-0.12 + arma * 0.55 * mais - bate * 0.7 * mais), w * bate * 0.4 * mais); b.position.z = -0.06 + arma * 0.1 * mais - bate * 0.42 * mais; });
  }, fechar() { pano.dispose(); osso.dispose(); luz.dispose(); } };
};

export const criarMonstro = (e: Especie): Monstro => (e === 'vulto' ? criarVulto() : e === 'rastejador' ? criarRastejador() : criarBruto(e === 'colosso'));
