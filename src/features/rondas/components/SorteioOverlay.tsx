import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Dices, RotateCcw, X } from 'lucide-react';
import { play } from '@/features/jogos/sfx';
import './sorteio.css';

/** Inteiro de 0 a n-1, sem viés, com o gerador criptográfico do aparelho. */
function randomInt(n: number) {
  const max = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= max);
  return buf[0] % n;
}
export function sortear<T>(list: T[]): T[] {
  const n = list.slice();
  for (let i = n.length - 1; i > 0; i--) { const k = randomInt(i + 1); [n[i], n[k]] = [n[k], n[i]]; }
  return n;
}

const ROW = 52;
type Props = { names: string[]; slots: string[]; onDone: (order: string[]) => void; onCancel: () => void };

/** Cada horário tem um rolo de nomes; eles param um a um na ordem sorteada. */
function Reels({ names, slots, onDone, onCancel, again }: Props & { again: () => void }) {
  const [order] = useState(() => sortear(names));
  const [calm] = useState(() => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  // Fita de cada rolo: nomes passando e, por último, o sorteado.
  const [strips] = useState(() => order.map((name, i) => [...Array.from({ length: 14 + i * 4 }, () => names[randomInt(names.length)]), name]));
  const [go, setGo] = useState(false);
  const [locked, setLocked] = useState(0);
  const total = order.length;
  const gap = Math.min(600, 3000 / total);
  const stopAt = (i: number) => (calm ? 0 : 1400 + i * gap);

  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setGo(true)));
    const timers = order.map((_, i) => window.setTimeout(() => { setLocked(i + 1); play(i === total - 1 ? 'win' : 'target'); }, stopAt(i)));
    const tick = calm ? 0 : window.setInterval(() => play('card'), 110);
    const end = window.setTimeout(() => window.clearInterval(tick), stopAt(total - 1));
    return () => { cancelAnimationFrame(frame); timers.forEach(window.clearTimeout); window.clearTimeout(end); window.clearInterval(tick); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = locked === total;
  return (
    <>
      <header data-ready={ready}>
        <i aria-hidden>{ready ? <Check size={28} /> : <Dices size={28} />}</i>
        <div><h2>{ready ? 'Ordem sorteada' : 'Sorteando…'}</h2><p role="status">O sistema sorteia ao acaso quem fica em cada horário.</p></div>
        <button type="button" className="so-x" aria-label="Fechar sem usar o sorteio" onClick={onCancel}><X size={22} /></button>
      </header>
      <ol>
        {order.map((name, i) => (
          <li key={i} data-on={i < locked}>
            <span className="so-hora">{slots[i] || `${i + 1}º`}</span>
            <span className="so-rolo" aria-label={i < locked ? name : 'sorteando'}>
              <span style={{ transform: `translateY(${go ? -(strips[i].length - 1) * ROW : 0}px)`, transitionDuration: `${stopAt(i)}ms` }}>
                {strips[i].map((n, k) => <b key={k} aria-hidden>{n}</b>)}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <footer>
        <button type="button" onClick={onCancel}>Cancelar</button>
        <button type="button" disabled={!ready} onClick={again}><RotateCcw size={17} aria-hidden />Sortear de novo</button>
        <button type="button" className="so-ok" disabled={!ready} onClick={() => onDone(order)}>Usar esta ordem</button>
      </footer>
    </>
  );
}

export function SorteioOverlay(props: Props) {
  const [round, setRound] = useState(0);
  const cancel = useRef(props.onCancel);
  cancel.current = props.onCancel;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') cancel.current(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);
  return createPortal(
    <div className="so" role="dialog" aria-modal="true" aria-label="Sorteio aleatório da ordem de ronda" onClick={(e) => e.target === e.currentTarget && props.onCancel()}>
      <div className="so-box"><Reels key={round} {...props} again={() => setRound((r) => r + 1)} /></div>
    </div>,
    document.body,
  );
}
