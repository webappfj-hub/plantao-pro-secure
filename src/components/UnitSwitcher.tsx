import { useRef, useState, type CSSProperties } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { UNITS, setUnit, useUnit } from '@/lib/unitTheme';
import { cn } from '@/lib/utils';

/** Nome da unidade em destaque; tocar abre as oito, cada uma com a sua cor e o seu ícone. */
export function UnitSwitcher({ variant = 'bar', className }: { variant?: 'hero' | 'bar'; className?: string }) {
  const unit = useUnit();
  const [open, setOpen] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className={cn('un-btn', className)} data-variant={variant} aria-label={`Unidade ${unit.name}. Trocar de unidade`}>
          <i key={unit.slug} aria-hidden><unit.icon size={variant === 'hero' ? 24 : 18} /></i>
          <span><b>{unit.name}</b>{variant === 'hero' && <small>{unit.city}, trocar de unidade</small>}</span>
          <ChevronDown size={variant === 'hero' ? 22 : 17} aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} collisionPadding={12} className="un-pop">
        <p>Escolha a unidade</p>
        <div ref={list} role="radiogroup" aria-label="Unidade">
          {UNITS.map((u) => (
            <button
              key={u.slug} type="button" role="radio" aria-checked={u.slug === unit.slug}
              style={{ '--uh': u.hue, '--us': u.sat, '--act': u.accent } as CSSProperties}
              onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setOpen(false); setUnit(u.slug, { x: r.x + r.width / 2, y: r.y + r.height / 2 }); }}
            >
              <i aria-hidden><u.icon size={20} /></i><span><b>{u.name}</b><small>{u.city}</small></span>{u.slug === unit.slug && <Check size={18} aria-hidden />}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
