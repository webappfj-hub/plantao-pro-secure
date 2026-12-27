import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { LayoutGrid, Lightbulb, Monitor, Palette, RotateCcw, Star, Users } from 'lucide-react';
import { play as sfx } from './sfx';
import { useJogando, usePausa } from './pausa';
import { FORCA, joga, NIVEIS, nova, pensa, podeEm, resultado, TIPOS, vaiSumir, type Lado, type Tipo, type Velha as Jogo } from './velha';
import './velha.css';

const TEMAS = [['plantao', 'Plantão'], ['neon', 'Neon'], ['caderno', 'Caderno'], ['lousa', 'Lousa'], ['marmore', 'Mármore'], ['poente', 'Poente']] as const;
type Tema = (typeof TEMAS)[number][0];
type Salvo = { tema: Tema; est: number[]; nomes: [string, string]; colega: boolean };
const KEY = 'plantaopro_velha_v1';
const PADRAO: Salvo = { tema: 'plantao', est: [], nomes: ['', ''], colega: false };
function ler(): Salvo {
  try {
    const s = { ...PADRAO, ...JSON.parse(localStorage.getItem(KEY) || '{}') } as Salvo;
    return TEMAS.some(([t]) => t === s.tema) && Array.isArray(s.est) && Array.isArray(s.nomes) ? s : PADRAO;
  } catch { return PADRAO; }
}
const vibra = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* aparelho sem vibração */ } };
const META = 2; // vitórias para passar de nível

function Marca({ v }: { v: number }) {
  return <svg viewBox="0 0 100 100" className="vl-marca" data-v={v} aria-hidden>{v === 1 ? <><path pathLength={1} d="M22 22 78 78" /><path pathLength={1} d="M78 22 22 78" /></> : <circle pathLength={1} cx="50" cy="50" r="30" transform="rotate(-90 50 50)" />}</svg>;
}
/** Desenho do tabuleiro nos cartões. */
function Mini({ tipo }: { tipo: Tipo }) {
  const n = tipo === 'grande' ? 5 : 3, p = 60 / n, k = tipo === 'super' ? [1, 2] : Array.from({ length: n - 1 }, (_, i) => i + 1);
  return (
    <svg viewBox="0 0 60 60" className="vl-mini" aria-hidden>
      <path d={k.map((i) => `M${i * p} 4V56M4 ${i * p}H56`).join('')} />
      {tipo === 'super' && <path strokeWidth={1} d={[0, 1, 2].flatMap((a) => [0, 1, 2].map((b) => `M${a * 20 + 7.5} ${b * 20 + 4}v12M${a * 20 + 12.5} ${b * 20 + 4}v12M${a * 20 + 4} ${b * 20 + 7.5}h12M${a * 20 + 4} ${b * 20 + 12.5}h12`)).join('')} />}
      {tipo === 'classico' && <><path className="x" d="m5 5 10 10m0-10L5 15" /><circle className="o" cx="30" cy="30" r="6" /><path className="x" d="m45 45 10 10m0-10L45 55" /></>}
      {tipo === 'infinito' && <><path className="x" opacity=".35" d="m5 5 10 10m0-10L5 15" /><circle className="o" cx="30" cy="30" r="6" /><path className="x" d="m45 25 10 10m0-10L45 35" /></>}
      {tipo === 'grande' && <path className="x" d="M6 6 42 42" />}
    </svg>
  );
}
const Estrelas = ({ n }: { n: number }) => <span className="vl-est" role="img" aria-label={`${n} de 3 estrelas`}>{[1, 2, 3].map((k) => <Star key={k} data-on={k <= n} fill="currentColor" aria-hidden />)}</span>;

type Mesa = { tipo: Tipo; nivel: number | null }; // nivel null = contra um colega

export function Velha() {
  const [salvo, setSalvo] = useState(ler);
  const [mesa, setMesa] = useState<Mesa | null>(null);
  const [jogo, setJogo] = useState<Jogo>(() => nova('classico'));
  const [inicio, setInicio] = useState<Lado>(1);
  const [placar, setPlacar] = useState<[number, number]>([0, 0]);
  const [aberto, setAberto] = useState(false); // cartão de fim da rodada
  const [dica, setDica] = useState(-1);
  const [nega, setNega] = useState(-1);
  const usouDica = useRef(false); // cada estrela: vencer, não perder rodada, não pedir dica
  const contada = useRef<Jogo | null>(null);
  const guarda = useCallback((p: Partial<Salvo>) => setSalvo((s) => { const n = { ...s, ...p }; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* vale até fechar */ } return n; }), []);

  const fim = useMemo(() => resultado(jogo), [jogo]);
  const nivel = mesa?.nivel != null ? NIVEIS[mesa.nivel] : null;
  const cpu = !!nivel, meu = !!mesa && !fim && (!cpu || jogo.vez === 1);
  const nomes = cpu ? ['Você', 'Computador'] : [salvo.nomes[0].trim() || 'Jogador X', salvo.nomes[1].trim() || 'Jogador O'];
  const quem = (v: Lado) => nomes[v === 1 ? 0 : 1];
  const passou = !!nivel && placar[0] >= META, caiu = !!nivel && placar[1] >= META, acabou = passou || caiu;

  const zera = (tipo: Tipo, quemComeca: Lado) => { setInicio(quemComeca); setJogo(nova(tipo, quemComeca)); setAberto(false); setDica(-1); setNega(-1); };
  const abre = (m: Mesa) => { sfx('place'); usouDica.current = false; setMesa(m); setPlacar([0, 0]); zera(m.tipo, 1); };
  const outra = () => { if (!mesa) return; sfx('place'); if (acabou) { setPlacar([0, 0]); usouDica.current = false; } zera(mesa.tipo, acabou ? 1 : (-inicio as Lado)); };
  const lanca = useCallback((i: number) => { setDica(-1); setNega(-1); vibra(10); setJogo((j) => { return podeEm(j, i) && !resultado(j) ? joga(j, i) : j; }); }, []);

  const pausa = usePausa();
  useJogando(!!mesa && !fim);
  // Computador: espera a marca do jogador terminar de ser desenhada.
  useEffect(() => {
    if (!nivel || fim || jogo.vez !== -1 || pausa) return;
    const t = window.setTimeout(() => { sfx('move'); lanca(pensa(jogo, nivel.dif)); }, 520);
    return () => window.clearTimeout(t);
  }, [jogo, nivel, fim, lanca, pausa]);

  // Fim da rodada: conta uma vez, mostra a linha e só então abre o cartão.
  useEffect(() => {
    if (!fim || !mesa) return;
    if (contada.current !== jogo) {
      contada.current = jogo;
      const v = fim.v || (nivel?.empate ? 1 : 0);
      sfx(!fim.v ? 'target' : nivel && fim.v === -1 ? 'lose' : 'win'); if (fim.v) vibra([20, 40, 60]);
      if (v) {
        const p: [number, number] = [placar[0] + (v === 1 ? 1 : 0), placar[1] + (v === -1 ? 1 : 0)];
        setPlacar(p);
        if (mesa.nivel != null && p[0] >= META) { const est = salvo.est.slice(); for (let k = 0; k <= mesa.nivel; k++) est[k] ??= 0; est[mesa.nivel] = Math.max(est[mesa.nivel], 3 - p[1] - (usouDica.current ? 1 : 0)); guarda({ est }); }
      }
    }
    const t = window.setTimeout(() => setAberto(true), fim.v ? 1100 : 600);
    return () => window.clearTimeout(t);
  }, [fim, jogo, mesa, nivel, placar, salvo.est, guarda]);

  const toca = (i: number) => {
    if (!meu) return;
    if (podeEm(jogo, i)) { sfx('place'); lanca(i); return; }
    sfx('no'); setNega(i); window.setTimeout(() => setNega((n) => (n === i ? -1 : n)), 350);
  };
  const lado = jogo.tipo === 'grande' ? 5 : 3;
  // Setas andam pelo tabuleiro; no Super, passam de um quadro para o outro.
  const setas = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key], i = Number((e.target as HTMLElement).dataset.i ?? -1);
    if (!d || i < 0) return;
    e.preventDefault();
    const s = jogo.tipo === 'super', n = s ? 9 : lado, q = Math.floor(i / 9), k = i % 9;
    const r = (s ? Math.floor(q / 3) * 3 + Math.floor(k / 3) : Math.floor(i / n)) + d[0], c = (s ? (q % 3) * 3 + (k % 3) : i % n) + d[1];
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    const alvo = s ? (Math.floor(r / 3) * 3 + Math.floor(c / 3)) * 9 + (r % 3) * 3 + (c % 3) : r * n + c;
    e.currentTarget.querySelector<HTMLElement>(`[data-i="${alvo}"]`)?.focus();
  };

  const some = fim ? -1 : vaiSumir(jogo), ultima = jogo.hist[jogo.hist.length - 1];
  const naLinha = new Set(jogo.tipo === 'super' ? [] : fim?.linha);
  const casa = (i: number) => {
    const v = jogo.c[i], onde = jogo.tipo === 'super' ? `quadro ${Math.floor(i / 9) + 1}, casa ${(i % 9) + 1}` : `linha ${Math.floor(i / lado) + 1}, coluna ${(i % lado) + 1}`;
    return <button key={i} type="button" className="vl-casa" data-i={i} data-pode={meu && podeEm(jogo, i)} data-vez={jogo.vez} data-some={i === some} data-ultima={i === ultima} data-ganhou={naLinha.has(i)} data-dica={i === dica} data-nega={i === nega} aria-label={`${onde}: ${v ? (v === 1 ? 'X' : 'O') : 'vazia'}`} onClick={() => toca(i)}>{v !== 0 && <Marca v={v} />}</button>;
  };
  const risco = () => {
    if (!fim?.linha.length) return null;
    const n = lado, p = (i: number) => [(i % n) + 0.5, Math.floor(i / n) + 0.5], [x1, y1] = p(fim.linha[0]), [x2, y2] = p(fim.linha[fim.linha.length - 1]);
    const f = 0.32 / Math.hypot(x2 - x1, y2 - y1), dx = (x2 - x1) * f, dy = (y2 - y1) * f;
    return <svg className="vl-risco" viewBox={`0 0 ${n} ${n}`} data-v={fim.v} aria-hidden><path pathLength={1} d={`M${x1 - dx} ${y1 - dy}L${x2 + dx} ${y2 + dy}`} /></svg>;
  };

  const temas = (
    <div className="vl-temas" role="radiogroup" aria-label="Tema">
      {TEMAS.map(([id, nome]) => <button key={id} type="button" role="radio" aria-checked={salvo.tema === id} data-tema={id} onClick={() => { sfx('place'); guarda({ tema: id }); }}><i aria-hidden><Marca v={1} /><Marca v={-1} /></i><small>{nome}</small></button>)}
    </div>
  );
  const troca = () => { sfx('place'); guarda({ tema: TEMAS[(TEMAS.findIndex(([t]) => t === salvo.tema) + 1) % TEMAS.length][0] }); };
  // Filtro que deixa o traço com cara de lápis ou giz.
  const mao = <svg width="0" height="0" className="vl-def" aria-hidden><filter id="vl-mao"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" /><feDisplacementMap in="SourceGraphic" scale="5" /></filter><filter id="vl-giz"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="8" result="r" /><feColorMatrix in="r" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -3.200 2.5" result="m" /><feComposite in="SourceGraphic" in2="m" operator="in" /></filter></svg>;

  if (!mesa) {
    const proximo = NIVEIS.findIndex((_, i) => !salvo.est[i]);
    return (
      <div className="vl vl-menu" data-tema={salvo.tema}>
        {mao}
        <div className="vl-seg" role="radiogroup" aria-label="Adversário">
          <button type="button" role="radio" aria-checked={!salvo.colega} onClick={() => { sfx('place'); guarda({ colega: false }); }}><Monitor size={19} aria-hidden />Computador</button>
          <button type="button" role="radio" aria-checked={salvo.colega} onClick={() => { sfx('place'); guarda({ colega: true }); }}><Users size={19} aria-hidden />Colega</button>
        </div>
        {salvo.colega ? (
          <div className="vl-colega">
            <div className="vl-nomes">
              {([0, 1] as const).map((k) => <label key={k} data-v={k ? -1 : 1}><Marca v={k ? -1 : 1} /><input value={salvo.nomes[k]} maxLength={14} autoComplete="off" placeholder={k ? 'Jogador O' : 'Jogador X'} aria-label={k ? 'Nome de quem joga com O' : 'Nome de quem joga com X'} onChange={(e) => { const nomes: [string, string] = [...salvo.nomes]; nomes[k] = e.target.value; guarda({ nomes }); }} /></label>)}
            </div>
            <div className="vl-tipos">{(Object.keys(TIPOS) as Tipo[]).map((t) => <button key={t} type="button" onClick={() => abre({ tipo: t, nivel: null })}><Mini tipo={t} /><span><b>{TIPOS[t].nome}</b><small>{TIPOS[t].texto}</small></span></button>)}</div>
          </div>
        ) : (
          <div className="vl-niveis">{NIVEIS.map((n, i) => (
            <button key={n.nome} type="button" data-proximo={i === proximo} onClick={() => abre({ tipo: n.tipo, nivel: i })} aria-label={`Nível ${i + 1}, ${n.nome}, ${TIPOS[n.tipo].nome}, ${FORCA[n.dif]}, ${salvo.est[i] || 0} de 3 estrelas`}>
              <Mini tipo={n.tipo} /><strong>{i + 1}</strong><b>{n.nome}</b><small>{TIPOS[n.tipo].nome}, {FORCA[n.dif].toLowerCase()}</small><Estrelas n={salvo.est[i] || 0} />
            </button>
          ))}</div>
        )}
        {temas}
      </div>
    );
  }

  const status = fim ? (fim.v ? (cpu ? (fim.v === 1 ? 'Você ganhou a rodada' : 'O computador ganhou a rodada') : `${quem(fim.v)} ganhou a rodada`) : 'Empate')
    : cpu && jogo.vez === -1 ? 'Computador jogando…' : cpu ? 'Sua vez' : `${quem(jogo.vez)}, sua vez`;
  const regra = nivel?.empate ? 'Empatar também conta como vitória' : jogo.tipo === 'super' && !fim ? (jogo.alvo < 0 ? 'Jogue em qualquer quadro' : 'Jogue no quadro aceso') : TIPOS[jogo.tipo].texto;
  const ganhas = 3 - placar[1] - (usouDica.current ? 1 : 0);
  const titulo = !acabou ? (fim?.v ? status : 'Empate') : passou ? 'Nível vencido' : 'O computador levou esta';
  return (
    <div className="vl vl-jogo" data-tema={salvo.tema} data-tipo={jogo.tipo}>
      {mao}
      {([1, -1] as const).map((v) => (
        <div key={v} className="vl-lado" data-v={v} data-vez={!fim && jogo.vez === v}>
          <Marca v={v} /><b>{quem(v)}</b>
          {cpu ? <span role="img" aria-label={`${placar[v === 1 ? 0 : 1]} de ${META} vitórias`}>{Array.from({ length: META }, (_, k) => <i key={k} data-on={k < placar[v === 1 ? 0 : 1]} />)}</span> : <strong>{placar[v === 1 ? 0 : 1]}</strong>}
        </div>
      ))}
      <div className="vl-status"><p role="status">{status}</p><small>{regra}</small></div>
      <div className="vl-palco">
        <div className="vl-tab" onKeyDown={setas} style={{ '--n': lado } as CSSProperties}>
          {jogo.tipo === 'super' ? jogo.donos.map((d, q) => (
            <div key={q} className="vl-quadro" data-aceso={!fim && !d && (jogo.alvo < 0 || jogo.alvo === q)} data-dono={d} data-ganhou={fim?.linha.includes(q)}>
              {Array.from({ length: 9 }, (_, k) => casa(q * 9 + k))}
              {(d === 1 || d === -1) && <Marca v={d} />}
            </div>
          )) : jogo.c.map((_, i) => casa(i))}
          {jogo.tipo !== 'super' && <svg className="vl-grade" viewBox={`0 0 ${lado} ${lado}`} aria-hidden><path d={Array.from({ length: lado - 1 }, (_, k) => `M${k + 1} .04V${lado - 0.04}M.04 ${k + 1}H${lado - 0.04}`).join('')} /></svg>}
          {risco()}
        </div>
      </div>
      <div className="vl-acoes">
        <button type="button" onClick={() => { sfx('place'); setMesa(null); }}><LayoutGrid size={20} aria-hidden />{cpu ? 'Níveis' : 'Tabuleiros'}</button>
        {cpu && <button type="button" disabled={!meu} onClick={() => { sfx('target'); usouDica.current = true; setDica(pensa(jogo, 2)); }}><Lightbulb size={20} aria-hidden />Dica</button>}
        <button type="button" onClick={troca} aria-label={`Tema ${TEMAS.find(([t]) => t === salvo.tema)![1]}. Tocar para mudar`}><Palette size={20} aria-hidden />Tema</button>
        <button type="button" onClick={() => { sfx('place'); if (acabou) { setPlacar([0, 0]); usouDica.current = false; } zera(jogo.tipo, inicio); }}><RotateCcw size={20} aria-hidden />Reiniciar</button>
      </div>
      {aberto && fim && (
        <div className="vl-fim" role="alertdialog" aria-label={titulo}>
          {(passou || (!cpu && !!fim.v)) && <div className="vl-festa" aria-hidden>{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</div>}
          <div>
            {passou ? <Estrelas n={ganhas} /> : fim.v ? <Marca v={fim.v} /> : <span className="vl-emp"><Marca v={1} /><Marca v={-1} /></span>}
            <h2>{titulo}</h2>
            <p>{passou ? `${nivel!.nome}: ${placar[0]} a ${placar[1]}` : `${nomes[0]} ${placar[0]} a ${placar[1]} ${nomes[1]}`}</p>
            {passou && ganhas < 3 && <small>Três estrelas: vença sem perder rodada e sem pedir dica.</small>}
            {passou && mesa.nivel! < NIVEIS.length - 1 ? <button type="button" autoFocus onClick={() => abre({ tipo: NIVEIS[mesa.nivel! + 1].tipo, nivel: mesa.nivel! + 1 })}>Próximo nível</button> : <button type="button" autoFocus onClick={outra}>{acabou ? 'Jogar de novo' : 'Próxima rodada'}</button>}
            {acabou && <button type="button" onClick={() => setMesa(null)}>Ver os níveis</button>}
          </div>
        </div>
      )}
    </div>
  );
}
