import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { T, pintar } from './tres';

const BIN = import.meta.glob('@/assets/jogos3d/ve-*.bin', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const IMG = import.meta.glob('@/assets/jogos3d/ve-*.webp', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const achar = (m: Record<string, string>, n: string) => Object.entries(m).find(([k]) => k.includes(`/ve-${n}.`))![1];
export type Modelo = 'caminhonete' | 'van' | 'suv' | 'sedan' | 'hatch' | 'caminhao';
interface Cab { nv: number; ni: number; L: number; A: number; Lg: number; raio: number; rodas: number[] }

/** Reflexo de estúdio na pintura e no vidro. */
export function reflexos(r: T.WebGLRenderer, cena: T.Scene, forca: number) { const p = new T.PMREMGenerator(r), a = p.fromScene(new RoomEnvironment(), 0.04); cena.environment = a.texture; cena.environmentIntensity = forca; p.dispose(); return () => a.dispose(); }

type Cor = [number, number, number];
/** O que é lataria na foto de cada modelo civil; faróis, vidros e rodas ficam como estão. */
const LATARIA: Partial<Record<Modelo, (r: number, g: number, b: number, x: number, y: number) => boolean>> = {
  hatch: (r, g, b, x, y) => Math.max(r, g, b) - Math.min(r, g, b) < 34 && Math.max(r, g, b) > 78 && !(x > 0.74 && y > 0.64),
  sedan: (r, g, b, x, y) => r > 46 && r > g * 1.55 && r > b * 1.4 && !(x < 0.5 && y > 0.75 && y < 0.83),
  caminhao: (r, g, b) => r > 80 && g > r * 0.55 && b < g * 0.62,
};
function pintarLataria(t: T.Texture, nome: Modelo, cor: Cor) {
  const f = LATARIA[nome], img = t.image as HTMLImageElement; if (!f) return t;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const n = i / 4; if (!f(a[i], a[i + 1], a[i + 2], (n % c.width) / c.width, Math.floor(n / c.width) / c.height)) continue; const v = Math.max(a[i], a[i + 1], a[i + 2]); for (let k = 0; k < 3; k++) a[i + k] = Math.min(255, v * cor[k]); }
  x.putImageData(d, 0, 0); const q = new T.CanvasTexture(c); q.flipY = false; q.colorSpace = T.SRGBColorSpace; q.anisotropy = 8; return q;
}

/** `cores` cria uma pintura por item; `null` mantém a original. */
export async function carregarCarro(nome: Modelo, cores: (Cor | null)[] = [null]) {
  const b = await (await fetch(achar(BIN, nome))).arrayBuffer(), l = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))) as Cab;
  let o = 4 + l; const geo = new T.BufferGeometry();
  for (const [a, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) { geo.setAttribute(a, new T.BufferAttribute(new Float32Array(b, o, h.nv * n), n)); o += h.nv * n * 4; }
  geo.setIndex(new T.BufferAttribute(new Uint16Array(b, o, h.ni), 1)); geo.rotateY(Math.PI); // frente para -z
  const t = await new T.TextureLoader().loadAsync(achar(IMG, nome)); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const pinturas = cores.map((cor) => { const m = cor ? pintarLataria(t, nome, cor) : t; return new T.MeshPhysicalMaterial({ map: m, color: 0xffffff, roughness: 0.5, metalness: 0.08, clearcoat: 0.5, clearcoatRoughness: 0.24, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: 0.07 }); });
  const pneu = new T.MeshStandardMaterial({ map: t, roughness: 0.75 });
  const gr = new T.CylinderGeometry(h.raio, h.raio, 0.26, 32), uv = gr.attributes.uv, p = gr.attributes.position, n = gr.attributes.normal;
  for (let i = 0; i < uv.count; i++) if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, (914 + (p.getX(i) / h.raio) * 108) / 1024, (790 + (p.getZ(i) / h.raio) * 108) / 1024); else uv.setXY(i, 914 / 1024, 684 / 1024);
  gr.rotateZ(Math.PI / 2);
  const brilho = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const sombra = pintar(128, 256, (c) => { c.filter = 'none'; const g = c.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.92)'); g.addColorStop(0.55, 'rgba(0,0,0,.72)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.scale(1, 2); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const chao = new T.MeshBasicMaterial({ map: sombra, transparent: true, depthWrite: false }), gChao = new T.PlaneGeometry(h.Lg * 1.34, h.L * 1.2).rotateX(-Math.PI / 2);
  return { h, novo(i = 0) {
    const no = new T.Group(), casca = new T.Group(), m = new T.Mesh(geo, pinturas[i % pinturas.length]), sb = new T.Mesh(gChao, chao); sb.position.y = 0.02; no.add(sb); m.castShadow = true; m.receiveShadow = true; casca.add(m); no.add(casca);
    const rodas = h.rodas.flatMap((z) => [-1, 1].map((s) => { const e = new T.Group(), w = new T.Mesh(gr, pneu); w.castShadow = true; e.add(w); e.position.set(s * (h.Lg / 2 - 0.15), h.raio, -z); no.add(e); return { e, w, frente: z > 0 }; }));
    const lanternas = [-1, 1].map((s) => { const q = new T.Sprite(new T.SpriteMaterial({ map: brilho, color: 0xff2a1c, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.6 })); q.position.set(s * h.Lg * 0.39, h.A * (nome === 'caminhao' ? 0.18 : 0.52), h.L / 2 + 0.06); q.scale.setScalar(0.5); casca.add(q); return q; });
    return { no, casca, rodas, lanternas, h, brilho };
  } };
}
export type Carro = ReturnType<Awaited<ReturnType<typeof carregarCarro>>['novo']>;
