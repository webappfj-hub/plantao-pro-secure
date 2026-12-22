import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, BellOff, MonitorCheck, WifiOff } from 'lucide-react';
import { FullscreenButton } from '@/components/FullscreenButton';
import { ColorModeToggle } from '@/components/ColorModeToggle';
import { RadioPlayerWidget } from '@/components/RadioPlayerWidget';
import { TEAM_NAME } from '@/components/landing/schedule';
import { useServerClockParts, useServerTime } from '@/hooks/useServerTime';
import { getDutyTeam } from '@/lib/dutyTeam';
import { TEAM_COLORS, type TeamKey } from '@/lib/teamColors';
import { formatClock, type RoundTimerState } from '../useRoundTimer';
import { useKeepAwake, useRoundSound } from '../roundTools';
import corredor from '@/assets/midias/ronda-noturna.webp';

interface Props {
  team?: string | null;
  unitName?: string | null;
  /** Seletor de unidade do visitante; sem ele, mostra o nome da unidade. */
  unitControl?: ReactNode;
  /** Ronda em andamento: o relógio vira o tempo restante dela. */
  active?: { timer: RoundTimerState; sector?: string | null; agent?: string | null } | null;
  children?: ReactNode;
}

const p2 = (n: number) => String(n).padStart(2, '0');

/** Faixa de comando do gestor: equipe, relógio oficial, unidade e ferramentas. */
export function RoundsCommandCenter({ team, unitName, unitControl, active, children }: Props) {
  const navigate = useNavigate();
  const duty = getDutyTeam(useServerTime(30_000));
  const shown = (team && team in TEAM_COLORS ? team : duty.team) as TeamKey;
  const { hours, minutes, seconds, date } = useServerClockParts();
  const sound = useRoundSound();
  const awake = useKeepAwake();
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  const mins = Math.max(0, Math.ceil(duty.msToChange / 60_000));
  const t = active?.timer;
  const over = !!t && (t.isOverdue || t.isLate);
  const digits = t && (over ? `+${formatClock(Math.max(0, t.secondsElapsed - t.totalSeconds))}` : formatClock(t.secondsRemaining));
  const label = t ? (t.isPaused ? 'Ronda pausada' : over ? 'Tempo excedido' : 'Tempo restante da ronda') : date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Rio_Branco' });

  return (
    <section className="gr-cmd" aria-label={`Gestor de rondas, equipe ${TEAM_NAME[shown]}`} style={{ ['--t' as string]: TEAM_COLORS[shown].hex }}>
      <img src={corredor} alt="" className="gr-cmd-bg" />
      <div className="gr-cmd-bar">
        <button type="button" className="gr-back" onClick={() => navigate('/?home=1')}><ArrowLeft size={18} aria-hidden />Início</button>
        <div className="gr-tools" role="group" aria-label="Ferramentas da ronda">
          <button type="button" className="fd-icon" aria-pressed={sound.on} onClick={sound.toggle} title={sound.on ? 'Avisos sonoros ligados' : 'Avisos sonoros desligados'}>
            {sound.on ? <Bell size={18} aria-hidden /> : <BellOff size={18} aria-hidden />}<span>Som</span>
          </button>
          {awake.supported && (
            <button type="button" className="fd-icon" aria-pressed={awake.on} onClick={awake.toggle} title="Não deixar a tela apagar">
              <MonitorCheck size={18} aria-hidden /><span>Tela ligada</span>
            </button>
          )}
          <RadioPlayerWidget variant="header" />
          <ColorModeToggle variant="header" />
          <FullscreenButton />
        </div>
      </div>
      <div className="gr-cmd-main">
        <div>
          <h1>Gestor de rondas</h1>
          <p className="gr-cmd-team"><i aria-hidden />Equipe {TEAM_NAME[shown]}{shown === duty.team ? ' de plantão' : ', plantão anterior'}</p>
        </div>
        <div className="gr-cmd-clock" role="timer" aria-live="off" aria-label={t ? `${label}: ${digits}` : `Hora oficial do Acre ${p2(hours)}:${p2(minutes)}:${p2(seconds)}`} data-over={over}>
          {digits ? <b>{digits}</b> : <b>{p2(hours)}:{p2(minutes)}<small>{p2(seconds)}</small></b>}
          <span>{label}</span>
        </div>
      </div>
      <dl className="gr-facts">
        <div><dt>Unidade</dt><dd>{unitControl ?? unitName ?? 'Não informada'}</dd></div>
        <div><dt>Troca de plantão</dt><dd>07:00, em {Math.floor(mins / 60)}h{p2(mins % 60)}</dd></div>
        <div><dt>Próxima equipe</dt><dd>{TEAM_NAME[duty.next]}</dd></div>
        <div><dt>Conexão</dt><dd data-off={!online}>{online ? 'Conectado' : <><WifiOff size={16} aria-hidden /> Sem internet</>}</dd></div>
      </dl>
      {children && <div className="gr-cmd-extra">{children}</div>}
    </section>
  );
}
