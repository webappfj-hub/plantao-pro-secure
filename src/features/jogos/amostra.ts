import { criarMotor } from './motor';
import { isMuted, play } from './sfx';

/** Aviso de veículo escolhido no menu: duas notas e uma acelerada curta com o ronco do próprio veículo. Uma por vez. */
let cala = () => {};
export const calarAmostra = () => cala();
const DURA = 1.15;
export function amostra(id: string) {
  cala(); if (isMuted()) return; play('aviso');
  const m = criarMotor(id), t0 = performance.now();
  const passo = () => {
    const t = (performance.now() - t0) / 1000; if (t >= DURA) { cala(); return; }
    // Sobe rápido, segura e solta.
    const giro = 0.16 + 0.6 * (t < 0.35 ? t / 0.35 : t < 0.6 ? 1 : Math.max(0, 1 - (t - 0.6) / 0.5));
    m.atualizar(giro * 0.7, false, 0, 0, { giro, marcha: 0, corta: false, afoga: false, acelera: t < 0.62 });
  };
  const rel = window.setInterval(passo, 30); cala = () => { window.clearInterval(rel); m.parar(); cala = () => {}; }; passo();
}
