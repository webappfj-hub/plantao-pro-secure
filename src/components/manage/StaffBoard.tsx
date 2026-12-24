import { useState, type CSSProperties } from 'react';
import { TeamPatch } from '@/components/landing/TeamPatch';
import { TEAM_NAME } from '@/components/landing/schedule';
import { useServerTime } from '@/hooks/useServerTime';
import { getDutyTeam } from '@/lib/dutyTeam';
import { TEAM_COLORS, TEAM_KEYS, type TeamKey } from '@/lib/teamColors';
import { formatUnitName } from '@/lib/unitNames';
import { unitFromName } from '@/lib/unitTheme';

interface Person { id: string; name: string; team: string | null; unit_id: string | null; is_active: boolean | null; matricula?: string | null }
interface Props {
  units: { id: string; name: string; municipality: string }[];
  agents: Person[];
  onOpenAgent?: (id: string) => void;
}

/** Quadro de efetivo: quantos agentes ativos cada unidade tem em cada equipe. Tocar em um número mostra quem são. */
export function StaffBoard({ units, agents, onOpenAgent }: Props) {
  const now = useServerTime(60_000);
  const [open, setOpen] = useState<{ unit: string; team: TeamKey } | null>(null);
  const active = agents.filter((a) => a.is_active);
  const people = (unit: string, team: TeamKey) => active.filter((a) => a.unit_id === unit && a.team?.toUpperCase() === team);
  const max = Math.max(1, ...units.flatMap((u) => TEAM_KEYS.map((t) => people(u.id, t).length)));
  const loose = active.filter((a) => !a.unit_id || !a.team).length;
  const shown = open ? people(open.unit, open.team) : [];
  const openUnit = open && units.find((u) => u.id === open.unit);

  return (
    <section className="sb" aria-label="Quadro de efetivo">
      <header><h2>Quadro de efetivo</h2><p>Toque em um número para ver os nomes.</p></header>
      <div className="sb-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Unidade</th>
              {TEAM_KEYS.map((t) => <th key={t} scope="col"><span><TeamPatch team={t} size={26} />{TEAM_NAME[t]}</span></th>)}
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {units.map((u) => {
              const theme = unitFromName(u.name);
              // A escala de Feijó e a das outras unidades não coincidem: a equipe do dia sai de cada linha.
              const duty = theme && getDutyTeam(now, theme.slug).team;
              return (
                <tr key={u.id}>
                  <th scope="row"><span>{theme && <img src={theme.photo} alt="" loading="lazy" />}<span><b>{formatUnitName(u.name)}</b><small>{u.municipality}</small></span></span></th>
                  {TEAM_KEYS.map((t) => {
                    const n = people(u.id, t).length;
                    const on = open?.unit === u.id && open.team === t;
                    return (
                      <td key={t} data-duty={t === duty || undefined}>
                        {n ? (
                          <button type="button" aria-expanded={on} aria-label={`${formatUnitName(u.name)}, equipe ${TEAM_NAME[t]}: ${n} ${n === 1 ? 'agente' : 'agentes'}${t === duty ? ', de plantão agora' : ''}`} onClick={() => setOpen(on ? null : { unit: u.id, team: t })} style={{ '--t': TEAM_COLORS[t].hex, '--n': n / max } as CSSProperties}>
                            <b>{n}</b>{t === duty && <small aria-hidden>de plantão</small>}<i aria-hidden />
                          </button>
                        ) : <span className="sb-none">Vago{t === duty && <small>de plantão</small>}</span>}
                      </td>
                    );
                  })}
                  <td className="sb-total">{active.filter((a) => a.unit_id === u.id).length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {open && openUnit && (
        <div className="sb-open" key={`${open.unit}-${open.team}`} style={{ '--t': TEAM_COLORS[open.team].hex } as CSSProperties}>
          <h3>{formatUnitName(openUnit.name)}, equipe {TEAM_NAME[open.team]}</h3>
          <ul>
            {shown.map((a) => {
              const inside = <><b>{a.name}</b>{a.matricula && <small>Matrícula {a.matricula}</small>}</>;
              return <li key={a.id}>{onOpenAgent ? <button type="button" onClick={() => onOpenAgent(a.id)}>{inside}</button> : <div>{inside}</div>}</li>;
            })}
          </ul>
        </div>
      )}
      {!units.length && <p className="sb-note">Nenhuma unidade cadastrada.</p>}
      {loose > 0 && <p className="sb-note">{loose === 1 ? '1 agente ativo está' : `${loose} agentes ativos estão`} sem unidade ou equipe e não {loose === 1 ? 'aparece' : 'aparecem'} no quadro.</p>}
    </section>
  );
}
