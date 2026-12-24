import { T } from '@/features/jogos/tres';
import { esculpir, espelhar, espelharOssos, pele, type Corpo, type Volume } from './escultura';

export type Especie = 'vulto' | 'rastejador' | 'bruto' | 'colosso';
/** O que o monstro está fazendo, para a animação. */
export interface Gesto { estado: 'caca' | 'arma' | 'golpe' | 'salto' | 'tonto' | 'some'; /** Progresso do gesto, de 0 a 1. */ k: number; vel: number; flash: number }
export interface Monstro { g: T.Group; alto: number; anima: (q: Gesto, dt: number, t: number) => void; fechar: () => void }

const OSSO = 0xcdbd98, COURO = 0x5a4640, ESCURO = 0x2f2422, CARNE = 0x7a2f28;
const dentes = (z: number, y: number, r: number, osso: string, para: number, n = 4): Volume[] => Array.from({ length: n }, (_, i) => { const a = 0.18 + (i / (n - 1)) * 1.1; return { a: [-Math.sin(a) * r, y, z - Math.cos(a) * r] as [number, number, number], b: [-Math.sin(a) * r * 0.97, y + para * (i % 2 ? 0.055 : 0.08), z - Math.cos(a) * r * 1.04] as [number, number, number], r: 0.015, r2: 0.003, osso, k: 0.006, cor: OSSO }; });

/** Bruto: tronco enorme e curvado, braços que quase tocam o chão, chifres e boca funda. */
const BRUTO: Corpo = {
  min: [-1.02, -0.02, -0.86], max: [1.02, 2.42, 0.62], grao: 0.027, rugas: 0.006,
  ossos: espelharOssos({
    quadril: { em: [0, 0.98, 0.12] }, tronco: { em: [0, 1.22, 0.08], pai: 'quadril' }, peito: { em: [0, 1.56, 0], pai: 'tronco' }, cabeca: { em: [0, 1.86, -0.3], pai: 'peito' }, queixo: { em: [0, 1.79, -0.36], pai: 'cabeca' },
    ombroE: { em: [-0.5, 1.8, -0.02], pai: 'peito' }, cotoveloE: { em: [-0.74, 1.26, 0.06], pai: 'ombroE' }, maoE: { em: [-0.72, 0.7, -0.16], pai: 'cotoveloE' },
    coxaE: { em: [-0.2, 0.98, 0.12], pai: 'quadril' }, joelhoE: { em: [-0.28, 0.54, -0.04], pai: 'coxaE' }, peE: { em: [-0.28, 0.12, 0.12], pai: 'joelhoE' },
  }),
  volumes: espelhar([
    { a: [0, 1, 0.12], b: [0, 1.25, 0.06], r: 0.2, r2: 0.21, osso: 'quadril', k: 0.12, cor: COURO }, { a: [0, 1.25, 0.05], b: [0, 1.5, 0.02], r: 0.21, r2: 0.28, osso: 'tronco', k: 0.14, cor: COURO },
    { a: [-0.17, 1.62, -0.06], r: 0.25, osso: 'peito', k: 0.1, cor: COURO }, { a: [-0.15, 1.62, -0.25], r: 0.115, osso: 'peito', k: 0.07, cor: COURO }, { a: [0, 1.84, 0.14], r: 0.27, osso: 'peito', k: 0.16, cor: ESCURO }, { a: [-0.24, 1.88, 0.06], r: 0.16, osso: 'peito', k: 0.12, cor: ESCURO },
    // Costelas aparentes e barriga
    ...[0, 1, 2].map((i): Volume => ({ a: [-0.06, 1.44 - i * 0.075, -0.22 + i * 0.018], b: [-0.25, 1.4 - i * 0.075, -0.04 + i * 0.02], r: 0.026, r2: 0.018, osso: i ? 'tronco' : 'peito', k: 0.035, cor: 0x7d675a })), { a: [0, 1.24, -0.1], r: 0.1, osso: 'tronco', k: 0.1, cor: COURO, brasa: 0.25 },
    // Braços
    { a: [-0.5, 1.8, -0.02], r: 0.19, osso: 'ombroE', k: 0.1, cor: ESCURO }, { a: [-0.54, 1.7, -0.02], b: [-0.73, 1.28, 0.05], r: 0.13, r2: 0.095, osso: 'ombroE', k: 0.07, cor: COURO }, { a: [-0.58, 1.55, -0.07], r: 0.1, osso: 'ombroE', k: 0.07, cor: COURO },
    { a: [-0.74, 1.25, 0.06], b: [-0.74, 1.02, -0.02], r: 0.095, r2: 0.135, osso: 'cotoveloE', k: 0.06, cor: COURO }, { a: [-0.74, 1, -0.03], b: [-0.72, 0.74, -0.15], r: 0.13, r2: 0.085, osso: 'cotoveloE', k: 0.06, cor: ESCURO }, { a: [-0.78, 1.28, 0.14], b: [-0.8, 1.38, 0.27], r: 0.045, r2: 0.006, osso: 'cotoveloE', k: 0.03, cor: OSSO },
    { a: [-0.72, 0.68, -0.17], b: [-0.71, 0.58, -0.2], r: 0.105, r2: 0.09, osso: 'maoE', k: 0.05, cor: ESCURO },
    ...[-0.075, -0.025, 0.025, 0.075].flatMap((q, i): Volume[] => [{ a: [-0.71 + q, 0.55, -0.22], b: [-0.71 + q * 1.35, 0.4 + Math.abs(i - 1.5) * 0.02, -0.26], r: 0.036, r2: 0.028, osso: 'maoE', k: 0.02, cor: ESCURO }, { a: [-0.71 + q * 1.35, 0.4, -0.26], b: [-0.71 + q * 1.4, 0.24 + Math.abs(i - 1.5) * 0.025, -0.33], r: 0.027, r2: 0.012, osso: 'maoE', k: 0.012, cor: OSSO }]),
    { a: [-0.62, 0.64, -0.22], b: [-0.56, 0.5, -0.3], r: 0.038, r2: 0.008, osso: 'maoE', k: 0.02, cor: ESCURO },
    // Pernas
    { a: [-0.2, 0.98, 0.1], b: [-0.27, 0.6, -0.03], r: 0.175, r2: 0.105, osso: 'coxaE', k: 0.08, cor: COURO }, { a: [-0.28, 0.54, -0.05], b: [-0.28, 0.36, 0.05], r: 0.1, r2: 0.105, osso: 'joelhoE', k: 0.06, cor: COURO }, { a: [-0.28, 0.36, 0.05], b: [-0.28, 0.13, 0.11], r: 0.1, r2: 0.06, osso: 'joelhoE', k: 0.05, cor: ESCURO },
    { a: [-0.28, 0.09, 0.12], b: [-0.29, 0.07, -0.1], r: 0.07, r2: 0.065, osso: 'peE', k: 0.05, cor: ESCURO }, ...[-0.06, 0, 0.06].map((q): Volume => ({ a: [-0.29 + q, 0.06, -0.12], b: [-0.29 + q * 1.4, 0.025, -0.26], r: 0.038, r2: 0.012, osso: 'peE', k: 0.02, cor: OSSO })),
    // Cabeça: crânio baixo, testa pesada, focinho curto
    { a: [0, 1.82, -0.18], b: [0, 1.9, -0.32], r: 0.14, r2: 0.13, osso: 'cabeca', k: 0.09, cor: ESCURO }, { a: [0, 1.95, -0.36], r: 0.135, osso: 'cabeca', k: 0.06, cor: COURO }, { a: [-0.05, 1.965, -0.47], b: [-0.115, 2, -0.42], r: 0.035, r2: 0.03, osso: 'cabeca', k: 0.03, cor: COURO }, { a: [-0.075, 1.87, -0.45], r: 0.05, osso: 'cabeca', k: 0.035, cor: COURO }, { a: [0, 1.87, -0.49], r: 0.05, osso: 'cabeca', k: 0.04, cor: COURO },
    { a: [-0.062, 1.925, -0.5], r: 0.034, osso: 'cabeca', corta: true, k: 0.02 }, { a: [-0.018, 1.885, -0.545], r: 0.012, osso: 'cabeca', corta: true, k: 0.01 }, { a: [0, 1.79, -0.5], b: [0, 1.8, -0.38], r: 0.055, osso: 'cabeca', corta: true, k: 0.02 },
    { a: [-0.085, 1.77, -0.34], b: [-0.045, 1.72, -0.48], r: 0.042, r2: 0.034, osso: 'queixo', k: 0.03, cor: COURO }, { a: [0, 1.715, -0.49], r: 0.036, osso: 'queixo', k: 0.03, cor: COURO }, { a: [0, 1.76, -0.36], r: 0.04, osso: 'queixo', k: 0.02, cor: CARNE, brasa: 1 },
    ...dentes(-0.42, 1.84, 0.1, 'cabeca', -1), ...dentes(-0.42, 1.735, 0.085, 'queixo', 1, 3),
    { a: [-0.1, 2.03, -0.33], b: [-0.2, 2.11, -0.31], r: 0.046, r2: 0.04, osso: 'cabeca', k: 0.02, cor: OSSO }, { a: [-0.2, 2.11, -0.31], b: [-0.28, 2.21, -0.38], r: 0.04, r2: 0.027, osso: 'cabeca', k: 0.015, cor: OSSO }, { a: [-0.28, 2.21, -0.38], b: [-0.26, 2.33, -0.5], r: 0.027, r2: 0.003, osso: 'cabeca', k: 0.012, cor: OSSO },
    // Espinhos nas costas, com brasa na raiz
    ...[0, 1, 2, 3].map((i): Volume => ({ a: [0, 2.02 - i * 0.2, 0.3 + (i === 0 ? -0.02 : 0) - i * 0.015], b: [0, 2.16 - i * 0.2, 0.5 - i * 0.03], r: 0.05, r2: 0.004, osso: i < 2 ? 'peito' : 'tronco', k: 0.03, cor: OSSO, brasa: 0.12 })), { a: [-0.33, 2, 0.08], b: [-0.4, 2.14, 0.16], r: 0.045, r2: 0.004, osso: 'peito', k: 0.025, cor: OSSO },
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
export const prepararMonstros = async () => { for (const [n, c] of [['caveira', CAVEIRA], ['garra', GARRA], ['rastejador', RASTEJADOR], ['bruto', BRUTO]] as const) { forma(n, c); await new Promise((r) => setTimeout(r, 30)); } };

const olhos = (pai: T.Object3D, lugares: [number, number, number, number][], cor: number) => { const m = new T.MeshBasicMaterial({ color: cor, toneMapped: false }); for (const [x, y, z, r] of lugares) for (const q of [-1, 1]) { const o = new T.Mesh(new T.SphereGeometry(r, 12, 10), m); o.position.set(q * x, y, z); pai.add(o); } return m; };
/** Valores da pose que correm atrás do alvo: nenhum gesto começa ou termina de estalo. */
const mola = <K extends string>(nomes: readonly K[]) => { const v = Object.fromEntries(nomes.map((n) => [n, 0])) as Record<K, number>; return (n: K, alvo: number, sobe: number, desce: number, dt: number) => (v[n] += (alvo - v[n]) * (1 - Math.exp(-dt * (alvo > v[n] ? sobe : desce)))); };
const PARTES = ['arma', 'bate', 'tonto', 'voa', 'salta', 'recuo'] as const;
const onda = (x: number) => Math.sin(x), suave = (a: number, b: number, v: number) => T.MathUtils.smoothstep(v, a, b);

const criarBruto = (colosso: boolean): Monstro => {
  const { m: mat, un } = pele(0.42), { m, ossos: o } = forma('bruto', BRUTO).novo(mat), g = new T.Group(); g.add(m);
  mat.color.setScalar(0.62);
  if (colosso) { un.uCor.value.set(0.55, 0.16, 1); mat.color.set(0x77708f); m.scale.set(1.13, 1.09, 1.13); }
  const luz = olhos(o.cabeca, [[0.062, 0.062, -0.193, 0.017]], colosso ? 0xd9a6ff : 0xffb02e), base = Object.fromEntries(Object.entries(o).map(([n, b]) => [n, b.position.clone()])); let f = Math.random() * 6, corre = 0, anda = 0, lado = 1, antes = ''; const v = mola(PARTES);
  return { g, alto: colosso ? 2.62 : 2.44, anima(q, dt, t) {
    const s = t / 1000, investe = q.estado === 'salto' ? 1 : 0; corre += (investe - corre) * Math.min(1, dt * 9); anda += ((q.vel > 0.15 ? 1 : 0) - anda) * Math.min(1, dt * 7); f += q.vel * dt * (2.7 - corre * 0.7);
    const p = anda * (0.5 + corre * 0.35), ar = onda(s * 2.1) * (1 - anda * 0.6), arma = v('arma', q.estado === 'arma' ? suave(0, 0.6, q.k) : 0, 11, q.estado === 'golpe' ? 26 : 9, dt), bate = v('bate', q.estado === 'golpe' ? (q.k < 0.62 ? 1.12 : 0.35) : 0, 24, 6.5, dt), tonto = v('tonto', q.estado === 'tonto' ? 1 : 0, 12, 5, dt), recuo = v('recuo', q.flash > 0.5 ? 1 : 0, 34, 7, dt);
    if (q.estado !== antes) { if (q.estado === 'arma') lado = Math.random() < 0.5 ? -1 : 1; antes = q.estado; } const varre = lado * (arma * 0.55 - bate * 0.85);
    o.quadril.position.y = base.quadril.y - 0.05 * anda + Math.abs(onda(f)) * 0.055 * anda - corre * 0.1; o.quadril.rotation.set(-0.06 - corre * 0.4 + bate * -0.3 + recuo * 0.22, onda(f) * 0.12 * anda + varre * 0.35, onda(f) * 0.07 * anda);
    o.tronco.rotation.set(-0.04 + ar * 0.025 + arma * 0.32 - bate * 0.62 + recuo * 0.4, -onda(f) * 0.14 * anda + varre * 0.6, onda(s * 7) * 0.12 * tonto); o.peito.rotation.set(ar * 0.03 + arma * 0.12 - bate * 0.2, -onda(f) * 0.1 * anda, 0); o.peito.scale.setScalar(1 + ar * 0.014);
    o.cabeca.rotation.set(0.12 + corre * 0.42 + arma * 0.1 + bate * 0.6 - tonto * 0.4 + recuo * 0.45 + onda(f * 2) * 0.05 * anda, onda(s * 0.9) * 0.16 * (1 - anda) + onda(s * 6) * 0.3 * tonto, onda(s * 1.3) * 0.06); o.queixo.rotation.x = -0.12 - Math.max(arma, corre, tonto * 0.4) * 0.55 - Math.max(0, onda(s * 1.7)) * 0.1;
    for (const l of ['E', 'D']) { const w = l === 'E' ? 1 : -1, c = onda(f) * w, mais = w === lado ? 1 : 0.42; // um braço puxa o golpe; braço contrário à perna do mesmo lado
      o[`coxa${l}`].rotation.x = 0.08 + c * p; o[`joelho${l}`].rotation.x = -0.05 - Math.max(0, -onda(f + 0.7) * w) * p * 1.5; o[`pe${l}`].rotation.x = Math.max(0, onda(f + 2.4) * w) * p * 0.5;
      o[`ombro${l}`].rotation.set(-c * p * 0.62 + arma * 2.35 * mais + bate * (1.25 * mais - 0.2) - corre * 0.25 - recuo * 0.3, 0, w * -(0.04 + arma * 0.3 * mais - bate * 0.42 * mais + ar * 0.02 + tonto * 0.15)); o[`cotovelo${l}`].rotation.x = 0.16 + Math.max(0, -c) * p * 0.5 + arma * 0.8 * mais - bate * 0.1 + corre * 0.5; o[`mao${l}`].rotation.x = arma * -0.4 + bate * 0.5;
    }
    un.uBrasa.value = 0.5 + ar * 0.18 + arma * 1.3 + corre * 1.2; un.uFlash.value = q.flash; un.uSome.value = q.estado === 'some' ? q.k : 0; g.rotation.x = q.estado === 'some' ? q.k * 0.5 : 0; g.position.y = q.estado === 'some' ? -q.k * 0.45 : 0; if (q.estado === 'some' && q.k > 0.35) luz.color.setScalar(0);
  }, fechar() { mat.dispose(); luz.dispose(); m.skeleton.dispose(); } };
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
