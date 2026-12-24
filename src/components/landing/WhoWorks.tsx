import { useMemo, useState } from 'react';
import type { TeamKey } from '@/lib/teamColors';
import { TEAM_NAME, acreDay, daysUntil, nextHolidays, shiftStart, teamOn, whenLabel } from './schedule';
import { TeamPatch } from './TeamPatch';

const week = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** "Quem trabalha em…": responde qual equipe cai em uma data, com os próximos feriados à mão. */
export function WhoWorks({ now, onShow }: { now: Date; onShow: (y: number, m: number, team: TeamKey) => void }) {
  const today = acreDay(now);
  const key = iso(today.y, today.m, today.d);
  const holidays = useMemo(() => nextHolidays(now, 4), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const [value, setValue] = useState(() => iso(holidays[0].y, holidays[0].m, holidays[0].d));
  const [y, m, d] = value.split('-').map(Number);
  // Enquanto se digita, o navegador entrega datas vazias ou anos como 0002.
  const valid = /^\d{4}-\d\d-\d\d$/.test(value) && y >= 2000 && y <= 2100;
  const team = valid ? teamOn(y, m - 1, d) : null;
  const days = valid ? daysUntil(shiftStart(y, m - 1, d), now) : 0;
  const reachable = valid && (y - today.y) * 12 + (m - 1 - today.m) >= 0 && (y - today.y) * 12 + (m - 1 - today.m) <= 12;

  return (
    <div className="ww">
      <label htmlFor="ww-date">Quem trabalha em</label>
      <input id="ww-date" type="date" className="ph-field" value={value} onChange={(e) => setValue(e.target.value)} />
      <div className="ww-chips" role="group" aria-label="Próximos feriados">
        {holidays.map((h) => { const v = iso(h.y, h.m, h.d); return <button key={v} type="button" aria-pressed={v === value} onClick={() => setValue(v)}>{h.name}</button>; })}
      </div>
      <div className="ww-answer" role="status">
        {team ? (
          <div key={value}>
            <TeamPatch team={team} size={46} />
            <p><b>{TEAM_NAME[team]}</b><span>{week.format(new Date(Date.UTC(y, m - 1, d)))}{days >= 0 ? `, ${whenLabel(days)}` : ''}</span></p>
          </div>
        ) : <p>Escolha uma data completa.</p>}
      </div>
      <button type="button" className="ph-link" disabled={!team || !reachable} onClick={() => team && onShow(y, m - 1, team)}>Ver no calendário</button>
    </div>
  );
}
