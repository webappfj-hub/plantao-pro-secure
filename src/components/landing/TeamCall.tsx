import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useServerTime } from '@/hooks/useServerTime';
import { getDutyTeam } from '@/lib/dutyTeam';
import type { TeamKey } from '@/lib/teamColors';
import { TEAM_NAME, TZ, rotationFrom } from './schedule';
import alfa from '@/assets/midias/turma-alfa.webp';
import bravo from '@/assets/midias/turma-bravo.webp';
import charlie from '@/assets/midias/turma-charlie.webp';
import delta from '@/assets/midias/turma-delta.webp';

export const TEAM_PHOTO: Record<TeamKey, string> = { ALFA: alfa, BRAVO: bravo, CHARLIE: charlie, DELTA: delta };
const ROLL: TeamKey[] = ['ALFA', 'BRAVO', 'CHARLIE', 'DELTA'];
const DAY = 86_400_000;
const DAYS = 8;
const fmt = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, ...o }); return (ms: number) => f.format(ms).replace('.', ''); };
const week = fmt({ weekday: 'long' });
const weekShort = fmt({ weekday: 'short' });
const dayNum = fmt({ day: 'numeric' });
const dayMonth = fmt({ day: 'numeric', month: 'long' });
const dayMonthShort = fmt({ day: 'numeric', month: 'short' });
const feira = (ms: number) => week(ms).replace('-feira', '');
const p2 = (n: number) => String(n).padStart(2, '0');
// No celular a chamada animada fazia a tela tremer: lá a página abre parada.
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce), (max-width: 640px), (pointer: coarse)').matches ?? false;

/** Texto que entra letra a letra: cada letra sobe e se alarga até o corpo final. */
function Letters({ text }: { text: string }) {
  return (
    <span className="tc-word" key={text} aria-hidden>
      {[...text].map((c, i) => <i key={i} style={{ '--i': i } as CSSProperties}>{c}</i>)}
    </span>
  );
}

/** Contagem até a troca; só o algarismo que muda gira. */
function Countdown({ ms }: { ms: number }) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const text = `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}`;
  return <span className="tc-count" aria-hidden>{[...text].map((c, i) => <i key={`${i}${c}`} data-sep={c === ':' || undefined}>{c}</i>)}</span>;
}

/**
 * Chamada do plantão: ao abrir, o título chama Alfa, Bravo, Charlie e Delta, a
 * foto de cada uma acende e a equipe de serviço fica à frente. Depois, a
 * página responde ao toque e ao mouse, que ilumina as fotos como lanterna.
 */
export function TeamCall({ loggedIn, onPick }: { loggedIn: boolean; onPick: (t: TeamKey) => void }) {
  const now = useServerTime(1000);
  const duty = getDutyTeam(now);
  const order = rotationFrom(duty.team);
  const [call, setCall] = useState<TeamKey | null>(null);
  // Dia escolhido na régua: 0 é o plantão atual, 1 o próximo, e assim por diante.
  const [picked, setPicked] = useState(0);
  const [calling, setCalling] = useState(() => !reducedMotion());
  const box = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const stop = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setCalling(false);
    setCall(null);
  };
  useEffect(() => {
    if (reducedMotion()) return;
    const run = () => {
      // Espera a abertura do app sair da frente.
      if (document.querySelector('.sp')) { timers.current = [window.setTimeout(run, 150)]; return; }
      timers.current = [...ROLL.map((t, i) => window.setTimeout(() => setCall(t), i * 520)), window.setTimeout(stop, ROLL.length * 520)];
    };
    run();
    return () => timers.current.forEach(window.clearTimeout);
  }, []);

  // Todo plantão começa às 07:00; meio-dia evita erro na virada do dia.
  const change = now.getTime() + duty.msToChange;
  const dayAt = (d: number) => change + (d - 1) * DAY + 5 * 3_600_000;
  const shown = call ?? order[picked % 4];
  const line = calling ? 'Chamada do plantão'
    : picked === 0 ? `está de plantão até ${feira(dayAt(1))}, 07:00`
      : `assume ${feira(dayAt(picked))}, ${dayMonth(dayAt(picked))}`;
  // O destaque é do plantão do dia: outra equipe é só uma prévia, que volta sozinha.
  const back = useRef(0);
  const pick = (d: number) => {
    if (calling) stop();
    window.clearTimeout(back.current);
    setPicked(d);
    if (d !== 0) back.current = window.setTimeout(() => setPicked(0), 9000);
  };
  const home = () => { window.clearTimeout(back.current); back.current = window.setTimeout(() => setPicked(0), 450); };
  useEffect(() => () => window.clearTimeout(back.current), []);
  const done = 1 - duty.msToChange / DAY;

  const light = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || !box.current) return;
    const r = box.current.getBoundingClientRect();
    box.current.style.setProperty('--lx', `${e.clientX - r.left}px`);
    box.current.style.setProperty('--ly', `${e.clientY - r.top}px`);
    box.current.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    box.current.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };

  return (
    <div className="tc" data-calling={calling} data-team={shown}>
      <div className="tc-top">
        <h1 aria-label={`Equipe ${TEAM_NAME[order[picked % 4]]} ${picked === 0 ? 'está de plantão' : `assume ${week(dayAt(picked))}, ${dayMonth(dayAt(picked))}`}`}>
          <Letters text={TEAM_NAME[shown]} />
          <span className="tc-line" key={line} aria-hidden>{line}</span>
        </h1>
        <p className="tc-change"><Countdown ms={duty.msToChange} /><span>para a rendição</span></p>
      </div>
      <div className="tc-days" role="group" aria-label="Próximos plantões. Toque em um dia para ver a equipe." onPointerLeave={(e) => e.pointerType === 'mouse' && home()}>
        {Array.from({ length: DAYS }, (_, d) => {
          const t = order[d % 4];
          return (
            <button key={d} type="button" data-team={t} data-on={!calling && d === picked} data-same={!calling && t === shown} aria-pressed={d === picked} aria-label={`${week(dayAt(d))}, ${dayMonth(dayAt(d))}, equipe ${TEAM_NAME[t]}`} onPointerEnter={(e) => e.pointerType === 'mouse' && pick(d)} onClick={() => pick(d)}>
              <span>{d === 0 ? 'Agora' : weekShort(dayAt(d))}</span><b>{dayNum(dayAt(d))}</b><em>{TEAM_NAME[t]}</em>
              <i style={d === 0 ? { width: `${100 - (duty.msToChange / DAY) * 100}%` } : undefined} />
            </button>
          );
        })}
      </div>
      <div className="ph-teams" ref={box} onPointerMove={light} onPointerLeave={(e) => { if (e.pointerType !== 'mouse') return; box.current?.style.setProperty('--px', '0'); box.current?.style.setProperty('--py', '0'); home(); }}>
        {order.map((t, i) => (
          <button
            key={t}
            type="button"
            className="ph-team"
            data-team={t}
            data-called={call === t}
            data-open={i === picked % 4}
            data-duty={i === 0}
            aria-label={`Equipe ${TEAM_NAME[t]}. ${loggedIn ? 'Abrir painel' : 'Entrar'}`}
            onPointerEnter={(e) => e.pointerType === 'mouse' && order[picked % 4] !== t && pick(i)}
            onFocus={() => order[picked % 4] !== t && pick(i)}
            onClick={() => onPick(t)}
          >
            <img src={TEAM_PHOTO[t]} alt="" />
            {i === 0 && (
              <span className="tc-duty" aria-hidden>
                <i className="tc-sweep" />
                <i className="tc-aim" />
                <span className="tc-badge"><i />Plantão do dia</span>
                <svg viewBox="0 0 100 100" className="tc-ring"><circle cx="50" cy="50" r="43" /><circle cx="50" cy="50" r="43" pathLength={100} strokeDasharray={`${done * 100} 100`} /><text x="50" y="49">{Math.floor(done * 100)}%</text><text x="50" y="66" className="s">cumprido</text></svg>
              </span>
            )}
            <span><b>{TEAM_NAME[t]}</b><small><u>{feira(dayAt(i))}, {dayMonthShort(dayAt(i))}</u>{i === 0 ? 'De serviço até as 07:00' : i === 1 ? 'Próximo plantão, 07:00' : `Daqui a ${i} dias`}</small><em>{loggedIn ? 'Abrir painel' : 'Entrar'}</em></span>
          </button>
        ))}
        <div className="tc-light" aria-hidden />
      </div>
    </div>
  );
}
