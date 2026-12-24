import { instrumentos, montar, type Mesa } from './mesa';
import { NIVEIS } from './niveis';
import { TIMBRES, type Timbre } from './timbres';

export { instrumentos, type Mesa, type Timbre };
let mesa: Mesa | null = null;
const ultimo = new Map<Timbre, number>();

/** A mesa do aparelho. É uma só: o Safari recusa som depois de alguns contextos abertos. */
export function ligar(): (Mesa & { ctx: AudioContext }) | null {
  if (typeof AudioContext === 'undefined') return null;
  try { mesa ??= montar(new AudioContext()); } catch { return null; }
  const m = mesa as Mesa & { ctx: AudioContext }; if (m.ctx.state !== 'running') void m.ctx.resume().catch(() => {});
  return m;
}
/** Toca um timbre já no nível calibrado. `ganho` reduz ou aumenta; `destino` é o volume do jogo que chamou. */
export function soar(m: Mesa, nome: Timbre, ganho = 1, tom = 1, destino: AudioNode = m.out) {
  const gain = ganho * 10 ** (NIVEIS[nome] / 20), g = new GainNode(m.ctx, { gain }), e = new GainNode(m.ctx, { gain }); g.connect(destino); e.connect(m.eco);
  TIMBRES[nome](instrumentos({ ...m, eco: e }, g), tom);
}
/** Toca no site. Repetições em menos de 40 ms são ignoradas, para não somarem volume. */
export function tocar(nome: Timbre, { ganho = 1, tom = 1 } = {}) {
  const m = ligar(), agora = Date.now(); if (!m || ganho <= 0 || agora - (ultimo.get(nome) ?? 0) < 40) return;
  ultimo.set(nome, agora);
  if (m.ctx.state === 'running') return soar(m, nome, ganho, tom);
  // Som pedido antes do primeiro toque na tela: se demorar a liberar, perdeu a hora e não toca.
  void m.ctx.resume().then(() => { if (Date.now() - agora < 400) soar(m, nome, ganho, tom); }).catch(() => {});
}
/** Sequência de notas no timbre dos avisos, para alarmes com melodia própria. */
export function melodia(notas: number[], passo = 0.15, dur = 0.4) {
  const m = ligar(); if (!m) return; const i = instrumentos(m); notas.forEach((f, n) => i.barra(f, n * passo, 0.3, dur, 0.2));
}
