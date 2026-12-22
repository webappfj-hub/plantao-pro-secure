import type { ReactNode } from 'react';

const pt = (r: number, f: number) => `${(100 + r * Math.sin(f * 2 * Math.PI)).toFixed(2)} ${(100 - r * Math.cos(f * 2 * Math.PI)).toFixed(2)}`;
const arc = (r: number, a: number, b: number) => `M${pt(r, a)}A${r} ${r} 0 ${b - a > 0.5 ? 1 : 0} 1 ${pt(r, b)}`;

/** Anel do período: uma fatia por agente. `progress` (0 a n) preenche as fatias já cumpridas. */
export function RoundRing({ count, progress = 0, active = -1, onHover, children, label }: {
  count: number; progress?: number; active?: number; onHover?: (i: number) => void; children?: ReactNode; label: string;
}) {
  const n = Math.max(1, count);
  const gap = n > 1 ? Math.min(0.006, 0.12 / n) : 0.0005;
  return (
    <div className="gr-ring" role="img" aria-label={label}>
      <svg viewBox="0 0 200 200" aria-hidden>
        {Array.from({ length: 60 }, (_, i) => (
          <path key={i} d={`M${pt(97, i / 60)}L${pt(i % 5 ? 95 : 92, i / 60)}`} className="gr-tick" />
        ))}
        {Array.from({ length: n }, (_, i) => {
          const a = i / n + gap, b = (i + 1) / n - gap;
          const f = Math.min(1, Math.max(0, progress - i));
          return (
            <g key={i} onMouseEnter={onHover ? () => onHover(i) : undefined} onMouseLeave={onHover ? () => onHover(-1) : undefined}>
              <path d={arc(80, a, b)} className="gr-seg" data-active={i === active} />
              {f > 0 && <path d={arc(80, a, a + (b - a) * Math.max(f, 0.004))} className="gr-seg-on" data-active={i === active} />}
            </g>
          );
        })}
      </svg>
      <div className="gr-ring-in">{children}</div>
    </div>
  );
}
