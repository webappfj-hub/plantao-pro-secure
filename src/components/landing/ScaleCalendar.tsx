import { useMemo, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { TEAM_KEYS, type TeamKey } from '@/lib/teamColors';
import { TEAM_NAME, TZ, acreDay, buildIcs, daysUntil, nextShifts, teamOn, whenLabel } from './schedule';

const DOW = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const long = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const monthName = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', month: 'long', year: 'numeric' });

/** Escala do mês por equipe, com próximos plantões e exportação para a agenda. */
export function ScaleCalendar({ now, initialTeam }: { now: Date; initialTeam: TeamKey }) {
  const [picked, setPicked] = useState<TeamKey | null>(null);
  const team = picked ?? initialTeam;
  const [offset, setOffset] = useState(0);
  const today = acreDay(now);
  const first = new Date(Date.UTC(today.y, today.m + offset, 1));
  const y = first.getUTCFullYear(), m = first.getUTCMonth();
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const todayKey = `${today.y}-${today.m}-${today.d}`;
  // `now` anda a cada minuto; a lista só muda quando vira o dia ou o plantão.
  const upcoming = useMemo(() => nextShifts(team, now, 5), [team, Math.floor(now.getTime() / 3_600_000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const inMonth = Array.from({ length: days }, (_, i) => teamOn(y, m, i + 1)).filter((t) => t === team).length;

  const download = () => {
    const url = URL.createObjectURL(new Blob([buildIcs(team, upcoming[0])], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `plantoes-${team.toLowerCase()}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="ph-scale">
      <div>
        <div className="ph-tabs" role="group" aria-label="Destacar equipe">
          {TEAM_KEYS.map((t) => (
            <button key={t} type="button" className="ph-tab" data-team={t} aria-pressed={team === t} onClick={() => setPicked(t)}>
              <i aria-hidden />{TEAM_NAME[t]}
            </button>
          ))}
        </div>
        <div className="ph-monthbar">
          <strong aria-live="polite">{monthName.format(first)}</strong>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="ph-ico" aria-label="Mês anterior" disabled={offset <= 0} onClick={() => setOffset((o) => o - 1)}><ChevronLeft size={20} /></button>
            <button type="button" className="ph-ico" aria-label="Próximo mês" disabled={offset >= 12} onClick={() => setOffset((o) => o + 1)}><ChevronRight size={20} /></button>
          </div>
        </div>
        <div className="ph-cal">
          {DOW.map((d) => <div key={d} className="ph-dow" aria-hidden>{d}</div>)}
          {Array.from({ length: days }, (_, i) => {
            const t = teamOn(y, m, i + 1);
            const isToday = `${y}-${m}-${i + 1}` === todayKey;
            return (
              <div
                key={i}
                className="ph-day"
                data-team={t}
                data-on={t === team}
                data-off={t !== team}
                data-today={isToday}
                aria-label={`Dia ${i + 1}: equipe ${TEAM_NAME[t]}${isToday ? ', hoje' : ''}`}
                role="img"
                style={i === 0 ? { gridColumnStart: first.getUTCDay() + 1 } : undefined}
              >
                <b className="ph-num">{i + 1}</b>
                <span>{TEAM_NAME[t]}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div data-team={team}>
        <h3 style={{ marginBottom: 20 }}>Próximos plantões da {TEAM_NAME[team]}</h3>
        <ul className="ph-next">
          {upcoming.map((d) => (
            <li key={d.getTime()}>
              <span>{long.format(d)}</span>
              <span>{whenLabel(daysUntil(d, now))}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="ph-btn ph-btn-line" onClick={download}>
          <CalendarPlus size={19} aria-hidden />Salvar na minha agenda
        </button>
        <p className="ph-note">
          São {inMonth} plantões neste mês. O arquivo leva os próximos 12 meses para a agenda do celular. Folgas e permutas ficam no seu painel.
        </p>
      </div>
    </div>
  );
}
