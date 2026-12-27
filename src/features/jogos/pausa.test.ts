import { afterEach, describe, expect, it, vi } from 'vitest';
import { emPausa, ligarTeclas, marcar, pausar } from './pausa';

const aperta = (code: string) => window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
describe('Pausa dos jogos', () => {
  afterEach(() => marcar(false));
  it('só pausa com partida em andamento e termina junto com ela', () => {
    pausar(true); expect(emPausa()).toBe(false);
    marcar(true); pausar(true); expect(emPausa()).toBe(true);
    marcar(false); expect(emPausa()).toBe(false);
  });
  it('P pausa e continua, e em pausa as teclas não chegam ao jogo', () => {
    const jogo = vi.fn(), solta = ligarTeclas(); window.addEventListener('keydown', jogo); marcar(true);
    aperta('ArrowUp'); expect(jogo).toHaveBeenCalledTimes(1);
    aperta('KeyP'); expect(emPausa()).toBe(true); aperta('ArrowUp'); expect(jogo).toHaveBeenCalledTimes(1);
    aperta('KeyP'); expect(emPausa()).toBe(false); aperta('ArrowUp'); expect(jogo).toHaveBeenCalledTimes(2);
    solta(); window.removeEventListener('keydown', jogo);
  });
});
