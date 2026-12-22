import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

const DAY = 1440;
const STEP = 15;
const xy = (r: number, f: number): [number, number] => [100 + r * Math.sin(f * 2 * Math.PI), 100 - r * Math.cos(f * 2 * Math.PI)];
const pt = (r: number, f: number) => xy(r, f).map((v) => v.toFixed(2)).join(' ');
const arc = (r: number, a: number, b: number) => `M${pt(r, a)}A${r} ${r} 0 ${b - a > 0.5 ? 1 : 0} 1 ${pt(r, b)}`;
const wrap = (m: number) => ((m % DAY) + DAY) % DAY;
const hm = (m: number) => `${String(Math.floor(wrap(m) / 60)).padStart(2, '0')}:${String(Math.floor(wrap(m)) % 60).padStart(2, '0')}`;

interface Props {
  /** Minutos do dia em que a ronda começa e quanto ela dura. */
  start: number;
  duration: number;
  count: number;
  /** Fatias cumpridas, de 0 a `count`. */
  progress?: number;
  active?: number;
  /** Hora atual, em minutos do dia. */
  now?: number;
  onHover?: (i: number) => void;
  /** Quando presente, o início e o fim podem ser arrastados (ou movidos pelas setas). */
  onChange?: (start: number, end: number) => void;
  /** Varredura de radar girando no miolo. */
  radar?: boolean;
  children?: ReactNode;
  label: string;
}

/** Relógio de 24 horas com a ronda na posição real do dia, uma fatia por agente. */
export function RoundRing({ start, duration, count, progress = 0, active = -1, now, onHover, onChange, radar, children, label }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const n = Math.max(1, count);
  const len = duration / DAY / n;
  const gap = n > 1 || duration < DAY ? Math.min(0.0022, len * 0.12) : 0.0004;
  const at = (i: number) => start / DAY + i * len;
  const end = wrap(start + duration);

  const drag = (which: 'start' | 'end') => (e: PointerEvent<SVGGElement>) => {
    if (!onChange || (e.type === 'pointermove' && !e.currentTarget.hasPointerCapture(e.pointerId)) || !svg.current) return;
    if (e.type === 'pointerdown') { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); }
    const r = svg.current.getBoundingClientRect();
    const a = Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) / (2 * Math.PI);
    const m = wrap(Math.round((a * DAY) / STEP) * STEP);
    if (which === 'start' ? m !== start && m !== end : m !== end && m !== start) onChange(which === 'start' ? m : start, which === 'start' ? end : m);
  };
  const keys = (which: 'start' | 'end') => (e: KeyboardEvent) => {
    const d = { ArrowRight: STEP, ArrowUp: STEP, ArrowLeft: -STEP, ArrowDown: -STEP }[e.key];
    if (!d || !onChange) return;
    e.preventDefault();
    onChange(which === 'start' ? wrap(start + d) : start, which === 'start' ? end : wrap(end + d));
  };

  return (
    <div className="gr-ring" role="group" aria-label={label}>
      {radar && <div className="gr-radar" aria-hidden />}
      <svg viewBox="-4 -4 208 208" ref={svg}>
        <g aria-hidden>
          <circle cx="100" cy="100" r="82" className="gr-rail" />
          {Array.from({ length: 48 }, (_, i) => <path key={i} d={`M${pt(70, i / 48)}L${pt(i % 2 ? 68.5 : 66.5, i / 48)}`} className="gr-tick" />)}
          {Array.from({ length: 8 }, (_, i) => { const [x, y] = xy(58.5, i / 8); return <text key={i} x={x} y={y} className="gr-hour">{i * 3}</text>; })}
          {Array.from({ length: n }, (_, i) => {
            const a = at(i) + gap, b = at(i + 1) - gap, f = Math.min(1, Math.max(0, progress - i));
            return (
              <g key={i} onMouseEnter={onHover ? () => onHover(i) : undefined} onMouseLeave={onHover ? () => onHover(-1) : undefined}>
                <path d={arc(82, a, b)} className="gr-seg" data-active={i === active} data-odd={i % 2 === 1} data-empty={count === 0} />
                {f > 0 && <path d={arc(82, a, a + (b - a) * Math.max(f, 0.004))} className="gr-seg-on" data-active={i === active} />}
              </g>
            );
          })}
          {now !== undefined && <path d={`M${pt(92, now / DAY)}L${pt(72, now / DAY)}`} className="gr-now" />}
        </g>
        {onChange && (['start', 'end'] as const).map((w) => {
          const m = w === 'start' ? start : end;
          const [x, y] = xy(82, m / DAY);
          return (
            <g key={w} className="gr-knob" data-w={w} role="slider" tabIndex={0} aria-label={w === 'start' ? 'Início da ronda' : 'Fim da ronda'} aria-valuemin={0} aria-valuemax={DAY - 1} aria-valuenow={m} aria-valuetext={hm(m)} onPointerDown={drag(w)} onPointerMove={drag(w)} onKeyDown={keys(w)}>
              <circle cx={x} cy={y} r="17" className="gr-knob-hit" />
              <circle cx={x} cy={y} r="9.5" className="gr-knob-dot" />
              <path d={w === 'start' ? `M${x - 2.4} ${y - 3.6}L${x + 3.6} ${y}L${x - 2.4} ${y + 3.6}Z` : `M${x - 2.8} ${y - 2.8}h5.6v5.6h-5.6Z`} className="gr-knob-i" />
            </g>
          );
        })}
      </svg>
      <div className="gr-ring-in">{children}</div>
    </div>
  );
}
