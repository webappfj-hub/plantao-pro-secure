import { useCallback, useEffect, useRef, useState } from 'react';
import { MessagesSquare, RotateCw, Square, Target, Volume2 } from 'lucide-react';
import { Objeto3D } from '@/features/objetos3d/Objeto3D';
import type { AvisosRadio, EstadoRadio, Radio } from '@/features/objetos3d/radio';
import { ALL, GROUPS, type Code, type Fala } from './codes';
import { alarme, calar, clique, setVolume, tecla, temVoz, transmitir } from './radioAudio';
import './codigos.css';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const NOME = { base: 'Base', agente: 'Agente' } as const;
const sorteia = () => { const certo = ALL[Math.floor(Math.random() * ALL.length)], outros = ALL.filter((c) => c !== certo).sort(() => Math.random() - 0.5).slice(0, 3); return { certo, opcoes: [certo, ...outros].sort(() => Math.random() - 0.5), resposta: null as Code | null }; };

/** Rádio de treino: gire o canal, aperte para falar e ouça cada código em uma conversa. */
export function RadioCodes() {
  const [active, setActive] = useState<Code>(ALL[0]);
  const [query, setQuery] = useState('');
  const [linha, setLinha] = useState<{ i: number; falas: Fala[] } | null>(null);
  const [volume, setVol] = useState(0.7);
  const [digito, setDigito] = useState('');
  const [treino, setTreino] = useState<(ReturnType<typeof sorteia> & { certas: number; total: number }) | null>(null);
  const [semVoz, setSemVoz] = useState(false);
  const peca = useRef<Radio | null>(null);
  const falando = linha !== null;
  const q = plain(query.trim());
  const groups = GROUPS.map((g) => ({ ...g, codes: g.codes.filter((c) => !q || plain(`${c.code} ${c.meaning} ${c.use}`).includes(q)) })).filter((g) => g.codes.length);

  useEffect(() => {
    const ver = () => setSemVoz(!temVoz());
    // A lista de vozes do navegador chega um pouco depois da página.
    const t = window.setTimeout(ver, 1500);
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener?.('voiceschanged', ver);
    return () => { window.clearTimeout(t); calar(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.removeEventListener?.('voiceschanged', ver); };
  }, []);

  const parar = useCallback(() => { calar(); setLinha(null); }, []);
  const tocar = useCallback((falas: Fala[]) => {
    if (volume <= 0) { setVol(0.7); setVolume(0.7); }
    void transmitir(falas, (i) => setLinha(i < 0 ? null : { i, falas }));
  }, [volume]);
  const escolher = (c: Code) => { if (c === active && !treino) return; parar(); clique(); setTreino(null); setDigito(''); setActive(c); };
  const ouvirCodigo = (c = active) => tocar([{ quem: 'agente', texto: `${c.code}. ${c.meaning}.` }]);
  const conversar = (c = active) => tocar(c.talk);
  const pergunta = (certas = 0, total = 0) => { parar(); const s = sorteia(); setTreino({ ...s, certas, total }); tocar([{ quem: 'base', texto: `Qual é o código? ${s.certo.meaning}.` }]); };
  const responder = (c: Code) => {
    if (!treino || treino.resposta) return;
    const ok = c === treino.certo; setTreino({ ...treino, resposta: c, certas: treino.certas + Number(ok), total: treino.total + 1 }); setActive(treino.certo);
    tocar([{ quem: 'base', texto: ok ? `Certo. ${treino.certo.code}.` : `Não. O código é ${treino.certo.code}.` }]);
  };

  const n = ALL.indexOf(active);
  const avisos = useRef<AvisosRadio>(null!);
  avisos.current = {
    aoGirar: (d) => escolher(ALL[(n + d + ALL.length) % ALL.length]),
    aoFalar: (aperta) => { if (aperta) tocar([{ quem: 'agente', texto: active.talk.find((t) => t.quem === 'agente' && t.texto.includes(active.code))?.texto ?? active.say }]); },
    aoVolume: (v) => { setVol(v); setVolume(v); if (v <= 0) parar(); },
    aoEmergencia: () => { const c = ALL.find((x) => x.code === 'QRR')!; parar(); setTreino(null); setActive(c); alarme(); window.setTimeout(() => conversar(c), 700); },
    aoTecla: (k) => {
      tecla();
      if (k === 'ok') return falando ? parar() : conversar();
      if (k === '*') return ouvirCodigo();
      if (k === '#') return pergunta();
      const d = (digito + k).slice(-2);
      if (d.length < 2) { setDigito(d); return; }
      setDigito(''); const c = ALL[Number(d) - 1]; if (c) escolher(c);
    },
  };

  const agora = linha?.falas[linha.i];
  const pendente = treino && !treino.resposta;
  const estado: EstadoRadio = {
    codigo: pendente ? '?' : active.code, numero: n + 1, significado: active.meaning, volume,
    fala: agora?.texto ?? '', quem: agora ? NOME[agora.quem] : '', led: agora ? (agora.quem === 'agente' ? 'tx' : 'rx') : '',
    aviso: digito ? `Canal ${digito}_` : pendente ? 'Qual é o código?' : undefined,
  };
  const ref = useRef(estado); ref.current = estado;
  useEffect(() => { peca.current?.atualizar(ref.current); }, [estado.codigo, estado.numero, estado.fala, estado.volume, estado.aviso, estado.led]);

  return (
    <div className="rc">
      <div className="rc-radio">
        <Objeto3D<Radio>
          className="rc-o3" rotulo="Rádio portátil em 3D. Todos os comandos também estão nos botões ao lado."
          montar={(cv) => import('@/features/objetos3d/radio').then((m) => m.montarRadio(cv, () => avisos.current, ref.current))}
          aoMontar={(p) => { peca.current = p; p?.atualizar(ref.current); }}
          reserva={<div className="rc-semradio"><b>{estado.codigo}</b><p>{active.meaning}</p></div>}
        />
        <button type="button" className="rc-virar" onClick={() => peca.current?.virar()}><RotateCw size={18} aria-hidden />Virar</button>
        <p className="rc-dica">Segure o botão lateral para falar, gire o canal no topo e arraste para virar o rádio.</p>
      </div>

      <div className="rc-lado">
        {treino ? (
          <section className="rc-visor" aria-label="Treino">
            <header><h3>Treino</h3><span>{treino.certas} de {treino.total} certas</span></header>
            <p className="rc-pergunta">{treino.certo.meaning}</p>
            <p className="rc-uso">{treino.resposta ? treino.certo.use : 'Que código você usa?'}</p>
            <div className="rc-opcoes">
              {treino.opcoes.map((c) => <button key={c.code} type="button" disabled={!!treino.resposta} data-certo={treino.resposta ? c === treino.certo : undefined} data-errado={treino.resposta === c && c !== treino.certo ? true : undefined} onClick={() => responder(c)}>{c.code}</button>)}
            </div>
            <div className="rc-acoes">
              <button type="button" className="rc-forte" disabled={!treino.resposta} onClick={() => pergunta(treino.certas, treino.total)}><Target size={18} aria-hidden />Próxima</button>
              <button type="button" onClick={() => { parar(); setTreino(null); }}>Sair do treino</button>
            </div>
            <p className="sr-only" role="status">{treino.resposta ? (treino.resposta === treino.certo ? 'Certo.' : `Errado. O código é ${treino.certo.code}.`) : ''}</p>
          </section>
        ) : (
          <section className="rc-visor" aria-label={`Código ${active.code}`}>
            <div className="rc-cod" aria-live="polite"><b>{active.code}</b><p>{active.meaning}</p></div>
            <p className="rc-uso">{active.use}</p>
            <ol className="rc-conversa" aria-label="Conversa de exemplo">
              {active.talk.map((f, i) => <li key={active.code + i} data-quem={f.quem} data-on={linha?.falas === active.talk && linha.i === i}><span>{NOME[f.quem]}</span><p>{f.texto}</p></li>)}
            </ol>
            <div className="rc-acoes">
              {falando ? <button type="button" className="rc-forte" onClick={parar}><Square size={16} fill="currentColor" aria-hidden />Parar</button> : <button type="button" className="rc-forte" onClick={() => conversar()}><MessagesSquare size={18} aria-hidden />Ouvir conversa</button>}
              <button type="button" onClick={() => ouvirCodigo()}><Volume2 size={18} aria-hidden />Só o código</button>
              <button type="button" onClick={() => pergunta()}><Target size={18} aria-hidden />Treinar</button>
            </div>
            {semVoz && <p className="rc-note">Este navegador não tem voz em português. A conversa aparece escrita no visor do rádio.</p>}
          </section>
        )}

        <div className="rc-main">
          <div className="rc-bar">
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar código ou situação" aria-label="Buscar código ou situação" />
          </div>
          <div className="rc-groups">
            {groups.map((g) => (
              <section key={g.id} data-group={g.id}>
                <h3>{g.name}</h3>
                <div>{g.codes.map((c) => <button type="button" key={c.code} aria-pressed={active.code === c.code && !pendente} title={c.meaning} onClick={() => { escolher(c); ouvirCodigo(c); }}>{c.code}</button>)}</div>
              </section>
            ))}
            {!groups.length && <p className="rc-empty">Nenhum código com “{query}”.</p>}
          </div>
          <p className="rc-note">O uso de alguns códigos muda entre corporações. Siga o padrão adotado na sua unidade.</p>
        </div>
      </div>
    </div>
  );
}
