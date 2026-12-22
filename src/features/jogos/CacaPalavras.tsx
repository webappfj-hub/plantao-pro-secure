import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { line, makePuzzle } from './caca';

const LABEL: Record<string, string> = { PLANTAO: 'PLANTÃO', SEGURANCA: 'SEGURANÇA', RENDICAO: 'RENDIÇÃO', PERIMETRO: 'PERÍMETRO', CUSTODIA: 'CUSTÓDIA', RADIO: 'RÁDIO' };

export function CacaPalavras() {
  const [hard, setHard] = useState(false);
  const [puzzle, setPuzzle] = useState(() => makePuzzle(false));
  const [start, setStart] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [found, setFound] = useState<{ word: string; cells: number[] }[]>([]);
  const [secs, setSecs] = useState(0);
  const done = found.length === puzzle.words.length;

  useEffect(() => {
    if (done) return;
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [done, puzzle]);

  const restart = (h = hard) => { setHard(h); setPuzzle(makePuzzle(h)); setFound([]); setStart(null); setSecs(0); };
  const tap = (i: number) => {
    if (start === null) return setStart(i);
    const cells = line(start, i);
    const text = cells.map((c) => puzzle.grid[c]).join('');
    const word = puzzle.words.find((w) => w === text || w === [...text].reverse().join(''));
    if (word && !found.some((f) => f.word === word)) setFound([...found, { word, cells }]);
    setStart(null); setOver(null);
  };
  const hit = new Set(found.flatMap((f) => f.cells));
  const picking = new Set(start === null ? [] : over === null ? [start] : line(start, over));

  return (
    <div className="jx-game">
      <div className="jx-tools">
        <p role="status">{done ? 'Todas encontradas!' : `${found.length} de ${puzzle.words.length}`}</p>
        <span>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')} · toque na primeira e na última letra</span>
        <button type="button" aria-pressed={!hard} onClick={() => restart(false)}>Fácil</button>
        <button type="button" aria-pressed={hard} onClick={() => restart(true)}>Difícil</button>
        <button type="button" onClick={() => restart()}><RotateCcw size={16} aria-hidden />Novo quadro</button>
      </div>
      <div className="jx-hunt">
        <div className="jx-letters">
          {puzzle.grid.map((l, i) => <button key={i} type="button" data-hit={hit.has(i)} data-pick={picking.has(i)} onClick={() => tap(i)} onMouseEnter={() => setOver(i)}>{l}</button>)}
        </div>
        <ul>{puzzle.words.map((w) => <li key={w} data-found={found.some((f) => f.word === w)}>{LABEL[w] ?? w}</li>)}</ul>
      </div>
    </div>
  );
}
