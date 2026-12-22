import { cn } from '@/lib/utils';
import { SIGNATURE_PATH, SIGNATURE_VIEWBOX } from '@/components/brand/markPaths';

interface DeveloperSignatureProps {
  className?: string;
  /** Uma linha, para barras e rodapés estreitos. */
  compact?: boolean;
  /** Fundo sempre escuro, independente do tema. */
  onDark?: boolean;
}

/** Assinatura do desenvolvedor: Franc Denis, Feijó, Acre. */
export function DeveloperSignature({ className, compact = false, onDark = false }: DeveloperSignatureProps) {
  const ink = onDark ? 'text-white' : 'text-foreground';
  const soft = onDark ? 'text-white/70' : 'text-muted-foreground';
  return (
    <div
      role="note"
      aria-label="Desenvolvido por Franc Denis, em Feijó, Acre"
      className={cn(
        'inline-flex select-none leading-none',
        compact ? 'items-center gap-2 whitespace-nowrap' : 'flex-col items-start gap-3',
        className,
      )}
    >
      <span className={cn(soft, compact ? 'text-xs' : 'text-sm')}>Desenvolvido por</span>
      <svg
        viewBox={SIGNATURE_VIEWBOX}
        aria-hidden
        className={ink}
        style={{ height: compact ? 22 : 64, width: 'auto' }}
      >
        <path d={SIGNATURE_PATH} fill="currentColor" />
      </svg>
      {!compact && <span className={cn('text-sm', soft)}>Franc Denis, desenvolvedor. Feijó, Acre.</span>}
    </div>
  );
}
