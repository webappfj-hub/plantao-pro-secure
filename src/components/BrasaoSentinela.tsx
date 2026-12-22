import type { CSSProperties } from 'react';
import { PlantaoTile } from '@/components/brand/PlantaoMark';

interface BrasaoSentinelaProps {
  size?: number | string;
  className?: string;
  style?: CSSProperties;
  /** Mantido por compatibilidade; a marca nova é estática fora da abertura. */
  animated?: boolean;
  title?: string;
}

/** Símbolo PlantãoPro usado nas telas internas. Mesmo desenho do `AppLogo`. */
export function BrasaoSentinela({ size = 96, className, style, title = 'PlantãoPro' }: BrasaoSentinelaProps) {
  return <PlantaoTile size={size} className={className} style={style} title={title} />;
}

export default BrasaoSentinela;
