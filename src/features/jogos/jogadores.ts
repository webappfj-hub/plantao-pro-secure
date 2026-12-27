import { EQUIPES } from './circuito';

/** Nomes que os jogadores escolhem no menu. Ficam guardados só no aparelho. */
const KEY = 'plantaopro_corrida_nomes';
export const MAX_NOME = 12;
export const lerNomes = (): [string, string] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return [0, 1].map((i) => (typeof v[i] === 'string' ? v[i].slice(0, MAX_NOME) : '')) as [string, string]; } catch { return ['', '']; } };
export const guardarNomes = (v: [string, string]) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* vale até fechar */ } };
/** Nome de cada um na corrida. Ninguém fica com nome repetido, nem com o de um rival, porque os pontos da copa são somados pelo nome. */
export function nomear(v: [string, string], dupla: boolean): [string, string] {
  const usados = new Set(EQUIPES.map((q) => q.nome.toLowerCase()));
  return v.map((n, i) => { const base = n.trim() || (dupla ? `Jogador ${i + 1}` : i ? 'Jogador 2' : 'Você'); let q = base; for (let k = 2; usados.has(q.toLowerCase()); k++) q = `${base} ${k}`; usados.add(q.toLowerCase()); return q; }) as [string, string];
}
