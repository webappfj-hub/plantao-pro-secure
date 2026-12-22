import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { EDGES, POINTS, apply, best, moves, start, winner, type Game, type Move } from './onca';
import { play } from './sfx';

const LEVELS = [['Recruta', 2], ['Agente', 3], ['Comandante', 5]] as const;
const X = (i: number) => 50 + POINTS[i][0] * 100;
const Y = (i: number) => 50 + POINTS[i][1] * 90;

export function Onca() {
  const [side, setSide] = useState<Game['turn']>('guarda');
  const [depth, setDepth] = useState<number>(3);
  const [game, setGame] = useState(start);
  const [sel, setSel] = useState<number | null>(null);
  const win = winner(game);
  const list = !win && game.turn === side ? moves(game) : [];
  const from = side === 'onca' ? game.jaguar : sel;
  const targets = new Map<number, Move>();
  list.filter((m) => m.from === from).forEach((m) => { if (!targets.has(m.to) || m.taken.length > targets.get(m.to)!.taken.length) targets.set(m.to, m); });

  const run = (m: Move) => { play(m.taken.length ? 'take' : 'move'); setGame(apply(game, m)); setSel(null); };
  useEffect(() => {
    if (win) { play(win === side ? 'win' : 'lose'); return; }
    if (game.turn === side) return;
    const t = window.setTimeout(() => { const m = best(game, depth); if (m) run(m); }, 650);
    return () => window.clearTimeout(t);
  }, [game, side, depth]); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = (s = side) => { setSide(s); setGame(start()); setSel(null); };
  const tap = (i: number) => {
    const m = targets.get(i);
    if (m) return run(m);
    setSel(side === 'guarda' && game.guards.includes(i) && list.some((x) => x.from === i) ? i : null);
  };

  return (
    <div className="jx-game jx-three">
      <aside className="jx-panel">
        <h2>Jogar como</h2>
        <button type="button" className="jx-wide" aria-pressed={side === 'guarda'} onClick={() => reset('guarda')}>Guarnição (14 agentes)</button>
        <button type="button" className="jx-wide" aria-pressed={side === 'onca'} onClick={() => reset('onca')}>Onça</button>
        <h2>Patente do adversário</h2>
        {LEVELS.map(([n, d]) => <button key={n} type="button" className="jx-wide" aria-pressed={depth === d} onClick={() => setDepth(d)}>{n}</button>)}
      </aside>
      <div className="jx-center">
        <p className="on-status" role="status">{win ? (win === side ? 'Você venceu!' : 'O computador venceu.') : game.turn === side ? 'Sua vez' : 'Computador pensando…'}</p>
        <svg className="on-board" viewBox="0 0 500 640" role="group" aria-label="Tabuleiro do Jogo da Onça">
          <rect x="6" y="6" width="488" height="628" rx="14" className="on-wood" />
          {EDGES.map(([a, b]) => <line key={`${a}-${b}`} x1={X(a)} y1={Y(a)} x2={X(b)} y2={Y(b)} className="on-line" />)}
          {POINTS.map((_, i) => (
            <g key={i} className="on-pt" onClick={() => tap(i)} data-target={targets.has(i)} data-sel={from === i}>
              <circle cx={X(i)} cy={Y(i)} r="34" className="on-hit" />
              <circle cx={X(i)} cy={Y(i)} r={targets.has(i) ? 15 : 7} className="on-dot" />
            </g>
          ))}
          {game.guards.map((p) => (
            <g key={`g${p}`} className="on-guard" data-sel={sel === p} transform={`translate(${X(p)} ${Y(p)})`} onClick={() => tap(p)}>
              <circle r="27" /><path d="M0-15 13-10v9C13 7 7 13 0 16-7 13-13 7-13-1v-9z" />
            </g>
          ))}
          <g className="on-jaguar" style={{ transform: `translate(${X(game.jaguar)}px, ${Y(game.jaguar)}px)` }} onClick={() => tap(game.jaguar)}>
            <circle cx="-22" cy="-22" r="11" /><circle cx="22" cy="-22" r="11" /><circle r="31" />
            <path className="on-spot" d="M-19-14l6-3 3 6-7 2zM14-17l7 4-4 5-5-4zM-3-25l7 1-2 7-6-2zM-24 5l6-1v7l-5 1zM20 3l6 3-4 6-4-4z" />
            <ellipse cx="0" cy="13" rx="15" ry="11" className="on-muzzle" /><path className="on-face" d="M-13-4l9 3-6 4zM13-4l-9 3 6 4zM-5 8h10l-5 6zM0 14v5" />
          </g>
        </svg>
      </div>
      <aside className="jx-panel">
        <h2>Situação</h2>
        <dl><div><dt>Capturados</dt><dd>{game.taken} de 5</dd></div><div><dt>Guarnição em campo</dt><dd>{game.guards.length}</dd></div></dl>
        <h2>Como jogar</h2>
        <p>A guarnição vence cercando a onça até ela não ter para onde ir.</p>
        <p>A onça vence capturando 5 agentes, saltando sobre eles em linha reta para uma casa vazia.</p>
        <button type="button" className="jx-wide" onClick={() => reset()}><RotateCcw size={16} aria-hidden />Nova partida</button>
      </aside>
    </div>
  );
}
