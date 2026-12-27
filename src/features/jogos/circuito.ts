import { forcaDe } from './disputa';
import { cair } from './duelo';
import { FAIXA, novoVeic, type Obra, type Veic } from './transito';
import { criarTracado, DOBRA, TRACADOS } from './tracados';

/** Corrida em circuito: voltas, rivais e classificação. Distâncias em metros. */
export const VOLTA = 1400, LINHA = 46, PONTOS = [10, 7, 5, 3, 2, 1], VOLTAS = [3, 5, 8] as const;
export interface Rival extends Veic { nome: string; s: number; /** Velocidade de cruzeiro de quem dirige, sempre até a do carro. */ ritmo: number; /** Velocidade do carro sem turbo: a mesma de quem joga. */ motor: number; /** Quanto o turbo soma, em m/s. */ sopro: number; /** Tanque de turbo, de 0 a 1, com o mesmo gasto e a mesma recarga de quem joga. */ nitro: number; usa: boolean; /** Segundos que ainda demora para usar o turbo. */ folga: number; /** De 0 a 1: quanto aproveita o carro. */ pericia: number; vida: number; semDano: number; jeito: number; tonto: number; fim: number | null; /** Nas motos: equilíbrio, tempo caído, ameaça armada e chute no ar. */ equil: number; queda: number; ladoQueda: number; mira: number; descanso: number; imune: number; chute: number; ladoChute: number; /** Balanço de quem levou o chute. */ tranco: number; /** Segundos que ainda passa caçando quem joga, para emparelhar e empurrar. */ caca: number; /** Segundos rodando depois de uma pancada, e para que lado. */ roda: number; ladoRoda: number }
/** Pintura e número dos cinco rivais. O nome vem do veículo em que cada um corre. */
export const EQUIPES: { cor: [number, number, number]; css: string; numero: string }[] = [
  { cor: [0.62, 0.03, 0.03], css: '#e5483f', numero: '27' }, { cor: [0.03, 0.3, 0.13], css: '#3fbf72', numero: '64' }, { cor: [0.8, 0.42, 0.02], css: '#f2a531', numero: '8' },
  { cor: [0.8, 0.82, 0.84], css: '#e8ebee', numero: '33' }, { cor: [0.04, 0.2, 0.55], css: '#5b93f5', numero: '91' },
];

/** Só a habilidade muda com a dificuldade: carro, turbo e largada são iguais para todos. */
export const DIFICULDADE = [{ nome: 'Fácil', pericia: 0.3 }, { nome: 'Médio', pericia: 0.55 }, { nome: 'Difícil', pericia: 0.9 }] as const;
/** Todos largam na mesma linha. Um jogador sai do meio; dois, um de cada lado do meio. */
const VAGAS = [-2.15, 2.15, -4.3, 4.3, 6.4], VAGAS2 = [0, -4.3, 4.3, -6.4, 6.4];
export const LARGADA2 = [-2.15, 2.15] as const;
export const largar = (vel: number, nivel: number, pericia = 0.6, nomes: string[] = [], esc = vel / 34, dupla = false): Rival[] => EQUIPES.map(({ numero }, i) => {
  const x = (dupla ? VAGAS2 : VAGAS)[i], r = novoVeic(0, 0, 0, i % 2, i), p = Math.max(0, Math.min(1, pericia + (((i * 2 + nivel) % 5) - 2) * 0.19));
  return { ...r, x, alvoX: x, nome: nomes[i] ?? `Rival ${numero}`, s: 0, pericia: p, motor: vel, sopro: 15 * esc, ritmo: vel - (1 - p) * 3.1 * esc, nitro: 1, usa: false, folga: 0.6 + (1 - p) * 10 + i * 0.2, vida: 100, semDano: 0, jeito: i * 1.7, tonto: 0, fim: null, equil: 1, queda: 0, ladoQueda: 1, mira: 0, descanso: 2 + i, imune: 0, chute: 0, ladoChute: 1, tranco: 0, caca: 0, roda: 0, ladoRoda: 1 };
});

/** Distância na pista sem contar as voltas inteiras. Igual a `volteia`, aqui para não criar dependência em círculo. */
const aoLado = (d: number) => d - VOLTA * Math.round(d / VOLTA);
const PISTAS = [0, -FAIXA, FAIXA];
type Alguem = { s: number; x: number; v: number };
/** `mais` são outros jogadores na pista: cada rival disputa com quem está mais perto dele. */
export function guiarRivais(rivais: Rival[], eu: Alguem, obras: Obra[], fimS: number, tempo: number, dt: number, mais: Alguem[] = []) {
  const ref = eu.s;
  for (const o of rivais) {
    const perto = mais.reduce((a, b) => (Math.abs(aoLado(b.s - o.s)) < Math.abs(aoLado(a.s - o.s)) ? b : a), eu); o.roda = Math.max(0, o.roda - dt);
    if (o.queda) { cair(o, dt); o.z = aoLado(o.s - ref); if (o.fim === null && o.s >= fimS) o.fim = tempo; continue; }
    const vao = o.s - perto.s, outros = [...rivais.filter((q) => q !== o && !q.queda).map((q) => ({ s: o.s + aoLado(q.s - o.s), x: q.x, alvoX: q.alvoX, v: q.v })), ...[eu, ...mais].map((q) => ({ s: o.s + aoLado(q.s - o.s), x: q.x, alvoX: q.x, v: q.v }))];
    o.folga -= dt; o.tonto = Math.max(0, o.tonto - dt); o.reage -= dt; o.batido = 0;
    // Mesmas regras de quem joga: força perdida em batida, turbo com tanque e nada de velocidade de presente.
    o.semDano += dt; if (o.semDano > 6) o.vida = Math.min(100, o.vida + dt * 1.2); const forca = forcaDe(o.vida), cheio = o.motor * forca;
    let quer = o.ritmo * forca + (Math.sin(o.s / 170 + o.jeito) - 1) * 0.5;
    const vago = (x: number) => !outros.some((q) => (Math.abs(q.x - x) < 2 || Math.abs(q.alvoX - x) < 1.6) && q.s - o.s > -8 && q.s - o.s < 15) && !obras.some((b) => Math.abs(b.x - x) < 2.2 && b.z - vao > -8 && b.z - vao < 50);
    const frente = outros.filter((q) => Math.abs(q.x - o.x) < 1.9 && q.s > o.s && q.s - o.s < 17 + Math.max(0, o.v - q.v - 6) * 1.6).sort((a, b) => a.s - b.s)[0], obra = obras.some((b) => Math.abs(b.x - o.alvoX) < 2.2 && b.z - vao > -6 && b.z - vao < 48);
    if ((frente || obra) && o.reage <= 0) { const x = PISTAS.slice().sort((a, b) => Math.abs(a - o.x) - Math.abs(b - o.x)).find((q) => Math.abs(q - o.x) > 1 && vago(q)); if (x !== undefined) { o.alvoX = x; o.reage = 0.9; } }
    const preso = !!frente && frente.s - o.s < 9; if (!o.usa && o.nitro > 0.5 && o.folga <= 0 && !preso && o.tonto <= 0 && o.fim === null) o.usa = true;
    if (o.usa) quer = cheio + o.sopro;
    // Segue quem está na frente guardando distância, sem ficar entre acelerar e frear.
    if (frente && preso) quer = Math.max(0, Math.min(quer, frente.v + (frente.s - o.s - 7) * 0.9));
    // Caçada: iguala a velocidade de quem joga e encosta por um dos lados.
    const junto = aoLado(vao);
    if (o.caca > 0 && o.tonto <= 0 && perto.v > o.ritmo * 0.5) { quer = Math.min(cheio + (o.nitro > 0.04 ? o.sopro : 0), perto.v + Math.max(-9, Math.min(13, -junto * 1.3))); o.usa = quer > cheio + 0.5; if (Math.abs(junto) < 12) { const l = o.x < perto.x ? -1 : 1; o.alvoX = perto.x + (Math.abs(perto.x + l * 1.7) > 6.2 ? -l : l) * 1.7; o.reage = 0.3; } }
    if (o.tonto > 0) quer *= 0.62; if (o.fim !== null) quer = Math.min(quer, 26);
    o.nitro = Math.max(0, Math.min(1, o.nitro + (o.usa ? -dt * 0.36 : dt * 0.055))); if (o.usa && (o.nitro < 0.03 || o.tonto > 0)) { o.usa = false; o.folga = 3 + (1 - o.pericia) * 34; }
    // Vácuo, igual ao de quem joga.
    if (outros.some((q) => q.s - o.s > 4 && q.s - o.s < 24 && Math.abs(q.x - o.x) < 1.3) && o.fim === null) { o.nitro = Math.min(1, o.nitro + dt * 0.24); if (!preso) o.v += dt * 1.4; }
    o.v += (quer - o.v) * Math.min(1, dt * (o.tonto > 0 ? 3 : preso || o.caca > 0 && quer < o.v ? 1.9 : o.usa ? 1.1 : o.v > quer ? 0.5 : 1.05)); o.s += o.v * dt;
    const anda = Math.min(Math.abs(o.alvoX - o.x), 4.4 * dt), lado = Math.sign(o.alvoX - o.x);
    o.giro += ((anda / Math.max(dt, 0.001)) * lado - o.giro) * Math.min(1, dt * 7); o.x += lado * anda; o.z = aoLado(o.s - ref);
    if (o.fim === null && o.s >= fimS) o.fim = tempo;
  }
}
/** Volta em que se está (a primeira é a 1) e quanto dela já passou, de 0 a 1. */
export const naVolta = (s: number, voltas: number) => { const q = Math.max(0, s - LINHA) / VOLTA; return { volta: Math.min(voltas, 1 + Math.floor(q)), parte: q % 1 }; };
export const posicao = (rivais: Rival[], s: number) => 1 + rivais.filter((r) => r.s > s).length;
/** Tabela final; quem ainda não chegou entra com o tempo estimado. */
export const tabela = (rivais: Rival[], tempo: number, fimS: number, jogadores: { nome: string; tempo: number }[] = [{ nome: 'Você', tempo }]) => [...jogadores.map((q) => ({ ...q, eu: true })), ...rivais.map((r) => ({ nome: r.nome, tempo: r.fim ?? tempo + Math.max(0.1, (fimS - r.s) / Math.max(12, r.ritmo)), eu: false }))].sort((a, b) => a.tempo - b.tempo);
const feitos = new Map<number, ReturnType<typeof criarTracado>>(), feito = (nivel: number) => { const n = nivel % TRACADOS.length; let q = feitos.get(n); if (!q) feitos.set(n, q = criarTracado(TRACADOS[n], VOLTA)); return q; };
/** A força da curva em cada ponto da pista. */
export const tracado = (s: number, nivel: number) => feito(nivel).curva(s - LINHA);
/** Para onde a pista aponta, em radianos: o céu gira junto. */
export const rumo = (s: number, nivel: number) => feito(nivel).rumo(s - LINHA) * DOBRA * 2;
/** Desenho da pista para o mapa: segue as mesmas curvas de `tracado` e fecha em si mesmo. Pontos de 0 a 100. */
export function mapa(nivel: number, n = 160) {
  const p: [number, number][] = [], meio = feito(nivel).rumo(VOLTA) / VOLTA; let x = 0, y = 0, a = 0;
  for (let i = 0; i < n; i++) { p.push([x, y]); a += (Math.PI * 2) / n + (tracado(LINHA + ((i + 0.5) / n) * VOLTA, nivel) - meio) * (VOLTA / n) * 0.0062; x += Math.cos(a); y += Math.sin(a); }
  const q = p.map(([u, v], i): [number, number] => [u - (x * i) / n, v - (y * i) / n]), xs = q.map((k) => k[0]), ys = q.map((k) => k[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, e = 84 / Math.max(w, h);
  return q.map(([u, v]): [number, number] => [50 + (u - x0 - w / 2) * e, 50 + (v - y0 - h / 2) * e]);
}
export const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const cronometro = (s: number) => `${relogio(s)},${Math.floor((s % 1) * 10)}`;
