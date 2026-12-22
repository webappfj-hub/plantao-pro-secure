import { useEffect } from 'react';

/** Botão ímã: só com mouse, o botão principal acompanha o cursor em até 6 px. */
export function MagneticCta() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    let cur: HTMLElement | null = null;
    const drop = () => { cur?.style.removeProperty('--mx'); cur?.style.removeProperty('--my'); cur = null; };
    const move = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>('.ph-btn-main:not(:disabled), [data-magnet]') ?? null;
      if (el !== cur) drop();
      if (!el) return;
      cur = el;
      const r = el.getBoundingClientRect();
      const pull = (d: number, size: number) => `${((d / (size / 2)) * 5).toFixed(1)}px`;
      el.style.setProperty('--mx', pull(e.clientX - r.left - r.width / 2, r.width));
      el.style.setProperty('--my', pull(e.clientY - r.top - r.height / 2, r.height));
    };
    document.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', drop);
    return () => { drop(); document.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', drop); };
  }, []);
  return null;
}
