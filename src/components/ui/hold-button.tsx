import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { toast } from 'sonner';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const HOLD_MS = 900;

interface HoldButtonProps extends Omit<ButtonProps, 'onClick' | 'asChild'> {
  /** O que o gesto faz, no infinitivo: "Excluir solicitação". */
  action: string;
  onHold: () => void;
}

/**
 * Segurar para confirmar: para exclusões de um clique que não abrem confirmação.
 * Funciona com dedo, mouse e teclado (Enter ou Espaço). Leitores de tela disparam
 * um clique sem gesto, então recebem a confirmação comum.
 */
export function HoldButton({ action, onHold, className, children, disabled, ...props }: HoldButtonProps) {
  const timer = useRef<number>();
  const fired = useRef(false);
  const gesture = useRef(false);
  const [holding, setHolding] = useState(false);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const start = () => {
    if (disabled) return;
    window.clearTimeout(timer.current);
    fired.current = false;
    gesture.current = true;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      fired.current = true;
      setHolding(false);
      navigator.vibrate?.(30);
      onHold();
    }, HOLD_MS);
  };
  const cancel = () => { window.clearTimeout(timer.current); setHolding(false); };
  const isKey = (e: KeyboardEvent) => e.key === 'Enter' || e.key === ' ';

  return (
    <Button
      type="button"
      {...props}
      disabled={disabled}
      aria-label={`${action}. Segure para confirmar`}
      title={`${action} (segure para confirmar)`}
      data-holding={holding || undefined}
      className={cn('mi-hold', className)}
      onPointerDown={(e: PointerEvent) => { e.stopPropagation(); if (e.button === 0) start(); }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e: KeyboardEvent) => { if (isKey(e)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) start(); } }}
      onKeyUp={(e: KeyboardEvent) => {
        if (!isKey(e)) return;
        e.preventDefault();
        cancel();
        if (gesture.current && !fired.current) toast.info(`Segure para ${action.toLowerCase()}`);
        gesture.current = false;
      }}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        e.stopPropagation();
        const viaGesture = gesture.current;
        gesture.current = false;
        if (viaGesture) { if (!fired.current) toast.info(`Segure para ${action.toLowerCase()}`); return; }
        if (e.detail === 0 && window.confirm(`${action}?`)) onHold();
      }}
    >
      {children}
    </Button>
  );
}
