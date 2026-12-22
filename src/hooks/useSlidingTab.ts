import { useLayoutEffect, type RefObject } from 'react';

/** Mede a aba ativa e grava a posição em variáveis CSS; o desenho fica em microinteracoes.css. */
export function useSlidingTab(ref: RefObject<HTMLElement>) {
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const measure = () => {
      const on = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      if (!on || !on.offsetWidth) { list.removeAttribute('data-slide'); return; }
      const s = list.style;
      s.setProperty('--tx', `${on.offsetLeft}px`);
      s.setProperty('--ty', `${on.offsetTop}px`);
      s.setProperty('--tw', `${on.offsetWidth}px`);
      s.setProperty('--th', `${on.offsetHeight}px`);
      // A primeira medida não anima: a transição só liga no quadro seguinte.
      if (!list.hasAttribute('data-slide')) { list.setAttribute('data-slide', 'set'); frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => list.setAttribute('data-slide', 'on')); }); }
    };
    measure();
    const mo = new MutationObserver(measure);
    mo.observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected'] });
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => { mo.disconnect(); ro.disconnect(); cancelAnimationFrame(frame); };
  }, [ref]);
}
