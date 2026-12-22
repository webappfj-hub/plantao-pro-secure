import { useState } from 'react';
import { ArrowLeft, Cat, CircleDot, Flashlight, Grid2x2, Spade, TextSearch, Volume2, VolumeX } from 'lucide-react';
import { FullscreenButton } from '@/components/FullscreenButton';
import { Damas } from './Damas';
import { Paciencia } from './Paciencia';
import { CacaPalavras } from './CacaPalavras';
import { AssinaturaQR } from '@/components/AssinaturaQR';
import fundo from '@/assets/abertura/bandeira.webp';
import fundoJogo from '@/assets/midias/hero-banner.webp';
import artPlantao from '@/assets/midias/hero-agentes-viatura.webp';
import { Plantao } from './Plantao';
import artDamas from '@/assets/abertura/comando.webp';
import artCartas from '@/assets/abertura/equipe.webp';
import artCaca from '@/assets/abertura/viatura.webp';
import { Compartilhar } from './Compartilhar';
import { Onca } from './Onca';
import { Pinball } from './Pinball';
import { isMuted, setMuted } from './sfx';
import artOnca from '@/assets/abertura/bravo.webp';
import artPinball from '@/assets/midias/ronda-noturna.webp';
import './jogos.css';


const GAMES = [
  { id: 'plantao', art: artPlantao, name: 'Plantão 24 horas', text: 'Uma fase em cada área da unidade.', Icon: Flashlight },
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
      {id === 'plantao' && <Plantao />}
      {id === 'damas' && <Damas />}
      {id === 'paciencia' && <Paciencia />}
      {id === 'caca' && <CacaPalavras />}
      {id === 'onca' && <Onca />}
      {id === 'pinball' && <Pinball />}
      {!id && (
        <>
          <div className="jx-menu">
            {GAMES.map((g) => (
              <button key={g.id} type="button" onClick={() => setId(g.id)}>
                <img src={g.art} alt="" />
                <g.Icon size={34} aria-hidden /><b>{g.name}</b><span>{g.text}</span><em>Jogar</em>
              </button>
            ))}
          </div>
          <footer className="jx-sign"><AssinaturaQR /></footer>
        </>
      )}
    </div>
  );
}
