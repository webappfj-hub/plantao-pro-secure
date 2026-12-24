import { ChevronDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useLiveOnline } from '@/hooks/useVisitorPresence';
import { UNITS, useUnit } from '@/lib/unitTheme';

/** Sensor de presença: quantos aparelhos estão no site agora, por unidade selecionada. */
export function LiveOnline() {
  const { connected, total, byUnit } = useLiveOnline();
  const mine = useUnit();
  if (!connected) return null;
  const rows = UNITS.map((u) => ({ u, n: byUnit[u.slug] ?? 0 })).sort((a, b) => b.n - a.n);
  const known = rows.reduce((s, r) => s + r.n, 0), here = byUnit[mine.slug] ?? 0;
  return (
    <Popover>
      <PopoverTrigger className="lo-pill" aria-label={`${total} online agora, ${here} em ${mine.name}. Ver por unidade`}>
        <i aria-hidden /><b key={total} className="mi-count">{total}</b> <em>online<u> agora</u></em>
        <span>{here} em {mine.name}</span><ChevronDown size={15} aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="lo-panel">
        <h3>Online por unidade</h3>
        <ul>
          {rows.map(({ u, n }) => (
            <li key={u.slug} data-on={n > 0} data-mine={u.slug === mine.slug}>
              <u.icon size={17} aria-hidden style={{ color: `hsl(${u.accent})` }} />
              <span>{u.name}<small>{u.slug === mine.slug ? 'Sua unidade' : u.city}</small></span><b>{n}</b>
            </li>
          ))}
          {total > known && <li data-on="true"><i aria-hidden /><span>Sem unidade informada</span><b>{total - known}</b></li>}
        </ul>
        <p>Conta os aparelhos com o site aberto. A unidade é a que está selecionada em cada um, sem mostrar nomes.</p>
      </PopoverContent>
    </Popover>
  );
}
