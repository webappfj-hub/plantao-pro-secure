/** Tempo máximo recuperado num quadro e tamanho de cada passo da simulação, em segundos. */
const TETO = 0.25, PASSO = 0.034;
/** Divide o tempo do quadro em passos curtos: aparelho lento mostra menos quadros, mas a corrida anda no tempo certo. */
export function emPassos(segundos: number, passo: (dt: number) => void) { const t = Math.min(TETO, Math.max(0, segundos)); if (!t) return 0; const n = Math.ceil(t / PASSO); for (let i = 0; i < n; i++) passo(t / n); return t; }

/** Alisa o tempo entre quadros: um quadro atrasado vira um ajuste espalhado pelos seguintes, e não um pulo na pista. O total é sempre o tempo real. */
export function criarRelogio() {
  let media = 0, falta = 0;
  return (segundos: number) => {
    const s = Math.max(0, segundos); if (!s) return 0;
    if (!media || s > 0.25) { media = Math.min(s, 0.034); falta = 0; return s; }
    media += (s - media) * 0.08; falta += s; const d = Math.max(0, Math.min(falta, media + (falta - media) * 0.12)); falta -= d; return d;
  };
}
/** Turbo com trava: esvaziou com o botão apertado, só religa ao soltar ou com um terço do tanque. Sem ela, o pouco que recarrega liga e desliga o turbo várias vezes por segundo e o carro parece falhar. */
export function criarTurbo() {
  let seco = false;
  return (aperta: boolean, tanque: number) => { if (!aperta || tanque >= 0.33) seco = false; if (tanque <= 0.02) seco = aperta; return aperta && !seco && tanque > 0.02; };
}
/** Balanço do carro no asfalto, em metros: ondas lentas, que não viram tremedeira em alta velocidade. */
export const balanco = (t: number, vel: number) => (Math.sin(t / 210) * 0.6 + Math.sin(t / 137 + 1) * 0.4) * 0.0045 * Math.min(1, vel / 20);
/** Tremor de batida: ondas curtas com fim suave no lugar de um sorteio a cada quadro. `eixo` separa um lado do outro. */
export const abalo = (t: number, forca: number, eixo = 0) => (forca > 0 ? (Math.sin(t / 19 + eixo * 2.1) * 0.65 + Math.sin(t / 31 + eixo * 4.3) * 0.35) * 0.5 * forca : 0);
