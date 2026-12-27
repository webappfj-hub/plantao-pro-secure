import { useEffect, useState } from 'react';
import { Check, Lock, RotateCcw } from 'lucide-react';
import { play } from './sfx';
import { useJogando, usePausa } from './pausa';
import { CLUES, LEVELS, line, makePuzzle } from './caca';

const KEY = 'plantaopro_caca_nivel_v1';
const readOpen = () => { try { return Math.min(LEVELS.length - 1, Number(localStorage.getItem(KEY)) || 0); } catch { return 0; } };
const LABEL: Record<string, string> = { PLANTAO: 'PLANTÃO', SEGURANCA: 'SEGURANÇA', RENDICAO: 'RENDIÇÃO', PERIMETRO: 'PERÍMETRO', CUSTODIA: 'CUSTÓDIA', RADIO: 'RÁDIO', OCORRENCIA: 'OCORRÊNCIA', CONTENCAO: 'CONTENÇÃO', RELATORIO: 'RELATÓRIO', CAMERA: 'CÂMERA', PREVENCAO: 'PREVENÇÃO' };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function CacaPalavras() {
  const [open, setOpen] = useState(readOpen); // maior nível liberado
  const [n, setN] = useState(readOpen);
  const [puzzle, setPuzzle] = useState(() => makePuzzle(LEVELS[readOpen()]));
  const [start, setStart] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [found, setFound] = useState<{ word: string; cells: number[] }[]>([]);
  const [left, setLeft] = useState(() => LEVELS[readOpen()].seconds);
  const level = LEVELS[n];
  const won = found.length === puzzle.words.length;
  const lost = !won && left <= 0;

  useJogando(!won && !lost, true);
  const pausa = usePausa();
  useEffect(() => {
    if (won || lost || pausa) return;
    const t = window.setInterval(() => setLeft((s) => s - 1), 1000);
    return () => window.clearInterval(t);
  }, [won, lost, puzzle, pausa]);
  useEffect(() => {
    if (!won || n + 1 <= open || n + 1 >= LEVELS.length) return;
    setOpen(n + 1);
    try { localStorage.setItem(KEY, String(n + 1)); } catch { /* vale até fechar */ }
  }, [won, n, open]);

  const restart = (k = n) => { setN(k); setPuzzle(makePuzzle(LEVELS[k])); setFound([]); setStart(null); setOver(null); setLeft(LEVELS[k].seconds); };
  const tap = (i: number) => {
    if (won || lost) return;
    if (start === null) return setStart(i);
    const cells = line(start, i, puzzle.size);
    const text = cells.map((c) => puzzle.grid[c]).join('');
    const word = puzzle.words.find((w) => w === text || w === [...text].reverse().join(''));
    if (word && !found.some((f) => f.word === word)) { play(found.length + 1 === puzzle.words.length ? 'win' : 'target'); setFound([...found, { word, cells }]); }
    else play('no');
    setStart(null); setOver(null);
  };
  const hit = new Set(found.flatMap((f) => f.cells));
  const picking = new Set(start === null ? [] : over === null ? [start] : line(start, over, puzzle.size));

  return (
    <div className="jx-game jx-three">
      <aside className="jx-panel">
        <h2>Níveis</h2>
        <ol className="jx-levels">
          {LEVELS.map((l, i) => (
            <li key={l.name}>
              <button type="button" disabled={i > open} aria-current={i === n} onClick={() => restart(i)}>
                {i > open ? <Lock size={15} aria-hidden /> : i < open ? <Check size={15} aria-hidden /> : <b>{i + 1}</b>}
                <span>{l.name}<small>{l.count} palavras, {clock(l.seconds)}</small></span>
              </button>
            </li>
          ))}
        </ol>
      </aside>
      <div className="jx-center">
        <div className="jx-time" data-low={left < 45}><b>{clock(Math.max(0, left))}</b><i><u style={{ width: `${(Math.max(0, left) / level.seconds) * 100}%` }} /></i><span>{found.length} de {puzzle.words.length}</span></div>
        <div className="jx-letters" style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}>
          {puzzle.grid.map((l, i) => <button key={i} type="button" data-hit={hit.has(i)} data-pick={picking.has(i)} onClick={() => tap(i)} onMouseEnter={() => setOver(i)}>{l}</button>)}
        </div>
        {(won || lost) && (
          <div className="jx-end" role="alertdialog">
            <h2>{won ? 'Missão cumprida' : 'Tempo esgotado'}</h2>
            <p>{won ? `${clock(level.seconds - left)} no nível ${level.name}.` : 'Tente um quadro novo neste nível.'}</p>
            {won && n + 1 < LEVELS.length && <button type="button" onClick={() => restart(n + 1)}>Ir para {LEVELS[n + 1].name}</button>}
            <button type="button" onClick={() => restart()}>Jogar de novo</button>
          </div>
        )}
      </div>
      <aside className="jx-panel">
        <h2>{level.clues ? 'Pistas' : 'Palavras'}</h2>
        <ul className="jx-words" data-clues={!!level.clues}>
          {puzzle.words.map((w) => { const ok = found.some((f) => f.word === w); return <li key={w} data-found={ok}>{level.clues && !ok ? `${CLUES[w]} (${w.length})` : LABEL[w] ?? w}</li>; })}
        </ul>
        <p>Toque na primeira e na última letra.</p>
        <button type="button" className="jx-wide" onClick={() => restart()}><RotateCcw size={16} aria-hidden />Novo quadro</button>
      </aside>
    </div>
  );
}
