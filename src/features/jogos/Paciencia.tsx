import { useEffect, useRef, useState, type PointerEvent as RPointer } from 'react';
import { Crown, RadioTower, RotateCcw, Shield, Siren, Star, Undo2 } from 'lucide-react';
import { play } from './sfx';
import { useJogando, usePausa } from './pausa';

/** Paciência clássica. Naipes do plantão: Escudo e Rádio (escuros), Estrela e Sirene (vermelhos). */
const SUITS = [{ Icon: Shield, name: 'Escudo', red: false }, { Icon: Star, name: 'Estrela', red: true }, { Icon: RadioTower, name: 'Rádio', red: false }, { Icon: Siren, name: 'Sirene', red: true }];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const COURT = [{ title: 'Agente', Icon: Shield }, { title: 'Inspetora', Icon: Star }, { title: 'Comandante', Icon: Crown }];
/** Posições (coluna 0–2, altura 0–6) dos naipes nas cartas de 2 a 10, como num baralho real. */
const PIPS: number[][][] = [
  [[1, 0], [1, 6]], [[1, 0], [1, 3], [1, 6]], [[0, 0], [2, 0], [0, 6], [2, 6]], [[0, 0], [2, 0], [1, 3], [0, 6], [2, 6]],
  [[0, 0], [2, 0], [0, 3], [2, 3], [0, 6], [2, 6]], [[0, 0], [2, 0], [1, 1.5], [0, 3], [2, 3], [0, 6], [2, 6]],
  [[0, 0], [2, 0], [1, 1.5], [0, 3], [2, 3], [1, 4.5], [0, 6], [2, 6]], [[0, 0], [2, 0], [0, 2], [2, 2], [1, 3], [0, 4], [2, 4], [0, 6], [2, 6]],
  [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2], [0, 4], [2, 4], [1, 5], [0, 6], [2, 6]],
];
type Card = { s: number; r: number; up: boolean };
type State = { piles: Card[][]; moves: number }; // 0 monte, 1 descarte, 2-5 fundações, 6-12 colunas
type Ref = { pile: number; i: number };

function deal(): State {
  const d: Card[] = SUITS.flatMap((_, s) => RANKS.map((__, r) => ({ s, r, up: false })));
  for (let i = d.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [d[i], d[k]] = [d[k], d[i]]; }
  const cols = Array.from({ length: 7 }, (_, c) => d.splice(0, c + 1).map((x, i) => ({ ...x, up: i === c })));
  return { piles: [d, [], [], [], [], [], ...cols], moves: 0 };
}

function fits(to: number, pile: Card[], card: Card, count: number) {
  const top = pile[pile.length - 1];
  if (to >= 2 && to <= 5) return count === 1 && (top ? top.s === card.s && card.r === top.r + 1 : card.r === 0);
  if (to >= 6) return top ? top.up && SUITS[top.s].red !== SUITS[card.s].red && card.r === top.r - 1 : card.r === 12;
  return false;
}

function Face({ s, r }: { s: number; r: number }) {
  const { Icon } = SUITS[s];
  const corner = <><b data-dez={r === 9}>{RANKS[r]}</b><Icon aria-hidden fill="currentColor" /></>;
  const court = COURT[r - 10];
  return (
    <span className="pc-face">
      <span className="pc-ix">{corner}</span><span className="pc-ix pc-ix2">{corner}</span>
      {r === 0 && <span className="pc-ace"><Icon aria-hidden fill="currentColor" /></span>}
      {r > 0 && r < 10 && <span className="pc-pips">{PIPS[r - 1].map(([x, y], k) => <Icon key={k} aria-hidden fill="currentColor" data-flip={y > 3} style={{ left: `${x * 50}%`, top: `${(y / 6) * 100}%` }} />)}</span>}
      <Icon className="pc-mid" aria-hidden fill="currentColor" />
      {court && <span className="pc-court"><court.Icon aria-hidden /><b>{RANKS[r]}</b><small>{court.title}</small><Icon aria-hidden fill="currentColor" /></span>}
    </span>
  );
}

export function Paciencia() {
  const [game, setGame] = useState(deal);
  const [past, setPast] = useState<State[]>([]);
  const [sel, setSel] = useState<Ref | null>(null);
  const [drag, setDrag] = useState<(Ref & { x0: number; y0: number; dx: number; dy: number; on: boolean }) | null>(null);
  const [size, setSize] = useState({ w: 700, h: 480 });
  const [secs, setSecs] = useState(0);
  const table = useRef<HTMLDivElement>(null);
  const saved = game.piles.slice(2, 6).reduce((t, p) => t + p.length, 0);
  const won = saved === 52, pausa = usePausa();
  useJogando(!won);

  useEffect(() => {
    const el = table.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (won) play('win');
  }, [won]);
  useEffect(() => {
    if (won || !game.moves || pausa) return;
    const t = window.setInterval(() => setSecs((v) => v + 1), 1000);
    return () => window.clearInterval(t);
  }, [won, game.moves > 0, pausa]); // eslint-disable-line react-hooks/exhaustive-deps

  // Medidas: a carta cresce até caber. Em pé (celular) usa a largura toda e fica mais alta; deitado, o monte e as fundações vão para os lados.
  const deitado = size.h < 440 && size.w > size.h * 1.7, estreito = !deitado && size.w < 860;
  const gap = estreito ? Math.max(2, size.w * 0.007) : Math.max(4, Math.min(14, size.w * 0.014)), casas = deitado ? 10 : 7;
  const cw = Math.max(36, Math.min((size.w - gap * (casas + 1)) / casas, deitado ? (size.h - gap * 3) / 2.84 : (size.h - gap * 3) / (1.42 * 3.05), 132));
  const ch = cw * (estreito ? Math.max(1.42, Math.min(1.72, (size.h * 0.17) / cw)) : 1.42), grande = cw < 104;
  const left = (size.w - (cw * casas + gap * (casas - 1))) / 2, colX = (c: number) => left + c * (cw + gap), linha2 = gap * 2 + ch;
  const topY = deitado ? gap : ch + gap * (estreito ? 4 : 2);
  /** Lugar de cada monte na mesa. */
  const lugar = (p: number) => {
    if (p >= 6) return { x: colX(p - 6 + (deitado ? 1 : 0)), y: topY };
    if (!deitado) return { x: colX(p < 2 ? p : p + 1), y: gap };
    return p < 2 ? { x: colX(0), y: p ? linha2 : gap } : { x: colX(8 + (p % 2)), y: p > 3 ? linha2 : gap };
  };

  const spot = (p: number) => {
    const pile = game.piles[p], { x, y: y0 } = lugar(p);
    if (p < 6) return pile.map(() => ({ x, y: y0, ix: cw * 0.5 }));
    // Se a coluna não cabe, as cartas viradas encolhem primeiro: o número das abertas precisa aparecer.
    const acima = pile.slice(0, -1), abertas = acima.filter((c) => c.up).length, viradas = acima.length - abertas, livre = size.h - topY - ch - gap;
    let aberta = ch * (grande ? 0.36 : 0.3), virada = ch * 0.13;
    if (abertas * aberta + viradas * virada > livre) { virada = Math.max(ch * 0.045, Math.min(virada, viradas ? (livre - abertas * aberta) / viradas : virada)); if (abertas) aberta = Math.min(aberta, (livre - viradas * virada) / abertas); }
    let y = y0;
    // Coluna muito apertada (celular deitado): o número encolhe para continuar inteiro.
    const ix = Math.min(cw * 0.5, Math.max(13, aberta * 1.02));
    return pile.map((c, i) => { const at = { x, y, ix: i === pile.length - 1 ? cw * 0.5 : ix }; y += c.up ? aberta : virada; return at; });
  };

  const commit = (piles: Card[][]) => { setPast((v) => [...v.slice(-80), game]); setGame({ piles, moves: game.moves + 1 }); setSel(null); };
  const move = (from: number, i: number, to: number) => {
    const cards = game.piles[from].slice(i);
    if (from === to || !cards.length || !fits(to, game.piles[to], cards[0], cards.length)) return false;
    const piles = game.piles.map((p) => p.slice());
    piles[from] = piles[from].slice(0, i);
    piles[to].push(...cards);
    const last = piles[from][piles[from].length - 1];
    if (from >= 6 && last && !last.up) piles[from][piles[from].length - 1] = { ...last, up: true };
    play('place'); commit(piles);
    return true;
  };
  const draw = () => {
    const [stock, waste] = game.piles;
    if (!stock.length && !waste.length) return;
    const piles = game.piles.slice();
    if (stock.length) { piles[0] = stock.slice(0, -1); piles[1] = [...waste, { ...stock[stock.length - 1], up: true }]; }
    else { piles[0] = waste.slice().reverse().map((c) => ({ ...c, up: false })); piles[1] = []; }
    play('card'); commit(piles);
  };
  /** Toque: move a seleção para cá; senão seleciona. Tocar de novo manda sozinho. */
  const tap = (pile: number, i: number) => {
    if (sel && sel.pile !== pile && move(sel.pile, sel.i, pile)) return;
    if (!game.piles[pile][i]?.up) return setSel(null);
    if (sel?.pile === pile && sel.i === i) {
      for (const to of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) if (move(pile, i, to)) return;
      play('no'); return setSel(null);
    }
    setSel({ pile, i });
  };
  const down = (e: RPointer, pile: number, i: number) => {
    if (pile === 0) return;
    if (!game.piles[pile][i].up) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ pile, i, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, on: false });
  };
  const moving = (e: RPointer) => {
    if (!drag) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    setDrag({ ...drag, dx, dy, on: drag.on || Math.hypot(dx, dy) > 6 });
  };
  const drop = (e: RPointer) => {
    if (!drag) return;
    setDrag(null);
    if (!drag.on) return tap(drag.pile, drag.i);
    // Vale onde está o dedo; se ali não há monte, vale o centro da carta arrastada.
    const r = table.current!.getBoundingClientRect(), px = e.clientX - r.left - table.current!.clientLeft, py = e.clientY - r.top - table.current!.clientTop, de = spot(drag.pile)[drag.i];
    const acha = (x: number, y: number) => [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find((p) => { const q = lugar(p); return x >= q.x - gap / 2 && x <= q.x + cw + gap / 2 && y >= q.y - gap && (p >= 6 || y <= q.y + ch + gap); }) ?? -1;
    let to = acha(px, py); if (to < 0 || to === drag.pile) to = acha(de.x + drag.dx + cw / 2, de.y + drag.dy + ch * 0.3);
    if (to < 0 || !move(drag.pile, drag.i, to)) play('no');
  };
  const restart = () => { setGame(deal()); setPast([]); setSel(null); setSecs(0); play('card'); };
  const slot = (p: number, label: string, onClick: () => void) => (
    <button key={p} type="button" className="pc-slot" style={{ left: lugar(p).x, top: lugar(p).y }} onClick={onClick} aria-label={label}>
      {p === 0 ? <RotateCcw aria-hidden /> : p >= 2 && p <= 5 ? 'A' : p >= 6 ? 'K' : ''}
    </button>
  );
  // Ordem fixa no DOM (por carta) para o CSS animar o deslocamento.
  const cards = game.piles.flatMap((pile, p) => { const at = spot(p); return pile.map((c, i) => ({ c, p, i, ...at[i] })); })
    .sort((a, b) => a.c.s * 13 + a.c.r - (b.c.s * 13 + b.c.r));

  return (
    <div className="jx-game pc">
      <div className="pc-bar">
        <span><small>Tempo</small>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</span>
        <span><small>Jogadas</small>{game.moves}</span>
        <span><small>Guardadas</small>{saved}/52</span>
        <button type="button" disabled={!past.length} onClick={() => { setGame(past[past.length - 1]); setPast(past.slice(0, -1)); setSel(null); play('card'); }}><Undo2 size={16} aria-hidden />Desfazer</button>
        <button type="button" onClick={restart}><RotateCcw size={16} aria-hidden />Nova partida</button>
      </div>
      <div className="pc-table" data-small={grande} ref={table} style={{ '--cw': `${cw}px`, '--ch': `${ch}px` } as React.CSSProperties}>
        {slot(0, 'Virar o descarte', draw)}
        {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((p) => slot(p, p < 6 ? 'Fundação' : 'Coluna vazia', () => { if (sel) move(sel.pile, sel.i, p); }))}
        {cards.map(({ c, p, i, x, y, ix }) => {
          const dragged = drag?.on && drag.pile === p && i >= drag.i;
          return (
            <button key={`${c.s}-${c.r}`} type="button" className="pc-card" data-up={c.up} data-red={SUITS[c.s].red} data-sel={sel?.pile === p && i >= sel.i} data-drag={dragged}
              style={{ transform: `translate(${x + (dragged ? drag!.dx : 0)}px, ${y + (dragged ? drag!.dy : 0)}px)`, zIndex: (dragged ? 200 : 0) + i + 1, '--ix': `${ix}px` } as React.CSSProperties}
              onPointerDown={(e) => down(e, p, i)} onPointerMove={moving} onPointerUp={drop} onPointerCancel={() => setDrag(null)}
              onClick={(e) => { if (p === 0) draw(); else if (e.detail === 0) tap(p, i); else if (!c.up && sel) tap(p, i); }}
              aria-label={c.up ? `${RANKS[c.r]} de ${SUITS[c.s].name}` : 'Carta virada'}>
              {c.up ? <Face s={c.s} r={c.r} /> : <span className="pc-back"><Shield aria-hidden /></span>}
            </button>
          );
        })}
        {won && <div className="jx-end" style={{ zIndex: 500 }}><h2>Missão cumprida</h2><p>{game.moves} jogadas em {Math.floor(secs / 60)} min.</p><button type="button" onClick={restart}>Jogar de novo</button></div>}
      </div>
    </div>
  );
}
