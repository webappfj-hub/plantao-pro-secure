import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { MARK_ARCS, MARK_STEM } from './markPaths';

interface MarkProps {
  size?: number | string;
  className?: string;
  style?: CSSProperties;
  /** Texto alternativo. Sem ele, o símbolo é tratado como decorativo. */
  title?: string;
}

/** Símbolo PlantãoPro. Os arcos seguem a cor do texto; a haste usa --mark-stem. */
export function PlantaoMark({ size = 40, className, style, title }: MarkProps) {
  return (
    <svg
      viewBox="4 0 54 64"
      className={cn('shrink-0', className)}
      style={{ height: size, width: 'auto', ...style }}
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
    >
      <path d={MARK_STEM} fill="var(--mark-stem, var(--ac))" />
      {MARK_ARCS.map((d) => <path key={d} d={d} fill="currentColor" />)}
    </svg>
  );
}

/** Versão ícone: símbolo claro sobre placa petróleo, legível em qualquer fundo. */
export function PlantaoTile({ size = 40, className, style, title }: MarkProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn('shrink-0', className)}
      style={{ width: size, height: size, ...style }}
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
    >
      <rect width="100" height="100" rx="23" fill="hsl(var(--uh, 222) calc(62% * var(--us, 0.2)) 9%)" />
      <g transform="translate(14.5 14.5) scale(1.11)">
        <path d={MARK_STEM} fill="var(--ac)" />
        {MARK_ARCS.map((d) => <path key={d} d={d} fill="#F1F5F1" />)}
      </g>
    </svg>
  );
}
