import type { CSSProperties } from 'react';
import { PlantaoTile } from '@/components/brand/PlantaoMark';

/** Logomarca do aplicativo PlantãoPro (favicon, PWA, cabeçalhos). */
export function AppLogo({
  size = 40, className, style, title = 'PlantãoPro',
}: { size?: number; className?: string; style?: CSSProperties; title?: string }) {
  return <PlantaoTile size={size} className={className} style={style} title={title} />;
}

export default AppLogo;
