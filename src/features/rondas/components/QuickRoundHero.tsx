import { useSlidingTab } from '@/hooks/useSlidingTab';
import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Gamepad2, Square } from 'lucide-react';
import ronda from '@/assets/midias/ronda-noturna.webp';
import { fmtClockTime, fmtDuration } from '../quickSession';
import { minuteOfDay, roundBeep } from '../roundTools';
import { RoundLogbook } from './RoundLogbook';
import { RoundRing } from './RoundRing';
import { LinhaRonda } from '@/features/objetos3d/LinhaRonda';
import { MaqueteRonda } from '@/features/objetos3d/MaqueteRonda';
import { UnidadeMini } from '@/features/objetos3d/UnidadeMini';

const Jogos = lazy(() => import('@/features/jogos/Jogos').then((m) => ({ default: m.Jogos })));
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

/** Ronda ao vivo em uma tela: quem está na ronda, quanto falta, a escala e o livro de ocorrências. */
export function QuickRoundHero({ team, unitName, names, phase, now, triggerMs, perAgentMs, totalMs, onStop, actions }: Props) {
  const [tab, setTab] = useState<'escala' | 'livro'>('escala');
  const [hover, setHover] = useState(-1);
  const [game, setGame] = useState(false);
  const n = names.length;
  const running = phase === 'running';
  const hm = (ms: number) => fmtClockTime(ms, false);
  const elapsed = running ? Math.min(totalMs, Math.max(0, now - triggerMs)) : 0;
  const cur = running ? Math.min(Math.floor(elapsed / perAgentMs), n - 1) : -1;
  const left = running ? (cur + 1) * perAgentMs - elapsed : triggerMs - now;
  const last = cur === n - 1;
  const state = left <= 60_000 ? 'crit' : left <= 120_000 ? 'warn' : 'ok';
  const slot = (i: number) => `${hm(triggerMs + i * perAgentMs)} às ${hm(triggerMs + (i + 1) * perAgentMs)}`;

  // Avisos: um toque a 2 min da troca, três na troca. Não toca ao abrir a tela.
  const prev = useRef({ cur, state });
  const segTabs = useRef<HTMLDivElement>(null);
  useSlidingTab(segTabs);
  useEffect(() => {
    if (prev.current.cur !== cur) roundBeep(3);
    else if (prev.current.state === 'ok' && state !== 'ok' && running) roundBeep(1);
    prev.current = { cur, state };
  }, [cur, state, running]);
  // A ronda vem primeiro: o jogo fecha a 2 minutos da troca.
  useEffect(() => { if (state !== 'ok') setGame(false); }, [state]);

  return (
    <div className="gr-live">
      <section className="gr-panel gr-live-main" data-state={state} data-photo aria-label={running ? 'Ronda em andamento' : 'Ronda programada'}>
        <img src={ronda} alt="" className="gr-photo" />
        <div className="lv-topo">
          <div className="gr-live-now">
            <p className="gr-live-k">{running ? 'Na ronda agora' : 'Ronda programada'}</p>
            <p className="gr-live-name" key={cur}>{running ? names[cur] : `Começa às ${hm(triggerMs)}`}</p>
            <p className="gr-live-msg" role="status">
              {!running ? `${names[0]} é o primeiro. A contagem começa sozinha.`
                : last ? `Último agente. A ronda termina às ${hm(triggerMs + totalMs)}.`
                  : state === 'ok' ? `${names[cur + 1]} assume às ${hm(triggerMs + (cur + 1) * perAgentMs)}.`
                    : `Acione ${names[cur + 1]}. A rendição é agora, às ${hm(triggerMs + (cur + 1) * perAgentMs)}.`}
            </p>
          </div>
          <p className="lv-conta"><b className="gr-big">{fmtClock(left)}</b><span>{running ? (last ? 'para encerrar' : 'para a rendição') : 'para assumir'}</span></p>
        </div>
        <LinhaRonda nomes={names} inicio={minuteOfDay(triggerMs)} duracao={totalMs / 60_000} feito={elapsed / totalMs} andando={running} falta={running ? `Fim em ${fmtClock(totalMs - elapsed)}` : `${fmtDuration(perAgentMs)} para cada`} ativo={hover} aoPassar={setHover} />
        <div className="lv-pe">
          <div className="gr-live-act">
            {actions}
            <button type="button" className="gr-stop" onClick={onStop}><Square size={14} fill="currentColor" aria-hidden />{running ? 'Parar ronda' : 'Cancelar programação'}</button>
            <button type="button" className="gr-play" disabled={state !== 'ok'} onClick={() => setGame(true)}><Gamepad2 size={18} aria-hidden />Jogar</button>
          </div>
          <UnidadeMini unidade={unitName} descricao="Acompanhe quem está na ronda ao redor da unidade.">
            <MaqueteRonda
              vivo={running} rotulo={running ? `${names[cur]} em ronda, faltam ${fmtClock(left)}` : `Começa em ${fmtClock(left)}`}
              inicio={Math.round(minuteOfDay(triggerMs))} duracao={totalMs / 60_000} nomes={names} ativo={hover} agora={Math.floor(minuteOfDay(now) * 60) / 60} unidade={unitName} aoPassar={setHover}
              reserva={(
            <RoundRing radar start={minuteOfDay(triggerMs)} duration={totalMs / 60_000} now={minuteOfDay(now)} count={n} progress={running ? elapsed / perAgentMs : 0} active={hover >= 0 ? hover : cur} onHover={setHover} label={running ? `${names[cur]} em ronda, faltam ${fmtClock(left)}` : `Começa em ${fmtClock(left)}`}>
              <b className="gr-big">{fmtClock(left)}</b>
              <span>{running ? (last ? 'para encerrar' : 'para a rendição') : 'para assumir'}</span>
            </RoundRing>
              )}
            />
          </UnidadeMini>
        </div>
      </section>

      <div ref={segTabs} className="gr-seg-tabs" role="tablist" aria-label="Detalhes da ronda">
        <button type="button" role="tab" aria-selected={tab === 'escala'} onClick={() => setTab('escala')}>Escala</button>
        <button type="button" role="tab" aria-selected={tab === 'livro'} onClick={() => setTab('livro')}>Livro de ocorrências</button>
      </div>

      <section className="gr-panel gr-pane" data-on={tab === 'escala'} aria-label="Escala da ronda">
        <header className="gr-card-h"><h2>Escala</h2><span>{fmtDuration(perAgentMs)} para cada</span></header>
        <ol className="gr-table gr-scroll">
          {names.map((name, i) => (
            <li key={`${name}-${i}`} data-s={i < cur ? 'done' : i === cur ? 'now' : 'next'} data-hot={i === hover} aria-current={i === cur ? 'step' : undefined} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(-1)}>
              <span className="gr-pos">{i < cur ? <Check size={16} aria-label="Concluído" /> : i + 1}</span>
              <b>{name}</b><span className="gr-num">{slot(i)}</span>
              {i === cur && <i style={{ width: `${((elapsed - i * perAgentMs) / perAgentMs) * 100}%` }} aria-hidden />}
            </li>
          ))}
        </ol>
        <div className="gr-nextup">
          <img src={ronda} alt="" />
          <p><span>{running && last ? 'Fim da ronda' : running ? 'Próximo a assumir' : 'Primeiro da escala'}</span><b>{running && last ? hm(triggerMs + totalMs) : names[running ? cur + 1 : 0]}</b><span>{running && last ? 'Baixe o relatório ao encerrar' : `às ${hm(triggerMs + (running ? cur + 1 : 0) * perAgentMs)}`}</span></p>
        </div>
      </section>
      <div className="gr-pane" data-on={tab === 'livro'}>
        <RoundLogbook slotStart={running ? triggerMs + cur * perAgentMs : 0} team={team} unit={unitName} names={names} triggerMs={triggerMs} perAgentMs={perAgentMs} agent={running ? names[cur] : names[0]} />
      </div>
      {game && <Suspense fallback={null}><Jogos overlay onClose={() => setGame(false)} status={`${running ? 'Rendição' : 'Ronda'} em ${fmtClock(left)}`} /></Suspense>}
    </div>
  );
}
