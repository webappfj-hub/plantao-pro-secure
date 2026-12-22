import { useEffect, useState } from 'react';
import { RotateCcw, Shield, Star } from 'lucide-react';
import { apply, bestMove, legalMoves, newBoard, type Move } from './damas';

const LEVELS = [['Recruta', 2], ['Agente', 4], ['Comandante', 6]] as const;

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
      if (m) setBoard(apply(board, m));
      setTurn(1);
    }, 550);
    return () => window.clearTimeout(t);
  }, [turn, board, depth, over]);

  const play = (m: Move) => { setBoard(apply(board, m)); setSel(null); setTurn(-1); };
  const tap = (i: number) => {
    const m = targets.get(i);
    if (m) play(m); else setSel(mine.some((x) => x.from === i) ? i : null);
  };
  const reset = () => { setBoard(newBoard()); setTurn(1); setSel(null); };
  const count = (s: 1 | -1) => board.filter((p) => p * s > 0).length;

  return (
    <div className="jx-game">
      <div className="jx-tools">
        <p role="status">{over ? (turn === 1 ? 'O computador venceu.' : 'Você venceu!') : turn === -1 ? 'Computador pensando…' : mine[0]?.taken.length ? 'Sua vez: captura obrigatória' : 'Sua vez'}</p>
        <span>Você {count(1)} × {count(-1)} Computador</span>
        {LEVELS.map(([name, d]) => <button key={name} type="button" aria-pressed={depth === d} onClick={() => setDepth(d)}>{name}</button>)}
        <button type="button" onClick={reset}><RotateCcw size={16} aria-hidden />Nova partida</button>
      </div>
      <div className="jx-board">
        {board.map((p, i) => {
          const dark = (Math.floor(i / 8) + i) % 2 === 1;
          const can = mine.some((m) => m.from === i);
          return (
            <button key={i} type="button" className="jx-sq" data-dark={dark} data-sel={sel === i} data-can={can} data-target={targets.has(i)} disabled={!dark} onClick={() => tap(i)}
              aria-label={`Linha ${Math.floor(i / 8) + 1}, coluna ${(i % 8) + 1}${p ? `, ${p > 0 ? 'sua' : 'do computador'} ${Math.abs(p) === 2 ? 'dama' : 'pedra'}` : ''}`}>
              {p !== 0 && <i data-side={p > 0 ? 'me' : 'cpu'}>{Math.abs(p) === 2 ? <Star fill="currentColor" aria-hidden /> : <Shield aria-hidden />}</i>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
