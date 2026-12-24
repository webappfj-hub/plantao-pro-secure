import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import './objetos3d.css';

export interface Peca { fechar: () => void }
interface Props<P extends Peca> {
  /** Monta a cena. Só roda quando o quadro chega perto da tela. */
  montar: (cv: HTMLCanvasElement) => Promise<P>;
  aoMontar: (p: P | null) => void;
  rotulo: string;
  className?: string;
  /** O que aparece se o aparelho não tiver 3D. */
  reserva?: ReactNode;
  children?: ReactNode;
}

/** Quadro para um objeto 3D manipulável: carrega sob demanda e tem uma versão simples para aparelhos sem WebGL. */
export function Objeto3D<P extends Peca>({ montar, aoMontar, rotulo, className = '', reserva, children }: Props<P>) {
  const caixa = useRef<HTMLDivElement>(null);
  const [fase, setFase] = useState<'espera' | 'pronto' | 'falhou'>('espera');
  const fn = useRef({ montar, aoMontar }); fn.current = { montar, aoMontar };

  useEffect(() => {
    const el = caixa.current; if (!el) return;
    let peca: P | null = null, fim = false;
    // Canvas novo a cada montagem: um contexto descartado não volta.
    const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); el.prepend(cv);
    const io = new IntersectionObserver((v) => {
      if (!v.some((x) => x.isIntersecting)) return;
      io.disconnect();
      fn.current.montar(cv).then((p) => { if (fim) { p.fechar(); return; } peca = p; fn.current.aoMontar(p); setFase('pronto'); })
        .catch((e) => { console.warn('Objeto 3D indisponível', e); if (!fim) setFase('falhou'); });
    }, { rootMargin: '250px' });
    io.observe(el);
    return () => { fim = true; io.disconnect(); fn.current.aoMontar(null); peca?.fechar(); cv.remove(); };
  }, []);

  if (fase === 'falhou' && reserva) return <Fragment key="reserva">{reserva}</Fragment>; // a chave impede o React de reaproveitar a caixa com o canvas
  return (
    <div key="objeto" ref={caixa} className={`o3 ${className}`} data-fase={fase} role="group" aria-label={rotulo}>
      {fase !== 'pronto' && <p className="o3-espera" role="status">{fase === 'falhou' ? 'Este aparelho não conseguiu abrir o objeto 3D.' : 'Montando…'}</p>}
      {children}
    </div>
  );
}
