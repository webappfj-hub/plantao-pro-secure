import { PONTOS } from './circuito';

/** Copa: quatro corridas seguidas, e os pontos de todos se somam até sair quem é campeão. */
export const CORRIDAS = 4;
export interface Copa { corrida: number; pontos: Record<string, number> }
export const novaCopa = (): Copa => ({ corrida: 0, pontos: {} });
/** Soma uma corrida; `nomes` vem na ordem de chegada. */
export const somar = (c: Copa, nomes: string[]): Copa => ({ corrida: c.corrida + 1, pontos: Object.fromEntries(nomes.map((n, i) => [n, (c.pontos[n] ?? 0) + (PONTOS[i] ?? 0)])) });
/** Do primeiro ao último. No empate fica na frente quem chegou melhor na última corrida. */
export const classificacao = (c: Copa) => Object.entries(c.pontos).map(([nome, pontos]) => ({ nome, pontos })).sort((a, b) => b.pontos - a.pontos);
export const acabouCopa = (c: Copa) => c.corrida >= CORRIDAS;
