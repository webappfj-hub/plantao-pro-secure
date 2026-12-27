import { LINHA, naVolta, VOLTA } from './circuito';

/** Quanto dura a corrida: número de voltas ou, se negativo, minutos. */
export const DURACOES: readonly (readonly [number, string])[] = [[5, '5 voltas'], [10, '10 voltas'], [20, '20 voltas'], [-5, '5 min'], [-10, '10 min']];
export const duracaoPadrao = 10;
export const nomeDuracao = (d: number) => (d < 0 ? `${-d} minutos` : `${d} voltas`);

/** Próxima passagem pela linha de quem está em `s`. */
const proximaLinha = (s: number) => LINHA + VOLTA * (1 + Math.floor(Math.max(0, s - LINHA) / VOLTA));

/**
 * Onde a corrida termina. Por voltas, a chegada é conhecida desde a largada. Por tempo, ela só é marcada quando
 * o relógio zera: é a próxima passagem do líder pela linha, igual para todos.
 */
export function criarProva(duracao: number) {
  const limite = duracao < 0 ? -duracao * 60 : 0; let fim = limite ? Infinity : LINHA + VOLTA * duracao;
  return {
    /** Segundos de corrida; 0 quando é por voltas. */ limite,
    /** Total de voltas, ou 0 enquanto não se sabe. */ get voltas() { return Number.isFinite(fim) ? Math.round((fim - LINHA) / VOLTA) : 0; },
    get fim() { return fim; },
    resta: (tempo: number) => Math.max(0, limite - tempo),
    /** Verdadeiro só no instante em que o tempo acaba. */
    passo(tempo: number, lider: number) { if (fim !== Infinity || tempo < limite) return false; fim = proximaLinha(lider); return true; },
    /** A chegada, ou onde ela deve ficar se o líder mantiver o ritmo. */
    previsto(tempo: number, lider: number, ritmo: number) { return fim !== Infinity ? fim : proximaLinha(lider + ritmo * Math.max(0, limite - tempo)); },
    naVolta(s: number) { return naVolta(s, Number.isFinite(fim) ? Math.round((fim - LINHA) / VOLTA) : Infinity); },
  };
}
