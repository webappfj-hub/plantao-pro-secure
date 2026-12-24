import type { ComponentProps } from 'react';
import { ChevronRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { StaffBoard } from './StaffBoard';

interface Props {
  queue: { tab: string; count: number; one: string; many: string; note: string }[];
  users: number;
  units: ComponentProps<typeof StaffBoard>['units'];
  agents: ComponentProps<typeof StaffBoard>['agents'];
  logs: { id: string; action: string; created_at: string; agent?: { name: string } | null }[];
  loading: boolean;
  onOpen: (tab: string) => void;
  onOpenAgent: (id: string) => void;
}

const ACTION: Record<string, string> = { login: 'Entrou', logout: 'Saiu' };

/** Início do master: o que espera decisão, o efetivo por unidade e quem acessou por último. */
export function MasterHome({ queue, users, units, agents, logs, loading, onOpen, onOpenAgent }: Props) {
  const waiting = queue.filter((q) => q.count > 0);
  const total = waiting.reduce((n, q) => n + q.count, 0);
  const active = agents.filter((a) => a.is_active).length;
  return (
    <div className="mh">
      <section className="mh-queue" aria-label="Pendências">
        <h2>{loading ? 'Carregando pendências…' : total === 0 ? 'Nada espera por você agora' : total === 1 ? '1 item espera por você' : `${total} itens esperam por você`}</h2>
        {!loading && <p>{active} de {agents.length} agentes ativos, {units.length} unidades e {users} contas de acesso.</p>}
        <ul>
          {waiting.map((q) => (
            <li key={q.tab}><button type="button" onClick={() => onOpen(q.tab)}><b>{q.count}</b><span>{q.count === 1 ? q.one : q.many}<small>{q.note}</small></span><ChevronRight size={20} aria-hidden /></button></li>
          ))}
        </ul>
      </section>
      <section className="mh-log" aria-label="Últimos acessos">
        <header><h2>Últimos acessos</h2><button type="button" onClick={() => onOpen('logs')}>Ver todos</button></header>
        {logs.length ? (
          <ul>{logs.slice(0, 6).map((l) => <li key={l.id}><b>{l.agent?.name ?? 'Agente removido'}</b><span>{ACTION[l.action] ?? l.action} {formatDistanceToNow(new Date(l.created_at), { locale: ptBR, addSuffix: true })}</span></li>)}</ul>
        ) : <p>{loading ? 'Carregando…' : 'Nenhum acesso registrado.'}</p>}
      </section>
      <StaffBoard units={units} agents={agents} onOpenAgent={onOpenAgent} />
    </div>
  );
}
