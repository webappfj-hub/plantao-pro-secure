import { caixaDe } from './cambio';
import { roncoDe, type Ronco } from './roncos';

/**
 * Som de motor feito das explosões, uma a uma: cada cilindro solta um pulso na sua hora do ciclo, o pulso
 * corre pelo escapamento, bate na ponta e volta. O resultado vira laços curtos em cinco faixas de giro,
 * um puxando e outro aliviando; tocar o laço certo na velocidade certa dá o ronco em qualquer rotação.
 */
export const TAXA = 32000, FAIXAS = 5;
const corte = (rpm: number) => { const c = (120 / rpm) * TAXA, n = Math.max(4, Math.round((0.6 * TAXA) / c)); return { n, L: Math.round(n * c) }; };
/** Rotações em que os laços são gravados, da marcha lenta ao fim do conta-giros, em passos iguais ao ouvido e acertadas para o laço fechar em ciclos inteiros. */
export const rotacoes = (id: string) => { const a = roncoDe(id).lenta, b = caixaDe(id).mil * 1000; return Array.from({ length: FAIXAS }, (_, i) => { const { n, L } = corte(a * (b / a) ** (i / (FAIXAS - 1))); return (120 * TAXA * n) / L; }); };

/** Hora de cada explosão dentro do ciclo de duas voltas, e a força com que cada cilindro chega na ponta do escapamento. */
export function explosoes(R: Ronco): [number, number][] {
  const forca = [1, 0.8, 0.93, 0.74, 0.97, 0.83, 0.9, 0.78];
  if (R.cil === 2) return [[0, 1], [0.375, 0.88]]; // dois cilindros com intervalo desigual: o galope
  return Array.from({ length: R.cil }, (_, i) => [i / R.cil, 1 - (1 - forca[i % 8]) * (0.5 + R.batida)]);
}
/** Um laço que emenda sem estalo. `puxa` é o acelerador aberto; fechado, as explosões ficam fracas, abafadas e desiguais. */
export function laco(R: Ronco, rpm: number, puxa: boolean, sorte: () => number = Math.random): Float32Array {
  const { n, L } = corte(rpm), ciclo = L / n, x = new Float32Array(L), chia = new Float32Array(L);
  const a = TAXA * (puxa ? 0.00028 : 0.0006) + ciclo * (puxa ? 0.009 : 0.016), b = a * 3.4, fim = Math.min(L, Math.ceil(b * 7)), ordem = explosoes(R);
  for (let c = 0; c < n; c++) for (const [h, f] of ordem) {
    const forca = f * (puxa ? 0.95 + sorte() * 0.1 : 0.4 + sorte() * 0.38), em = (c + h + (sorte() - 0.5) * (puxa ? 0.006 : 0.016)) * ciclo;
    for (let i = 0; i < fim; i++) {
      const p = (i / a) * Math.exp(1 - i / a), q = (i / b) * Math.exp(1 - i / b), k = (Math.floor(em) + i + L) % L;
      x[k] += forca * (p - 0.42 * q); chia[k] += forca * q * (sorte() * 2 - 1);
    }
  }
  // Escapamento: o pulso volta invertido e abafado; um ramo curto dá o brilho. Duas passadas, para o começo já trazer o eco do fim.
  const D1 = Math.round(TAXA / (2 * R.caixa[0])), D2 = Math.max(3, Math.round(D1 * 0.29)), volta = 0.42 + R.caixa[1] * 0.022, l1 = new Float32Array(D1), l2 = new Float32Array(D2), y = new Float32Array(L);
  const claro = Math.min(0.85, 0.2 + R.aberto * 0.075) * (puxa ? 1 : 0.6), aspero = R.rasga * (puxa ? 1 : 0.55), ruido = puxa ? 0.2 + R.rasga * 0.05 : 0.12; let s1 = 0, s2 = 0, grave = 0, ch = 0, antes = 0, k = 0;
  for (let i = 0; i < L * 2; i++, k++) {
    const j = i % L, i1 = k % D1, i2 = k % D2; ch += (chia[j] - ch) * claro; const e = x[j] + ch * ruido;
    s1 += (l1[i1] - s1) * claro; const v = e - s1 * volta; l1[i1] = v; s2 += (l2[i2] - s2) * 0.7; const w = v * 0.8 - s2 * 0.34; l2[i2] = w;
    const t = Math.tanh(w * aspero); grave += (t - grave) * 0.008; const u = t - grave; antes += (u - antes) * (0.3 + claro * 0.65); if (i >= L) y[j] = antes;
  }
  // Válvulas, corrente e bomba: estalidos presos ao ciclo.
  if (R.metal) { const w = (2 * Math.PI * R.metal[0]) / TAXA, q = R.metal[1] * 9, bate = ciclo / Math.max(2, R.cil * 2); for (let i = 0; i < L; i++) { const t = i % bate; y[i] += q * Math.exp(-t / (TAXA * 0.0011)) * Math.sin(w * t) * Math.min(1, (bate - t) / 20); } }
  let soma = 0; for (const v of y) soma += v * v; const g = 0.2 / (Math.sqrt(soma / L) || 1); for (let i = 0; i < L; i++) y[i] *= g; return y;
}

/** Cada marcha tem a sua voz: a curta gira solta, aberta e com a engrenagem cantando; a longa carrega o motor e fica mais cheia e grave. */
export function vozDaMarcha(marcha: number, marchas: number) {
  const k = marchas < 2 ? 0.5 : Math.max(0, Math.min(1, (marcha - 1) / (marchas - 1)));
  return { /** Multiplica o corte do agudo. */ brilho: 1.3 - 0.52 * k, /** Multiplica a frequência em que o corpo ressoa. */ corpo: 1.28 - 0.5 * k, /** Grave a mais, em dB. */ cheio: 1 + 5 * k, /** Dentes que engrenam por volta do motor. */ dentes: 13.4 * 0.86 ** (Math.max(1, marcha) - 1), /** Volume da engrenagem. */ canta: 1 - 0.6 * k };
}

const PRONTOS = new Map<string, AudioBuffer[]>();
/** Motor de combustão tocando. `soPuxa` guarda metade das fontes, para os rivais ao longe. */
export function criarVoz(ctx: AudioContext, id: string, saida: AudioNode, soPuxa = false) {
  const R = roncoDe(id), rot = rotacoes(id), marchas = caixaDe(id).marchas, corpo = new BiquadFilterNode(ctx, { type: 'peaking', frequency: R.caixa[0], Q: 0.8, gain: 2 }), passa = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3000, Q: 0.6 }), vol = new GainNode(ctx, { gain: 0 }), canto = new GainNode(ctx, { gain: 0 }), dente = new OscillatorNode(ctx, { type: 'triangle', frequency: 400 });
  corpo.connect(passa).connect(vol).connect(saida); dente.connect(canto).connect(saida); dente.start();
  const alvo = (p: AudioParam, v: number, t: number) => p.setTargetAtTime(v, ctx.currentTime, t), pistas: { s: AudioBufferSourceNode; g: GainNode; i: number; puxa: boolean }[] = []; let vivo = true;
  const lista = PRONTOS.get(id) ?? []; PRONTOS.set(id, lista);
  // Um laço por vez, para o aparelho não travar enquanto grava. Todos começam juntos e giram no mesmo passo: as explosões ficam em fase e uma faixa não apaga a outra.
  const fila = Array.from({ length: FAIXAS }, (_, i) => i).flatMap((i) => (soPuxa ? [true] : [true, false]).map((puxa) => ({ i, puxa })));
  const toca = () => { for (const q of fila) { const buffer = lista[chave(q)], s = new AudioBufferSourceNode(ctx, { buffer, loop: true, playbackRate: R.lenta / rot[q.i] }), g = new GainNode(ctx, { gain: 0 }); s.connect(g).connect(corpo); pistas.push({ s, g, ...q }); } const quando = ctx.currentTime + 0.01; for (const q of pistas) q.s.start(quando); };
  const chave = (q: { i: number; puxa: boolean }) => q.i * 2 + (q.puxa ? 0 : 1);
  const grava = () => {
    if (!vivo) return; const q = fila.find((k) => !lista[chave(k)]); if (!q) { toca(); return; }
    const d = laco(R, rot[q.i], q.puxa), b = ctx.createBuffer(1, d.length, TAXA); b.getChannelData(0).set(d); lista[chave(q)] = b; window.setTimeout(grava, 4);
  };
  grava();
  return {
    /** `giro` de 0 a 1; `carga` de 0 (pé fora) a 1 (fundo); `nivel` é o volume final. */
    toca({ giro, carga, marcha, nivel, muda = 0.03, abafa = 1 }: { giro: number; carga: number; marcha: number; nivel: number; muda?: number; abafa?: number }) {
      const rpm = Math.max(R.lenta, giro * caixaDe(id).mil * 1000), p = Math.max(0, Math.min(FAIXAS - 1, (Math.log(rpm / rot[0]) / Math.log(rot[FAIXAS - 1] / rot[0])) * (FAIXAS - 1))), v = vozDaMarcha(marcha, marchas), c = soPuxa ? 1 : Math.max(0, Math.min(1, carga));
      for (const q of pistas) { const perto = Math.max(0, 1 - Math.abs(p - q.i)); alvo(q.s.playbackRate, rpm / rot[q.i], 0.03); alvo(q.g.gain, (perto * (q.puxa ? c : 1 - c)) ** 0.8, muda); }
      alvo(corpo.frequency, R.caixa[0] * v.corpo * 0.62, 0.08); alvo(corpo.gain, v.cheio, 0.08);
      alvo(passa.frequency, Math.min(9000, (700 + R.aberto * 420 + giro * R.aberto * 620) * v.brilho * (0.42 + 0.58 * carga) * abafa), 0.04);
      // Puxando enche; aliviando o ronco recua, sem sumir.
      alvo(vol.gain, nivel * R.vol * (0.62 + giro * 0.5) * (0.42 + 0.58 * carga), muda);
      alvo(dente.frequency, (rpm / 60) * v.dentes, 0.03); alvo(canto.gain, nivel * (R.engrena ?? 0.02) * v.canta * giro * (0.55 + 0.45 * carga), 0.05);
    },
    parar(t: number) { vivo = false; for (const q of pistas) q.s.stop(t); dente.stop(t); },
  };
}
export type Voz = ReturnType<typeof criarVoz>;
