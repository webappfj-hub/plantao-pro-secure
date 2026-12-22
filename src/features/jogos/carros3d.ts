import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { T, pintar } from './tres';

const BIN = import.meta.glob('@/assets/jogos3d/ve-*.bin', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const IMG = import.meta.glob('@/assets/jogos3d/ve-*.webp', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const achar = (m: Record<string, string>, n: string) => Object.entries(m).find(([k]) => k.includes(`/ve-${n}.`))![1];
export type Modelo = 'caminhonete' | 'van' | 'suv' | 'sedan' | 'hatch' | 'caminhao';
interface Cab { nv: number; ni: number; L: number; A: number; Lg: number; raio: number; rodas: number[] }

/** Reflexo de estúdio na pintura e no vidro. */
export function reflexos(r: T.WebGLRenderer, cena: T.Scene, forca: number) { const p = new T.PMREMGenerator(r), a = p.fromScene(new RoomEnvironment(), 0.04); cena.environment = a.texture; cena.environmentIntensity = forca; p.dispose(); return () => a.dispose(); }

export async function carregarCarro(nome: Modelo) {
  const b = await (await fetch(achar(BIN, nome))).arrayBuffer(), l = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))) as Cab;
  let o = 4 + l; const geo = new T.BufferGeometry();
  for (const [a, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) { geo.setAttribute(a, new T.BufferAttribute(new Float32Array(b, o, h.nv * n), n)); o += h.nv * n * 4; }
  geo.setIndex(new T.BufferAttribute(new Uint16Array(b, o, h.ni), 1)); geo.rotateY(Math.PI); // frente para -z
  const t = await new T.TextureLoader().loadAsync(achar(IMG, nome)); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const pintura = new T.MeshPhysicalMaterial({ map: t, color: 0xdfe2e8, roughness: 0.55, metalness: 0.05, clearcoat: 0.38, clearcoatRoughness: 0.22 }), pneu = new T.MeshStandardMaterial({ map: t, roughness: 0.75 });
  const gr = new T.CylinderGeometry(h.raio, h.raio, 0.26, 32), uv = gr.attributes.uv, p = gr.attributes.position, n = gr.attributes.normal;
  for (let i = 0; i < uv.count; i++) if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, (914 + (p.getX(i) / h.raio) * 108) / 1024, (790 + (p.getZ(i) / h.raio) * 108) / 1024); else uv.setXY(i, 914 / 1024, 684 / 1024);
  gr.rotateZ(Math.PI / 2);
  const brilho = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  return { h, novo() {
    const no = new T.Group(), casca = new T.Group(), m = new T.Mesh(geo, pintura); m.castShadow = true; m.receiveShadow = true; casca.add(m); no.add(casca);
    const rodas = h.rodas.flatMap((z) => [-1, 1].map((s) => { const e = new T.Group(), w = new T.Mesh(gr, pneu); w.castShadow = true; e.add(w); e.position.set(s * (h.Lg / 2 - 0.15), h.raio, -z); no.add(e); return { e, w, frente: z > 0 }; }));
    const lanternas = [-1, 1].map((s) => { const q = new T.Sprite(new T.SpriteMaterial({ map: brilho, color: 0xff2a1c, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.6 })); q.position.set(s * h.Lg * 0.42, h.A * (nome === 'caminhao' ? 0.18 : 0.52), h.L / 2 + 0.06); q.scale.setScalar(0.7); casca.add(q); return q; });
    return { no, casca, rodas, lanternas, h, brilho };
  } };
}
export type Carro = ReturnType<Awaited<ReturnType<typeof carregarCarro>>['novo']>;
