/** Tempo máximo recuperado num quadro e tamanho de cada passo da simulação, em segundos. */
const TETO = 0.25, PASSO = 0.034;
/** Divide o tempo do quadro em passos curtos: aparelho lento mostra menos quadros, mas a corrida anda no tempo certo. */
export function emPassos(segundos: number, passo: (dt: number) => void) { const t = Math.min(TETO, Math.max(0, segundos)); if (!t) return 0; const n = Math.ceil(t / PASSO); for (let i = 0; i < n; i++) passo(t / n); return t; }
