import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import portaImg from '@/assets/jogos3d/porta.webp';
import paredeImg from '@/assets/jogos3d/parede.webp';
import pisoImg from '@/assets/jogos3d/piso.webp';
import { T, pintar, tex } from '@/features/jogos/tres';
import type { Level, Porta, TipoSala } from './maze';
import type { Ret } from './corredor';

/** Nome na placa e o que o armário guarda. */
export const SALAS: Record<TipoSala, { nome: string; cor: string; piso: number; achado: 'carga' | 'po' | 'folego' | 'camera' }> = {
  alojamento: { nome: 'ALOJAMENTO', cor: '#2f5f96', piso: 0x8fa3b8, achado: 'carga' }, aula: { nome: 'SALA DE AULA', cor: '#2d7a58', piso: 0xb5a88e, achado: 'carga' },
  refeitorio: { nome: 'REFEITÓRIO', cor: '#a8632a', piso: 0xc2b6a0, achado: 'carga' }, enfermaria: { nome: 'ENFERMARIA', cor: '#a3372f', piso: 0xc9d6d4, achado: 'folego' },
  controle: { nome: 'SALA DE CONTROLE', cor: '#4a4f9c', piso: 0x7c8590, achado: 'camera' }, deposito: { nome: 'DEPÓSITO', cor: '#6d6a3a', piso: 0x9a968c, achado: 'po' },
};
const VAO = 1.34, ALTURA = 2.22, FOLHA = 0.055;

type Caixa = [w: number, h: number, d: number, x: number, y: number, z: number, cor: number];
/** Móvel encostado na parede: x ao longo dela, z para dentro da sala. `pe` é a área ocupada no chão. */
interface Movel { pe: [number, number]; c: Caixa[]; luz?: Caixa[] }
const MADEIRA = 0x9a6b3f, METAL = 0x5d6670, ESCURO = 0x24282e, CLARO = 0xd5d8da;
const pes = (w: number, d: number, h: number, z0: number, cor = METAL, e = 0.04): Caixa[] => [-1, 1].flatMap((x) => [0, 1].map((z): Caixa => [e, h, e, x * (w / 2 - e / 2), h / 2, z0 + (z ? d - e / 2 : e / 2), cor]));
const cadeira = (x: number, z: number, cor: number): Caixa[] => [...pes(0.38, 0.36, 0.44, z, ESCURO, 0.025).map((q): Caixa => [q[0], q[1], q[2], q[3] + x, q[4], q[5], q[6]]), [0.4, 0.035, 0.38, x, 0.46, z + 0.18, cor], [0.38, 0.24, 0.03, x, 0.74, z + 0.37, cor], [0.025, 0.4, 0.025, x - 0.16, 0.65, z + 0.36, ESCURO], [0.025, 0.4, 0.025, x + 0.16, 0.65, z + 0.36, ESCURO]];
const MOVEIS: Record<TipoSala, Movel[]> = {
  alojamento: [0x3c5f8f, 0x4f6b52].map((cor): Movel => ({ pe: [2, 0.9], c: [...pes(2, 0.88, 1.72, 0.03, 0x3a4552, 0.05), ...[0.42, 1.28].flatMap((y): Caixa[] => [[1.94, 0.06, 0.84, 0, y, 0.47, 0x3a4552], [1.88, 0.14, 0.8, 0, y + 0.1, 0.47, CLARO], [1.3, 0.05, 0.83, 0.28, y + 0.18, 0.48, cor], [0.1, 0.07, 0.83, -0.4, y + 0.185, 0.48, 0xeef0f1], [0.4, 0.09, 0.6, -0.7, y + 0.2, 0.47, 0xf2f3f3]]), [1.94, 0.05, 0.03, 0, 1.6, 0.9, 0x3a4552], ...[0.5, 0.8, 1.1].map((y): Caixa => [0.34, 0.03, 0.03, 0.76, y, 0.93, METAL]), [0.03, 1.3, 0.03, 0.6, 0.95, 0.93, METAL], [0.03, 1.3, 0.03, 0.92, 0.95, 0.93, METAL]] })),
  aula: [{ pe: [2.05, 0.95], c: [-0.55, 0.55].flatMap((x): Caixa[] => [...pes(0.62, 0.44, 0.72, 0.06, ESCURO, 0.03).map((q): Caixa => [q[0], q[1], q[2], q[3] + x, q[4], q[5], q[6]]), [0.68, 0.03, 0.5, x, 0.74, 0.28, MADEIRA], [0.2, 0.025, 0.27, x - 0.1, 0.767, 0.27, x < 0 ? 0xb23a34 : 0x2f6fae], [0.16, 0.012, 0.22, x + 0.17, 0.76, 0.27, 0xf4f1e8], ...cadeira(x, 0.55, 0x2c6f9c)]) }, { pe: [1.5, 0.7], c: [...pes(1.4, 0.62, 0.74, 0.05, ESCURO), [1.46, 0.045, 0.68, 0, 0.77, 0.36, MADEIRA], [1.3, 0.42, 0.03, 0, 0.5, 0.1, 0x7d5633], [0.3, 0.06, 0.22, -0.4, 0.82, 0.34, 0x35507a], [0.24, 0.05, 0.2, -0.38, 0.875, 0.34, 0xa33b32], [0.16, 0.18, 0.16, 0.5, 0.88, 0.3, 0x2f7f86]] }],
  refeitorio: [{ pe: [2.1, 0.98], c: [...pes(1.9, 0.56, 0.72, 0.05), [2.04, 0.05, 0.64, 0, 0.755, 0.36, 0xc9ced2], ...pes(1.8, 0.24, 0.42, 0.72, METAL, 0.035), [1.98, 0.045, 0.27, 0, 0.45, 0.84, MADEIRA], ...[-0.6, 0.1, 0.7].flatMap((x): Caixa[] => [[0.36, 0.025, 0.26, x, 0.795, 0.36, 0x3b7f9b], [0.12, 0.03, 0.12, x - 0.07, 0.815, 0.36, 0xf0f0ea], [0.06, 0.09, 0.06, x + 0.12, 0.85, 0.3, 0xd98a3a]])] }, { pe: [2.1, 0.7], c: [[2.08, 0.86, 0.6, 0, 0.45, 0.33, 0x8d959c], [2.12, 0.05, 0.68, 0, 0.9, 0.35, 0xd7dbde], ...[-0.66, 0, 0.66].flatMap((x): Caixa[] => [[0.5, 0.05, 0.4, x, 0.935, 0.34, 0x6d757c], [0.42, 0.05, 0.32, x, 0.955, 0.34, [0x8a5a2e, 0xd9b44a, 0x5a7a3a][Math.round(x / 0.66) + 1]]]), [2.08, 0.02, 0.34, 0, 1.34, 0.34, 0xaeb9c0], [0.03, 0.42, 0.03, -1, 1.13, 0.34, METAL], [0.03, 0.42, 0.03, 1, 1.13, 0.34, METAL]] }],
  enfermaria: [{ pe: [2.05, 0.86], c: [...pes(1.8, 0.66, 0.56, 0.08, 0xaeb6bc), [1.95, 0.07, 0.76, 0, 0.6, 0.42, 0xaeb6bc], [1.9, 0.13, 0.72, 0, 0.7, 0.42, 0x4d8f8a], [0.42, 0.09, 0.56, -0.7, 0.81, 0.42, 0xf4f5f5], [0.9, 0.025, 0.75, 0.4, 0.775, 0.42, 0xf4f5f5], [0.025, 1.75, 0.025, 0.96, 0.9, 0.12, 0xc2c8cc], [0.24, 0.025, 0.025, 0.86, 1.76, 0.12, 0xc2c8cc], [0.11, 0.2, 0.05, 0.78, 1.62, 0.12, 0xbfe0ea]] }, { pe: [1.5, 0.5], c: [[1.4, 0.8, 0.42, 0, 0.42, 0.23, 0xe4e8ea], [1.44, 0.04, 0.46, 0, 0.84, 0.24, 0x9fb0b4], [0.02, 0.7, 0.01, 0, 0.42, 0.445, 0x88959a], [0.26, 0.18, 0.18, -0.4, 0.95, 0.22, 0xf4f5f5], [0.13, 0.035, 0.012, -0.4, 0.95, 0.316, 0xc2231f], [0.035, 0.13, 0.012, -0.4, 0.95, 0.316, 0xc2231f], ...[0.1, 0.25, 0.42].map((x, i): Caixa => [0.09, 0.16 + i * 0.03, 0.09, x, 0.95, 0.2, [0x5b7fae, 0xd9a441, 0x7ea86a][i]]), [1.3, 0.55, 0.22, 0, 1.75, 0.12, 0xe4e8ea], [0.02, 0.5, 0.01, 0, 1.75, 0.235, 0x88959a]] }],
  controle: [{ pe: [2.1, 1], c: [[2.06, 0.05, 0.66, 0, 0.75, 0.36, 0x33383f], [0.05, 0.74, 0.6, -0.98, 0.37, 0.34, ESCURO], [0.05, 0.74, 0.6, 0.98, 0.37, 0.34, ESCURO], ...[-0.66, 0, 0.66].flatMap((x): Caixa[] => [[0.6, 0.38, 0.035, x, 1.06, 0.17, 0x0c0e11], [0.06, 0.14, 0.05, x, 0.84, 0.16, ESCURO], [0.24, 0.015, 0.16, x, 0.783, 0.16, ESCURO], [0.42, 0.02, 0.14, x, 0.785, 0.47, 0x15181c]]), ...cadeira(0, 0.62, 0x23272d)], luz: [-0.66, 0, 0.66].map((x): Caixa => [0.55, 0.32, 0.005, x, 1.065, 0.191, 0xffffff]) }, { pe: [1.4, 0.6], c: [-0.33, 0.33].flatMap((x): Caixa[] => [[0.62, 1.95, 0.55, x, 0.98, 0.3, 0x1b1f24], ...Array.from({ length: 9 }, (_, i): Caixa => [0.52, 0.12, 0.02, x, 0.25 + i * 0.19, 0.58, i % 3 ? 0x2d333b : 0x414a55])]), luz: Array.from({ length: 14 }, (_, i): Caixa => [0.022, 0.022, 0.006, (i % 2 ? 0.33 : -0.33) + 0.2 - (i % 3) * 0.05, 0.25 + (i >> 1) * 0.19, 0.594, [0x35e08a, 0xffb02e, 0x4ea8ff][i % 3]]) }],
  deposito: [{ pe: [2.1, 0.6], c: [...pes(2.06, 0.52, 2.05, 0.04, 0x7a838b), ...[0.18, 0.78, 1.38, 1.98].map((y): Caixa => [2.04, 0.035, 0.5, 0, y, 0.3, 0x7a838b]), ...[[-0.68, 0.2, 0.5, 0.4], [0.02, 0.2, 0.6, 0.32], [0.7, 0.2, 0.42, 0.46], [-0.6, 0.8, 0.62, 0.36], [0.3, 0.8, 0.46, 0.3], [-0.2, 1.4, 0.7, 0.34], [0.62, 1.4, 0.44, 0.42]].flatMap(([x, y, w, hh], i): Caixa[] => [[w, hh, 0.4, x, y + hh / 2, 0.29, [0xb08a5a, 0x9c7748, 0xc09a68][i % 3]], [0.07, hh + 0.004, 0.404, x, y + hh / 2, 0.29, 0xd8c49a]])] }, { pe: [1.9, 0.75], c: [[0.9, 0.7, 0.62, -0.45, 0.35, 0.34, 0xa8814f], [0.7, 0.45, 0.5, -0.4, 0.93, 0.33, 0xbd935c], [0.08, 0.704, 0.624, -0.45, 0.35, 0.34, 0xd8c49a], [0.5, 0.88, 0.5, 0.36, 0.44, 0.32, 0x2f5f96], [0.53, 0.04, 0.53, 0.36, 0.3, 0.32, 0x254b77], [0.53, 0.04, 0.53, 0.36, 0.6, 0.32, 0x254b77], [0.24, 0.3, 0.24, 0.8, 0.15, 0.2, 0xd8b23c]] }],
};
interface Vao extends Porta { cx: number; cy: number; aberta: boolean; ang: number; alvo: number; vel: number; vida: number; eixoFolha: T.Group }
interface Armario { x: number; y: number; sala: number; aberto: boolean; abre: number; folhas: T.Group[]; nx: number; ny: number }
export type Foco = { tipo: 'porta'; v: Vao; rotulo: string } | { tipo: 'armario'; a: Armario; rotulo: string };

/** Portas que abrem, salas mobiliadas e a colisão de tudo isso. Medidas do jogo em células, da cena em metros. */
export function criarPavilhao({ cena, level, CEL, ALT, ferro, chao = [] }: { cena: T.Scene; level: Level; CEL: number; ALT: number; ferro: T.Material; /** Móveis dos corredores. */ chao?: Ret[] }) {
  const { wall } = level, px = (c: number) => c * CEL, fixos: Ret[] = [...chao], solido = (x: number, y: number) => wall[Math.floor(y)]?.[Math.floor(x)] !== false;
  const cel = (m: number) => m / CEL, meia = cel(VAO) / 2, esp = cel(0.13);
  const caixa = ([w, h, d, x, y, z, cor]: Caixa, sombra = true) => { const g = new T.BoxGeometry(w, h, d).translate(x, y, z), n = g.attributes.position, c = new T.Color(cor), v = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const k = sombra ? 0.45 + 0.55 * T.MathUtils.smoothstep(n.getY(i), -0.1, 0.55) : 1; v.set([c.r * k, c.g * k, c.b * k], i * 3); } g.setAttribute('color', new T.BufferAttribute(v, 3)); return g; };
  const junta = (l: T.BufferGeometry[]) => { const g = mergeGeometries(l)!; l.forEach((q) => q.dispose()); return g; };
  const poe = (g: T.BufferGeometry, m: T.Material, sombra = true) => { const o = new T.Mesh(g, m); o.castShadow = sombra; o.receiveShadow = true; cena.add(o); return o; };

  /* ---------- Portas ---------- */
  const tp = tex(paredeImg), alvenaria = new T.MeshStandardMaterial({ map: tp, bumpMap: tp, bumpScale: 2.4, roughness: 0.72 }), pt = tex(portaImg), chapa = new T.MeshStandardMaterial({ map: pt, bumpMap: pt, bumpScale: 4, roughness: 0.55, metalness: 0.25, color: 0x9aa7bb });
  const paredes: T.BufferGeometry[] = [], batentes: T.BufferGeometry[] = [], folha = new T.BoxGeometry(VAO - 0.03, ALTURA - 0.02, FOLHA).translate(VAO / 2, ALTURA / 2, 0), macaneta = junta([-1, 1].flatMap((s) => [new T.BoxGeometry(0.05, 0.2, 0.012).translate(VAO - 0.12, 1.04, s * 0.034), new T.CylinderGeometry(0.011, 0.011, 0.055, 10).rotateX(Math.PI / 2).translate(VAO - 0.12, 1.07, s * 0.06), new T.CylinderGeometry(0.012, 0.012, 0.14, 10).rotateZ(Math.PI / 2).translate(VAO - 0.18, 1.07, s * 0.085)])), inox = new T.MeshStandardMaterial({ color: 0xc9d0d6, roughness: 0.25, metalness: 0.8 });
  const placas = new Map<TipoSala, T.Material>(), placa = (t: TipoSala) => { let m = placas.get(t); if (!m) placas.set(t, (m = new T.MeshStandardMaterial({ roughness: 0.5, map: pintar(512, 96, (c) => { c.fillStyle = SALAS[t].cor; c.fillRect(0, 0, 512, 96); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 54px Archivo, Arial, sans-serif'; c.fillText(SALAS[t].nome, 256, 51, 480); }), emissive: 0xffffff, emissiveIntensity: 0.12 }))); m.userData.mapa ??= ((m as T.MeshStandardMaterial).emissiveMap = (m as T.MeshStandardMaterial).map); return m; };
  const vaos: Vao[] = level.portas.map((p) => {
    const g = new T.Group(), X = px(p.x + 0.5), Z = px(p.y + 0.5), lado = (CEL - VAO) / 2, ry = p.eixo === 'x' ? Math.PI / 2 : 0, leva = (q: T.BufferGeometry) => q.rotateY(ry).translate(X, 0, Z);
    for (const s of [-1, 1]) { const b = new T.BoxGeometry(lado, ALT, 0.26), uv = b.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (lado / CEL) + (s > 0 ? 0.7 : 0)); paredes.push(leva(b.translate(s * (VAO + lado) / 2, ALT / 2, 0))); batentes.push(leva(new T.BoxGeometry(0.07, ALTURA + 0.05, 0.32).translate(s * (VAO / 2 + 0.005), ALTURA / 2, 0))); }
    { const b = new T.BoxGeometry(VAO, ALT - ALTURA, 0.26), uv = b.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 0.8 + uv.getY(i) * 0.19); paredes.push(leva(b.translate(0, (ALT + ALTURA) / 2, 0))); } batentes.push(leva(new T.BoxGeometry(VAO + 0.14, 0.07, 0.32).translate(0, ALTURA + 0.02, 0)));
    g.position.set(X, 0, Z); g.rotation.y = ry; const eixoFolha = new T.Group(); eixoFolha.position.x = -VAO / 2 + 0.015; const f = new T.Mesh(folha, chapa); f.castShadow = f.receiveShadow = true; eixoFolha.add(f, new T.Mesh(macaneta, inox)); g.add(eixoFolha);
    const t = level.salas[p.sala].tipo; for (const s of [0, 1]) { const q = new T.Mesh(new T.PlaneGeometry(1.06, 0.2), placa(t)); q.position.set(0, 2.47, s ? -0.136 : 0.136); q.rotation.y = s * Math.PI; g.add(q); } cena.add(g);
    const cx = p.x + 0.5, cy = p.y + 0.5; for (const s of [-1, 1]) { const a = s < 0 ? -0.5 : meia, b = s < 0 ? -meia : 0.5; fixos.push(p.eixo === 'x' ? { x0: cx - esp, x1: cx + esp, y0: cy + a, y1: cy + b } : { x0: cx + a, x1: cx + b, y0: cy - esp, y1: cy + esp }); }
    return { ...p, cx, cy, aberta: false, ang: 0, alvo: 0, vel: 0, vida: 2, eixoFolha };
  });
  if (vaos.length) { poe(junta(paredes), alvenaria); poe(junta(batentes), ferro); }

  /* ---------- Salas ---------- */
  const tinta = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08 }), aceso = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), telaCam = pintar(256, 160, (c) => { c.fillStyle = '#0a141c'; c.fillRect(0, 0, 256, 160); c.strokeStyle = '#2f5f78'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(128, 70); c.lineTo(i * 32, 160); c.stroke(); } c.fillStyle = '#16303e'; c.fillRect(92, 40, 72, 60); c.strokeRect(92, 40, 72, 60); c.fillStyle = '#7fe0a8'; c.font = '700 17px monospace'; c.fillText('CAM 0' + (level.n % 9), 10, 22); c.fillStyle = '#ff5340'; c.beginPath(); c.arc(238, 16, 6, 0, 7); c.fill(); }), tela = new T.MeshBasicMaterial({ map: telaCam, toneMapped: false, color: 0xb8c4cc });
  const lousa = pintar(512, 256, (c) => { c.fillStyle = '#23463a'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#8a6338'; c.lineWidth = 16; c.strokeRect(0, 0, 512, 256); c.fillStyle = 'rgba(240,245,240,.85)'; c.font = '600 34px Archivo, Arial, sans-serif'; c.fillText('Português', 40, 66); c.font = '500 26px Archivo, Arial, sans-serif'; c.fillText('1. Leitura do texto', 40, 112); c.fillText('2. Interpretação', 40, 150); c.fillText('3. Redação', 40, 188); });
  const armarios: Armario[] = [], corpos: T.BufferGeometry[] = [];
  const LADOS = [{ dx: 0, dy: -1, ry: 0 }, { dx: 1, dy: 0, ry: -Math.PI / 2 }, { dx: 0, dy: 1, ry: Math.PI }, { dx: -1, dy: 0, ry: Math.PI / 2 }];
  level.salas.forEach((s, si) => {
    const ocupada = new Set<string>(); [...level.posts, ...level.packs].forEach((c) => ocupada.add(`${c.x},${c.y}`));
    const vagas = LADOS.flatMap((l) => [0, 1, 2].map((k) => ({ ...l, x: s.x + (l.dx ? (l.dx > 0 ? 2 : 0) : k), y: s.y + (l.dy ? (l.dy > 0 ? 2 : 0) : k), meio: k === 1 })));
    // A célula de frente para a porta fica toda livre, para entrar sem esbarrar.
    level.portas.forEach((p) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if ((p.eixo === 'x') === (a !== 0)) ocupada.add(`${p.x + a},${p.y + b}`); });
    const solta: T.BufferGeometry[] = [], brilha: T.BufferGeometry[] = []; let n = 0, temArmario = false, temLousa = false;
    const poeNa = (v: (typeof vagas)[number], pe: [number, number]) => { ocupada.add(`${v.x},${v.y}`); const w = cel(pe[0]) / 2, d = cel(pe[1]), cx = v.x + 0.5, cy = v.y + 0.5; fixos.push(v.dy ? { x0: cx - w, x1: cx + w, y0: v.dy < 0 ? v.y : v.y + 1 - d, y1: v.dy < 0 ? v.y + d : v.y + 1 } : { y0: cy - w, y1: cy + w, x0: v.dx < 0 ? v.x : v.x + 1 - d, x1: v.dx < 0 ? v.x + d : v.x + 1 }); };
    const leva = (g: T.BufferGeometry, v: (typeof vagas)[number]) => g.rotateY(v.ry).translate(px(v.x + 0.5 + v.dx * 0.5), 0, px(v.y + 0.5 + v.dy * 0.5));
    // Primeiro o meio das paredes, depois os cantos.
    for (const v of [...vagas.filter((q) => q.meio), ...vagas.filter((q) => !q.meio)]) {
      if (ocupada.has(`${v.x},${v.y}`)) continue;
      if (!temArmario) {
        temArmario = true; poeNa(v, [1, 0.5]); corpos.push(leva(junta(([[1, 1.95, 0.03, 0, 0.98, 0.02, 0x59636d], [0.03, 1.95, 0.46, -0.485, 0.98, 0.24, 0x6c7781], [0.03, 1.95, 0.46, 0.485, 0.98, 0.24, 0x6c7781], [1, 0.03, 0.46, 0, 1.94, 0.24, 0x6c7781], [1, 0.08, 0.46, 0, 0.04, 0.24, 0x3c444c], [0.94, 0.025, 0.42, 0, 0.62, 0.24, 0x7d8893], [0.94, 0.025, 0.42, 0, 1.2, 0.24, 0x7d8893], [0.3, 0.2, 0.26, -0.25, 1.32, 0.2, 0xb08a5a], [0.22, 0.32, 0.24, 0.2, 0.8, 0.2, 0x35507a], [0.36, 0.2, 0.28, -0.1, 0.18, 0.2, 0x7a5a38]] as Caixa[]).map((q) => caixa(q))), v));
        const g = new T.Group(); g.position.set(px(v.x + 0.5 + v.dx * 0.5), 0, px(v.y + 0.5 + v.dy * 0.5)); g.rotation.y = v.ry; cena.add(g);
        const folhas = [-1, 1].map((q) => { const e = new T.Group(); e.position.set(q * 0.485, 0, 0.475); const m = new T.Mesh(junta([caixa([0.48, 1.84, 0.022, -q * 0.242, 1.0, 0, 0x76828d]), caixa([0.02, 0.2, 0.03, -q * 0.43, 1.05, 0.025, 0xd5dade], false), ...[1.62, 1.67, 1.72].map((y) => caixa([0.24, 0.014, 0.008, -q * 0.24, y, 0.013, 0x2c343b], false))]), tinta); m.castShadow = true; e.add(m); g.add(e); return e; });
        armarios.push({ x: v.x + 0.5 + v.dx * (0.5 - cel(0.3)), y: v.y + 0.5 + v.dy * (0.5 - cel(0.3)), sala: si, aberto: false, abre: 0, folhas, nx: v.dx, ny: v.dy }); continue;
      }
      const lista = MOVEIS[s.tipo], m = lista[n++ % lista.length]; if (n > 6) break; poeNa(v, m.pe); solta.push(...m.c.map((q) => leva(caixa(q), v)));
      if (m.luz) { if (n % 2 === 1) for (const q of m.luz) { const o = new T.Mesh(leva(new T.PlaneGeometry(q[0], q[1]).translate(q[3], q[4], q[5] + 0.004), v), tela); cena.add(o); } else brilha.push(...m.luz.map((q) => leva(caixa(q, false), v))); }
      if (s.tipo === 'aula' && !temLousa && n === 2) { temLousa = true; const o = new T.Mesh(leva(new T.PlaneGeometry(1.9, 0.95).translate(0, 1.6, 0.02), v), new T.MeshStandardMaterial({ map: lousa, roughness: 0.85 })); o.receiveShadow = true; cena.add(o); }
    }
    if (solta.length) poe(junta(solta), tinta); if (brilha.length) poe(junta(brilha), aceso, false);
    const q = tex(pisoImg, 3, 3), piso = new T.Mesh(new T.PlaneGeometry(px(3), px(3)), new T.MeshStandardMaterial({ map: q, color: SALAS[s.tipo].piso, roughness: 0.5 })); piso.rotation.x = -Math.PI / 2; piso.position.set(px(s.x + 1.5), 0.006, px(s.y + 1.5)); piso.receiveShadow = true; cena.add(piso);
  });
  if (corpos.length) poe(junta(corpos), tinta);

  const toca = (r: Ret, x: number, y: number, k: number) => x + k > r.x0 && x - k < r.x1 && y + k > r.y0 && y - k < r.y1;
  const parede = (x: number, y: number, k: number) => solido(x - k, y - k) || solido(x + k, y - k) || solido(x - k, y + k) || solido(x + k, y + k);
  const fechou = (v: Vao) => Math.abs(v.ang) < 0.9;
  const barra = (v: Vao, x: number, y: number, k: number) => fechou(v) && Math.abs((v.eixo === 'x' ? x : y) - (v.eixo === 'x' ? v.cx : v.cy)) < k + 0.03 && Math.abs((v.eixo === 'x' ? y : x) - (v.eixo === 'x' ? v.cy : v.cx)) < 0.5;
  const solta = (v: Vao, x: number, y: number, forca: number) => { const antes = v.eixo === 'x' ? x < v.cx : y < v.cy; v.aberta = true; v.alvo = (antes ? -1 : 1) * 1.72; v.vel = Math.sign(v.alvo) * forca; };
  return {
    armarios, vaos, salaEm: (x: number, y: number) => level.salas.findIndex((s) => x >= s.x && x < s.x + 3 && y >= s.y && y < s.y + 3),
    /** O agente cabe aqui? Conta parede, batente, porta fechada e móveis. */
    cabe: (x: number, y: number, k: number) => !parede(x, y, k) && !fixos.some((r) => toca(r, x, y, k * 0.8)) && !vaos.some((v) => barra(v, x, y, k * 0.8)),
    /** Para os monstros só importam parede e porta fechada: eles pulam os móveis. */
    cabeMal: (x: number, y: number, k: number) => !parede(x, y, k) && !vaos.some((v) => barra(v, x, y, k * 0.6)),
    /** Ponto que tapa a visão. */
    cego: (x: number, y: number) => solido(x, y) || vaos.some((v) => { const a = Math.abs(v.eixo === 'x' ? x - v.cx : y - v.cy), b = Math.abs(v.eixo === 'x' ? y - v.cy : x - v.cx); return a < 0.12 && b <= 0.5 && (b > meia || fechou(v)); }),
    /** Porta fechada no caminho entre dois pontos próximos. */
    fechada: (x: number, y: number, dx: number, dy: number) => vaos.find((v) => { if (!fechou(v) || v.aberta) return false; const a = v.eixo === 'x' ? v.cx - x : v.cy - y, d = v.eixo === 'x' ? dx : dy, b = Math.abs(v.eixo === 'x' ? y - v.cy : x - v.cx); return b < 0.5 && Math.abs(a) < 0.62 && a * d > 0; }),
    /** Pancada de monstro. Devolve verdadeiro quando a porta cede. */
    pancada(v: Vao, x: number, y: number, forca: number) { v.vida -= forca; if (v.vida > 0) { v.ang += (Math.random() - 0.5) * 0.09; return false; } v.vida = 1; solta(v, x, y, 11); return true; },
    /** O que está ao alcance da mão. */
    foco(me: { x: number; y: number; a: number }): Foco | null {
      let melhor: Foco | null = null, nota = 0.45; const c = Math.cos(me.a), s = Math.sin(me.a), avalia = (x: number, y: number, max: number) => { const dx = x - me.x, dy = y - me.y, d = Math.hypot(dx, dy); return d > max ? 0 : ((dx * c + dy * s) / Math.max(d, 0.12)) * (1.25 - d * 0.3); };
      for (const v of vaos) { const q = avalia(v.cx, v.cy, 1.15); if (q > nota) { nota = q; melhor = { tipo: 'porta', v, rotulo: v.aberta ? 'Fechar porta' : 'Abrir porta' }; } }
      for (const a of armarios) { if (a.aberto) continue; const q = avalia(a.x, a.y, 1.05); if (q > nota) { nota = q; melhor = { tipo: 'armario', a, rotulo: 'Revistar armário' }; } }
      return melhor;
    },
    /** Abre ou fecha. Devolve falso quando há alguém no vão. */
    mexer(v: Vao, x: number, y: number, gente: { x: number; y: number }[]) { if (!v.aberta) { solta(v, x, y, 3.4); return true; } if (gente.some((o) => Math.hypot(o.x - v.cx, o.y - v.cy) < 0.42)) return false; v.aberta = false; v.alvo = 0; v.vel = 0; return true; },
    /** Leva o corpo para o meio do vão ao atravessar, para não raspar no batente. */
    centrar(me: { x: number; y: number }, vx: number, vy: number, dt: number) { for (const v of vaos) { const x = v.eixo === 'x', a = x ? me.x - v.cx : me.y - v.cy, b = x ? me.y - v.cy : me.x - v.cx, va = x ? vx : vy, vb = x ? vy : vx; if (Math.abs(a) > 0.95 || Math.abs(b) > 0.5 || Math.abs(va) < Math.abs(vb)) continue; const k = -b * Math.min(1, dt * 7); if (x) me.y += k; else me.x += k; } },
    passo(dt: number) {
      for (const v of vaos) { const falta = v.alvo - v.ang; if (Math.abs(falta) < 0.002 && Math.abs(v.vel) < 0.01) continue; v.vel += (falta * 46 - v.vel * 10.5) * dt; v.ang += v.vel * dt; if (Math.abs(v.ang) > 1.78) { v.ang = Math.sign(v.ang) * 1.78; v.vel *= -0.25; } v.eixoFolha.rotation.y = v.ang; }
      for (const a of armarios) if (a.aberto && a.abre < 1) { a.abre = Math.min(1, a.abre + dt * 1.8); const k = 1 - (1 - a.abre) ** 3; a.folhas[0].rotation.y = -k * 1.9; a.folhas[1].rotation.y = k * 1.9; }
    },
    mapa(c: CanvasRenderingContext2D, m: number) {
      level.salas.forEach((s) => { c.fillStyle = `${SALAS[s.tipo].cor}99`; c.fillRect(s.x * m, s.y * m, 3 * m, 3 * m); });
      armarios.forEach((a) => { if (a.aberto) return; c.fillStyle = '#e9eef4'; c.fillRect((a.x - 0.3) * m, (a.y - 0.3) * m, 0.6 * m, 0.6 * m); });
      vaos.forEach((v) => { c.fillStyle = v.aberta ? '#58d69a' : '#ffb02e'; if (v.eixo === 'x') c.fillRect((v.cx - 0.16) * m, v.y * m, 0.32 * m, m); else c.fillRect(v.x * m, (v.cy - 0.16) * m, m, 0.32 * m); });
    },
  };
}
export type Pavilhao = ReturnType<typeof criarPavilhao>;
