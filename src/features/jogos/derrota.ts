import { VOLTA } from './circuito';

/** Distância na pista até outro veículo, já descontadas as voltas: quem está uma volta à frente passa ao lado. */
export const volteia = (d: number) => d - VOLTA * Math.round(d / VOLTA);
/** Voltas inteiras de vantagem. */
export const voltasDe = (d: number) => Math.max(0, Math.floor(d / VOLTA));
export const emVoltas = (n: number) => `${n} volta${n > 1 ? 's' : ''}`;
export const distancia = (d: number) => { const n = voltasDe(Math.abs(d)), m = `${Math.round(Math.abs(d)) % VOLTA} m`; return `${n ? `${emVoltas(n)} e ` : ''}${m} ${d > 0 ? 'à frente' : 'atrás'}`; };

/** Quem saiu da corrida vai para o fim da tabela, sem tempo; entre dois, fica na frente quem andou mais. */
export const FORA = 1e6;
export const tempoFora = (falta: number) => FORA + falta;
/** Parado por mais que isto, depois de todos chegarem, a corrida acabou para ele. */
const DESISTE = 8;
export interface Outro { nome: string; s: number; /** Ritmo de quem corre, em m/s; 0 se está parado. */ v: number; chegou: boolean }
export interface Derrota { motivo: string; voltas: number }
/** Só perde antes da hora quem levou uma volta e, mesmo no melhor ritmo, não alcança mais ninguém até a chegada. */
export function julgar(eu: { s: number; /** Melhor ritmo possível, usando bem turbo, vácuo e derrapagem. */ topo: number; /** Segundos sem andar. */ parado: number }, outros: Outro[], fimS: number): Derrota | null {
  const vivos = outros.filter((o) => !o.chegou), lider = outros.reduce((a, b) => (b.s > a.s ? b : a)), voltas = voltasDe(lider.s - eu.s), meu = (fimS - eu.s) / eu.topo;
  if (voltas > 0 && vivos.every((o) => o.v > 1 && (fimS - o.s) / o.v < meu)) return { voltas, motivo: `${lider.nome} abriu ${emVoltas(voltas)} de vantagem. Não dá mais para alcançar ninguém.` };
  if (!vivos.length && eu.parado > DESISTE) return { voltas, motivo: 'Todos já chegaram. Não dá mais para alcançar ninguém.' };
  return null;
}
