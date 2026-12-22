import { useState } from 'react';
import { RadioTower, RotateCcw, Shield, Siren, Star, Undo2 } from 'lucide-react';

/** Paciência clássica. Naipes do plantão: Escudo e Rádio (escuros), Estrela e Sirene (vermelhos). */
const SUITS = [{ Icon: Shield, name: 'Escudo', red: false }, { Icon: Star, name: 'Estrela', red: true }, { Icon: RadioTower, name: 'Rádio', red: false }, { Icon: Siren, name: 'Sirene', red: true }];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
type Card = { s: number; r: number; up: boolean };
type State = { piles: Card[][]; moves: number }; // 0 monte, 1 descarte, 2-5 fundações, 6-12 colunas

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

export function Paciencia() {
  const [game, setGame] = useState(deal);
  const [past, setPast] = useState<State[]>([]);
  const [sel, setSel] = useState<{ pile: number; i: number } | null>(null);
  const won = game.piles.slice(2, 6).every((p) => p.length === 13);
  const saved = game.piles.slice(2, 6).reduce((t, p) => t + p.length, 0);
  const commit = (piles: Card[][]) => { setPast([...past.slice(-60), game]); setGame({ piles, moves: game.moves + 1 }); setSel(null); };

  const move = (from: number, i: number, to: number) => {
    const cards = game.piles[from].slice(i);
    if (from === to || !cards.length || !fits(to, game.piles[to], cards[0], cards.length)) return false;
    const piles = game.piles.map((p) => p.slice());
    piles[from] = piles[from].slice(0, i);
    piles[to].push(...cards);
    const last = piles[from][piles[from].length - 1];
    if (from >= 6 && last && !last.up) piles[from][piles[from].length - 1] = { ...last, up: true };
    commit(piles);
    return true;
  };
  const draw = () => {
    const [stock, waste] = game.piles;
    if (!stock.length && !waste.length) return;
    const piles = game.piles.slice();
    if (stock.length) { piles[0] = stock.slice(0, -1); piles[1] = [...waste, { ...stock[stock.length - 1], up: true }]; }
    else { piles[0] = waste.slice().reverse().map((c) => ({ ...c, up: false })); piles[1] = []; }
    commit(piles);
  };
  /** Toque na carta: move a seleção para cá; senão, seleciona. Tocar de novo manda para a fundação ou outra coluna. */
  const tap = (pile: number, i: number) => {
    if (sel && sel.pile !== pile && move(sel.pile, sel.i, pile)) return;
    const card = game.piles[pile][i];
    if (!card?.up) return setSel(null);
    if (sel?.pile === pile && sel.i === i) {
      for (const to of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) if (move(pile, i, to)) return;
      return setSel(null);
    }
    setSel({ pile, i });
  };
  const view = (pile: number, i: number) => {
    const c = game.piles[pile][i], { Icon, name, red } = SUITS[c.s];
    if (!c.up) return <span key={i} className="jx-card" data-back><Shield aria-hidden /></span>;
    return (
      <button key={i} type="button" className="jx-card" data-red={red} data-sel={sel?.pile === pile && i >= sel.i} onClick={() => tap(pile, i)} aria-label={`${RANKS[c.r]} de ${name}`}>
        <b>{RANKS[c.r]}<Icon aria-hidden /></b><Icon aria-hidden className="jx-mid" />
      </button>
    );
  };
  const slot = (pile: number, label: string, onClick: () => void) => <button type="button" className="jx-card" data-slot onClick={onClick} aria-label={label}>{label.length < 3 ? label : ''}</button>;
  const restart = () => { setGame(deal()); setPast([]); setSel(null); };

  return (
    <div className="jx-game jx-three">
      <aside className="jx-panel">
        <h2>Placar</h2>
        <dl>
          <div><dt>Jogadas</dt><dd>{game.moves}</dd></div>
          <div><dt>Cartas guardadas</dt><dd>{saved} de 52</dd></div>
          <div><dt>No monte</dt><dd>{game.piles[0].length}</dd></div>
        </dl>
        <i className="jx-bar"><u style={{ width: `${(saved / 52) * 100}%` }} /></i>
        {won && <p role="status"><b>Missão cumprida!</b></p>}
        <button type="button" className="jx-wide" disabled={!past.length} onClick={() => { setGame(past[past.length - 1]); setPast(past.slice(0, -1)); setSel(null); }}><Undo2 size={16} aria-hidden />Desfazer</button>
        <button type="button" className="jx-wide" onClick={restart}><RotateCcw size={16} aria-hidden />Nova partida</button>
      </aside>
      <div className="jx-table">
        <div className="jx-row">
          <button type="button" className="jx-card" data-back={game.piles[0].length > 0} data-slot={!game.piles[0].length} onClick={draw} aria-label="Comprar carta">{game.piles[0].length ? <Shield aria-hidden /> : <RotateCcw aria-hidden />}</button>
          <div>{game.piles[1].length ? view(1, game.piles[1].length - 1) : <span className="jx-card" data-slot />}</div>
          <span />
          {[2, 3, 4, 5].map((p) => <div key={p}>{game.piles[p].length ? view(p, game.piles[p].length - 1) : slot(p, 'A', () => sel && move(sel.pile, sel.i, p))}</div>)}
        </div>
        <div className="jx-row jx-cols">
          {[6, 7, 8, 9, 10, 11, 12].map((p) => <div key={p} className="jx-col">{game.piles[p].length ? game.piles[p].map((_, i) => view(p, i)) : slot(p, 'Coluna vazia', () => sel && move(sel.pile, sel.i, p))}</div>)}
        </div>
      </div>
      <aside className="jx-panel">
        <h2>Naipes do plantão</h2>
        <ul className="jx-suits">{SUITS.map(({ Icon, name, red }) => <li key={name} data-red={red}><Icon size={20} aria-hidden />{name}</li>)}</ul>
        <h2>Como jogar</h2>
        <p>Toque na carta e depois no destino. Dois toques movem sozinho.</p>
        <p>Nas colunas, alterne escuro e vermelho, do K para baixo. Guarde cada naipe começando pelo A.</p>
      </aside>
    </div>
  );
}
