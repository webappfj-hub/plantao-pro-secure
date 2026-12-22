import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { SHIELD_CHEV, SHIELD_IN, SHIELD_OUT, SHIELD_STAR } from './markPaths';

interface MarkProps {
  size?: number | string;
  className?: string;
  style?: CSSProperties;
  /** Texto alternativo. Sem ele, o símbolo é tratado como decorativo. */
  title?: string;
}

/** Escudo com as cores fixas da marca; o destaque acompanha a unidade. */
function Shield() {
  return (
    <>
      <path d={SHIELD_OUT} fill="var(--ac)" />
      <path d={SHIELD_IN} fill="#0B0D11" />
      <path d={SHIELD_STAR} fill="var(--ac)" />
      <path d={SHIELD_CHEV} fill="#F1F3F5" />
    </>
  );
}

/** Símbolo PlantãoPro: o escudo tático. */
export function PlantaoMark({ size = 40, className, style, title }: MarkProps) {
  return (
    <svg viewBox="0 0 56 64" className={cn('shrink-0', className)} style={{ height: size, width: 'auto', ...style }} {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}>
      <Shield />
    </svg>
  );
}

/** Versão ícone: o escudo sobre placa grafite. */
export function PlantaoTile({ size = 40, className, style, title }: MarkProps) {
  return (
    <svg viewBox="0 0 100 100" className={cn('shrink-0', className)} style={{ width: size, height: size, ...style }} {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}>
      <rect width="100" height="100" rx="18" fill="#171A21" />
      <g transform="translate(19 14.6) scale(1.11)"><Shield /></g>
    </svg>
  );
}
