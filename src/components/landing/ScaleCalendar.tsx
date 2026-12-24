import { useEffect, useMemo, useRef, useState } from 'react';
import { Objeto3D } from '@/features/objetos3d/Objeto3D';
import type { AvisosFolhinha, EstadoFolhinha, Folhinha } from '@/features/objetos3d/folhinha';
import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { TEAM_KEYS, type TeamKey } from '@/lib/teamColors';
import { TEAM_PHOTO } from './TeamCall';
import { TeamPatch } from './TeamPatch';
import { WhoWorks, iso } from './WhoWorks';
import { TEAM_NAME, TZ, acreDay, buildIcs, daysUntil, nextHolidays, nextShifts, teamOn, whenLabel } from './schedule';

const DOW = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const long = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const short = (d: Date, k: 'weekday' | 'day' | 'month') => new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, [k]: k === 'day' ? 'numeric' : 'short' }).format(d).replace('.', '');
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
  const [valor, setValor] = useState(() => { const h = nextHolidays(now, 1)[0]; return iso(h.y, h.m, h.d); });
  const [vy, vm, vd] = valor.split('-').map(Number), mes = (vy - today.y) * 12 + vm - 1 - today.m, alcanca = mes >= 0 && mes <= 12;
  // Escolher uma data leva a folhinha até o mês dela.
  const marcar = (v: string) => { setValor(v); const [a, b] = v.split('-').map(Number), k = (a - today.y) * 12 + b - 1 - today.m; if (k >= 0 && k <= 12) setOffset(k); };
  const peca = useRef<Folhinha | null>(null);
  const estado: EstadoFolhinha = { desloc: offset, hoje: today, equipe: team, marcado: alcanca && vd ? { y: vy, m: vm - 1, d: vd } : today };
  const ref = useRef(estado); ref.current = estado;
  const avisos = useRef<AvisosFolhinha>(null!); avisos.current = { aoMes: setOffset, aoMarcar: (a, b, c) => setValor(iso(a, b, c)), aoEquipe: setPicked };
  useEffect(() => { peca.current?.atualizar(ref.current); }, [offset, team, todayKey, valor]);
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

  const grade = (
    <div className="ph-cal" key={`${y}-${m}`}>
          {DOW.map((d) => <div key={d} className="ph-dow" aria-hidden>{d}</div>)}
          {Array.from({ length: days }, (_, i) => {
            const t = teamOn(y, m, i + 1);
            const isToday = `${y}-${m}-${i + 1}` === todayKey;
            const past = offset === 0 && i + 1 < today.d;
            return (
              <button
                key={i} type="button" className="ph-day" data-team={t} data-on={t === team} data-today={isToday} data-past={past}
                aria-label={`Dia ${i + 1}: equipe ${TEAM_NAME[t]}${isToday ? ', hoje' : ''}`} onClick={() => setPicked(t)}
                style={i === 0 ? { gridColumnStart: first.getUTCDay() + 1 } : undefined}
              >
                <b className="ph-num">{i + 1}</b><span>{isToday ? 'Hoje' : TEAM_NAME[t]}</span>
              </button>
            );
          })}
        </div>
  );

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
        <Objeto3D<Folhinha>
          className="fl" rotulo={`Folhinha de mesa com a escala de ${monthName.format(first)}. As mesmas datas podem ser consultadas no campo Quem trabalha em.`}
          montar={(cv) => import('@/features/objetos3d/folhinha').then((f) => f.montarFolhinha(cv, () => avisos.current, TEAM_PHOTO, ref.current))}
          aoMontar={(p) => { peca.current = p; p?.atualizar(ref.current); }} reserva={grade}
        >
          <p className="fl-dica">Puxe a folha ou arraste o marcador vermelho</p>
        </Objeto3D>
      </section>
    </div>
  );
}
