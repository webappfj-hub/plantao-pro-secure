/**
 * Desenho de cada pista, na ordem das provas: trechos com o comprimento e a força da curva.
 * Força: 0 é reta, 0,6 curva aberta, 1,2 média, 1,8 fechada, 2,3 cotovelo. Positivo vira para a direita.
 */
type Trecho = [metros: number, forca: number];
export const TRACADOS: Trecho[][] = [
  /* Grande Prêmio */ [[190, 0], [70, 1.7], [50, 0], [50, -1.4], [55, 1.4], [120, 0], [120, 0.9], [110, 0], [60, 2.1], [90, 0], [70, -1.1], [80, 1.6], [180, 0]],
  /* Costa Azul */ [[130, 0], [150, 0.7], [60, 0], [120, -0.9], [130, 1.1], [100, 0], [90, -0.6], [110, 1.6], [90, 0], [120, 0.8], [130, 0]],
  /* Rua em Festa */ [[160, 0], [45, 2.2], [130, 0], [45, 2.2], [90, 0], [45, -1.9], [110, 0], [45, 2.2], [120, 0], [40, -1.5], [45, 1.7], [170, 0]],
  /* Trilha da Mata, só curvas */ [[50, 0.3], [80, 1.5], [70, -1.7], [80, 1.2], [60, -1.1], [70, 2.1], [80, -1.3], [60, 1.6], [70, -1.9], [90, 1.2], [60, -1.4], [70, 1.9], [70, -1], [60, 0.4]],
  /* Avenida Neon */ [[200, 0], [50, 1.9], [160, 0], [45, -1.7], [50, 1.9], [150, 0], [120, 0.8], [130, 0], [50, 2.1], [170, 0]],
  /* Pôr do Sol, só curvas */ [[50, 0.4], [110, 1.1], [90, -1.4], [70, 2.2], [100, -0.9], [90, 1.5], [80, -1.8], [110, 1], [70, -1.2], [80, 2.2], [100, -0.8], [90, 1.3], [50, 0.3]],
  /* Costa Molhada */ [[120, 0], [120, -0.8], [130, 1.2], [80, 0], [140, 0.7], [70, -1.5], [80, 1.7], [120, 0], [130, -0.7], [110, 1.3], [110, 0]],
  /* Verde e Amarelo */ [[170, 0], [55, -1.5], [60, 1.8], [110, 0], [70, 1.5], [70, -1.2], [70, 1.2], [140, 0], [60, 2.2], [80, 0], [130, 0.9], [60, -1.6], [150, 0]],
  /* Neon na Chuva */ [[150, 0], [60, -1.7], [120, 0], [55, 2], [60, -1.4], [60, 1.6], [130, 0], [110, 1], [100, 0], [55, 2.1], [150, 0]],
  /* Final Noturna */ [[160, 0], [60, 2.2], [60, -1.6], [60, 1.6], [90, 0], [120, 1.1], [60, -1.9], [100, 0], [60, 2.3], [80, -1.2], [90, 1.4], [90, 0], [60, 1.8], [130, 0]],
  /* Capital do Açaí */ [[170, 0], [55, 1.8], [150, 0], [110, 0.8], [90, 0], [50, -1.5], [55, 1.6], [130, 0], [55, 2], [90, 0], [90, -0.7], [170, 0]],
  /* Etapa Prefeitura */ [[150, 0], [130, 0.9], [110, 0], [50, 2], [100, 0], [60, -1.4], [100, 0], [55, 1.9], [80, -0.8], [90, 1.2], [150, 0]],
  /* Centro Comercial */ [[180, 0], [45, 2.2], [120, 0], [45, 2.1], [70, 0], [45, -2], [100, 0], [50, -1.4], [50, 1.6], [120, 0], [50, 2.2], [160, 0]],
  /* Rua de Tijolo */ [[110, 0], [100, -1], [110, 1.3], [80, 0], [60, 1.9], [90, -0.9], [100, 0], [80, 1.6], [70, -1.5], [90, 1.2], [110, 0]],
  /* Beira do Rio */ [[110, 0], [180, 0.8], [100, 0], [90, -1.2], [160, 0.9], [60, 0], [70, 1.9], [100, -1], [130, 0.8], [120, 0]],
  /* Volta da Cidade */ [[140, 0], [50, 2.1], [90, 0], [60, -1.6], [60, 1.6], [110, 0], [120, 1], [70, -1.9], [90, 0], [55, 2.2], [80, -1.1], [90, 1.3], [70, 0], [60, 1.8], [130, 0]],
  /* Ramal do Interior, só curvas */ [[50, -0.3], [90, -1.3], [80, 1.8], [70, -1], [60, 2.2], [90, -1.5], [100, 1.1], [60, -2], [80, 1.6], [70, -0.9], [70, 2.1], [90, -1.2], [80, 1.5], [50, 0.3]],
  /* Temporal na Cidade */ [[140, 0], [110, 1.1], [60, -1.7], [120, 0], [60, 2], [80, 0], [130, -0.8], [60, 1.7], [70, -1.3], [80, 1.5], [90, 0], [55, 2], [130, 0]],
];
/** Quanto a rua dobra para cada ponto de força: 0,003 dá um raio de uns 170 m na força 1. */
export const DOBRA = 0.003;
const PONTOS = 280;
/** Curva e rumo, metro a metro, com entrada e saída suaves. Igual em toda volta, para dar para aprender a pista. */
export function criarTracado(trechos: Trecho[], volta: number) {
  const total = trechos.reduce((q, t) => q + t[0], 0), passo = volta / PONTOS, cru: number[] = [];
  for (let i = 0, k = 0, fim = trechos[0][0]; i < PONTOS; i++) { const m = ((i + 0.5) / PONTOS) * total; while (m > fim && k < trechos.length - 1) fim += trechos[++k][0]; cru.push(trechos[k][1]); }
  const media = (l: number[]) => l.map((_, i) => { let q = 0; for (let j = -3; j <= 3; j++) q += l[(i + j + PONTOS) % PONTOS]; return q / 7; });
  const c = media(media(cru)), rumo = [0]; for (let i = 0; i < PONTOS; i++) rumo.push(rumo[i] + (c[i] + c[(i + 1) % PONTOS]) / 2 * passo);
  const em = (s: number) => { const u = s / passo, i = Math.floor(u), n = Math.floor(i / PONTOS); return { i: i - n * PONTOS, w: u - i, n }; };
  return {
    curva: (s: number) => { const { i, w } = em(s); return c[i] + (c[(i + 1) % PONTOS] - c[i]) * w; },
    /** Força somada desde a largada: diz para onde o carro aponta. */
    rumo: (s: number) => { const { i, w, n } = em(s); return n * rumo[PONTOS] + rumo[i] + (rumo[i + 1] - rumo[i]) * w; },
  };
}
/** Quanto a curva empurra para fora: cresce menos nas muito fechadas, para sempre dar para segurar. */
export const empurra = (curva: number) => curva / (1 + Math.abs(curva) * 0.35);
/**
 * Quanto a curva leva o veículo para fora, em metros por segundo, na fração `r` da velocidade de cruzeiro.
 * Quem não vira vai parar na defensa; virar sempre segura, e com turbo na curva fechada é preciso aliviar.
 */
export const paraFora = (curva: number, r: number, corrida = true) => empurra(curva) * (corrida ? 4.6 : 3) * Math.min(1.25, r * r);
/** O mouse é um volante: no meio da tela vai reto, para os lados vira. Nunca procura a pista sozinho. */
export const volanteDoMouse = (x: number) => Math.sign(x) * Math.min(1, Math.max(0, Math.abs(x) - 0.05) / 0.5);
