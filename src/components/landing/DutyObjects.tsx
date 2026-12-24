import type { CSSProperties } from 'react';
import type { TeamKey } from '@/lib/teamColors';
import { TEAM_NAME, acreDay } from './schedule';
import { TeamPatch } from './TeamPatch';

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** Relógio de parede com a hora certa do Acre. */
function WallClock({ now }: { now: Date }) {
  const t = new Date(now.getTime() - 5 * 3_600_000);
  const m = t.getUTCMinutes(), h = (t.getUTCHours() % 12) + m / 60;
  return (
    <svg viewBox="0 0 72 72" className="ob ob-clock">
      <circle cx="36" cy="36" r="33" className="ob-rim" />
      <circle cx="36" cy="36" r="28" className="ob-paper" />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 3 ? 'M36 11v3' : 'M36 11v6'} transform={`rotate(${i * 30} 36 36)`} className="ob-ink" strokeWidth={i % 3 ? 1.4 : 2.6} />)}
      <g transform={`rotate(${h * 30} 36 36)`}><path d="M36 39V22" className="ob-ink" strokeWidth="4" strokeLinecap="round" /></g>
      <g transform={`rotate(${m * 6} 36 36)`}><path d="M36 41V14" className="ob-ink ob-min" strokeWidth="2.6" strokeLinecap="round" /></g>
      <circle cx="36" cy="36" r="3.2" className="ob-act" />
    </svg>
  );
}

/** Folhinha de parede no dia de hoje; a folha levanta sob o mouse. */
function TearOff({ now }: { now: Date }) {
  const { m, d } = acreDay(now);
  const next = new Date(Date.UTC(2000, m, d + 1)).getUTCDate();
  const sheet = (n: number, cls: string) => <span className={cls}><small>{MONTHS[m]}</small><b>{n}</b></span>;
  return <span className="ob ob-leaf">{sheet(next, 'ob-under')}{sheet(d, 'ob-top')}<i /><i /></span>;
}

/** As duas próximas equipes trocam de lugar, como numa permuta. */
function SwapPatches({ order }: { order: TeamKey[] }) {
  return <span className="ob ob-swap"><i><TeamPatch team={order[0]} size={34} /></i><i><TeamPatch team={order[1]} size={34} /></i></span>;
}

/** Conversa: o balão de resposta "digita" sob o mouse. */
function Talk() {
  return (
    <svg viewBox="0 0 84 64" className="ob ob-talk">
      <path className="ob-rim" d="M8 4h42a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H20l-10 8v-8H8a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6z" />
      <path d="M12 14h32M12 23h20" stroke="hsl(var(--foreground) / .55)" strokeWidth="3" strokeLinecap="round" />
      <g className="ob-reply">
        <path className="ob-paper" d="M40 26h34a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6h-2v8l-9-8H40a6 6 0 0 1-6-6V32a6 6 0 0 1 6-6z" />
        {[46, 57, 68].map((x, i) => <circle key={x} cx={x} cy="39" r="3" className="ob-dot" style={{ '--i': i } as CSSProperties} />)}
      </g>
    </svg>
  );
}

export type DutyObjectId = 'bh' | 'permutas' | 'folgas' | 'chat';

/** Objetos do plantão nos atalhos: mostram dado de verdade (hora, dia, equipes) em vez de um ícone parado. */
export function DutyObject({ id, now, order }: { id: DutyObjectId; now: Date; order: TeamKey[] }) {
  return (
    <span className="ob-slot" aria-hidden title={id === 'permutas' ? `${TEAM_NAME[order[0]]} e ${TEAM_NAME[order[1]]}` : undefined}>
      {id === 'bh' && <WallClock now={now} />}
      {id === 'permutas' && <SwapPatches order={order} />}
      {id === 'folgas' && <TearOff now={now} />}
      {id === 'chat' && <Talk />}
    </span>
  );
}
