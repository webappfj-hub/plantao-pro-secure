import { useEffect, useRef } from 'react';
import { Play } from 'lucide-react';
import { pausar } from './pausa';

/** Aviso de jogo pausado. A janela modal segura o foco e bloqueia o toque no jogo. */
export function TelaPausa({ nome, aoSair }: { nome: string; aoSair: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} className="jx-pausa" aria-labelledby="jx-pausa-t" onCancel={(e) => { e.preventDefault(); pausar(false); }}>
      <h2 id="jx-pausa-t">Jogo pausado</h2>
      <p>{nome}: a partida espera até você continuar.</p>
      <button type="button" autoFocus onClick={() => pausar(false)}><Play size={20} fill="currentColor" aria-hidden />Continuar</button>
      <button type="button" onClick={aoSair}>Sair do jogo</button>
    </dialog>
  );
}
