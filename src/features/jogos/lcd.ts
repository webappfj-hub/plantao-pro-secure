/** Painel digital: barra de giro em gomos, velocidade em sete segmentos, combustível, hodômetro e marcha. Desenhado em 768 × 352. */
export const LCD = [768, 352] as const;
export interface Leitura { vel: number; /** Giro do motor, de 0 a 1. */ giro: number; /** 0 mostra N. */ marcha: number; /** Fim da escala, em milhares de rpm. */ mil?: number; /** Turbo guardado, no lugar do combustível, de 0 a 1. */ tanque: number; /** Metros rodados. */ metros: number; /** Texto livre ao lado da marcha: posição, volta ou estado da viatura. */ aviso: string; turbo?: boolean; freio?: boolean }

const VAZIO = 'rgba(150,175,215,.07)', BRANCO = '#e8edff', VERMELHO = '#ff2f25', VERDE = '#3ee04a';
/** Segmentos acesos de cada algarismo, na ordem a b c d e f g. */
const NUM: Record<string, number> = { 0: 0b1111110, 1: 0b0110000, 2: 0b1101101, 3: 0b1111001, 4: 0b0110011, 5: 0b1011011, 6: 0b1011111, 7: 0b1110000, 8: 0b1111111, 9: 0b1111011 };
function digito(c: CanvasRenderingContext2D, d: string, x: number, y: number, w: number, h: number, e: number, cor: string) {
  const liga = NUM[d] ?? 0, m = h / 2, f = e * 0.16;
  // Cada segmento é um losango comprido; o conjunto inclina para a direita.
  const seg = (i: number, p: [number, number][]) => { c.fillStyle = liga & (1 << (6 - i)) ? cor : VAZIO; c.beginPath(); for (const [a, b] of p) c.lineTo(x + a + (h - b) * 0.12, y + b); c.fill(); };
  const deitado = (b: number): [number, number][] => [[e * 0.5 + f, b], [e + f, b - e / 2], [w - e - f, b - e / 2], [w - e * 0.5 - f, b], [w - e - f, b + e / 2], [e + f, b + e / 2]];
  const empe = (a: number, t: number, b: number): [number, number][] => [[a, t + f], [a + e / 2, t + e / 2 + f], [a + e / 2, b - e / 2 - f], [a, b - f], [a - e / 2, b - e / 2 - f], [a - e / 2, t + e / 2 + f]];
  const E = e / 2;
  seg(0, deitado(E)); seg(1, empe(w - E, E, m)); seg(2, empe(w - E, m, h - E)); seg(3, deitado(h - E)); seg(4, empe(E, m, h - E)); seg(5, empe(E, E, m)); seg(6, deitado(m));
}
const numero = (c: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, h: number, e: number, passo: number, cor: string) => { for (let i = 0; i < t.length; i++) digito(c, t[i], x + i * passo, y, w, h, e, cor); };

const CX = 206, CY = 196, R = 146, A0 = Math.PI * 0.7, ARCO = R * Math.PI * 0.8, RETA = 520, TOTAL = ARCO + RETA;
/** Ponto da barra de giro: sobe pela curva da esquerda e segue reto até a faixa vermelha. `r` é a distância para dentro. */
const ponto = (u: number, r: number): [number, number] => { const s = u * TOTAL; if (s > ARCO) return [CX + s - ARCO, CY - R + r - (s - ARCO) * 0.035]; const a = A0 + s / R; return [CX + Math.cos(a) * (R - r), CY + Math.sin(a) * (R - r)]; };
const gomo = (c: CanvasRenderingContext2D, a: number, b: number, r0: number, r1: number) => { c.beginPath(); for (let i = 0; i <= 4; i++) c.lineTo(...ponto(a + ((b - a) * i) / 4, r0)); for (let i = 4; i >= 0; i--) c.lineTo(...ponto(a + ((b - a) * i) / 4, r1)); c.fill(); };

/** Desenha a leitura toda; `azul` é a cor da barra e dos filetes. */
export function desenharLcd(c: CanvasRenderingContext2D, k: Leitura, azul = '#2f6bff') {
  c.fillStyle = '#04060a'; c.fillRect(0, 0, ...LCD); c.lineJoin = 'round'; c.textBaseline = 'middle';
  const N = 25, cheio = Math.round(Math.max(0, Math.min(1, k.giro)) * N);
  for (let i = 0; i < N; i++) { const quente = i >= N * 0.86; c.globalAlpha = i < cheio ? 1 : 0.13; c.fillStyle = quente ? VERMELHO : azul; gomo(c, (i + 0.09) / N, (i + 0.91) / N, 12, 52); }
  c.globalAlpha = 1; const M = k.mil || 10; for (let i = 0; i < M; i++) { c.fillStyle = i + 0.5 > M * 0.8 ? VERMELHO : azul; gomo(c, (i + 0.04) / M, (i + 0.96) / M, 0, 6); }
  c.textAlign = 'center'; c.font = 'italic 800 25px Archivo, Arial, sans-serif'; for (let i = 0; i <= M; i++) { const [x, y] = ponto(i / M, -21); c.fillStyle = i > M * 0.82 ? VERMELHO : BRANCO; c.fillText(String(i), x, y); }
  c.textAlign = 'right'; c.fillStyle = '#aab6d2'; c.font = '700 15px Archivo, Arial, sans-serif'; c.fillText('x1000 r/min', 742, 98);
  // Tanque: gomos brancos e a reserva em vermelho.
  const g = Math.ceil(k.tanque * 7); for (let i = 0; i < 7; i++) { const y = 246 - i * 15, w = 30 + i * 2.4; c.globalAlpha = i < g ? 1 : 0.14; c.fillStyle = i ? (k.turbo ? '#9fd0ff' : BRANCO) : VERMELHO; c.fillRect(170 - w / 2 + 18, y, w, 11); } c.globalAlpha = 1;
  c.fillStyle = BRANCO; c.textAlign = 'left'; c.font = 'italic 800 19px Archivo, Arial, sans-serif'; c.fillText('F', 142, 160); c.fillText('E', 142, 252);
  // Velocidade: três algarismos grandes, sem zeros à esquerda.
  const v = String(Math.max(0, Math.min(999, Math.round(k.vel)))).padStart(3, ' '); numero(c, v, 232, 128, 82, 136, 19, 98, BRANCO);
  c.textAlign = 'left'; c.fillStyle = BRANCO; c.font = 'italic 800 20px Archivo, Arial, sans-serif'; c.fillText('km/h', 552, 254);
  const km = String(Math.floor(k.metros / 100) % 1e6).padStart(6, '0'); c.fillStyle = '#aab6d2'; c.font = '700 14px Archivo, Arial, sans-serif'; c.fillText('TRIP', 562, 124); numero(c, km.slice(0, 5), 556, 136, 22, 40, 5.5, 29, BRANCO); numero(c, km.slice(5), 708, 136, 22, 40, 5.5, 29, BRANCO); c.fillStyle = BRANCO; c.fillRect(701, 172, 5, 5);
  // Marcha, com o N aceso quando parado, e o recado do jogo.
  c.strokeStyle = azul; c.lineWidth = 6; c.beginPath(); c.moveTo(748, 196); c.lineTo(664, 200); c.quadraticCurveTo(640, 202, 640, 224); c.lineTo(640, 262); c.stroke();
  if (k.marcha) digito(c, String(k.marcha), 662, 210, 38, 62, 9, BRANCO); else { c.fillStyle = VERDE; c.font = '900 58px Archivo, Arial, sans-serif'; c.fillText('N', 658, 244); }
  c.fillStyle = k.aviso.endsWith('%') ? BRANCO : '#ffc93c'; c.font = '850 27px Archivo, Arial, sans-serif'; c.fillText(k.aviso, 710, 232, 52); c.fillStyle = '#aab6d2'; c.font = 'italic 700 13px Archivo, Arial, sans-serif'; c.fillText('GEAR', 712, 262);
  c.beginPath(); c.moveTo(186, 344); c.lineTo(226, 292); c.quadraticCurveTo(232, 284, 246, 283); c.lineTo(560, 274); c.quadraticCurveTo(580, 274, 596, 284); c.quadraticCurveTo(610, 292, 630, 291); c.lineTo(750, 287); c.stroke();
  // Luzes de aviso.
  const seta = (x: number, s: number) => { c.beginPath(); for (const [a, b] of [[-17, 0], [0, -13], [0, -6], [16, -6], [16, 6], [0, 6], [0, 13]]) c.lineTo(x + a * s, 316 + b); c.fill(); };
  c.fillStyle = VERDE; c.globalAlpha = 0.9; seta(268, 1); seta(520, -1); c.globalAlpha = 1; c.fillStyle = azul; c.beginPath(); c.arc(338, 316, 9, Math.PI / 2, Math.PI * 1.5); c.fill(); for (const y of [-7, 0, 7]) c.fillRect(342, 314.5 + y, 14, 3);
  c.fillStyle = k.turbo ? '#ff8a1f' : 'rgba(255,138,31,.3)'; c.font = '850 18px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('TURBO', 412, 317); c.fillStyle = k.freio ? VERMELHO : 'rgba(255,47,37,.25)'; c.fillText('ABS', 476, 317);
}
/** Ciclocomputador da bicicleta: só velocidade, distância e o recado, em cristal claro. */
export function desenharCiclo(c: CanvasRenderingContext2D, k: Leitura) {
  c.fillStyle = '#c4d0bd'; c.fillRect(0, 0, ...LCD); c.textBaseline = 'middle'; const preto = '#10150f'; c.fillStyle = preto; c.font = '800 34px Archivo, Arial, sans-serif'; c.textAlign = 'left'; c.fillText('km/h', 590, 216); c.fillText(k.aviso, 590, 90); c.fillText('DST', 60, 304);
  numero(c, String(Math.max(0, Math.min(99, Math.round(k.vel)))).padStart(2, ' '), 220, 34, 144, 210, 30, 176, preto); numero(c, String(Math.floor(k.metros / 10) % 1e4).padStart(4, '0'), 168, 276, 34, 58, 8, 46, preto); c.fillStyle = 'rgba(16,21,15,.16)'; c.fillRect(420, 296, 300, 20); c.fillStyle = preto; c.fillRect(420, 296, 300 * k.tanque, 20);
}
