import { useRef, useState } from 'react';
import { ArrowLeft, Car, Cat, ChevronLeft, ChevronRight, CircleDot, Flashlight, Footprints, Grid2x2, Play, Spade, TextSearch, Volume2, VolumeX } from 'lucide-react';
import { FullscreenButton } from '@/components/FullscreenButton';
import { AssinaturaQR } from '@/components/AssinaturaQR';
import fundo from '@/assets/abertura/bandeira.webp';
import fundoJogo from '@/assets/midias/hero-banner.webp';
import artPerseguicao from '@/assets/jogos2/capa.webp';
import artPatrulha from '@/assets/midias/ronda-noturna.webp';
import RondaNoturna from '@/features/jogo/RondaNoturna';
import { Perseguicao } from './Perseguicao';
import { Evasao } from './Evasao';
import artEvasao from '@/assets/jogos2/capa-fuga.webp';
import { Compartilhar } from './Compartilhar';
import { isMuted, setMuted } from './sfx';
import { Damas } from './Damas';
import { Paciencia } from './Paciencia';
import { CacaPalavras } from './CacaPalavras';
import { Onca } from './Onca';
import { Pinball } from './Pinball';
import artDamas from '@/assets/abertura/comando.webp';
import artCartas from '@/assets/abertura/equipe.webp';
import artCaca from '@/assets/abertura/viatura.webp';
import artOnca from '@/assets/abertura/bravo.webp';
import artPinball from '@/assets/midias/ronda-noturna.webp';
import { Objeto3D } from '@/features/objetos3d/Objeto3D';
import type { Vitrine } from '@/features/objetos3d/vitrine';
import './jogos.css';

const GAMES = [
  { id: 'perseguicao', art: artPerseguicao, name: 'Perseguição', text: 'Oito unidades, três viaturas e cenários diferentes.', Icon: Car },
  { id: 'evasao', art: artEvasao, name: 'Evasão', text: 'Corra a pé atrás de quem fugiu da unidade.', Icon: Footprints },
  { id: 'patrulha', art: artPatrulha, name: 'Patrulha Noturna', text: 'Em primeira pessoa, com a lanterna, pelos corredores.', Icon: Flashlight },
  { id: 'damas', art: artDamas, name: 'Damas', text: 'Regra brasileira, contra o computador, em três patentes.', Icon: Grid2x2 },
  { id: 'paciencia', art: artCartas, name: 'Paciência', text: 'Cartas com os naipes do plantão.', Icon: Spade },
  { id: 'caca', art: artCaca, name: 'Caça-palavras', text: 'Vocabulário da segurança, com cronômetro.', Icon: TextSearch },
  { id: 'onca', art: artOnca, name: 'Jogo da Onça', text: 'Cerque a onça com a guarnição, ou jogue como ela.', Icon: Cat },
  { id: 'pinball', art: artPinball, name: 'Pinball do Plantão', text: 'Sirenes, letras de RONDA e três bolas.', Icon: CircleDot },
] as const;
type Id = (typeof GAMES)[number]['id'];

/** Área de jogos. `overlay` abre por cima do gestor de rondas, sem interromper a contagem e os alertas. */
export function Jogos({ onClose, status, overlay }: { onClose: () => void; status?: string; overlay?: boolean }) {
  const [id, setId] = useState<Id | null>(null);
  const [mute, setMute] = useState(isMuted);
  const [foco, setFoco] = useState(0);
  const roda = useRef<Vitrine | null>(null), avisos = useRef({ aoFocar: setFoco });
  const ir = (i: number) => { const k = (i + GAMES.length) % GAMES.length; setFoco(k); roda.current?.irPara(k); };
  const frente = GAMES[foco];
  const game = GAMES.find((g) => g.id === id);
  return (
    <div className={`jx${overlay ? ' jx-over' : ''}${game ? ' jx-play' : ' jx-home'}`}>
      <img src={game ? fundoJogo : fundo} alt="" className="jx-bg" />
      <header>
        <button type="button" onClick={() => (game ? setId(null) : onClose())}><ArrowLeft size={18} aria-hidden />{game ? 'Jogos' : 'Voltar'}</button>
        <h1>{game?.name ?? 'Jogos do plantão'}{game && <small className="jx-dev">por Franc Denis</small>}</h1>
        {status && <b className="jx-status" role="status">{status}</b>}
        <button type="button" aria-label={mute ? 'Ligar o som' : 'Desligar o som'} onClick={() => { setMuted(!mute); setMute(!mute); }}>{mute ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
        <Compartilhar />
        <FullscreenButton />
      </header>
      {id === 'perseguicao' && <Perseguicao />}
      {id === 'evasao' && <Evasao />}
      {id === 'patrulha' && <RondaNoturna open onOpenChange={(v) => { if (!v) setId(null); }} status={status} />}
      {id === 'damas' && <Damas />}
      {id === 'paciencia' && <Paciencia />}
      {id === 'caca' && <CacaPalavras />}
      {id === 'onca' && <Onca />}
      {id === 'pinball' && <Pinball />}
      {!id && (
        <>
          <Objeto3D<Vitrine>
            className="jx-roda" rotulo="Roda com um objeto de cada jogo. Os botões abaixo fazem a mesma escolha."
            montar={(cv) => import('@/features/objetos3d/vitrine').then((v) => v.montarVitrine(cv, () => avisos.current, foco))}
            aoMontar={(v) => { roda.current = v; }}
            reserva={
              <div className="jx-menu jx-hub mi-list">
                {GAMES.map((g) => (
                  <button key={g.id} type="button" onClick={() => setId(g.id)}>
                    <img src={g.art} alt="" />
                    <b><g.Icon size={17} aria-hidden />{g.name}</b><span>{g.text}</span><em>Jogar</em>
                  </button>
                ))}
              </div>
            }
          >
            <div className="jx-frente">
              <button type="button" className="jx-seta" aria-label="Jogo anterior" onClick={() => ir(foco - 1)}><ChevronLeft size={26} aria-hidden /></button>
              <div aria-live="polite"><h2>{frente.name}</h2><p>{frente.text}</p></div>
              <button type="button" className="jx-seta" aria-label="Próximo jogo" onClick={() => ir(foco + 1)}><ChevronRight size={26} aria-hidden /></button>
              <button type="button" className="jx-jogar" onClick={() => setId(frente.id)}><Play size={20} fill="currentColor" aria-hidden />Jogar</button>
            </div>
            <nav className="jx-lista" aria-label="Todos os jogos">
              {GAMES.map((g, i) => <button key={g.id} type="button" aria-pressed={i === foco} onClick={() => ir(i)}><g.Icon size={18} aria-hidden />{g.name}</button>)}
            </nav>
          </Objeto3D>
          <footer className="jx-sign"><AssinaturaQR /></footer>
        </>
      )}
    </div>
  );
}
