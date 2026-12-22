import { lazy, Suspense, useState } from 'react';
import { ArrowLeft, Flashlight, Grid2x2, Spade, TextSearch } from 'lucide-react';
import { FullscreenButton } from '@/components/FullscreenButton';
import { Damas } from './Damas';
import { Paciencia } from './Paciencia';
import { CacaPalavras } from './CacaPalavras';
import './jogos.css';

const RondaNoturna = lazy(() => import('@/features/jogo/RondaNoturna'));

const GAMES = [
  { id: 'ronda', name: 'Ronda Noturna', text: 'Percorra o labirinto com a lanterna antes da carga acabar.', Icon: Flashlight },
  { id: 'damas', name: 'Damas', text: 'Regra brasileira, contra o computador, em três patentes.', Icon: Grid2x2 },
  { id: 'paciencia', name: 'Paciência', text: 'Cartas com os naipes do plantão.', Icon: Spade },
  { id: 'caca', name: 'Caça-palavras', text: 'Vocabulário da segurança, com cronômetro.', Icon: TextSearch },
] as const;
type Id = (typeof GAMES)[number]['id'];

/** Área de jogos. `overlay` abre por cima do gestor de rondas, sem interromper a contagem e os alertas. */
export function Jogos({ onClose, status, overlay }: { onClose: () => void; status?: string; overlay?: boolean }) {
  const [id, setId] = useState<Id | null>(null);
  if (id === 'ronda') return <Suspense fallback={null}><RondaNoturna open onOpenChange={(v) => { if (!v) setId(null); }} status={status} /></Suspense>;
  const game = GAMES.find((g) => g.id === id);
  return (
    <div className={overlay ? 'jx jx-over' : 'jx'}>
      <header>
        <button type="button" onClick={() => (game ? setId(null) : onClose())}><ArrowLeft size={18} aria-hidden />{game ? 'Jogos' : 'Voltar'}</button>
        <h1>{game?.name ?? 'Jogos do plantão'}</h1>
        {status && <b className="jx-status" role="status">{status}</b>}
        <FullscreenButton />
      </header>
      {id === 'damas' && <Damas />}
      {id === 'paciencia' && <Paciencia />}
      {id === 'caca' && <CacaPalavras />}
      {!id && (
        <div className="jx-menu">
          {GAMES.map((g) => <button key={g.id} type="button" onClick={() => setId(g.id)}><g.Icon size={30} aria-hidden /><b>{g.name}</b><span>{g.text}</span></button>)}
        </div>
      )}
    </div>
  );
}
