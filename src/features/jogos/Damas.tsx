import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { BookOpen, Crown, RotateCcw } from 'lucide-react';
import { play as sfx } from './sfx';
import { bestMove, capturasDe, empate, jogar, legalMoves, novaPartida, type Move, type Side } from './damas';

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

const PASSO = 260;
const casa = (i: number) => `${'abcdefgh'[i % 8]}${8 - Math.floor(i / 8)}`;
const lugar = (i: number) => ({ transform: `translate(${(i % 8) * 100}%, ${Math.floor(i / 8) * 100}%)` });

export function Damas() {
  const [jogo, setJogo] = useState(() => novaPartida());
  const [sel, setSel] = useState<number | null>(null);
  // Casas já escolhidas de uma captura em sequência, quando há mais de um caminho.
  const [trilha, setTrilha] = useState<number[]>([]);
  // Lance em andamento: a peça está na casa `path[k]`.
  const [anda, setAnda] = useState<{ m: Move; k: number } | null>(null);
  const [aviso, setAviso] = useState('');
  const [regras, setRegras] = useState(false);
  const [depth, setDepth] = useState<number>(4);
  const { board, turn } = jogo;
  const moves = useMemo(() => legalMoves(board, turn), [board, turn]);
  const igual = useMemo(() => empate(jogo), [jogo]);
  const fim = !moves.length ? (turn === 1 ? 'perdeu' : 'venceu') : igual ? 'empate' : null;
  const meu = turn === 1 && !fim && !anda;
  const mine = meu ? moves : [];
  const captura = (mine[0]?.taken.length ?? 0) > 0;
  const opcoes = mine.filter((m) => m.from === sel && trilha.every((q, k) => m.path[k] === q));
  const alvos = new Set(opcoes.map((m) => m.path[trilha.length]));

  // Computador: pensa depois que a peça do jogador parou.
  useEffect(() => {
    if (turn !== -1 || fim || anda) return;
    const t = window.setTimeout(() => { const m = bestMove(board, -1, depth); if (m) iniciar(m, 0); }, 420);
    return () => window.clearTimeout(t);
  }, [turn, board, depth, fim, anda]);

  // Cada salto dura um passo; no último, o lance vale no tabuleiro.
  useEffect(() => {
    if (!anda) return;
    const { m, k } = anda;
    const t = window.setTimeout(() => {
      if (k < m.path.length - 1) { sfx('take'); setAnda({ m, k: k + 1 }); return; }
      const n = jogar(jogo, m), to = m.path[k];
      if (Math.abs(n.board[to]) !== Math.abs(board[m.from])) sfx('dama');
      setJogo(n); setAnda(null); setSel(null); setTrilha([]);
    }, PASSO);
    return () => window.clearTimeout(t);
  }, [anda, jogo, board]);

  useEffect(() => { if (fim) sfx(fim === 'venceu' ? 'win' : fim === 'perdeu' ? 'lose' : 'target'); }, [fim]);

  function iniciar(m: Move, k: number) { sfx(m.taken.length ? 'take' : 'move'); setAviso(''); setAnda({ m, k }); }

  const tap = (i: number) => {
    if (!meu) return;
    let resto = opcoes.filter((m) => m.path[trilha.length] === i);
    // Tocar direto na última casa também vale, se só um caminho chega nela.
    if (!resto.length) { const fins = opcoes.filter((m) => m.path[m.path.length - 1] === i); if (fins.length === 1) resto = fins; }
    if (resto.length === 1) return iniciar(resto[0], trilha.length);
    if (resto.length) { sfx('take'); setAviso('Escolha por onde a captura continua.'); setTrilha([...trilha, i]); return; }
    if (trilha.length) return; // peça tocada, peça jogada: a sequência vai até o fim
    if (mine.some((x) => x.from === i)) { sfx('place'); setSel(i); setAviso(''); return; }
    setSel(null);
    if (board[i] > 0) {
      sfx('no');
      setAviso(!captura ? 'Esta peça está sem saída.' : capturasDe(board, i).length ? 'Outra peça captura mais: jogue com a marcada.' : 'Captura obrigatória: jogue com a peça marcada.');
    }
  };
  const reset = () => { setJogo(novaPartida()); setSel(null); setTrilha([]); setAnda(null); setAviso(''); setRegras(false); };
  const count = (s: Side) => board.filter((p) => p * s > 0).length;

  const maior = mine[0]?.taken.length ?? 0;
  const status = fim ? { venceu: 'Você venceu', perdeu: 'O computador venceu', empate: 'Empate' }[fim]
    : aviso || (turn === -1 ? 'Computador jogando…' : maior > 1 ? `Captura obrigatória: ${maior} peças` : maior ? 'Captura obrigatória' : 'Sua vez');

  // Onde cada peça aparece agora, contando a sequência em andamento.
  const caminho = anda ? anda.m.path.slice(0, anda.k + 1) : trilha;
  const origem = anda ? anda.m.from : trilha.length ? sel : null;
  const feito = anda?.m ?? opcoes[0];
  const mortas = new Set(origem !== null && feito ? feito.taken.slice(0, caminho.length) : []);
  const pecas = board.map((p, i) => ({ id: jogo.ids[i], p, i })).filter((x) => x.p).sort((a, b) => a.id - b.id);
  const rastro = new Set(jogo.ultimo && !anda ? [jogo.ultimo.from, ...jogo.ultimo.path] : []);

  // Barra de cada jogador: nome e as pedras que já capturou.
  const lado = (s: Side) => {
    const pegas = 12 - count(s === 1 ? -1 : 1);
    return (
      <div className="dm-lado" data-vez={!fim && turn === s}>
        <b>{s === 1 ? 'Você' : 'Computador'}</b>
        <span role="img" aria-label={`${pegas} capturadas`}>{Array.from({ length: pegas }, (_, i) => <i key={i} data-side={s === 1 ? 'cpu' : 'me'} />)}</span>
        <strong>{count(s)}</strong>
      </div>
    );
  };

  return (
    <div className="jx-game dm" data-rank={depth}>
      <div className="jx-tools">
        <p role="status" data-aviso={!!aviso}>{status}</p>
        {LEVELS.map(([name, d]) => <button key={name} type="button" className="dm-nivel" aria-pressed={depth === d} onClick={() => setDepth(d)}>{name}</button>)}
        <button type="button" className="dm-acao" aria-expanded={regras} onClick={() => setRegras(!regras)}><BookOpen size={16} aria-hidden />Regras</button>
        <button type="button" className="dm-acao" onClick={reset}><RotateCcw size={16} aria-hidden />Nova partida</button>
      </div>
      {lado(-1)}
      <div className="jx-board" data-rank={depth}>
        {board.map((p, i) => {
          const r = Math.floor(i / 8), c = i % 8, dark = (r + c) % 2 === 1;
          return (
            <button key={i} type="button" className="jx-sq" data-dark={dark} data-sel={sel === i && !anda} data-can={mine.some((m) => m.from === i)} data-target={alvos.has(i)} data-rastro={rastro.has(i)} disabled={!dark} onClick={() => tap(i)}
              aria-label={`Casa ${casa(i)}${p ? `, ${Math.abs(p) === 2 ? 'dama' : 'pedra'} ${p > 0 ? 'sua' : 'do computador'}` : ''}`}>
              {c === 0 && <small className="dm-num" aria-hidden>{8 - r}</small>}{r === 7 && <small className="dm-letra" aria-hidden>{'abcdefgh'[c]}</small>}
            </button>
          );
        })}
        <div className="dm-pecas" aria-hidden>
          {pecas.map(({ id, p, i }) => {
            const movendo = i === origem && caminho.length > 0, onde = movendo ? caminho[caminho.length - 1] : i, dama = Math.abs(p) === 2;
            return (
              <span key={id} style={lugar(onde)} data-anda={movendo} data-sel={sel === i} data-morta={mortas.has(i)} data-pode={captura && sel === null && mine.some((m) => m.from === i)}>
                <i key={`${caminho.length}${movendo}${dama}`} data-side={p > 0 ? 'me' : 'cpu'} data-dama={dama}>{dama ? <Crown fill="currentColor" /> : <Insignia depth={depth} />}</i>
              </span>
            );
          })}
        </div>
        {fim && !anda && (
          <div className="jx-end dm-fim" role="alertdialog" aria-label={status} data-fim={fim}>
            {fim === 'venceu' && <div className="dm-festa" aria-hidden>{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</div>}
            <h2>{status}</h2>
            <p>{fim === 'empate' ? igual : fim === 'venceu' ? `O computador ficou sem lances. Restaram ${count(1)} peças suas.` : 'Você ficou sem lances.'}</p>
            <button type="button" onClick={reset}>Jogar de novo</button>
          </div>
        )}
        {regras && (
          <div className="jx-end dm-regras" role="dialog" aria-label="Regras da dama brasileira">
            <h2>Dama brasileira</h2>
            <ul>
              <li><b>Pedra</b> anda uma casa para a frente, na diagonal, e captura para a frente e para trás.</li>
              <li><b>Dama</b> anda e captura a qualquer distância na diagonal.</li>
              <li><b>Capturar é obrigatório.</b> Entre várias capturas, vale a que leva mais peças.</li>
              <li><b>Vira dama</b> a pedra que termina o lance na última linha. Se só passar por ela capturando, continua pedra.</li>
              <li><b>Vence</b> quem deixa o outro sem peças ou sem lances.</li>
              <li><b>Empata</b> com 20 lances só de damas, posição repetida três vezes ou 5 lances em final de poucas peças.</li>
            </ul>
            <button type="button" onClick={() => setRegras(false)}>Voltar ao jogo</button>
          </div>
        )}
      </div>
      {lado(1)}
    </div>
  );
}
