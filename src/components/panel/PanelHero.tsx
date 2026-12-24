import type { ReactNode } from 'react';

interface Props { photo: string; title: string; subtitle?: string; right?: ReactNode }

/** Abertura das páginas de unidade: a foto da fachada com o nome por cima. */
export function PanelHero({ photo, title, subtitle, right }: Props) {
  return (
    <header className="gs-hero">
      <img src={photo} alt="" />
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {right}
    </header>
  );
}
