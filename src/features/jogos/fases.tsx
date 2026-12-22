/** Os jogos de cada área. Cada um termina chamando onEnd com 0 (não cumpriu) a 3 estrelas. */
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as PE } from 'react';
import { Apple, Beef, BookOpen, Cable, Coffee, Croissant, CupSoda, Flashlight, Hammer, KeyRound, Lock, Milk, Radio, Salad, ShieldCheck, Smartphone, Soup, User, Wheat, Flame, Grid3x3, Droplets, Sprout } from 'lucide-react';
import { embaralhar, porErros, porTempo } from './plantao';
import { play } from './sfx';
import viatura from '@/assets/abertura/viatura.webp';
import mapa from '@/assets/jogos/unidade.webp';

export type FaseProps = { onEnd: (estrelas: number, resumo: string) => void };
type Icone = typeof Apple;
const rnd = (n: number) => Math.floor(Math.random() * n);

/** Cronômetro regressivo; `fim` é chamado uma vez quando zera. */
function useTempo(total: number, fim: () => void) {
  const [t, setT] = useState(total);
  const end = useRef(fim); end.current = fim;
  const done = useRef(false);
  useEffect(() => {
    const id = window.setInterval(() => { if (!document.hidden) setT((v) => Math.max(0, +(v - 0.1).toFixed(1))); }, 100);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => { if (t <= 0 && !done.current) { done.current = true; end.current(); } }, [t]);
  return [t, setT] as const;
}
const Barra = ({ t, total, texto }: { t: number; total: number; texto: string }) => (
  <div className="fz-barra"><b>{texto}</b><i><i style={{ width: `${(t / total) * 100}%` }} data-low={t < total * 0.25} /></i><span>{Math.ceil(t)}s</span></div>
);
export const recorte = (room: number): CSSProperties => ({ backgroundImage: `url(${mapa})`, backgroundSize: '430% 320%', backgroundPosition: `${((room % 4) / 3) * 100}% ${(Math.floor(room / 4) / 2) * 100}%` });

/* 1. Rendição: repetir a ordem do material. */
const MATERIAL: [string, Icone][] = [['Livro', BookOpen], ['Chaves', KeyRound], ['Rádio', Radio], ['Lanterna', Flashlight], ['Cadeados', Lock], ['Coletes', ShieldCheck]];
function Rendicao({ onEnd }: FaseProps) {
  const [seq, setSeq] = useState(() => [rnd(6), rnd(6), rnd(6)]);
  const [luz, setLuz] = useState(-1);
  const [vez, setVez] = useState(false);
  const [pos, setPos] = useState(0);
  const [erros, setErros] = useState(0);
  const [volta, setVolta] = useState(0);
  useEffect(() => {
    setVez(false); setPos(0);
    const ids = seq.flatMap((m, i) => [window.setTimeout(() => { setLuz(m); play('card'); }, 700 + i * 800), window.setTimeout(() => setLuz(-1), 700 + i * 800 + 520)]);
    ids.push(window.setTimeout(() => setVez(true), 700 + seq.length * 800));
    return () => ids.forEach(window.clearTimeout);
  }, [seq, volta]);
  const tocar = (m: number) => {
    if (!vez) return;
    if (m !== seq[pos]) {
      play('no'); const e = erros + 1; setErros(e);
      if (e >= 4) onEnd(0, 'A passagem de serviço saiu trocada.'); else setVolta((v) => v + 1);
      return;
    }
    play('target'); setLuz(m); window.setTimeout(() => setLuz(-1), 200);
    if (pos + 1 < seq.length) setPos(pos + 1);
    else if (seq.length >= 6) onEnd(porErros(erros), `Serviço passado com ${erros} erro(s).`);
    else setSeq([...seq, rnd(6)]);
  };
  return (
    <div className="fz">
      <p className="fz-dica" role="status">{vez ? `Sua vez: ${pos} de ${seq.length}` : 'Observe a ordem'} <small>Rodada {seq.length - 2} de 4</small></p>
      <div className="fz-grade fz-3">
        {MATERIAL.map(([n, I], m) => <button key={n} type="button" className="fz-peca" data-luz={luz === m} disabled={!vez} onClick={() => tocar(m)}><I size={38} aria-hidden />{n}</button>)}
      </div>
    </div>
  );
}

/* 2. Refeições: montar a bandeja do pedido. */
const COMIDA: [string, Icone][] = [['Pão', Croissant], ['Café', Coffee], ['Leite', Milk], ['Arroz', Wheat], ['Feijão', Soup], ['Carne', Beef], ['Salada', Salad], ['Suco', CupSoda], ['Fruta', Apple]];
const pedido = () => embaralhar([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3).sort();
function Refeicao({ onEnd }: FaseProps) {
  const [quer, setQuer] = useState(pedido);
  const [tem, setTem] = useState<number[]>([]);
  const [feitas, setFeitas] = useState(0);
  const [t, setT] = useTempo(45, () => onEnd(0, `${feitas} de 8 bandejas servidas.`));
  const tocar = (i: number) => {
    if (tem.includes(i)) return;
    if (!quer.includes(i)) { play('no'); setT((v) => Math.max(0, v - 3)); return; }
    const n = [...tem, i];
    if (n.length < 3) { play('card'); setTem(n); return; }
    play('win'); setTem([]); setQuer(pedido()); setFeitas(feitas + 1);
    if (feitas + 1 >= 8) onEnd(porTempo(t, 45), `8 bandejas servidas com ${Math.ceil(t)}s de folga.`);
  };
  return (
    <div className="fz">
      <Barra t={t} total={45} texto={`Bandeja ${Math.min(8, feitas + 1)} de 8`} />
      <div className="fz-pedido"><span>Pedido</span>{quer.map((i) => { const [n, I] = COMIDA[i]; return <b key={n} data-ok={tem.includes(i)}><I size={26} aria-hidden />{n}</b>; })}</div>
      <div className="fz-grade fz-3">{COMIDA.map(([n, I], i) => <button key={n} type="button" className="fz-peca" data-luz={tem.includes(i)} onClick={() => tocar(i)}><I size={32} aria-hidden />{n}</button>)}</div>
    </div>
  );
}

/* 3. Medicação: o copo certo para a ficha. */
const TAMPAS = [['azul', '#3b82f6'], ['verde', '#22c55e'], ['vermelha', '#ef4444'], ['amarela', '#eab308']] as const;
const TURNOS = ['Manhã', 'Tarde', 'Noite'];
type Copo = [number, number, number];
function fichas(): { certo: Copo; opcoes: Copo[] } {
  const certo: Copo = [1 + rnd(6), rnd(3), rnd(4)];
  const set = new Map([[certo.join(), certo]]);
  while (set.size < 6) { const c = certo.slice() as Copo; const k = rnd(3); c[k] = k === 0 ? 1 + rnd(6) : rnd(k === 1 ? 3 : 4); if (rnd(2)) c[2] = rnd(4); set.set(c.join(), c); }
  return { certo, opcoes: embaralhar([...set.values()]) };
}
function Medicacao({ onEnd }: FaseProps) {
  const [f, setF] = useState(fichas);
  const [ok, setOk] = useState(0);
  const [erros, setErros] = useState(0);
  const [t] = useTempo(50, () => onEnd(0, `${ok} de 10 entregas.`));
  const tocar = (c: Copo) => {
    if (c.join() !== f.certo.join()) { play('no'); setErros(erros + 1); if (erros + 1 >= 3) onEnd(0, 'Três fichas trocadas: a entrega foi suspensa.'); return; }
    play('target'); setOk(ok + 1); setF(fichas());
    if (ok + 1 >= 10) onEnd(porErros(erros), `10 entregas registradas, ${erros} erro(s).`);
  };
  return (
    <div className="fz">
      <Barra t={t} total={50} texto={`Entrega ${Math.min(10, ok + 1)} de 10`} />
      <div className="fz-ficha"><b>Alojamento {f.certo[0]}</b><span>Turno: {TURNOS[f.certo[1]]}</span><span>Tampa {TAMPAS[f.certo[2]][0]}</span></div>
      <div className="fz-grade fz-3">{f.opcoes.map((c) => <button key={c.join()} type="button" className="fz-copo" onClick={() => tocar(c)} aria-label={`Alojamento ${c[0]}, ${TURNOS[c[1]]}, tampa ${TAMPAS[c[2]][0]}`}><i style={{ background: TAMPAS[c[2]][1] }} /><b>Aloj. {c[0]}</b><span>{TURNOS[c[1]]}</span></button>)}</div>
    </div>
  );
}

/* 4. Horta: manter a umidade dos canteiros. */
function Horta({ onEnd }: FaseProps) {
  const [u, setU] = useState(() => Array.from({ length: 9 }, () => 45 + rnd(40)));
  const [perdas, setPerdas] = useState(0);
  const [t] = useTempo(40, () => onEnd(porErros(perdas), `Horta irrigada, ${perdas} canteiro(s) perdido(s).`));
  const vel = useRef(u.map(() => 4 + Math.random() * 7));
  useEffect(() => {
    const id = window.setInterval(() => { if (document.hidden) return; setU((a) => a.map((v, i) => { const n = v - vel.current[i] * 0.2; if (n > 0) return n; setPerdas((p) => p + 1); return 60; })); }, 200);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => { if (perdas >= 5) onEnd(0, 'A horta secou.'); }, [perdas]); // eslint-disable-line react-hooks/exhaustive-deps
  const regar = (i: number) => {
    if (u[i] > 75) { play('no'); setPerdas((p) => p + 1); setU((a) => a.map((v, k) => (k === i ? 60 : v))); return; }
    play('card'); setU((a) => a.map((v, k) => (k === i ? Math.min(100, v + 45) : v)));
  };
  return (
    <div className="fz">
      <Barra t={t} total={40} texto={`Canteiros perdidos: ${perdas} de 5`} />
      <div className="fz-grade fz-3">{u.map((v, i) => <button key={i} type="button" className="fz-canteiro" data-seco={v < 25} data-cheio={v > 75} onClick={() => regar(i)} aria-label={`Canteiro ${i + 1}, umidade ${Math.round(v)}%`}><Sprout size={40} aria-hidden /><Droplets size={16} aria-hidden /><i><i style={{ width: `${v}%` }} /></i></button>)}</div>
    </div>
  );
}

/* 5. Viatura: esfregar a lama. */
function Viatura({ onEnd }: FaseProps) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [limpo, setLimpo] = useState(0);
  const [t] = useTempo(30, () => onEnd(0, `Viatura ${limpo}% limpa.`));
  const acabou = useRef(false), rubbing = useRef(false), celulas = useRef(new Set<number>());
  useEffect(() => {
    const c = cv.current?.getContext('2d');
    if (!c) return;
    c.fillStyle = '#6b4a2b'; c.fillRect(0, 0, 400, 300);
    for (let i = 0; i < 500; i++) { c.fillStyle = ['#4a3019', '#7d5a36', '#59391f', '#8a6a45'][rnd(4)]; c.beginPath(); c.arc(rnd(400), rnd(300), 3 + rnd(20), 0, 7); c.fill(); }
  }, []);
  const esfregar = (e: PE<HTMLCanvasElement>) => {
    if (!rubbing.current || acabou.current) return;
    const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 400, y = ((e.clientY - r.top) / r.height) * 300;
    const c = cv.current!.getContext('2d')!;
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x, y, 30, 0, 7); c.fill();
    for (let gx = 0; gx < 16; gx++) for (let gy = 0; gy < 12; gy++) if (Math.hypot(gx * 25 + 12 - x, gy * 25 + 12 - y) < 30) celulas.current.add(gy * 16 + gx);
    const p = Math.round((celulas.current.size / 192) * 100);
    setLimpo(p);
    if (p >= 95) { acabou.current = true; play('win'); onEnd(porTempo(t, 30), `Viatura limpa com ${Math.ceil(t)}s de folga.`); }
  };
  return (
    <div className="fz">
      <Barra t={t} total={30} texto={`Limpeza ${limpo}%`} />
      <div className="fz-viatura" style={{ backgroundImage: `url(${viatura})` }}>
        <canvas ref={cv} width={400} height={300} aria-label="Viatura com lama. Arraste para limpar." onPointerDown={(e) => { rubbing.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); esfregar(e); }} onPointerMove={esfregar} onPointerUp={() => { rubbing.current = false; }} onPointerCancel={() => { rubbing.current = false; }} />
      </div>
    </div>
  );
}

/* 6. Toalhas: pares. */
const PADRAO = ['#2563eb', '#16a34a', '#dc2626', '#ca8a04', '#7c3aed', '#0891b2', '#db2777', '#ea580c'];
function Toalhas({ onEnd }: FaseProps) {
  const [cartas] = useState(() => embaralhar([...PADRAO.keys(), ...PADRAO.keys()]));
  const [abertas, setAbertas] = useState<number[]>([]);
  const [pares, setPares] = useState<number[]>([]);
  const [t] = useTempo(60, () => onEnd(0, `${pares.length} de 8 pares separados.`));
  const virar = (i: number) => {
    if (abertas.length === 2 || abertas.includes(i) || pares.includes(cartas[i])) return;
    play('card'); const a = [...abertas, i]; setAbertas(a);
    if (a.length < 2) return;
    if (cartas[a[0]] === cartas[a[1]]) {
      const p = [...pares, cartas[i]]; setPares(p); setAbertas([]); play('target');
      if (p.length === 8) onEnd(porTempo(t, 60), `Toalhas distribuídas com ${Math.ceil(t)}s de folga.`);
    } else window.setTimeout(() => setAbertas([]), 650);
  };
  return (
    <div className="fz">
      <Barra t={t} total={60} texto={`Pares ${pares.length} de 8`} />
      <div className="fz-grade fz-4">{cartas.map((c, i) => { const v = abertas.includes(i) || pares.includes(c); return <button key={i} type="button" className="fz-toalha" data-on={v} style={v ? ({ '--c': PADRAO[c] } as CSSProperties) : undefined} onClick={() => virar(i)} aria-label={v ? `Toalha ${c + 1}` : 'Toalha dobrada'}>{v ? c + 1 : ''}</button>; })}</div>
    </div>
  );
}

/* 7. Revista: achar as irregularidades no alojamento. */
const ITENS: [string, Icone][] = [['Celular', Smartphone], ['Isqueiro', Flame], ['Ferramenta', Hammer], ['Fio exposto', Cable], ['Grade com folga', Grid3x3], ['Chave', KeyRound]];
function Revista({ onEnd }: FaseProps) {
  const [alvos] = useState(() => embaralhar(Array.from({ length: 20 }, (_, i) => i)).slice(0, ITENS.length).map((c) => [8 + (c % 4) * 23 + rnd(14), 7 + Math.floor(c / 4) * 18 + rnd(10)]));
  const [achados, setAchados] = useState<number[]>([]);
  const [t, setT] = useTempo(45, () => onEnd(0, `${achados.length} de ${ITENS.length} irregularidades encontradas.`));
  const achar = (i: number) => {
    if (achados.includes(i)) return;
    play('target'); const a = [...achados, i]; setAchados(a);
    if (a.length === ITENS.length) onEnd(porTempo(t, 45), `Revista completa com ${Math.ceil(t)}s de folga.`);
  };
  return (
    <div className="fz">
      <Barra t={t} total={45} texto={`Encontradas ${achados.length} de ${ITENS.length}`} />
      <div className="fz-cena" style={recorte(0)} onPointerDown={() => { play('no'); setT((v) => Math.max(0, v - 2)); }}>
        {ITENS.map(([n, I], i) => <button key={n} type="button" data-on={achados.includes(i)} style={{ left: `${alvos[i][0]}%`, top: `${alvos[i][1]}%` }} onPointerDown={(e) => { e.stopPropagation(); achar(i); }} aria-label={achados.includes(i) ? n : 'Ponto suspeito'}><I size={20} aria-hidden /></button>)}
      </div>
      <ul className="fz-lista">{ITENS.map(([n], i) => <li key={n} data-on={achados.includes(i)}>{n}</li>)}</ul>
    </div>
  );
}

/* 8. Solário: contagem. */
function Solario({ onEnd }: FaseProps) {
  const [rodada, setRodada] = useState(0);
  const [erros, setErros] = useState(0);
  const [turma, setTurma] = useState(() => gente(0));
  const [contando, setContando] = useState(true);
  useEffect(() => { setContando(true); const id = window.setTimeout(() => setContando(false), 6000); return () => window.clearTimeout(id); }, [turma]);
  const responder = (n: number) => {
    const certo = n === turma.length;
    play(certo ? 'target' : 'no');
    const e = erros + (certo ? 0 : 1); setErros(e);
    if (e >= 3) return onEnd(0, 'A contagem não fechou.');
    if (certo && rodada === 2) return onEnd(porErros(e), `Efetivo conferido, ${e} erro(s).`);
    const r = rodada + (certo ? 1 : 0); setRodada(r); setTurma(gente(r));
  };
  const n = turma.length;
  return (
    <div className="fz">
      <p className="fz-dica" role="status">{contando ? 'Conte os adolescentes' : 'Quantos estavam no solário?'} <small>Contagem {rodada + 1} de 3</small></p>
      <div className="fz-cena fz-patio" style={recorte(5)}>{contando && turma.map((p, i) => <span key={i} style={{ '--x0': `${p[0]}%`, '--y0': `${p[1]}%`, '--x1': `${p[2]}%`, '--y1': `${p[3]}%`, animationDuration: `${p[4]}s` } as CSSProperties}><User size={20} aria-hidden /></span>)}</div>
      {!contando && <div className="fz-grade fz-3">{[n - 2, n - 1, n, n + 1, n + 2, n + 3].map((v) => <button key={v} type="button" className="fz-num" onClick={() => responder(v)}>{v}</button>)}</div>}
    </div>
  );
}
function gente(r: number) { const p = () => 5 + rnd(82); return Array.from({ length: 6 + r * 3 + rnd(3) }, () => [p(), p(), p(), p(), 2.2 - r * 0.4 + Math.random()]); }

export const JOGO = { rendicao: Rendicao, refeicao: Refeicao, medicacao: Medicacao, horta: Horta, viatura: Viatura, toalhas: Toalhas, revista: Revista, solario: Solario };
