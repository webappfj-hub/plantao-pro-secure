import { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/** Troca de página: um esmaecer curto, só de opacidade, para a tela nova não estourar de uma vez. */
export function RouteFade() {
  const { pathname } = useLocation();
  const last = useRef(pathname);
  useLayoutEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    if (document.body.classList.contains('rm-low-motion')) return;
    const a = document.getElementById('root')?.animate?.([{ opacity: 0.35 }, { opacity: 1 }], { duration: 180, easing: 'cubic-bezier(.23,1,.32,1)' });
    return () => a?.cancel();
  }, [pathname]);
  return null;
}
