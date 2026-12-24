import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { TeamKey } from '@/lib/teamColors';
import { durationLabel } from './schedule';

const DAY_MIN = 1440;
const START = 7 * 60;
const hhmm = (min: number) => { const t = (START + min) % DAY_MIN; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };

/**
 * Régua das 24 horas do plantão, das 07:00 às 07:00. O cursor anda sozinho com a
 * hora do Acre; ao arrastar (ou usar as setas), diz quanto falta dali até a rendição.
 */
export function ShiftRuler({ msToChange, team }: { msToChange: number; team: TeamKey }) {
  const live = Math.min(DAY_MIN, Math.max(0, DAY_MIN - Math.ceil(msToChange / 60_000)));
  const [at, setAt] = useState<number | null>(null);
  const back = useRef(0);
  useEffect(() => () => window.clearTimeout(back.current), []);
  const move = (v: number) => {
    setAt(v);
    window.clearTimeout(back.current);
    back.current = window.setTimeout(() => setAt(null), 5000);
  };
  const pos = at ?? live;
  const left = DAY_MIN - pos;
  const text = left === 0 ? 'Rendição' : `Faltam ${durationLabel(left)}`;
  return (
    <div className="sr" data-team={team} data-scrub={at !== null} data-side={pos / DAY_MIN > 0.6 ? 'l' : 'r'} style={{ '--p': pos / DAY_MIN, '--live': live / DAY_MIN } as CSSProperties}>
      <div className="sr-track" aria-hidden>
        <i className="sr-night" /><i className="sr-done" />
        {Array.from({ length: 25 }, (_, h) => <u key={h} data-main={h % 3 === 0 || undefined} style={{ left: `${(h / 24) * 100}%` }}>{h % 3 === 0 && <span>{String((7 + h) % 24).padStart(2, '0')}h</span>}</u>)}
      </div>
      <output className="sr-flag" aria-hidden><b>{hhmm(pos)}</b>{text}</output>
      <input
        type="range" min={0} max={DAY_MIN} step={15} value={pos}
        aria-label="Horas do plantão. Arraste para ver quanto falta até a rendição."
        aria-valuetext={`${hhmm(pos)}. ${text}`}
        onChange={(e) => move(Number(e.target.value))}
      />
    </div>
  );
}
