import { DUTY_ORDER, getDutyTeam } from '@/lib/dutyTeam';
import type { TeamKey } from '@/lib/teamColors';

export const TZ = 'America/Rio_Branco';
export const TEAM_NAME: Record<TeamKey, string> = { ALFA: 'Alfa', BRAVO: 'Bravo', CHARLIE: 'Charlie', DELTA: 'Delta' };
const DAY = 86_400_000;

/** Início do plantão (07h no Acre = 12h UTC) no dia informado. */
export const shiftStart = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d, 12));

export const teamOn = (y: number, m: number, d: number) => getDutyTeam(shiftStart(y, m, d)).team;

/** Ano, mês (0-11) e dia no Acre. */
export function acreDay(now: Date) {
  const t = new Date(now.getTime() - 5 * 3_600_000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() };
}

/** Próximos plantões da equipe, sem contar o que já está em andamento. */
export function nextShifts(team: TeamKey, now: Date, count: number): Date[] {
  const { y, m, d } = acreDay(now);
  const out: Date[] = [];
  for (let i = 0; out.length < count; i++) {
    const s = shiftStart(y, m, d + i);
    if (s > now && getDutyTeam(s).team === team) out.push(s);
  }
  return out;
}

/** Equipes na ordem do rodízio, começando pela que está de plantão. */
export function rotationFrom(team: TeamKey): TeamKey[] {
  const i = DUTY_ORDER.indexOf(team);
  return [0, 1, 2, 3].map((k) => DUTY_ORDER[(i + k) % 4]);
}

export const daysUntil = (start: Date, now: Date) => {
  const a = acreDay(start), b = acreDay(now);
  return Math.round((Date.UTC(a.y, a.m, a.d) - Date.UTC(b.y, b.m, b.d)) / DAY);
};

/** Feriados nacionais de data fixa (mês 0-11). */
export const HOLIDAYS: [number, number, string][] = [
  [0, 1, 'Ano-Novo'], [3, 21, 'Tiradentes'], [4, 1, 'Dia do Trabalho'], [8, 7, 'Independência'], [9, 12, 'N. Sra. Aparecida'],
  [10, 2, 'Finados'], [10, 15, 'República'], [10, 20, 'Consciência Negra'], [11, 25, 'Natal'],
];
/** Próximos feriados a partir de hoje, contando o de hoje. */
export function nextHolidays(now: Date, count: number) {
  const t = acreDay(now);
  return [t.y, t.y + 1]
    .flatMap((y) => HOLIDAYS.map(([m, d, name]) => ({ y, m, d, name })))
    .filter((h) => Date.UTC(h.y, h.m, h.d) >= Date.UTC(t.y, t.m, t.d))
    .slice(0, count);
}

export function whenLabel(days: number) {
  if (days <= 0) return 'hoje';
  return days === 1 ? 'amanhã' : `em ${days} dias`;
}

/** Arquivo de agenda com os plantões do próximo ano (um a cada 4 dias, 24h). */
export function buildIcs(team: TeamKey, first: Date): string {
  const f = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PlantaoPro//Escala//PT-BR',
    'BEGIN:VEVENT', `UID:escala-${team.toLowerCase()}-${f(first)}@plantaopro`,
    `DTSTAMP:${f(first)}`, `DTSTART:${f(first)}`, 'DURATION:PT24H',
    'RRULE:FREQ=DAILY;INTERVAL=4;COUNT=91',
    `SUMMARY:Plantão equipe ${TEAM_NAME[team]}`, 'DESCRIPTION:Das 07:00 às 07:00\\, horário do Acre.',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

/** Divide um período de ronda em partes iguais (minutos desde 00:00). */
export function splitRounds(start: string, end: string, agents: number) {
  const min = (v: string) => { const [h, m] = v.split(':').map(Number); return h * 60 + m; };
  if (!/^\d\d:\d\d$/.test(start) || !/^\d\d:\d\d$/.test(end)) return null;
  const a = min(start);
  const total = ((min(end) - a + 1440) % 1440) || 1440;
  const at = (t: number) => { const x = Math.round(a + t) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  return {
    each: total / agents,
    slots: Array.from({ length: agents }, (_, i) => ({ from: at((total / agents) * i), to: at((total / agents) * (i + 1)) })),
  };
}

export function durationLabel(min: number) {
  const r = Math.round(min), h = Math.floor(r / 60), m = r % 60;
  if (!h) return `${m} min`;
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h} ${h === 1 ? 'hora' : 'horas'}`;
}
