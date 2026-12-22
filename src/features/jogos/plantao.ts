/** Plantão 24 horas: cada área da unidade é uma fase. Progresso e notas, sem tela. */
export const FASES = [
  { id: 'rendicao', name: 'Rendição do plantão', local: 'Sala de reunião', hora: '07:00', como: 'Guarde a ordem do material passado e repita.', room: 7 },
  { id: 'refeicao', name: 'Refeições', local: 'Refeitório', hora: '07:30', como: 'Monte cada bandeja igual ao pedido, antes do tempo acabar.', room: 4 },
  { id: 'medicacao', name: 'Medicação', local: 'Enfermaria', hora: '08:00', como: 'Entregue o copo que bate com a ficha: alojamento, turno e tampa.', room: 3 },
  { id: 'horta', name: 'Irrigação da horta', local: 'Horta', hora: '10:00', como: 'Regue o canteiro seco. Não encharque o que já está molhado.', room: 9 },
  { id: 'viatura', name: 'Lavagem da viatura', local: 'Garagem', hora: '11:00', como: 'Esfregue o dedo até tirar toda a lama.', room: 11 },
  { id: 'toalhas', name: 'Troca de toalhas', local: 'Lavanderia', hora: '13:00', como: 'Encontre os pares de toalhas iguais.', room: 10 },
  { id: 'revista', name: 'Revista estrutural', local: 'Alojamento', hora: '13:40', como: 'Ache as irregularidades escondidas. Toque errado custa tempo.', room: 0 },
  { id: 'solario', name: 'Conferência no solário', local: 'Solário', hora: '15:00', como: 'Conte os adolescentes em movimento e informe o total.', room: 5 },
  { id: 'ronda', name: 'Ronda no escuro', local: 'Unidade inteira', hora: '23:00', como: 'Em primeira pessoa: ande pelos corredores com a lanterna e confira os postos.', room: 8 },
] as const;
export type FaseId = (typeof FASES)[number]['id'];
export type Notas = Partial<Record<FaseId, number>>;

const KEY = 'plantaopro_fases_v1';
export const lerNotas = (): Notas => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
export function gravar(notas: Notas, id: FaseId, estrelas: number): Notas {
  const novo = { ...notas, [id]: Math.max(notas[id] ?? 0, estrelas) };
  try { localStorage.setItem(KEY, JSON.stringify(novo)); } catch { /* vale até fechar */ }
  return novo;
}
/** A ronda em primeira pessoa fica sempre aberta; as outras, uma depois da outra. */
export const liberada = (notas: Notas, i: number) => i === 0 || FASES[i].id === 'ronda' || (notas[FASES[i - 1].id] ?? 0) > 0;
export const porErros = (erros: number) => (erros === 0 ? 3 : erros <= 2 ? 2 : 1);
export const porTempo = (sobrou: number, total: number) => (sobrou >= total * 0.45 ? 3 : sobrou >= total * 0.2 ? 2 : 1);
export function embaralhar<T>(a: readonly T[]): T[] {
  const n = a.slice();
  for (let i = n.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [n[i], n[k]] = [n[k], n[i]]; }
  return n;
}
