import type { TeamKey } from '@/lib/teamColors';
import { TEAM_NAME, rotationFrom } from './schedule';

const pt = (r: number, a: number) => `${(60 + r * Math.sin(a)).toFixed(2)} ${(60 - r * Math.cos(a)).toFixed(2)}`;
const arc = (r: number, a0: number, a1: number) =>
  `M${pt(r, a0)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${pt(r, a1)}`;

/** Mostrador do plantão: a volta completa são 24h, começando às 07:00. */
export function DutyDial({ team, msToChange }: { team: TeamKey; msToChange: number }) {
  const done = Math.min(0.999, Math.max(0.001, 1 - msToChange / 86_400_000));
  const [, ...waiting] = rotationFrom(team);
  return (
    <div className="ph-dial" data-team={team}>
      <div style={{ display: 'grid', gridTemplateColumns: '112px 1fr', gap: 18, alignItems: 'center' }}>
        <svg viewBox="0 0 120 120" role="img" aria-label={`${Math.round(done * 100)}% do plantão cumprido`}>
          <circle cx="60" cy="60" r="48" fill="none" stroke="hsl(var(--border))" strokeWidth="12" />
          <path d={arc(48, 0, done * 2 * Math.PI)} fill="none" stroke="var(--t)" strokeWidth="12" />
          <path d="M60 2v20" stroke="hsl(var(--foreground))" strokeWidth="3" />
          <text x="60" y="58" textAnchor="middle" fill="currentColor" fontSize="25" fontWeight="680" className="ph-num">
            {Math.round(done * 100)}%
          </text>
          <text x="60" y="76" textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="13">cumprido</text>
        </svg>
        <div>
          <strong style={{ fontWeight: 640 }}>Próximas trocas</strong>
          <ul style={{ listStyle: 'none', margin: '6px 0 0', padding: 0 }}>
            {waiting.map((t) => (
              <li key={t} data-team={t} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0' }}>
                <i aria-hidden style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--t)' }} />
                {TEAM_NAME[t]}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
