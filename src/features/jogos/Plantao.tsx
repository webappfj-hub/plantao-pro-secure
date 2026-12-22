import { useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, RotateCcw, Star } from 'lucide-react';
import RondaNoturna from '@/features/jogo/RondaNoturna';
import { FASES, gravar, lerNotas, liberada, type FaseId } from './plantao';
import { JOGO, recorte } from './fases';
import { play } from './sfx';

const Estrelas = ({ n, size = 16 }: { n: number; size?: number }) => <span className="fz-estrelas" role="img" aria-label={`${n} de 3 estrelas`}>{[1, 2, 3].map((i) => <Star key={i} size={size} data-on={i <= n} fill="currentColor" aria-hidden />)}</span>;

export function Plantao() {
  const [notas, setNotas] = useState(lerNotas);
  const [fase, setFase] = useState<number | null>(null);
  const [jogando, setJogando] = useState(false);
  const [fim, setFim] = useState<{ n: number; resumo: string } | null>(null);
  const [rodada, setRodada] = useState(0);
  const [ronda, setRonda] = useState(false);
  const total = Object.values(notas).reduce((a, b) => a + (b ?? 0), 0);

  const abrir = (i: number) => { setFase(i); setFim(null); setJogando(false); };
  const terminar = (id: FaseId) => (n: number, resumo: string) => {
    play(n ? 'win' : 'lose'); setFim({ n, resumo });
    if (n) setNotas((v) => gravar(v, id, n));
  };
  const comecar = () => {
    if (fase !== null && FASES[fase].id === 'ronda') { setRonda(true); return; }
    setFim(null); setRodada((r) => r + 1); setJogando(true); play('siren');
  };

  if (fase === null) {
    return (
      <div className="jx-game fz-mapa">
        <p className="fz-resumo"><b>Vença um jogo para abrir o próximo. A Ronda no escuro já está aberta.</b><span><Star size={16} fill="currentColor" aria-hidden />{total} de {FASES.length * 3}</span></p>
        <ol>
          {FASES.map((f, i) => {
            const ok = liberada(notas, i);
            const agora = i === FASES.findIndex((x) => !notas[x.id]);
            return (
              <li key={f.id}>
                <button type="button" disabled={!ok} data-agora={agora} style={recorte(f.room)} onClick={() => abrir(i)}>
                  {!ok && <Lock size={22} aria-hidden />}
                  <small>{f.hora}, {f.local}</small><b>{f.name}</b>
                  <span className="fz-como">{f.como}</span>
                  {ok ? <em>{agora ? 'Comece aqui' : f.id === 'ronda' ? '1ª pessoa' : 'Jogar'}</em> : <em>Vença o anterior</em>}
                  <Estrelas n={notas[f.id] ?? 0} />
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  const f = FASES[fase];
  const Jogo = f.id === 'ronda' ? null : JOGO[f.id];
  const proxima = fase + 1 < FASES.length && liberada(notas, fase + 1);
  return (
    <div className="jx-game fz-tela">
      <header className="fz-topo"><button type="button" onClick={() => setFase(null)}><ArrowLeft size={18} aria-hidden />Fases</button><div><h2>{f.name}</h2><span>{f.hora}, {f.local}</span></div><Estrelas n={notas[f.id] ?? 0} /></header>
      {jogando && !fim && Jogo ? <Jogo key={`${f.id}-${rodada}`} onEnd={terminar(f.id)} /> : (
        <div className="fz-carta" style={recorte(f.room)}>
          <div>
            {fim ? <><Estrelas n={fim.n} size={40} /><h3>{fim.n ? 'Missão cumprida' : 'Não foi desta vez'}</h3><p>{fim.resumo}</p></> : <><h3>{f.name}</h3><p>{f.como}</p></>}
            {fim && fim.n > 0 && proxima && <button type="button" className="fz-ir" onClick={() => abrir(fase + 1)}>Próxima fase<ArrowRight size={18} aria-hidden /></button>}
            <button type="button" className={fim?.n && proxima ? 'fz-ghost' : 'fz-ir'} onClick={comecar}>{fim ? <><RotateCcw size={18} aria-hidden />Repetir</> : 'Começar'}</button>
          </div>
        </div>
      )}
      {ronda && <RondaNoturna open onOpenChange={setRonda} onWin={(n) => setNotas((v) => gravar(v, 'ronda', n))} />}
    </div>
  );
}
