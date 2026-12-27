import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { BookOpen, Crown, LockOpen, Monitor, RotateCcw, Scale, Users } from 'lucide-react';
import { play as sfx } from './sfx';
import { useJogando, usePausa } from './pausa';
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
const vibra = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* aparelho sem vibração */ } };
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
  // Adversário: computador ou um colega no mesmo aparelho. A escolha abre junto com o jogo.
  const [dupla, setDupla] = useState(false);
  const [escolhe, setEscolhe] = useState(true);
  const [comecou, setComecou] = useState(false);
  const [depth, setDepth] = useState<number>(4);
  // Livre: qualquer peça anda e capturar é escolha. Oficial: regra brasileira.
  const [livre, setLivre] = useState(true);
  // Peça sendo arrastada: deslocamento em relação à casa, em casas.
  const [puxa, setPuxa] = useState<{ x: number; y: number } | null>(null);
  const dedo = useRef<{ i: number; x: number; y: number; id: number; foi: boolean } | null>(null);
  const semClique = useRef(false);
  const { board, turn } = jogo;
  const moves = useMemo(() => legalMoves(board, turn, livre), [board, turn, livre]);
  const igual = useMemo(() => empate(jogo), [jogo]);
  const fim = !moves.length ? (turn === 1 ? 'perdeu' : 'venceu') : igual ? 'empate' : null;
  const pausa = usePausa();
  useJogando(!escolhe && !fim);
  const meu = (dupla || turn === 1) && !escolhe && !fim && !anda;
  const mine = meu ? moves : [];
  const captura = !livre && (mine[0]?.taken.length ?? 0) > 0;
  const opcoes = mine.filter((m) => m.from === sel && trilha.every((q, k) => m.path[k] === q));
  const alvos = new Set(opcoes.flatMap((m) => (livre ? m.path.slice(trilha.length) : m.path.slice(trilha.length, trilha.length + 1))));
  // No modo livre dá para encerrar a captura na casa em que a peça está.
  const parar = livre && trilha.length ? opcoes.find((m) => m.path.length === trilha.length) : undefined;

  // Computador: pensa depois que a peça do jogador parou.
  useEffect(() => {
    if (dupla || escolhe || turn !== -1 || fim || anda || pausa) return;
    const t = window.setTimeout(() => { const m = bestMove(board, -1, depth, livre); if (m) iniciar(m, 0); }, 420);
    return () => window.clearTimeout(t);
  }, [turn, board, depth, livre, fim, anda, dupla, escolhe, pausa]);

  // Cada salto dura um passo; no último, o lance vale no tabuleiro.
  useEffect(() => {
    if (!anda) return;
    const { m, k } = anda;
    const t = window.setTimeout(() => {
      if (k < m.path.length - 1) { sfx('take'); vibra(18); setAnda({ m, k: k + 1 }); return; }
      const n = jogar(jogo, m), to = m.path[k];
      if (Math.abs(n.board[to]) !== Math.abs(board[m.from])) sfx('dama');
      setJogo(n); setAnda(null); setSel(null); setTrilha([]);
    }, PASSO);
    return () => window.clearTimeout(t);
  }, [anda, jogo, board]);

  useEffect(() => { if (fim) sfx(fim === 'empate' ? 'target' : fim === 'venceu' || dupla ? 'win' : 'lose'); }, [fim, dupla]);

  function iniciar(m: Move, k: number) { sfx(m.taken.length ? 'take' : 'move'); vibra(m.taken.length ? 18 : 8); setAviso(''); setAnda({ m, k }); }

  const tap = (i: number) => {
    if (!meu) return;
    if (parar && i === trilha[trilha.length - 1]) return iniciar(parar, trilha.length - 1);
    let resto = opcoes.filter((m) => m.path[trilha.length] === i);
    // Tocar direto na última casa também vale, se só um caminho chega nela.
    if (!resto.length) { const fins = opcoes.filter((m) => m.path[m.path.length - 1] === i); if (fins.length === 1 || (livre && fins.length)) resto = [fins.reduce((a, m) => (m.taken.length > a.taken.length ? m : a))]; }
    if (resto.length === 1) return iniciar(resto[0], trilha.length);
    if (resto.length) { sfx('take'); vibra(18); setAviso(livre ? 'Continue capturando ou toque na peça para parar.' : 'Escolha por onde a captura continua.'); setTrilha([...trilha, i]); return; }
    if (trilha.length) return; // peça tocada, peça jogada: a sequência vai até o fim
    if (mine.some((x) => x.from === i)) { sfx('place'); setSel(i); setAviso(''); return; }
    setSel(null);
    if (board[i] * turn > 0) {
      sfx('no');
      setAviso(!captura ? 'Esta peça está sem saída.' : capturasDe(board, i).length ? 'Outra peça captura mais: jogue com a marcada.' : 'Captura obrigatória: jogue com a peça marcada.');
    }
  };
  // Arrastar: a peça segue o dedo e cai na casa mais próxima.
  const segura = (e: PointerEvent<HTMLDivElement>) => {
    semClique.current = false;
    if (!meu || e.button) return;
    const i = Number((e.target as HTMLElement).closest<HTMLElement>('[data-i]')?.dataset.i ?? -1);
    if (trilha.length ? i === trilha[trilha.length - 1] : mine.some((m) => m.from === i)) dedo.current = { i, x: e.clientX, y: e.clientY, id: e.pointerId, foi: false };
  };
  const arrasta = (e: PointerEvent<HTMLDivElement>) => {
    const d = dedo.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y, lado = e.currentTarget.clientWidth / 8;
    if (!d.foi) {
      if (Math.hypot(dx, dy) < 8) return;
      d.foi = true; e.currentTarget.setPointerCapture(e.pointerId);
      if (!trilha.length) { setSel(d.i); setAviso(''); }
      sfx('place');
    }
    setPuxa({ x: dx / lado, y: dy / lado });
  };
  const larga = (e: PointerEvent<HTMLDivElement>) => {
    const d = dedo.current;
    dedo.current = null; setPuxa(null);
    if (!d?.foi) return;
    semClique.current = true;
    if (e.type === 'pointercancel') return;
    const q = e.currentTarget, r = q.getBoundingClientRect();
    const c = Math.floor(((e.clientX - r.left - q.clientLeft) / q.clientWidth) * 8), l = Math.floor(((e.clientY - r.top - q.clientTop) / q.clientHeight) * 8);
    const i = l * 8 + c;
    if (c < 0 || c > 7 || l < 0 || l > 7 || i === d.i) return;
    if (alvos.has(i)) tap(i); else { sfx('no'); setAviso('Solte em uma das casas verdes.'); }
  };
  const reset = () => { setJogo(novaPartida()); setSel(null); setTrilha([]); setAnda(null); setAviso(''); setRegras(false); setPuxa(null); dedo.current = null; };
  const comeca = (d: boolean) => { reset(); setDupla(d); setEscolhe(false); setComecou(true); sfx('place'); };
  const trocaModo = () => { setLivre(!livre); if (!anda) { setSel(null); setTrilha([]); } setAviso(''); sfx('place'); };
  const nivel = LEVELS.findIndex(([, d]) => d === depth);
  const count = (s: Side) => board.filter((p) => p * s > 0).length;

  const maior = mine[0]?.taken.length ?? 0;
  const nome = (s: Side) => (dupla ? (s === 1 ? 'Jogador 1' : 'Jogador 2') : s === 1 ? 'Você' : 'Computador');
  const vez = dupla ? `Vez do ${nome(turn)}` : 'Sua vez';
  const status = escolhe && !comecou ? 'Escolha o adversário' : fim === 'empate' ? 'Empate' : fim ? (dupla ? `${nome(fim === 'venceu' ? 1 : -1)} venceu` : fim === 'venceu' ? 'Você venceu' : 'O computador venceu')
    : aviso || (!dupla && turn === -1 ? 'Computador jogando…' : livre ? (mine.some((m) => m.taken.length) ? `${vez}: dá para capturar` : vez) : maior ? `${dupla ? `${nome(turn)}: c` : 'C'}aptura obrigatória${maior > 1 ? `, ${maior} peças` : ''}` : vez);

  // Onde cada peça aparece agora, contando a sequência em andamento.
  const caminho = anda ? anda.m.path.slice(0, anda.k + 1) : trilha;
  const origem = anda ? anda.m.from : trilha.length ? sel : null;
  const feito = anda?.m ?? opcoes[0];
  const mortas = new Set(origem !== null && feito ? feito.taken.slice(0, caminho.length) : []);
  const pecas = board.map((p, i) => ({ id: jogo.ids[i], p, i })).filter((x) => x.p).sort((a, b) => a.id - b.id);
  // Efeitos: faíscas onde caiu a peça capturada e onda onde a jogada terminou.
  const pego = anda?.m.taken[anda.k] ?? (trilha.length ? feito?.taken[trilha.length - 1] : undefined);
  const pouso = jogo.ultimo && !anda ? jogo.ultimo.path[jogo.ultimo.path.length - 1] : null;
  const rastro = new Set(jogo.ultimo && !anda ? [jogo.ultimo.from, ...jogo.ultimo.path] : []);

  // Barra de cada jogador: nome e as pedras que já capturou.
  const lado = (s: Side) => {
    const pegas = 12 - count(s === 1 ? -1 : 1);
    return (
      <div className="dm-lado" data-vez={!fim && turn === s}>
        <b>{nome(s)}</b>
        <span role="img" aria-label={`${pegas} capturadas`}>{Array.from({ length: pegas }, (_, i) => <i key={i} data-side={s === 1 ? 'cpu' : 'me'} />)}</span>
        <strong>{count(s)}</strong>
      </div>
    );
  };

  return (
    <div className="jx-game dm" data-rank={depth} data-dupla={dupla}>
      <div className="jx-tools">
        <p role="status" data-aviso={!!aviso}>{status}</p>
        {!dupla && LEVELS.map(([name, d]) => <button key={name} type="button" className="dm-nivel" aria-pressed={depth === d} onClick={() => setDepth(d)}>{name}</button>)}
        {dupla ? <button type="button" className="dm-acao" onClick={() => setEscolhe(true)}><Users size={16} aria-hidden />Em dupla</button>
          : <button type="button" className="dm-ciclo" onClick={() => setDepth(LEVELS[(nivel + 1) % 3][1])} aria-label={`Nível ${LEVELS[nivel][0]}. Tocar para mudar`}><small>Nível</small>{LEVELS[nivel][0]}</button>}
        <button type="button" className="dm-acao dm-modo" aria-pressed={livre} onClick={trocaModo} aria-label={livre ? 'Movimento livre ligado' : 'Regra oficial ligada'}>{livre ? <LockOpen size={16} aria-hidden /> : <Scale size={16} aria-hidden />}{livre ? 'Livre' : 'Oficial'}</button>
        <button type="button" className="dm-acao" aria-expanded={regras} onClick={() => setRegras(!regras)}><BookOpen size={16} aria-hidden />Regras</button>
        <button type="button" className="dm-acao" onClick={() => { setRegras(false); setEscolhe(true); }}><RotateCcw size={16} aria-hidden />Nova<span className="dm-longo">&nbsp;partida</span></button>
      </div>
      {lado(-1)}
      <div className="jx-board" data-rank={depth} data-abalo={!!anda && anda.m.taken.length > 1 && anda.k > 0} onPointerDown={segura} onPointerMove={arrasta} onPointerUp={larga} onPointerCancel={larga}>
        {board.map((p, i) => {
          const r = Math.floor(i / 8), c = i % 8, dark = (r + c) % 2 === 1;
          return (
            <button key={i} data-i={i} type="button" className="jx-sq" data-dark={dark} data-sel={sel === i && !anda} data-can={mine.some((m) => m.from === i)} data-target={alvos.has(i)} data-rastro={rastro.has(i)} disabled={!dark} onClick={() => { if (semClique.current) { semClique.current = false; return; } tap(i); }}
              aria-label={`Casa ${casa(i)}${p ? `, ${Math.abs(p) === 2 ? 'dama' : 'pedra'} ${dupla ? `do ${nome(p > 0 ? 1 : -1)}` : p > 0 ? 'sua' : 'do computador'}` : ''}`}>
              {c === 0 && <small className="dm-num" aria-hidden>{8 - r}</small>}{r === 7 && <small className="dm-letra" aria-hidden>{'abcdefgh'[c]}</small>}
            </button>
          );
        })}
        <div className="dm-pecas" aria-hidden>
          {pecas.map(({ id, p, i }) => {
            const movendo = i === origem && caminho.length > 0, onde = movendo ? caminho[caminho.length - 1] : i, dama = Math.abs(p) === 2, solta = !!puxa && sel === i;
            return (
              <span key={id} style={solta ? { transform: `translate(${((onde % 8) + puxa.x) * 100}%, ${(Math.floor(onde / 8) + puxa.y) * 100}%)` } : lugar(onde)} data-puxa={solta} data-anda={movendo} data-sel={sel === i} data-morta={mortas.has(i)} data-pode={captura && sel === null && mine.some((m) => m.from === i)}>
                <i key={`${caminho.length}${movendo}${dama}`} data-side={p > 0 ? 'me' : 'cpu'} data-dama={dama}>{dama ? <Crown fill="currentColor" /> : <Insignia depth={depth} />}</i>
              </span>
            );
          })}
          {pouso !== null && <b key={`p${jogo.ids[pouso]}-${pouso}`} className="dm-pouso" style={lugar(pouso)} />}
          {pego !== undefined && <b key={`f${pego}`} className="dm-faiscas" style={lugar(pego)}>{Array.from({ length: 12 }, (_, k) => <i key={k} style={{ '--i': k } as CSSProperties} />)}</b>}
        </div>
        {parar && <button type="button" className="dm-parar" onClick={() => iniciar(parar, trilha.length - 1)}>Parar aqui</button>}
        {fim && !anda && (
          <div className="jx-end dm-fim" role="alertdialog" aria-label={status} data-fim={fim}>
            {(fim === 'venceu' || (dupla && fim !== 'empate')) && <div className="dm-festa" aria-hidden>{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</div>}
            <h2>{status}</h2>
            <p>{fim === 'empate' ? igual : dupla ? `${nome(turn)} ficou sem lances. Restaram ${count(turn === 1 ? -1 : 1)} peças de quem venceu.` : fim === 'venceu' ? `O computador ficou sem lances. Restaram ${count(1)} peças suas.` : 'Você ficou sem lances.'}</p>
            <button type="button" onClick={reset}>Jogar de novo</button>
            <button type="button" className="dm-outro" onClick={() => setEscolhe(true)}>Trocar adversário</button>
          </div>
        )}
        {escolhe && (
          <div className="jx-end dm-escolhe" role="dialog" aria-label="Nova partida">
            <h2>Contra quem você vai jogar?</h2>
            <div className="dm-rivais">
              <button type="button" onClick={() => comeca(false)}><Monitor size={30} aria-hidden /><b>Computador</b><small>Nível {LEVELS[nivel][0]}</small></button>
              <button type="button" onClick={() => comeca(true)}><Users size={30} aria-hidden /><b>Outro jogador</b><small>No mesmo aparelho</small></button>
            </div>
            <div className="dm-forca" role="group" aria-label="Nível do computador">{LEVELS.map(([name, d]) => <button key={name} type="button" aria-pressed={depth === d} onClick={() => { setDepth(d); sfx('place'); }}>{name}</button>)}</div>
            {comecou && !fim && <button type="button" className="dm-outro" onClick={() => setEscolhe(false)}>Continuar a partida</button>}
          </div>
        )}
        {regras && (
          <div className="jx-end dm-regras" role="dialog" aria-label="Regras da dama">
            <h2>{livre ? 'Movimento livre' : 'Dama brasileira'}</h2>
            {livre ? <ul>
              <li><b>Todas as peças</b> estão liberadas: toque ou arraste a que quiser.</li>
              <li><b>Pedra</b> anda uma casa na diagonal, para a frente ou para trás.</li>
              <li><b>Dama</b> anda e captura a qualquer distância na diagonal.</li>
              <li><b>Capturar é escolha sua</b>, e você para a sequência quando quiser.</li>
              <li><b>Vira dama</b> a pedra que termina o lance na última linha.</li>
              <li>Os dois lados jogam com as mesmas regras. Para a regra brasileira, toque em <b>Livre</b> e mude para <b>Oficial</b>.</li>
            </ul> : <ul>
              <li><b>Pedra</b> anda uma casa para a frente, na diagonal, e captura para a frente e para trás.</li>
              <li><b>Dama</b> anda e captura a qualquer distância na diagonal.</li>
              <li><b>Capturar é obrigatório.</b> Entre várias capturas, vale a que leva mais peças.</li>
              <li><b>Vira dama</b> a pedra que termina o lance na última linha. Se só passar por ela capturando, continua pedra.</li>
              <li><b>Vence</b> quem deixa o outro sem peças ou sem lances.</li>
              <li><b>Empata</b> com 20 lances só de damas, posição repetida três vezes ou 5 lances em final de poucas peças.</li>
            </ul>}
            <button type="button" onClick={() => setRegras(false)}>Voltar ao jogo</button>
          </div>
        )}
      </div>
      {lado(1)}
    </div>
  );
}
