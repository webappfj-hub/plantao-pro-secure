import { useEffect, useSyncExternalStore } from 'react';

/** Pausa única dos jogos: cada jogo avisa quando há partida em andamento e a tela dos jogos mostra o botão e o aviso. */
let jogando = false, sozinha = false, parado = false;
const ouvem = new Set<() => void>(), avisa = () => ouvem.forEach((f) => f());
export const aoPausar = (f: () => void) => { ouvem.add(f); return () => { ouvem.delete(f); }; };
export const emPausa = () => parado;
/** Nada anda nem soa: em pausa ou com a aba escondida. */
export const quieto = () => parado || document.hidden;
export function pausar(v: boolean) { const n = v && jogando; if (n === parado) return; parado = n; avisa(); }
/** `ativo` marca a partida em andamento. Com `auto`, sair da aba já deixa o jogo em pausa. */
export function marcar(ativo: boolean, auto = false) { jogando = ativo; sozinha = ativo && auto; if (!ativo) parado = false; avisa(); }
export function useJogando(ativo: boolean, auto = false) { useEffect(() => { marcar(ativo, auto); return () => marcar(false); }, [ativo, auto]); }
export const usePausa = () => useSyncExternalStore(aoPausar, emPausa);
export const useTemPartida = () => useSyncExternalStore(aoPausar, () => jogando);
/** P pausa e continua. Em pausa, nenhuma tecla chega ao jogo. */
export function ligarTeclas() {
  const tecla = (e: KeyboardEvent) => {
    if ((e.target as Element | null)?.closest?.('input, textarea, select') && !parado) return;
    if (e.code === 'KeyP' && !e.ctrlKey && !e.metaKey && !e.altKey && jogando) { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown' && !e.repeat) pausar(!parado); }
    else if (parado) e.stopImmediatePropagation();
  };
  const sumiu = () => { if (document.hidden && sozinha) pausar(true); };
  window.addEventListener('keydown', tecla, true); window.addEventListener('keyup', tecla, true); document.addEventListener('visibilitychange', sumiu);
  return () => { window.removeEventListener('keydown', tecla, true); window.removeEventListener('keyup', tecla, true); document.removeEventListener('visibilitychange', sumiu); };
}
