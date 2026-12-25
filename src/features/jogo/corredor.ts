import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T, pintar } from '@/features/jogos/tres';
import type { Level } from './maze';

/** Área ocupada no chão, em células. */
export interface Ret { x0: number; y0: number; x1: number; y1: number }
type Peca = T.BufferGeometry;
const LADOS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

const cor = (g: Peca, hex: number) => { const n = g.attributes.position.count, c = new T.Color(hex), v = new Float32Array(n * 3); for (let i = 0; i < n; i++) v.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(v, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const caixa = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, rx = 0) => cor(new T.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), hex);
const cano = (r: number, h: number, x: number, y: number, z: number, hex: number, n = 14, r2 = r) => cor(new T.CylinderGeometry(r2, r, h, n).translate(x, y, z), hex);
const deitado = (r: number, l: number, x: number, y: number, z: number, hex: number) => cor(new T.CylinderGeometry(r, r, l, 10).rotateZ(Math.PI / 2).translate(x, y, z), hex);

/**
 * O que existe em corredor de unidade: extintor, banco, bebedouro, lixeira, mural, quadro de luz, balde com placa de piso molhado.
 * x corre ao longo da parede, z sai dela. `pe` é a largura e a profundidade no chão; sem `pe`, fica só na parede.
 */
const COISAS: { pe?: [number, number]; monta: () => Peca[] }[] = [
  { monta: () => [cano(0.075, 0.4, 0, 0.98, 0.12, 0xb3231c, 18), cano(0.075, 0.06, 0, 1.21, 0.12, 0xb3231c, 18, 0.03), cano(0.022, 0.07, 0, 1.27, 0.12, 0x24282e), caixa(0.13, 0.025, 0.03, 0.03, 1.31, 0.12, 0x24282e), cor(new T.TorusGeometry(0.1, 0.011, 6, 14, 2.6).rotateZ(-1.9).translate(0.05, 1.17, 0.14), 0x17191c), caixa(0.1, 0.14, 0.005, 0, 0.98, 0.195, 0xf0ede4), caixa(0.24, 0.24, 0.012, 0, 1.72, 0.012, 0xc4271f), caixa(0.05, 0.13, 0.004, 0, 1.7, 0.021, 0xffffff), caixa(0.08, 0.02, 0.004, 0.02, 1.775, 0.021, 0xffffff)] },
  { pe: [1.5, 0.42], monta: () => [caixa(1.46, 0.045, 0.36, 0, 0.45, 0.22, 0x8a5c34), caixa(1.46, 0.16, 0.03, 0, 0.72, 0.05, 0x8a5c34), caixa(1.46, 0.12, 0.03, 0, 0.9, 0.04, 0x8a5c34), ...[-0.62, 0.62].flatMap((x) => [caixa(0.05, 0.44, 0.05, x, 0.22, 0.36, 0x2b3038), caixa(0.05, 0.98, 0.05, x, 0.49, 0.05, 0x2b3038), caixa(0.05, 0.05, 0.34, x, 0.41, 0.21, 0x2b3038)])] },
  { pe: [0.5, 0.4], monta: () => [caixa(0.42, 0.92, 0.34, 0, 0.48, 0.2, 0xb7bec5), caixa(0.44, 0.05, 0.37, 0, 0.96, 0.2, 0xd9dee2), caixa(0.3, 0.02, 0.22, 0, 0.99, 0.2, 0x7b848c), cano(0.012, 0.12, 0.1, 1.05, 0.12, 0xe3e7ea, 8), deitado(0.012, 0.08, 0.06, 1.11, 0.12, 0xe3e7ea), caixa(0.32, 0.3, 0.008, 0, 0.3, 0.374, 0x959da5), ...[0.2, 0.26, 0.32, 0.38].map((y) => caixa(0.26, 0.012, 0.006, 0, y, 0.381, 0x5d666e))] },
  { pe: [0.42, 0.4], monta: () => [cano(0.15, 0.62, 0, 0.33, 0.2, 0x3f5f4a, 20, 0.18), cano(0.19, 0.05, 0, 0.66, 0.2, 0x2b4234, 20), caixa(0.14, 0.1, 0.03, 0, 0.6, 0.375, 0x20252b, 0.2), caixa(0.12, 0.12, 0.004, 0, 0.36, 0.377, 0xe8ece4, 0.05)] },
  { monta: () => [caixa(1.3, 0.86, 0.035, 0, 1.68, 0.02, 0x6b4a2b), caixa(1.22, 0.78, 0.01, 0, 1.68, 0.04, 0x9c7a4c), ...([[-0.42, 1.8, 0.3, 0.38, 0xf3f1ea], [-0.06, 1.84, 0.26, 0.32, 0xdfe9f2], [0.32, 1.77, 0.34, 0.24, 0xf5e6a8], [-0.4, 1.42, 0.24, 0.18, 0xe9d3cf], [0.02, 1.48, 0.3, 0.26, 0xf3f1ea], [0.4, 1.46, 0.22, 0.3, 0xd6e6d4]] as const).flatMap(([x, y, w, h, c]) => [caixa(w, h, 0.004, x, y, 0.048, c), ...[0.3, 0.16, 0.02, -0.12].map((k) => caixa(w * 0.74, 0.008, 0.002, x, y + h * k, 0.051, 0x6f757c)), caixa(0.022, 0.022, 0.012, x, y + h / 2 - 0.02, 0.054, 0xc4271f)])] },
  { monta: () => [caixa(0.5, 0.72, 0.13, 0, 1.5, 0.07, 0x8b949c), caixa(0.44, 0.66, 0.012, 0, 1.5, 0.141, 0x9fa8b0), caixa(0.03, 0.09, 0.02, 0.18, 1.5, 0.152, 0x2b3038), caixa(0.13, 0.11, 0.004, -0.02, 1.66, 0.149, 0xe8b52a), deitado(0.02, 0.05, 0, 1.9, 0.07, 0x5f6870), cano(0.02, 0.86, -0.12, 2.29, 0.06, 0x6f7881, 10), cano(0.02, 0.86, 0.12, 2.29, 0.06, 0x6f7881, 10)] },
  { pe: [0.95, 0.42], monta: () => [cano(0.13, 0.28, -0.26, 0.15, 0.22, 0xd9a520, 20, 0.16), cor(new T.TorusGeometry(0.15, 0.008, 6, 20, Math.PI).translate(-0.26, 0.29, 0.22), 0x6f7881), cor(new T.CylinderGeometry(0.012, 0.012, 1.4, 8).rotateX(-0.12).translate(-0.24, 0.86, 0.13), 0x9a6b3f), cano(0.07, 0.1, -0.25, 0.32, 0.2, 0xd8d4c8, 12, 0.04), caixa(0.26, 0.58, 0.014, 0.28, 0.3, 0.32, 0xe8b52a, -0.22), caixa(0.26, 0.58, 0.014, 0.28, 0.3, 0.14, 0xe8b52a, 0.22), caixa(0.05, 0.2, 0.004, 0.28, 0.34, 0.326, 0x17191c, -0.22), caixa(0.05, 0.05, 0.004, 0.28, 0.18, 0.363, 0x17191c, -0.22)] },
];

/** Mobília, canos, janelas e luzes dos corredores. Devolve o que ocupa o chão e o pisca das lâmpadas. */
export function mobiliar({ cena, level, CEL, ALT, livre, sorte }: { cena: T.Scene; level: Level; CEL: number; ALT: number; livre: (x: number, y: number) => boolean; sorte: (x: number, y: number, k: number) => number }) {
  const { wall, w, h } = level, chao: Ret[] = [], solta: Peca[] = [], px = (c: number) => c * CEL, muro = (x: number, y: number) => wall[y]?.[x] !== false;
  const janelas: { x: number; z: number; ry: number }[] = [], lampadas: { x: number; z: number; fase: number }[] = [];
  const leva = (g: Peca, x: number, y: number, a: number, b: number, desvio = 0) => g.translate(desvio, 0, 0).rotateY(Math.atan2(-a, -b)).translate(px(x + 0.5 + a * 0.5), 0, px(y + 0.5 + b * 0.5));
  let ultima = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (muro(x, y)) continue;
    const paredes = LADOS.filter(([a, b]) => muro(x + a, y + b)), ew = !muro(x - 1, y) && !muro(x + 1, y), ns = !muro(x, y - 1) && !muro(x, y + 1), sala = level.salas.some((s) => x >= s.x && x < s.x + 3 && y >= s.y && y < s.y + 3);
    if (sala) continue;
    // Eletroduto e cano d'água acompanham o corredor junto ao forro.
    if (ew !== ns) { const [a, b] = ew ? [0, -1] : [-1, 0]; if (muro(x + a, y + b)) for (const [r, d, alto, c] of [[0.045, 0.1, 0.13, 0x8e3b2e], [0.025, 0.2, 0.09, 0x7b848c]]) { solta.push(leva(deitado(r, CEL, 0, ALT - alto, d, c), x, y, a, b)); solta.push(leva(caixa(0.05, 0.05, d + r, 0, ALT - alto + r + 0.01, (d + r) / 2, 0x3a424b), x, y, a, b)); } }
    if (!livre(x, y) || !paredes.length) { continue; }
    if (sorte(x, y, 41) < 0.16 && lampadas.every((l) => Math.hypot(l.x - px(x + 0.5), l.z - px(y + 0.5)) > CEL * 3.2)) lampadas.push({ x: px(x + 0.5), z: px(y + 0.5), fase: sorte(x, y, 42) });
    if (sorte(x, y, 31) > 0.62) continue;
    const [a, b] = paredes[Math.floor(sorte(x, y, 32) * paredes.length)];
    if (sorte(x, y, 33) < 0.2) { janelas.push({ x: px(x + 0.5 + a * 0.5) - a * 0.012, z: px(y + 0.5 + b * 0.5) - b * 0.012, ry: Math.atan2(-a, -b) }); continue; }
    let k = Math.floor(sorte(x, y, 34) * COISAS.length); if (k === ultima) k = (k + 1) % COISAS.length; const c = COISAS[k];
    // No chão só cabe no trecho reto: na esquina atrapalharia a volta.
    if (c.pe && ew === ns) k = k === 1 ? 4 : 0; ultima = k; const q = COISAS[k], desvio = q.pe ? (sorte(x, y, 35) - 0.5) * (CEL - q.pe[0] - 0.2) : (sorte(x, y, 35) - 0.5) * 0.7;
    solta.push(...q.monta().map((g) => leva(g, x, y, a, b, desvio)));
    if (q.pe) { const l = q.pe[0] / 2 / CEL, d = q.pe[1] / CEL, s = Math.sin(Math.atan2(-a, -b)), co = Math.cos(Math.atan2(-a, -b)), cx = x + 0.5 + (co * desvio) / CEL, cy = y + 0.5 - (s * desvio) / CEL; chao.push(b ? { x0: cx - l, x1: cx + l, y0: b < 0 ? y : y + 1 - d, y1: b < 0 ? y + d : y + 1 } : { y0: cy - l, y1: cy + l, x0: a < 0 ? x : x + 1 - d, x1: a < 0 ? x + d : x + 1 }); }
  }
  if (solta.length) { const g = mergeGeometries(solta)!; solta.forEach((q) => q.dispose()); const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.12 })); m.castShadow = m.receiveShadow = true; cena.add(m); }

  const o = new T.Object3D(), varios = (g: T.BufferGeometry, m: T.Material, l: { x: number; z: number; ry?: number }[], y: number, rx = 0) => { if (!l.length) return; const i = new T.InstancedMesh(g, m, l.length); l.forEach((p, k) => { o.position.set(p.x, y, p.z); o.rotation.set(rx, p.ry ?? 0, 0); o.updateMatrix(); i.setMatrixAt(k, o.matrix); }); cena.add(i); };
  // Janela alta com grade: noite de lua do lado de fora e o recorte da luz no chão.
  const vidro = pintar(256, 160, (c) => { c.fillStyle = '#20262d'; c.fillRect(0, 0, 256, 160); const g = c.createLinearGradient(0, 14, 0, 146); g.addColorStop(0, '#2b3d56'); g.addColorStop(1, '#7f95ac'); c.fillStyle = g; c.fillRect(14, 14, 228, 132); c.fillStyle = '#eef3f8'; c.beginPath(); c.arc(186, 48, 15, 0, 7); c.fill(); c.fillStyle = '#121a22'; c.beginPath(); c.moveTo(14, 146); for (let i = 0; i <= 12; i++) c.lineTo(14 + i * 19, 112 - Math.abs(Math.sin(i * 1.9)) * 26); c.lineTo(242, 146); c.fill(); c.fillStyle = '#171c22'; for (let i = 1; i < 8; i++) c.fillRect(14 + i * 28.5 - 3, 14, 6, 132); c.fillRect(14, 76, 228, 7); });
  varios(new T.PlaneGeometry(1.15, 0.72), new T.MeshBasicMaterial({ map: vidro, toneMapped: false, color: 0xb9c4d0 }), janelas, 2.02);
  const halo = pintar(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.45, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), soma = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: halo } as const;
  varios(new T.PlaneGeometry(1.5, 1.9), new T.MeshBasicMaterial({ ...soma, color: 0x5f7fa8, opacity: 0.3 }), janelas.map((j) => ({ x: j.x + Math.sin(j.ry) * 0.95, z: j.z + Math.cos(j.ry) * 0.95, ry: 0 })), 0.014, -Math.PI / 2);

  // Lâmpadas de emergência que ainda funcionam: uma luz só, que atende a mais próxima.
  const luz = new T.PointLight(0xcfe3d6, 0, 7.5, 1.6); cena.add(luz);
  const acesas = lampadas.map((l) => { const g = new T.Group(), tubo = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 1.12, 10).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xe6f4ea, toneMapped: false })), calha = new T.Mesh(new T.BoxGeometry(1.24, 0.05, 0.14), new T.MeshStandardMaterial({ color: 0xa9b1b8, roughness: 0.5 })), poca = new T.Mesh(new T.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ ...soma, color: 0x8fb5a0, opacity: 0.2 })); calha.position.y = ALT - 0.03; tubo.position.y = ALT - 0.085; poca.position.y = 0.016; g.add(calha, tubo, poca); g.position.set(l.x, 0, l.z); cena.add(g); return { ...l, tubo: tubo.material as T.MeshBasicMaterial, poca: poca.material as T.MeshBasicMaterial }; });
  return {
    chao,
    quadro(t: number, x: number, z: number) {
      let melhor: (typeof acesas)[number] | null = null, d0 = 14, forca = 0;
      for (const l of acesas) { const s = t / 1000 + l.fase * 40, falha = Math.sin(s * 2.1) + Math.sin(s * 5.3) > 1.35 ? (Math.sin(s * 61) > 0 ? 1 : 0.15) : 1, d = Math.hypot(l.x - x, l.z - z); l.tubo.color.setRGB(0.9 * falha, 0.96 * falha, 0.92 * falha); l.poca.opacity = 0.2 * falha; if (d < d0) { d0 = d; melhor = l; forca = falha; } }
      // Troca de lâmpada só quando a luz já apagou pela distância.
      if (melhor) luz.position.set(melhor.x, ALT - 0.25, melhor.z); luz.intensity = melhor ? 5.5 * forca * Math.min(1, (14 - d0) / 5) : 0;
    },
  };
}
