/** Manobras de quem ganha, empinadas e gestos de quem pilota. Só contas: quem desenha é a cena. */
const suave = (t: number, a: number, b: number) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
/** Sobe em `r` segundos a partir de `a` e volta a zero em `b`. */
const janela = (t: number, a: number, b: number, r = 0.4) => suave(t, a, a + r) * (1 - suave(t, b - r, b));

/** Quanto dura a comemoração de moto e de carro, em segundos. */
export const FESTA = { moto: 7.6, carro: 6.8 };
export interface Manobra { /** Frente para cima, ou traseira se for negativo. */ empina: number; giro: number; x: number; z: number; inclina: number; /** Braço esquerdo e direito, de 0 (na mão do guidão) a 1 (erguido). */ bracos: [number, number]; fumaca: number; vel: number }
/**
 * Moto: empina com o punho no alto, levanta a traseira, dá um zerinho e para de braços abertos.
 * Carro: cavalo de pau de três voltas, com a frente quase parada, e o braço para fora da janela.
 */
export function comemorar(t: number, moto: boolean): Manobra {
  const [a, b, voltas, eixo] = moto ? [4.3, 6.2, 1, 0.68] : [0.5, 4.9, 3, 1.5], giro = suave(t, a, b) * Math.PI * 2 * voltas;
  return {
    empina: moto ? 0.8 * janela(t, 0.2, 3, 0.55) - 0.4 * janela(t, 3.1, 4.1) : 0, giro, x: eixo * Math.sin(giro), z: eixo * (Math.cos(giro) - 1),
    inclina: moto ? 0.26 * janela(t, a, b) : 0.05 * janela(t, a, b), bracos: moto ? [Math.max(janela(t, 0.9, 2.9), suave(t, 6.2, 6.7)), suave(t, 6.2, 6.7)] : [suave(t, 4.9, 5.4), 0],
    fumaca: janela(t, a, b, 0.25), vel: moto ? 15 * (1 - suave(t, 2.6, 4)) : 13 * (1 - suave(t, 0.2, 1.4)),
  };
}

/** Decide, a cada arrancada, se a moto empina: algumas vezes sim, outras não, e nunca duas seguidas. */
export function criarEmpinada(sorte: () => number = Math.random) {
  let puxava = false, resta = 0, secas = 0, foi = false;
  return (puxa: boolean, reta: boolean, dt: number) => {
    if (puxa && !puxava && resta <= 0) { if (!foi && (secas >= 3 || sorte() < 0.4)) { resta = 1.7; foi = true; secas = 0; } else { foi = false; secas++; } }
    puxava = puxa; resta = puxa && reta ? Math.max(0, resta - dt) : 0; return resta > 0 ? 0.52 : 0;
  };
}

export const GESTOS = ['aceno', 'joia', 'vitoria', 'punho'] as const;
export type Gesto = { tipo: (typeof GESTOS)[number]; /** 0 a 1. */ ergue: number; balanca: number };
/** Um gesto por toque, trocando a cada vez. A mão solta o guidão, faz o gesto e volta. */
export function criarGestos() {
  let i = -1, t = 9; const dura = 1.7;
  return { faz() { if (t < dura) return false; i = (i + 1) % GESTOS.length; t = 0; return true; },
    passo(dt: number): Gesto { t = Math.min(9, t + dt); const tipo = GESTOS[Math.max(0, i)], e = janela(t, 0, dura, 0.32); return { tipo, ergue: tipo === 'punho' ? e * (0.86 + 0.14 * Math.cos(t * 17)) : e, balanca: tipo === 'aceno' ? Math.sin(t * 11) * e : 0 }; } };
}
