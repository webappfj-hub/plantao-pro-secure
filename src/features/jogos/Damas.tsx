import { useEffect, useState } from 'react';
import { Crown, RotateCcw } from 'lucide-react';
import { play as sfx } from './sfx';
import { apply, bestMove, legalMoves, newBoard, type Move } from './damas';

const LEVELS = [['Recruta', 2], ['Agente', 4], ['Comandante', 6]] as const;

/** Insígnia da pedra conforme a patente: divisas, brasão e estrela de comando. */
function Insignia({ depth }: { depth: number }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden fill="currentColor">
      {depth === 2 && <path d="M8 17 20 9l12 8v5L20 14 8 22zM8 27l12-8 12 8v5L20 24 8 32z" />}
      {depth === 4 && <><path d="M20 4 33 9v10c0 8-5.500 13.500-13 17C12.500 32.500 7 27 7 19V9zm0 3.500L10 11.500V19c0 6 4 10.800 10 13.800 6-3 10-7.800 10-13.800v-7.500z" /><path d="m20 12 2.200 4.800 5.200.6-3.900 3.500 1.100 5.100L20 23.400 15.400 26l1.100-5.100-3.900-3.500 5.200-.6z" /></>}
      {depth === 6 && <><path d="m20 7 3 8.400 9 .3-7.100 5.500 2.500 8.600L20 24.800l-7.400 5 2.500-8.600L8 15.700l9-.3z" /><path d="M6 26c2 5 6 8.500 11 10l1-2.500c-4-1.500-7-4-9-8zm28 0c-2 5-6 8.500-11 10l-1-2.500c4-1.500 7-4 9-8z" /></>}
    </svg>
  );
}

export function Damas() {
  const [board, setBoard] = useState(newBoard);
  const [turn, setTurn] = useState<1 | -1>(1);
  const [sel, setSel] = useState<number | null>(null);
  const [depth, setDepth] = useState<number>(4);
  const moves = legalMoves(board, turn);
  const over = !moves.length;
  const mine = turn === 1 ? moves : [];
  const targets = new Map(mine.filter((m) => m.from === sel).map((m) => [m.path[m.path.length - 1], m]));

  useEffect(() => {
    if (turn !== -1 || over) return;
    const t = window.setTimeout(() => {
      const m = bestMove(board, -1, depth);
      if (m) { sfx(m.taken.length ? 'take' : 'move'); setBoard(apply(board, m)); }
      setTurn(1);
    }, 550);
    return () => window.clearTimeout(t);
  }, [turn, board, depth, over]);

  const play = (m: Move) => { sfx(m.taken.length ? 'take' : 'move'); setBoard(apply(board, m)); setSel(null); setTurn(-1); };
  const tap = (i: number) => {
    const m = targets.get(i);
    if (m) play(m); else setSel(mine.some((x) => x.from === i) ? i : null);
  };
  const reset = () => { setBoard(newBoard()); setTurn(1); setSel(null); };
  const count = (s: 1 | -1) => board.filter((p) => p * s > 0).length;

  // Barra de cada jogador: nome e as pedras que já capturou.
  const lado = (s: 1 | -1) => (
    <div className="dm-lado" data-vez={!over && turn === s}>
      <b>{s === 1 ? 'Você' : 'Computador'}</b>
      <span aria-label={`${12 - count(s === 1 ? -1 : 1)} capturadas`}>{Array.from({ length: 12 - count(s === 1 ? -1 : 1) }, (_, i) => <i key={i} data-side={s === 1 ? 'cpu' : 'me'} />)}</span>
      <strong>{count(s)}</strong>
    </div>
  );

  return (
    <div className="jx-game dm" data-rank={depth}>
      <div className="jx-tools">
        <p role="status">{over ? (turn === 1 ? 'O computador venceu.' : 'Você venceu!') : turn === -1 ? 'Computador pensando…' : mine[0]?.taken.length ? 'Sua vez: captura obrigatória' : 'Sua vez'}</p>
        <span>Você {count(1)} × {count(-1)} Computador</span>
        {LEVELS.map(([name, d]) => <button key={name} type="button" aria-pressed={depth === d} onClick={() => setDepth(d)}>{name}</button>)}
        <button type="button" onClick={reset}><RotateCcw size={16} aria-hidden />Nova partida</button>
      </div>
      {lado(-1)}
      <div className="jx-board" data-rank={depth}>
        {board.map((p, i) => {
          const dark = (Math.floor(i / 8) + i) % 2 === 1;
          const can = mine.some((m) => m.from === i);
          return (
            <button key={i} type="button" className="jx-sq" data-dark={dark} data-sel={sel === i} data-can={can} data-target={targets.has(i)} disabled={!dark} onClick={() => tap(i)}
              aria-label={`Linha ${Math.floor(i / 8) + 1}, coluna ${(i % 8) + 1}${p ? `, ${p > 0 ? 'sua' : 'do computador'} ${Math.abs(p) === 2 ? 'dama' : 'pedra'}` : ''}`}>
              {p !== 0 && <i data-side={p > 0 ? 'me' : 'cpu'}>{Math.abs(p) === 2 ? <Crown fill="currentColor" aria-hidden /> : <Insignia depth={depth} />}</i>}
            </button>
          );
        })}
      </div>
      {lado(1)}
    </div>
  );
}
