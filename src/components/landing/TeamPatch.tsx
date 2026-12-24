import { TEAM_COLORS, type TeamKey } from '@/lib/teamColors';
import { TEAM_NAME } from './schedule';

/** Braçadeira bordada da equipe: tecido na cor da turma, costura à volta e a letra. Decorativa: o nome sempre vem escrito ao lado. */
export function TeamPatch({ team, size = 40 }: { team: TeamKey; size?: number }) {
  const { hex, onAccent } = TEAM_COLORS[team];
  return (
    <svg className="tp" viewBox="0 0 40 46" width={size} height={size * 1.15} aria-hidden>
      <path d="M3 3h34v27.5L20 43 3 30.5z" fill={hex} stroke={onAccent} strokeOpacity=".55" strokeWidth="1.5" strokeLinejoin="round" />
      <path className="tp-weave" d="M3 9h34M3 14h34M3 19h34M3 24h34M3 29h34M8 34h24" stroke={onAccent} strokeOpacity=".09" strokeWidth="1.6" />
      <path className="tp-stitch" d="M6.4 6.4h27.2v22.4L20 38.8 6.4 28.8z" fill="none" stroke={onAccent} strokeOpacity=".7" strokeWidth="1.1" strokeDasharray="2.6 1.9" />
      <text x="20" y="26.4" textAnchor="middle" fontSize="19" fontWeight="800" fill={onAccent}>{TEAM_NAME[team][0]}</text>
    </svg>
  );
}
