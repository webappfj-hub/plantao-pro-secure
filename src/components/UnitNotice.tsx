import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useUnit } from '@/lib/unitTheme';
import { getDutyTeam } from '@/lib/dutyTeam';
import { getServerDate } from '@/hooks/useServerTime';

const nome = (t: string) => t.charAt(0) + t.slice(1).toLowerCase();

/** Aviso discreto e automático: a escala de Feijó é diferente das demais unidades. */
export function UnitNotice() {
  const unit = useUnit();
  const last = useRef(unit.slug);
  useEffect(() => {
    if (last.current === unit.slug) return;
    last.current = unit.slug;
    const now = getServerDate();
    const here = nome(getDutyTeam(now, unit.slug).team);
    const other = nome(getDutyTeam(now, unit.slug === 'feijo' ? 'acre' : 'feijo').team);
    toast(`${unit.name}: plantão da equipe ${here}`, {
      id: 'unit-notice',
      description: unit.slug === 'feijo' ? `A escala de Feijó é diferente: as outras unidades estão com a ${other}.` : `Em CS Feijó o plantão é da equipe ${other}.`,
      duration: 6000,
    });
  }, [unit]);
  return null;
}
