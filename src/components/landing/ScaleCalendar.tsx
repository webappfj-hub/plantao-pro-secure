import { useMemo, useRef, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { TEAM_KEYS, type TeamKey } from '@/lib/teamColors';
import { TEAM_PHOTO } from './TeamCall';
import { TeamPatch } from './TeamPatch';
import { WhoWorks, iso } from './WhoWorks';
import { TEAM_NAME, TZ, HOLIDAYS, acreDay, buildIcs, daysUntil, nextHolidays, nextShifts, teamOn, whenLabel } from './schedule';

const DOW = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const long = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const short = (d: Date, k: 'weekday' | 'day' | 'month') => new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, [k]: k === 'day' ? 'numeric' : 'short' }).format(d).replace('.', '');
const DIA_MES = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', month: 'long' });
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
  // `now` anda a cada minuto; a lista só muda quando vira o dia ou o plantão.
  const upcoming = useMemo(() => nextShifts(team, now, 5), [team, Math.floor(now.getTime() / 3_600_000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const [valor, setValor] = useState(() => { const h = nextHolidays(now, 1)[0]; return iso(h.y, h.m, h.d); });
  // Escolher uma data leva o calendário até o mês dela.
  const marcar = (v: string) => { setValor(v); const [a, b] = v.split('-').map(Number), k = (a - today.y) * 12 + b - 1 - today.m; if (k >= 0 && k <= 12) setOffset(k); };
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

  // Semanas completas: os dias vizinhos aparecem apagados e também podem ser escolhidos.
  const antes = first.getUTCDay(), total = Math.ceil((antes + days) / 7) * 7;
  const casas = Array.from({ length: total }, (_, i) => {
    const d = new Date(Date.UTC(y, m, i - antes + 1)), a = d.getUTCFullYear(), b = d.getUTCMonth(), c = d.getUTCDate(), k = iso(a, b, c), hoje = iso(today.y, today.m, today.d);
    return { a, b, c, k, equipe: teamOn(a, b, c), fora: b !== m, hoje: k === hoje, passou: k < hoje, feriado: HOLIDAYS.find(([hm, hd]) => hm === b && hd === c)?.[2] };
  });
  const grade = useRef<HTMLDivElement>(null), arrasto = useRef<number | null>(null);
  const andar = (d: number) => setOffset((o) => Math.max(0, Math.min(12, o + d)));
  /** Setas do teclado andam pelos dias; ao passar da borda, o mês vira. */
  const teclas = (e: React.KeyboardEvent) => {
    const passo = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], de = (e.target as HTMLElement).dataset.dia; if (!passo || !de) return;
    e.preventDefault(); const [a, b, c] = de.split('-').map(Number), n = new Date(Date.UTC(a, b - 1, c + passo)), k = (n.getUTCFullYear() - today.y) * 12 + n.getUTCMonth() - today.m; if (k < 0 || k > 12) return;
    const v = iso(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()); marcar(v); requestAnimationFrame(() => grade.current?.querySelector<HTMLElement>(`[data-dia='${v}']`)?.focus());
  };

  return (
    <div className="ph-scale" data-team={team}>
      <img key={team} src={TEAM_PHOTO[team]} alt="" className="ph-scene" />
      <section aria-label={`Próximos plantões da ${TEAM_NAME[team]}`}>
        <div className="ph-tabs" role="group" aria-label="Escolher equipe">
          {TEAM_KEYS.map((t) => (
            <button key={t} type="button" className="ph-tab" data-team={t} aria-pressed={team === t} onClick={() => setPicked(t)}><i aria-hidden />{TEAM_NAME[t]}</button>
          ))}
        </div>
        <div className="ph-lead1">
          <TeamPatch key={team} team={team} size={58} />
          <h2>Próximo plantão da {TEAM_NAME[team]}</h2>
          <p className="ph-when" key={`${team}-d`}>{long.format(upcoming[0]).replace('-feira', '')}<span>{whenLabel(daysUntil(upcoming[0], now))}, às 07:00</span></p>
        </div>
        <ol className="ph-next">
          {upcoming.slice(1).map((d) => <li key={d.getTime()}><span>{short(d, 'weekday')}</span><b>{short(d, 'day')}</b><span>{short(d, 'month')}</span></li>)}
        </ol>
        <button type="button" className="ph-btn ph-btn-main" onClick={download}><CalendarPlus size={19} aria-hidden />Salvar na minha agenda</button>
        <p className="ph-note">Leva os plantões dos próximos 12 meses para o celular.</p>
        <WhoWorks now={now} value={valor} setValue={marcar} />
      </section>
      <section className="ph-month" aria-label="Escala do mês">
        <div className="ph-monthbar">
          <strong aria-live="polite">{monthName.format(first)}</strong>
          <span>{inMonth} plantões da {TEAM_NAME[team]}</span>
          <button type="button" className="ph-ico" aria-label="Mês anterior" disabled={offset <= 0} onClick={() => setOffset((o) => o - 1)}><ChevronLeft size={20} /></button>
          <button type="button" className="ph-ico" aria-label="Próximo mês" disabled={offset >= 12} onClick={() => setOffset((o) => o + 1)}><ChevronRight size={20} /></button>
        </div>
        <div className="cm-dias" aria-hidden>{DOW.map((d) => <span key={d}>{d}</span>)}</div>
        <div
          ref={grade} className="cm" key={`${y}-${m}`} role="group" aria-label={`Dias de ${monthName.format(first)}`} style={{ '--sem': total / 7 } as React.CSSProperties} onKeyDown={teclas}
          onPointerDown={(e) => { arrasto.current = e.pointerType === 'mouse' ? null : e.clientX; }}
          onPointerUp={(e) => { const d = arrasto.current === null ? 0 : e.clientX - arrasto.current; arrasto.current = null; if (Math.abs(d) > 60) andar(d < 0 ? 1 : -1); }}
          onPointerCancel={() => { arrasto.current = null; }}
        >
          {casas.map((c) => (
            <button
              key={c.k} type="button" data-dia={c.k} data-team={c.equipe} data-on={c.equipe === team} data-fora={c.fora} data-hoje={c.hoje} data-passou={c.passou} aria-pressed={c.k === valor}
              aria-label={`${c.c} de ${DIA_MES.format(new Date(Date.UTC(c.a, c.b, c.c)))}: equipe ${TEAM_NAME[c.equipe]}${c.hoje ? ', hoje' : ''}${c.feriado ? `, ${c.feriado}` : ''}`}
              onClick={() => marcar(c.k)}
            >
              <b>{c.c}</b>{c.hoje && <em>Hoje</em>}{c.feriado && <small>{c.feriado}</small>}<span>{TEAM_NAME[c.equipe]}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
