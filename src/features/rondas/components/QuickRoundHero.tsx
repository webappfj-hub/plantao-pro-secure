import { useEffect, useRef, type ReactNode } from 'react';
import { Check, Square } from 'lucide-react';
import { fmtClockTime, fmtDuration, needsSeconds } from '../quickSession';
import { roundBeep } from '../roundTools';
import { RoundLogbook } from './RoundLogbook';
import { RoundRing } from './RoundRing';

const p2 = (n: number) => String(n).padStart(2, '0');
function fmtClock(ms: number): string {
  const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60);
  return h > 0 ? `${h}:${p2(m)}:${p2(t % 60)}` : `${p2(m)}:${p2(t % 60)}`;
}

interface Props {
  team: string | null;
  unitName?: string | null;
  names: string[];
  phase: 'waiting' | 'running';
  now: number;
  triggerMs: number;
  perAgentMs: number;
  totalMs: number;
  onStop: () => void;
  actions?: ReactNode;
}

/** Console ao vivo do rodízio: quem está na ronda, quanto falta, quem assume e o livro de ronda. */
export function QuickRoundHero({ team, unitName, names, phase, now, triggerMs, perAgentMs, totalMs, onStop, actions }: Props) {
  const n = names.length;
  const running = phase === 'running';
  const hm = (ms: number) => fmtClockTime(ms, needsSeconds(perAgentMs));
  const elapsed = running ? Math.min(totalMs, Math.max(0, now - triggerMs)) : 0;
  const cur = running ? Math.min(Math.floor(elapsed / perAgentMs), n - 1) : -1;
  const left = running ? (cur + 1) * perAgentMs - elapsed : triggerMs - now;
  const last = cur === n - 1;
  const state = left <= 60_000 ? 'crit' : left <= 120_000 ? 'warn' : 'ok';
  const slot = (i: number) => `${hm(triggerMs + i * perAgentMs)} às ${hm(triggerMs + (i + 1) * perAgentMs)}`;

  // Avisos: um toque a 2 min da troca, três na troca. Não toca ao abrir a tela.
  const prev = useRef({ cur, state });
  useEffect(() => {
    if (prev.current.cur !== cur) roundBeep(3);
    else if (prev.current.state === 'ok' && state !== 'ok' && running) roundBeep(1);
    prev.current = { cur, state };
  }, [cur, state, running]);

  return (
    <div className="gr-live">
      <section className="gr-live-main" data-state={state} aria-label={running ? 'Ronda em andamento' : 'Ronda programada'}>
        <div className="gr-live-now">
          <p className="gr-live-k">{running ? 'Na ronda agora' : 'Ronda programada'}</p>
          <p className="gr-live-name" key={cur}>{running ? names[cur] : `Começa às ${hm(triggerMs)}`}</p>
          <p className="gr-live-slot">{running ? slot(cur) : `${n} ${n === 1 ? 'agente' : 'agentes'}, ${fmtDuration(perAgentMs)} para cada`}</p>
          <p className="gr-live-msg" role="status">
            {!running ? `${names[0]} é o primeiro. A contagem começa sozinha.`
              : last ? `Último agente. A ronda termina às ${hm(triggerMs + totalMs)}.`
                : state === 'ok' ? `${names[cur + 1]} assume às ${hm(triggerMs + (cur + 1) * perAgentMs)}.`
                  : `Chame ${names[cur + 1]}. A troca é agora, às ${hm(triggerMs + (cur + 1) * perAgentMs)}.`}
          </p>
          <div className="gr-live-act">
            {actions}
            <button type="button" className="gr-stop" onClick={onStop}><Square size={15} fill="currentColor" aria-hidden />Parar ronda</button>
          </div>
        </div>
        <RoundRing count={n} progress={running ? elapsed / perAgentMs : 0} active={cur} label={running ? `${names[cur]} em ronda, faltam ${fmtClock(left)}` : `Começa em ${fmtClock(left)}`}>
          <b className="gr-big">{fmtClock(left)}</b>
          <span>{running ? (last ? 'para encerrar' : 'para a troca') : 'para começar'}</span>
        </RoundRing>
      </section>

      <div className="gr-track" aria-hidden>
        {names.map((name, i) => (
          <div key={`${name}-${i}`} data-s={i < cur ? 'done' : i === cur ? 'now' : 'next'}>
            <i style={{ width: `${i < cur ? 100 : i === cur ? ((elapsed - i * perAgentMs) / perAgentMs) * 100 : 0}%` }} />
            <span>{name}</span><small>{hm(triggerMs + i * perAgentMs)}</small>
          </div>
        ))}
      </div>

      <div className="gr-cols">
        <section className="gr-card" aria-label="Escala da ronda">
          <header className="gr-card-h"><h3>Escala da ronda</h3><span>{fmtDuration(totalMs)} no total</span></header>
          <ol className="gr-table">
            {names.map((name, i) => (
              <li key={`${name}-${i}`} data-s={i < cur ? 'done' : i === cur ? 'now' : 'next'} aria-current={i === cur ? 'step' : undefined}>
                <span className="gr-pos">{i < cur ? <Check size={16} aria-label="Concluído" /> : i + 1}</span>
                <b>{name}</b><span className="gr-num">{slot(i)}</span>
              </li>
            ))}
          </ol>
        </section>
        <RoundLogbook team={team} unit={unitName} names={names} triggerMs={triggerMs} perAgentMs={perAgentMs} agent={running ? names[cur] : names[0]} />
      </div>
    </div>
  );
}
