import { useRef, useState, type CSSProperties } from 'react';
import { Check, ChevronDown, Lock, LockOpen } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { UNITS, defaultTeamFor, setUnit, setUnitLocked, useUnit, useUnitLocked, type UnitTheme } from '@/lib/unitTheme';
import { getDutyTeam } from '@/lib/dutyTeam';
import { cn } from '@/lib/utils';

const nome = (t: string) => t.charAt(0) + t.slice(1).toLowerCase();

/** Nome da unidade em destaque; tocar abre as oito, cada uma com a sua cor e o seu ícone. */
export function UnitSwitcher({ variant = 'bar', className }: { variant?: 'hero' | 'bar'; className?: string }) {
  const unit = useUnit();
  const locked = useUnitLocked();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<{ u: UnitTheme; at: { x: number; y: number } } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const duty = getDutyTeam(new Date()).team;
  const teamNow = nome(defaultTeamFor(unit.slug, duty));
  const teamNext = pending ? nome(defaultTeamFor(pending.u.slug, duty)) : '';

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" className={cn('un-btn', className)} data-variant={variant} aria-label={`Unidade ${unit.name}${locked ? ', travada' : ''}. Trocar de unidade`}>
            <i key={unit.slug} aria-hidden><unit.icon size={variant === 'hero' ? 24 : 18} /></i>
            <span><b>{unit.name}</b>{variant === 'hero' && <small>{unit.city}, trocar de unidade</small>}</span>
            {locked && <Lock size={15} aria-hidden />}
            <ChevronDown size={variant === 'hero' ? 22 : 17} aria-hidden />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" sideOffset={8} collisionPadding={12} className="un-pop">
          <div className="un-head">
            <p>Escolha a unidade</p>
            <button type="button" className="un-lock" aria-pressed={locked} onClick={() => setUnitLocked(!locked)}>
              {locked ? <Lock size={16} aria-hidden /> : <LockOpen size={16} aria-hidden />}{locked ? 'Unidade travada' : 'Travar unidade'}
            </button>
          </div>
          <div ref={list} role="radiogroup" aria-label="Unidade">
            {UNITS.map((u) => (
              <button
                key={u.slug} type="button" role="radio" aria-checked={u.slug === unit.slug}
                style={{ '--uh': u.hue, '--us': u.sat, '--act': u.accent } as CSSProperties}
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect(), at = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
                  if (u.slug === unit.slug) return setOpen(false);
                  if (locked) { setOpen(false); setPending({ u, at }); return; }
                  setOpen(false); setUnit(u.slug, at);
                }}
              >
                <i aria-hidden><u.icon size={20} /></i><span><b>{u.name}</b><small>{u.city}</small></span>{u.slug === unit.slug && <Check size={18} aria-hidden />}
              </button>
            ))}
          </div>
          <p className="un-note">CS Feijó segue a escala real (hoje, equipe {nome(duty)}). As demais unidades começam na equipe Charlie.</p>
        </PopoverContent>
      </Popover>

      <AlertDialog open={!!pending} onOpenChange={(v) => { if (!v) setPending(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Destravar e trocar de unidade?</AlertDialogTitle>
            <AlertDialogDescription>
              A unidade {unit.name} está travada neste aparelho. Ao trocar para {pending?.u.name}, a equipe padrão das rondas muda de {teamNow} para {teamNext}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter travada</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (!pending) return; setUnitLocked(false); setUnit(pending.u.slug, pending.at); setPending(null); }}>Destravar e trocar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
