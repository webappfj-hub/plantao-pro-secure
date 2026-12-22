import { useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeftRight, CalendarOff, ClipboardList, Clock, MessageCircle, type LucideIcon } from 'lucide-react';
import { TEAM_PHOTO } from '@/components/landing/TeamCall';
import { TEAM_NAME } from '@/components/landing/schedule';
import { useServerTime } from '@/hooks/useServerTime';
import { supabase } from '@/integrations/supabase/client';
import type { TeamKey } from '@/lib/teamColors';

interface Props {
  agent: { id: string; name: string; team: string | null; unit_id: string | null };
  onOpen: (tab: string) => void;
  onTeam: () => void;
  notices?: ReactNode;
}

const p2 = (n: number) => String(n).padStart(2, '0');
/** Início e fim no horário do Acre (UTC-5), seja qual for o fuso do aparelho. Fim igual ou antes do início vira o dia. */
function bounds(s: { shift_date: string; start_time: string; end_time: string | null }) {
  const [y, mo, d] = s.shift_date.split('-').map(Number);
  const at = (hm: string) => { const [h, m] = hm.split(':').map(Number); return Date.UTC(y, mo - 1, d, h + 5, m || 0); };
  const start = at(s.start_time || '07:00');
  const end = at(s.end_time || s.start_time || '07:00');
  return { start: new Date(start), end: new Date(end <= start ? end + 86_400_000 : end) };
}
const day = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('pt-BR', { timeZone: 'America/Rio_Branco', ...o }).replace('.', '');
const ROLE: Record<string, string> = { team_leader: 'Chefe de equipe', support: 'Apoio' };
const short = (n: string) => { const p = n.trim().split(/\s+/); return [p[0], p.length > 1 ? p[p.length - 1] : ''].join(' ').toLocaleLowerCase('pt-BR').replace(/(^|\s)\S/g, (c) => c.toLocaleUpperCase('pt-BR')); };

const ACTIONS: { icon: LucideIcon; label: string; tab?: string }[] = [
  { icon: ClipboardList, label: 'Abrir ronda' },
  { icon: Clock, label: 'Lançar horas', tab: 'bh' },
  { icon: CalendarOff, label: 'Marcar folga', tab: 'folgas' },
  { icon: ArrowLeftRight, label: 'Pedir permuta', tab: 'permutas' },
  { icon: MessageCircle, label: 'Abrir chat', tab: 'chat' },
];

/** Início do painel: situação do plantão, próximas datas, horas, equipe e compromissos em uma tela. */
export function PanelHome({ agent, onOpen, onTeam, notices }: Props) {
  const navigate = useNavigate();
  const now = useServerTime(1000);
  const team = (agent.team ?? '').toUpperCase() as TeamKey;
  const { data } = useQuery({
    queryKey: ['panel-home', agent.id, agent.unit_id, agent.team],
    refetchInterval: 120_000,
    queryFn: async () => {
      const from = new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
      const today = new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 10);
      let mates = supabase.from('agents').select('id, name, role, avatar_url').eq('is_active', true).order('name');
      if (agent.unit_id) mates = mates.eq('unit_id', agent.unit_id);
      if (agent.team) mates = mates.eq('team', agent.team as never);
      const [shifts, bh, bhCount, members, events] = await Promise.all([
        supabase.from('agent_shifts').select('id, shift_date, start_time, end_time, status').eq('agent_id', agent.id).gte('shift_date', from).order('shift_date').limit(12),
        supabase.rpc('calculate_bh_balance', { p_agent_id: agent.id }),
        supabase.from('overtime_bank').select('id', { count: 'exact', head: true }).eq('agent_id', agent.id),
        mates,
        supabase.from('agent_events').select('id, title, event_date, start_time').eq('agent_id', agent.id).gte('event_date', today).order('event_date').limit(4),
      ]);
      return {
        shifts: shifts.data ?? [],
        bh: bhCount.count ? Number(bh.data) : null,
        members: members.data ?? [],
        events: (events.data ?? []) as { id: string; title: string; event_date: string; start_time: string | null }[],
      };
    },
  });

  const list = useMemo(() => (data?.shifts ?? [])
    .filter((s) => s.status !== 'cancelled' && s.status !== 'vacation')
    .map((s) => ({ id: s.id, ...bounds(s) })), [data?.shifts]);
  const t = now.getTime();
  const current = list.find((s) => t >= s.start.getTime() && t < s.end.getTime());
  const next = list.filter((s) => s.start.getTime() > t);
  const target = current ? current.end : next[0]?.start;
  const left = target ? Math.max(0, Math.floor((target.getTime() - t) / 1000)) : 0;
  const d = Math.floor(left / 86_400), h = Math.floor(left / 3600) % 24, m = Math.floor(left / 60) % 60;
  const done = current ? (t - current.start.getTime()) / (current.end.getTime() - current.start.getTime()) : 0;

  return (
    <div className="ph0">
      {notices}
      <section className="ph0-hero" aria-label="Situação do plantão">
        {team in TEAM_PHOTO && <img src={TEAM_PHOTO[team]} alt="" />}
        <div>
          <p className="ph0-k">{current ? 'Você está de plantão' : next[0] ? 'Seu próximo plantão' : 'Escala'}</p>
          <p className="ph0-big">
            {current ? `Até ${day(current.end, { weekday: 'long' }).replace('-feira', '')}, ${p2((current.end.getUTCHours() + 19) % 24)}:${p2(current.end.getUTCMinutes())}`
              : next[0] ? day(next[0].start, { weekday: 'long', day: 'numeric', month: 'long' }).replace('-feira', '')
                : data ? 'Nenhum plantão marcado' : 'Carregando…'}
          </p>
          {target && (
            <p className="ph0-count" role="timer" aria-live="off">
              {d > 0 && <span><b>{d}</b>{d === 1 ? 'dia' : 'dias'}</span>}
              <span><b>{p2(h)}</b>h</span><span><b>{p2(m)}</b>min</span>{d === 0 && <span><b>{p2(left % 60)}</b>s</span>}
              <em>{current ? 'para a rendição' : 'para assumir'}</em>
            </p>
          )}
          {current && <div className="ph0-bar" role="img" aria-label={`${Math.round(done * 100)}% do plantão cumprido`}><i style={{ width: `${done * 100}%` }} /></div>}
          {!target && data && <button type="button" className="fd-submit" onClick={() => onOpen('plantoes')}>Montar minha escala</button>}
        </div>
      </section>

      <nav className="ph0-act" aria-label="Ações rápidas">
        {ACTIONS.map((a) => <button key={a.label} type="button" onClick={() => (a.tab ? onOpen(a.tab) : navigate('/rondas'))}><a.icon size={22} aria-hidden />{a.label}</button>)}
      </nav>

      <section className="ph0-card ph0-next">
        <header><h2>Próximos plantões</h2><button type="button" onClick={() => onOpen('plantoes')}>Ver escala</button></header>
        {next.length ? (
          <ol>{next.slice(0, 5).map((s) => <li key={s.id}><span>{day(s.start, { weekday: 'short' })}</span><b>{day(s.start, { day: 'numeric' })}</b><span>{day(s.start, { month: 'short' })}</span></li>)}</ol>
        ) : <p>{data ? 'Nenhuma data marcada.' : 'Carregando…'}</p>}
      </section>

      <section className="ph0-card ph0-bh">
        <header><h2>Banco de horas</h2><button type="button" onClick={() => onOpen('bh')}>Detalhes</button></header>
        <p className="ph0-num">{data?.bh == null || Number.isNaN(data.bh) ? '0h' : `${data.bh > 0 ? '+' : ''}${data.bh.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}h`}</p>
        <p>{data?.bh == null ? 'Nenhum lançamento ainda.' : 'Saldo atual'}</p>
      </section>

      <section className="ph0-card ph0-team">
        <header><h2>{team in TEAM_NAME ? `Equipe ${TEAM_NAME[team]}` : 'Equipe'}</h2><button type="button" onClick={onTeam}>Ver equipe</button></header>
        <ul>
          {(data?.members ?? []).map((a) => (
            <li key={a.id}><span className="pn-ava">{a.avatar_url ? <img src={a.avatar_url} alt="" /> : a.name[0]}</span><b>{short(a.name)}</b><span>{a.id === agent.id ? 'Você' : ROLE[a.role ?? ''] ?? ''}</span></li>
          ))}
        </ul>
        {data && !data.members.length && <p>Nenhum agente cadastrado nesta equipe.</p>}
      </section>

      <section className="ph0-card ph0-ev">
        <header><h2>Compromissos</h2><button type="button" onClick={() => onOpen('agenda')}>Abrir agenda</button></header>
        {data?.events.length ? (
          <ul>{data.events.map((e) => { const dt = new Date(`${e.event_date}T12:00:00Z`); return <li key={e.id}><b>{e.title}</b><span>{day(dt, { weekday: 'short', day: 'numeric', month: 'short' })}{e.start_time ? `, ${e.start_time.slice(0, 5)}` : ''}</span></li>; })}</ul>
        ) : <p>Nada marcado para os próximos dias.</p>}
      </section>
    </div>
  );
}
