import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Shuffle } from 'lucide-react';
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

/** A ordem é decidida no início; a animação só revela, uma posição por vez. */
export function SorteioOverlay({ names, onDone }: { names: string[]; onDone: (order: string[]) => void }) {
  const [order] = useState(() => sortear(names));
  const [shown, setShown] = useState(names);
  const [locked, setLocked] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  const total = order.length;

  useEffect(() => {
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const step = calm ? 0 : Math.min(550, 3200 / total);
    const started = Date.now();
    let count = 0;
    const spin = window.setInterval(() => {
      const t = Date.now() - started - (calm ? 0 : 1200);
      const next = calm ? total : Math.max(0, Math.min(total, Math.floor(t / step) + 1));
      if (next !== count) { count = next; setLocked(count); play(count === total ? 'win' : 'target'); }
      else if (count < total) play('card');
      const rest = sortear(order.slice(count));
      setShown([...order.slice(0, count), ...rest]);
      if (count === total) window.clearInterval(spin);
    }, 90);
    return () => window.clearInterval(spin);
  }, [order, total]);

  const ready = locked === total;
  return createPortal(
    <div className="so" role="dialog" aria-modal="true" aria-label="Sorteio da ordem de ronda">
      <div className="so-box">
        <header data-ready={ready}>
          <i aria-hidden>{ready ? <Check size={26} /> : <Shuffle size={26} />}</i>
          <div><h2>{ready ? 'Ordem definida' : 'Sorteando a ordem'}</h2><p role="status">{ready ? 'Sorteio aleatório concluído.' : `Embaralhando ${total} nomes…`}</p></div>
        </header>
        <div className="so-bar"><span style={{ width: `${(locked / total) * 100}%` }} /></div>
        <ol>
          {shown.map((name, i) => <li key={i} data-on={i < locked}><b>{i + 1}</b><span>{name}</span></li>)}
        </ol>
        <button type="button" disabled={!ready} onClick={() => done.current(order)}>Usar esta ordem</button>
      </div>
    </div>,
    document.body,
  );
}
