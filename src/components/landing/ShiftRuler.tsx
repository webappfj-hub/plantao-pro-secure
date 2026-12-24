import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { TeamKey } from '@/lib/teamColors';
import { durationLabel } from './schedule';

const DAY_MIN = 1440;
const hhmm = (t: number) => { t %= DAY_MIN; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };

/**
 * Régua das horas do plantão (24h, das 07:00 às 07:00, se nada for dito). O cursor anda sozinho com a
 * hora do Acre; ao arrastar (ou usar as setas), diz quanto falta dali até a rendição.
 */
export function ShiftRuler({ msToChange, team, start = 7 * 60, length = DAY_MIN }: { msToChange: number; team: TeamKey; /** Minuto do dia em que o plantão começa. */ start?: number; /** Duração em minutos. */ length?: number }) {
  const live = Math.min(length, Math.max(0, length - Math.ceil(msToChange / 60_000)));
  const hours = Math.floor(length / 60);
  const every = hours > 12 ? 3 : 2;
  // Trechos de noite (18h às 6h) que caem dentro do plantão.
  const nights = [18 * 60 - DAY_MIN, 18 * 60, 18 * 60 + DAY_MIN]
    .map((n) => [Math.max(0, n - start), Math.min(length, n + 12 * 60 - start)] as const)
    .filter(([a, b]) => b > a);
  const [at, setAt] = useState<number | null>(null);
  const back = useRef(0);
  useEffect(() => () => window.clearTimeout(back.current), []);
  const move = (v: number) => {
    setAt(v);
    window.clearTimeout(back.current);
    back.current = window.setTimeout(() => setAt(null), 5000);
  };
  const pos = at ?? live;
  const left = length - pos;
  const text = left === 0 ? 'Rendição' : `Faltam ${durationLabel(left)}`;
  return (
    <div className="sr" data-team={team} data-scrub={at !== null} data-side={pos / length > 0.6 ? 'l' : 'r'} style={{ '--p': pos / length, '--live': live / length } as CSSProperties}>
      <div className="sr-track" aria-hidden>
        {nights.map(([a, b]) => <i key={a} className="sr-night" style={{ left: `${(a / length) * 100}%`, right: `${100 - (b / length) * 100}%` }} />)}<i className="sr-done" />
        {Array.from({ length: hours + 1 }, (_, h) => <u key={h} data-main={h % every === 0 || undefined} style={{ left: `${(h * 60 / length) * 100}%` }}>{h % every === 0 && <span>{String((Math.floor(start / 60) + h) % 24).padStart(2, '0')}h</span>}</u>)}
      </div>
      <output className="sr-flag" aria-hidden><b>{hhmm(start + pos)}</b>{text}</output>
      <input
        type="range" min={0} max={length} step={15} value={pos}
        aria-label="Horas do plantão. Arraste para ver quanto falta até a rendição."
        aria-valuetext={`${hhmm(start + pos)}. ${text}`}
        onChange={(e) => move(Number(e.target.value))}
      />
    </div>
  );
}
