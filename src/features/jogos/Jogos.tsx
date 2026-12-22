import { useState } from 'react';
import { ArrowLeft, Car, Flashlight, Volume2, VolumeX } from 'lucide-react';
import { FullscreenButton } from '@/components/FullscreenButton';
import { AssinaturaQR } from '@/components/AssinaturaQR';
import fundo from '@/assets/abertura/bandeira.webp';
import fundoJogo from '@/assets/midias/hero-banner.webp';
import artPerseguicao from '@/assets/jogos2/capa.webp';
import artPatrulha from '@/assets/midias/ronda-noturna.webp';
import RondaNoturna from '@/features/jogo/RondaNoturna';
import { Perseguicao } from './Perseguicao';
import { Compartilhar } from './Compartilhar';
import { isMuted, setMuted } from './sfx';
import './jogos.css';

const GAMES = [
  { id: 'perseguicao', art: artPerseguicao, name: 'Perseguição', text: 'Alcance o veículo em fuga, desviando do trânsito.', Icon: Car },
  { id: 'patrulha', art: artPatrulha, name: 'Patrulha Noturna', text: 'Em primeira pessoa, com a lanterna, pelos corredores.', Icon: Flashlight },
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
      {id === 'perseguicao' && <Perseguicao />}
      {id === 'patrulha' && <RondaNoturna open onOpenChange={(v) => { if (!v) setId(null); }} status={status} />}
      {!id && (
        <>
          <div className="jx-menu jx-duo">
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
