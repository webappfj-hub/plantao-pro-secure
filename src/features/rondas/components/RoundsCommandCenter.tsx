import { useUnit } from '@/lib/unitTheme';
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

/** Barra do gestor: equipe, unidade, relógio oficial do Acre e ferramentas. */
export function RoundsCommandCenter({ team, unitName, unitControl, active, children }: Props) {
  const navigate = useNavigate();
  const duty = getDutyTeam(useServerTime(30_000));
  const shown = (team && team in TEAM_COLORS ? team : duty.team) as TeamKey;
  const unitDefault = useUnit().slug !== 'feijo';
  const { hours, minutes, seconds } = useServerClockParts();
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

  return (
    <header className="gr-bar" style={{ ['--t' as string]: TEAM_COLORS[shown].hex }}>
      <div className="gr-bar-row">
        <button type="button" className="gr-back" aria-label="Voltar ao início" onClick={() => navigate('/?home=1')}><ArrowLeft size={21} aria-hidden /></button>
        <div className="gr-bar-title">
          <h1>Gestor de rondas</h1>
          <p><i aria-hidden />{TEAM_NAME[shown]}{shown === duty.team ? ' de plantão' : unitDefault ? ', equipe padrão da unidade' : ', plantão anterior'}<span>, troca em {Math.floor(mins / 60)}h{p2(mins % 60)}</span></p>
        </div>
        <div className="gr-bar-unit">{unitControl ?? unitName ?? 'Unidade não informada'}</div>
        {!online && <span className="gr-off"><WifiOff size={16} aria-hidden />Sem internet</span>}
        <div className="gr-clock" role="timer" aria-live="off" data-over={over} aria-label={digits ? `Tempo da ronda ${digits}` : `Hora oficial do Acre ${p2(hours)}:${p2(minutes)}`}>
          {digits ?? <>{p2(hours)}:{p2(minutes)}<small>{p2(seconds)}</small></>}
        </div>
        <div className="gr-tools" role="group" aria-label="Ferramentas da ronda">
          <button type="button" className="fd-icon" aria-pressed={sound.on} onClick={sound.toggle} aria-label="Avisos sonoros" title={sound.on ? 'Avisos sonoros ligados' : 'Avisos sonoros desligados'}>
            {sound.on ? <Bell size={18} aria-hidden /> : <BellOff size={18} aria-hidden />}
          </button>
          {awake.supported && (
            <button type="button" className="fd-icon" aria-pressed={awake.on} onClick={awake.toggle} aria-label="Manter a tela ligada" title={awake.on ? 'A tela não vai apagar' : 'Não deixar a tela apagar'}><MonitorCheck size={18} aria-hidden /></button>
          )}
          <span className="gr-radio"><RadioPlayerWidget variant="header" /></span>
          <ColorModeToggle variant="header" />
          <FullscreenButton />
        </div>
      </div>
      {children && <div className="gr-bar-extra">{children}</div>}
    </header>
  );
}
