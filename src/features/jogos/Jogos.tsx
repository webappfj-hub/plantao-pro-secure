import { useEffect, useState } from 'react';
import { ArrowLeft, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { FullscreenButton } from '@/components/FullscreenButton';
import { AssinaturaQR } from '@/components/AssinaturaQR';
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
import { Velha } from './Velha';
import { Paciencia } from './Paciencia';
import { CacaPalavras } from './CacaPalavras';
import { Onca } from './Onca';
import { Pinball } from './Pinball';
import artDamas from '@/assets/jogos2/capa-damas.webp';
import artVelha from '@/assets/jogos2/capa-velha.webp';
import artCartas from '@/assets/jogos2/capa-paciencia.webp';
import artCaca from '@/assets/jogos2/capa-caca.webp';
import artOnca from '@/assets/jogos2/capa-onca.webp';
import artAventura from '@/assets/jogos2/capa-aventura.webp';
import artVassoura from '@/assets/jogos2/capa-vassoura.webp';
import artBolo from '@/assets/jogos2/capa-bolo.webp';
import artPinball from '@/assets/jogos2/capa-pinball.webp';
import { ligarTeclas, pausar, usePausa, useTemPartida } from './pausa';
import { TelaPausa } from './TelaPausa';
import './jogos.css';
import './garagem.css';

const GAMES = [
  { id: 'perseguicao', art: artPerseguicao, name: 'Perseguição', text: 'Corrida de viatura. Ligue a sirene para abrir o trânsito e cerque o carro em fuga.' },
  { id: 'evasao', art: artEvasao, name: 'Evasão', text: 'A pé: pule, deslize, chame apoio e alcance quem fugiu.' },
  { id: 'patrulha', art: artPatrulha, name: 'Patrulha Noturna', text: 'Em primeira pessoa, com seis ferramentas, contra o que anda no escuro.' },
  { id: 'aventura', art: artAventura, name: 'Os Heróis da Aventura', text: 'Sophia, Enzo e Isabela em dez fases, em equipe ou sozinho, contra o dragão e a Imperatriz.' },
  { id: 'vassoura', art: artVassoura, name: 'Lá vem a vassoura', text: 'Fuja da vassourada' },
  { id: 'bolo', art: artBolo, name: 'O bolo é meu!', text: 'Tome o bolo e coma' },
  { id: 'damas', art: artDamas, name: 'Damas', text: 'Computador ou colega' },
  { id: 'velha', art: artVelha, name: 'Jogo da Velha', text: 'Doze níveis, ou com um colega' },
  { id: 'paciencia', art: artCartas, name: 'Paciência', text: 'Naipes do plantão' },
  { id: 'caca', art: artCaca, name: 'Caça-palavras', text: 'Contra o relógio' },
  { id: 'onca', art: artOnca, name: 'Jogo da Onça', text: 'Guarnição ou onça' },
  { id: 'pinball', art: artPinball, name: 'Pinball do Plantão', text: 'Três bolas, uma RONDA' },
] as const;
type Id = (typeof GAMES)[number]['id'];
/** Jogos com página própria em public/, cada um com o seu botão de som. */
const PAGINAS: Record<string, string | undefined> = { aventura: '/aventura/index.html', vassoura: '/vassoura/index.html', bolo: '/vassoura/index.html?jogo=bolo' };

/** Área de jogos. `overlay` abre por cima do gestor de rondas, sem interromper a contagem e os alertas. */
export function Jogos({ onClose, status, overlay }: { onClose: () => void; status?: string; overlay?: boolean }) {
  const [id, setId] = useState<Id | null>(() => (overlay ? null : GAMES.find((g) => g.id === new URLSearchParams(window.location.search).get('jogo'))?.id ?? null));
  const [mute, setMute] = useState(isMuted);
  const game = GAMES.find((g) => g.id === id), temPartida = useTemPartida(), pausado = usePausa();
  useEffect(ligarTeclas, []);
  return (
    <div className={`jx${overlay ? ' jx-over' : ''}${game ? ' jx-play' : ' jx-home'}`}>
      {game && <img src={fundoJogo} alt="" className="jx-bg" />}
      <header>
        <button type="button" onClick={() => (game ? setId(null) : onClose())}><ArrowLeft size={18} aria-hidden />{game ? 'Jogos' : 'Voltar'}</button>
        <h1>{game?.name ?? 'Jogos do plantão'}{game && <small className="jx-dev">Desenvolvido por <b>Franc Denis</b></small>}</h1>
        {status && <b className="jx-status" role="status">{status}</b>}
        {temPartida && <button type="button" className="jx-pausar" title="Pausar (tecla P)" onClick={() => pausar(true)}><Pause size={18} fill="currentColor" aria-hidden /><span>Pausar</span></button>}
        {!PAGINAS[id ?? ''] && <button type="button" aria-label={mute ? 'Ligar o som' : 'Desligar o som'} onClick={() => { setMuted(!mute); setMute(!mute); }}>{mute ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>}
        <Compartilhar jogo={id} />
        <FullscreenButton />
      </header>
      {pausado && game && <TelaPausa nome={game.name} aoSair={() => { pausar(false); setId(null); }} />}
      {id === 'perseguicao' && <Perseguicao />}
      {id === 'evasao' && <Evasao />}
      {id === 'patrulha' && <RondaNoturna open onOpenChange={(v) => { if (!v) setId(null); }} status={status} />}
      {game && PAGINAS[game.id] && <iframe className="jx-quadro" src={PAGINAS[game.id]} title={game.name} onLoad={(e) => e.currentTarget.focus()} />}
      {id === 'damas' && <Damas />}
      {id === 'velha' && <Velha />}
      {id === 'paciencia' && <Paciencia />}
      {id === 'caca' && <CacaPalavras />}
      {id === 'onca' && <Onca />}
      {id === 'pinball' && <Pinball />}
      {!id && (
        <>
          <main className="jl">
            {([['Ação', 0, 4], ['Mesa', 4, 12]] as const).map(([nome, de, ate]) => (
              <section key={nome} data-tipo={nome} aria-label={nome === 'Ação' ? 'Jogos de ação' : 'Jogos rápidos'}>
                {GAMES.slice(de, ate).map((g) => (
                  <button key={g.id} type="button" onClick={() => setId(g.id)}>
                    <img src={g.art} alt="" decoding="async" />
                    <span><b>{g.name}</b><small>{g.text}</small></span><i aria-hidden><Play size={18} fill="currentColor" /></i>
                  </button>
                ))}
              </section>
            ))}
          </main>
          <footer className="jx-sign"><AssinaturaQR /></footer>
        </>
      )}
    </div>
  );
}
