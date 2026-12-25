import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { lataria, real } from './reais';
import { T, pintar } from './tres';

/** Carros do jogo. Frente para -z, medidas em metros; as formas vêm de `reais.ts`. */
export type Modelo = 'caminhonete' | 'van' | 'suv' | 'sedan' | 'hatch' | 'caminhao' | 'fusca' | 'kombi' | 'tucson' | 'renegade' | 'cupe' | 'onibus';
type Cor = [number, number, number];

/** Reflexos de estúdio para a pintura brilhar; devolve como desfazer. */
export function reflexos(r: T.WebGLRenderer, cena: T.Scene, forca: number) { const p = new T.PMREMGenerator(r), a = p.fromScene(new RoomEnvironment(), 0.04); cena.environment = a.texture; cena.environmentIntensity = forca; p.dispose(); return () => a.dispose(); }

interface Ficha { cor?: number; /** Altura e profundidade da placa. */ placa?: [number, number]; /** Lanternas traseiras: meio vão, altura e profundidade. */ luz: [number, number, number]; /** Giroflex: altura e profundidade. */ giro?: [number, number] }
const FICHAS: Record<Modelo, Ficha> = {
  caminhonete: { cor: 0x16294f, placa: [0.6, 2.6], luz: [0.86, 1.02, 2.62], giro: [1.87, 0.25] },
  suv: { cor: 0x14161a, placa: [0.9, 2.13], luz: [0.8, 1.05, 2.05], giro: [1.74, 0.2] },
  van: { cor: 0xffffff, placa: [0.9, 2.7], luz: [0.84, 0.95, 2.68], giro: [2.6, -0.2] },
  sedan: { cor: 0xa8121a, luz: [0.72, 0.86, 2.08] }, hatch: { cor: 0xdfe2e5, luz: [0.68, 0.7, 1.8] }, caminhao: { cor: 0xd8dade, luz: [0.72, 0.55, 5.2] },
  fusca: { cor: 0x2f86a6, luz: [0.62, 0.62, 1.72] }, kombi: { cor: 0x2b7fa3, luz: [0.56, 0.62, 2.1] }, tucson: { cor: 0x23508f, luz: [0.62, 1.12, 2.16] },
  renegade: { cor: 0xe6e8ea, luz: [0.7, 1.1, 2.0] }, cupe: { cor: 0xe9ebed, luz: [0.55, 0.7, 2.08] }, onibus: { luz: [1.05, 0.95, 5.76] },
};

/** Pincel em metros: as letras nunca esticam e cada lado do carro tem o próprio desenho. */
interface Pincel { /** Letreiro centrado em (meio, y); diminui por igual até caber na largura. */ texto(t: string, meio: number, y: number, largura: number, alto: number, cor: string): void; /** Faixa de `a` até `b`; `inclina` puxa o topo para a frente do carro. */ faixa(a: number, b: number, y0: number, y1: number, cor: string, inclina?: number): void }
/** Pinturas oficiais. `area` e `areaTras` são a parte da lataria coberta: [início, fim, embaixo, em cima]. */
const ARTE: Partial<Record<Modelo, { area: [number, number, number, number]; lado: (p: Pincel) => void; areaTras: [number, number, number, number]; tras: (p: Pincel) => void }>> = {
  // O nome fica sempre entre as caixas de roda, abaixo das maçanetas.
  caminhonete: { area: [-1.12, 0.9, 0.62, 1.08], areaTras: [-0.7, 0.7, 0.75, 0.95], lado(p) { p.texto('SOCIOEDUCATIVO', -0.12, 0.89, 1.7, 0.2, '#f3f5f7'); p.faixa(-0.97, 0.73, 0.73, 0.755, '#d9b24a'); }, tras(p) { p.texto('SOCIOEDUCATIVO', 0, 0.845, 1.16, 0.17, '#f3f5f7'); } },
  suv: { area: [-1.9, 2.05, 0.55, 1.0], areaTras: [-0.7, 0.7, 0.65, 0.83], lado(p) { p.faixa(-1.86, 2.02, 0.925, 0.965, '#c9a24a'); p.texto('SOCIOEDUCATIVO', -0.01, 0.755, 1.6, 0.21, '#f3f5f7'); }, tras(p) { p.texto('SOCIOEDUCATIVO', 0, 0.74, 1.12, 0.165, '#d9b24a'); } },
  van: { area: [-2.3, 2.45, 0.84, 1.24], areaTras: [-0.7, 0.7, 1.2, 1.41], lado(p) { p.faixa(-2.28, 2.43, 0.92, 1.2, '#17325f'); p.faixa(-2.28, 2.43, 0.87, 0.897, '#d9b24a'); p.texto('SOCIOEDUCATIVO ACRE', 0.1, 1.06, 2.7, 0.2, '#ffffff'); }, tras(p) { p.texto('SOCIOEDUCATIVO', 0, 1.3, 1.3, 0.18, '#17325f'); } },
};
/** Folha de adesivos: lado esquerdo, lado direito e traseira, um terço cada. */
const FOLHA = [2048, 768] as const;
function pintaArte(c: CanvasRenderingContext2D, arte: NonNullable<(typeof ARTE)[Modelo]>) {
  const [w, H] = FOLHA, h = H / 3;
  [[arte.area, arte.lado, 1], [arte.area, arte.lado, -1], [arte.areaTras, arte.tras, 1]].forEach((q, n) => {
    const [a0, a1, y0, y1] = q[0] as [number, number, number, number], s = q[2] as number, kx = w / (a1 - a0), ky = h / (y1 - y0), X = (m: number) => (s > 0 ? m - a0 : a1 - m) * kx, Y = (m: number) => (y1 - m) * ky;
    c.save(); c.translate(0, n * h); c.beginPath(); c.rect(0, 0, w, h); c.clip();
    (q[1] as (p: Pincel) => void)({
      texto(t, meio, y, largura, alto, cor) { c.save(); c.translate(X(meio), Y(y)); c.scale(kx / 1000, ky / 1000); c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const fonte = (px: number) => { c.font = `800 ${px}px Archivo, Arial, sans-serif`; }; let px = alto * 1000; fonte(px); px *= Math.min(1, (largura * 1000) / c.measureText(t).width); fonte(px); const m = c.measureText(t); c.fillText(t, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); c.restore(); },
      faixa(a, b, b0, b1, cor, inclina = 0) { c.fillStyle = cor; c.beginPath(); c.moveTo(X(a), Y(b0)); c.lineTo(X(b), Y(b0)); c.lineTo(X(b - inclina), Y(b1)); c.lineTo(X(a - inclina), Y(b1)); c.fill(); },
    }); c.restore();
  });
}

/** `cores` cria uma pintura por item; `null` usa a cor original do modelo. */
export async function carregarCarro(nome: Modelo, cores: (Cor | null)[] = [null]) {
  const q = await real(nome), f = FICHAS[nome], d = q.d, meio = d.L / 2;
  const h = { L: d.L, A: d.A, Lg: d.Lg, raio: d.rodas[0][3], placa: f.placa ?? [0.6, meio], giro: f.giro ?? [d.A, 0] } as const;
  // Quem usa recebe cópias, que podem ser descartadas com a cena.
  const copia = (g: T.BufferGeometry) => g.clone(), corpo = copia(q.corpo), adesivos = q.adesivos && copia(q.adesivos), rodasG = q.rodas.map(copia);
  const pinturas = cores.map((c) => lataria(q, c ? new T.Color(...c).multiplyScalar(0.85) : (f.cor ?? null))), mRoda = lataria(q, null, 0.9);
  const arte = ARTE[nome], mAdesivo = arte && new T.MeshStandardMaterial({ map: pintar(...FOLHA, (c) => pintaArte(c, arte)), transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -1 }); if (mAdesivo?.map) { mAdesivo.map.anisotropy = 8; mAdesivo.map.flipY = false; }
  const brilho = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const sombra = pintar(64, 128, (c) => { const g = c.createRadialGradient(32, 32, 3, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.6, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.scale(1, 2); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const chao = new T.MeshBasicMaterial({ map: sombra, transparent: true, depthWrite: false }), gChao = new T.PlaneGeometry(h.Lg * 1.36, h.L * 1.16).rotateX(-Math.PI / 2);
  const base = f.giro && { g: new T.BoxGeometry(1.24, 0.06, 0.24).translate(0, f.giro[0] - 0.06, f.giro[1]), m: new T.MeshStandardMaterial({ color: 0x0c0e11, roughness: 0.6 }) };
  return { h, novo(i = 0) {
    const no = new T.Group(), casca = new T.Group(), sb = new T.Mesh(gChao, chao); sb.position.y = 0.02; no.add(sb, casca);
    const poe = (g: T.BufferGeometry, m: T.Material, sombra: boolean) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = sombra; casca.add(o); };
    poe(corpo, pinturas[i % pinturas.length], true); if (adesivos && mAdesivo) poe(adesivos, mAdesivo, false); if (base) poe(base.g, base.m, true);
    const rodas = d.rodas.map(([x, y, z]) => { const e = new T.Group(), w = new T.Mesh(rodasG[x < 0 ? 0 : 1], mRoda); w.castShadow = true; e.add(w); e.position.set(x, y, z); no.add(e); return { e, w, frente: z < -meio * 0.3 }; });
    const lanternas = [-1, 1].map((s) => { const l = new T.Sprite(new T.SpriteMaterial({ map: brilho, color: 0xff2a1c, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.6 })); l.position.set(s * f.luz[0], f.luz[1], f.luz[2] + 0.06); l.scale.setScalar(0.4); casca.add(l); return l; });
    return { no, casca, rodas, lanternas, h, brilho };
  } };
}
export type Carro = ReturnType<Awaited<ReturnType<typeof carregarCarro>>['novo']>;
