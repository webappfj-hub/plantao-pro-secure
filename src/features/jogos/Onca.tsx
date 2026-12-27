import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { EDGES, POINTS, apply, best, moves, start, winner, type Game, type Move } from './onca';
import { play } from './sfx';
import { useJogando, usePausa } from './pausa';
import imgOnca from '@/assets/jogos/onca.webp';
import imgAgente from '@/assets/jogos/agente.webp';

const LEVELS = [['Recruta', 2], ['Agente', 3], ['Comandante', 5]] as const;
const DEITADO = '(orientation: landscape) and (max-height: 560px)';
/** No celular deitado o tabuleiro gira, para ocupar a largura da tela. */
function useDeitado() {
  const [on, setOn] = useState(() => window.matchMedia?.(DEITADO).matches ?? false);
  useEffect(() => {
    const m = window.matchMedia?.(DEITADO);
    if (!m) return;
    const f = () => setOn(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return on;
}

export function Onca() {
  const [side, setSide] = useState<Game['turn']>('guarda');
  const [depth, setDepth] = useState<number>(3);
  const [game, setGame] = useState(start);
  const [sel, setSel] = useState<number | null>(null);
  const win = winner(game), pausa = usePausa();
  useJogando(!win);
  const deitado = useDeitado();
  const X = (i: number) => 50 + POINTS[i][deitado ? 1 : 0] * (deitado ? 90 : 100);
  const Y = (i: number) => 50 + POINTS[i][deitado ? 0 : 1] * (deitado ? 100 : 90);
  const [w, h] = deitado ? [640, 500] : [500, 640];
  const list = !win && game.turn === side ? moves(game) : [];
  const from = side === 'onca' ? game.jaguar : sel;
  const targets = new Map<number, Move>();
  list.filter((m) => m.from === from).forEach((m) => { if (!targets.has(m.to) || m.taken.length > targets.get(m.to)!.taken.length) targets.set(m.to, m); });

  const run = (m: Move) => { play(m.taken.length ? 'take' : 'move'); setGame(apply(game, m)); setSel(null); };
  useEffect(() => {
    if (win) play(win === side ? 'win' : 'lose');
  }, [game, side, depth]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (win || pausa || game.turn === side) return;
    const t = window.setTimeout(() => { const m = best(game, depth); if (m) run(m); }, 650);
    return () => window.clearTimeout(t);
  }, [game, side, depth, pausa]); // eslint-disable-line react-hooks/exhaustive-deps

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
        <svg className="on-board" viewBox={`0 0 ${w} ${h}`} role="group" aria-label="Tabuleiro do Jogo da Onça">
          <defs>
            <linearGradient id="on-pedra" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2b313b" /><stop offset=".5" stopColor="#1a1f27" /><stop offset="1" stopColor="#10141a" /></linearGradient>
            <filter id="on-grao"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .07 0" /></filter>
          </defs>
          <rect x="6" y="6" width={w - 12} height={h - 12} rx="14" className="on-wood" />
          <rect x="11" y="11" width={w - 22} height={h - 22} rx="10" filter="url(#on-grao)" />
          {EDGES.map(([a, b]) => <g key={`${a}-${b}`}><line x1={X(a)} y1={Y(a)} x2={X(b)} y2={Y(b)} className="on-groove" /><line x1={X(a)} y1={Y(a)} x2={X(b)} y2={Y(b)} className="on-line" /></g>)}
          {POINTS.map((_, i) => (
            <g key={i} className="on-pt" onClick={() => tap(i)} data-target={targets.has(i)} data-sel={from === i}>
              <circle cx={X(i)} cy={Y(i)} r="34" className="on-hit" />
              <circle cx={X(i)} cy={Y(i)} r={targets.has(i) ? 16 : 7} className="on-dot" />
            </g>
          ))}
          {game.guards.map((p) => (
            <g key={`g${p}`} className="on-guard" data-sel={sel === p} transform={`translate(${X(p)} ${Y(p)})`} onClick={() => tap(p)}>
              <circle r="31" className="on-ring" /><image href={imgAgente} x="-31" y="-31" width="62" height="62" />
            </g>
          ))}
          <g className="on-jaguar" style={{ transform: `translate(${X(game.jaguar)}px, ${Y(game.jaguar)}px)` }} onClick={() => tap(game.jaguar)}>
            <circle r="39" className="on-ring" /><image href={imgOnca} x="-39" y="-39" width="78" height="78" />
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
