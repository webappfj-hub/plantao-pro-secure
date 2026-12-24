import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T, pintar } from './tres';
import { aliviar, montado, type Postura } from './piloto';

/**
 * Motos modeladas em código, em medidas reais (metros). A frente aponta para −z e o chão é y = 0.
 * `naked`: quatro cilindros de 650 cc, farol redondo e curvas do escape à mostra. `rua`: 160 cc de baixa cilindrada.
 * `policia`: trail com baús e giroflex. `eletrica`: bicicleta elétrica de pneu largo.
 */
export type ModeloMoto = 'naked' | 'rua' | 'policia' | 'eletrica';
type V3 = [number, number, number];
type Mat = 'tinta' | 'fosco' | 'metal' | 'luz';
interface Seccao { z: number; y: number; w: number; h: number; n?: number }

const cor = (g: T.BufferGeometry, hex: number) => { const c = new T.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
const junta = (l: T.BufferGeometry[]) => mergeGeometries(l.map((g) => { const s = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(s.attributes)) if (!['position', 'normal', 'color'].includes(n)) s.deleteAttribute(n); return s; }));
/** Corpo liso que passa por seções arredondadas: tanque, banco, rabeta, farol. */
function corpo(s: Seccao[], hex: number, passos = 7) {
  const lados = 26, fino: Seccao[] = [], cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  for (let i = 0; i < s.length - 1; i++) for (let k = 0; k < passos; k++) { const t = k / passos, q = [s[Math.max(0, i - 1)], s[i], s[i + 1], s[Math.min(s.length - 1, i + 2)]], f = (c: 'z' | 'y' | 'w' | 'h') => cr(q[0][c], q[1][c], q[2][c], q[3][c], t); fino.push({ z: f('z'), y: f('y'), w: Math.max(0.002, f('w')), h: Math.max(0.002, f('h')), n: (q[1].n ?? 2.3) * (1 - t) + (q[2].n ?? 2.3) * t }); }
  fino.push(s[s.length - 1]); const pos: number[] = [], ix: number[] = [];
  for (const q of fino) for (let i = 0; i < lados; i++) { const a = (i / lados) * Math.PI * 2, c = Math.cos(a), e = Math.sin(a), n = 2 / (q.n ?? 2.3); pos.push(Math.sign(c) * Math.abs(c) ** n * q.w, q.y + Math.sign(e) * Math.abs(e) ** n * q.h, q.z); }
  for (let j = 0; j < fino.length - 1; j++) for (let i = 0; i < lados; i++) { const a = j * lados + i, b = j * lados + ((i + 1) % lados); ix.push(a, a + lados, b, b, a + lados, b + lados); }
  for (const [j, inv] of [[0, false], [fino.length - 1, true]] as const) { const m = pos.length / 3, q = fino[j]; pos.push(0, q.y, q.z); for (let i = 0; i < lados; i++) { const a = j * lados + i, b = j * lados + ((i + 1) % lados); if (inv) ix.push(m, b, a); else ix.push(m, a, b); } }
  const sentido = s[s.length - 1].z > s[0].z; if (sentido) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return cor(g, hex);
}
const tubo = (p: V3[], r: number, hex: number, lados = 10) => cor(new T.TubeGeometry(new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...q)), false, 'catmullrom', 0.35), p.length * 7, r, lados), hex);
const barra = (a: V3, b: V3, r: number, hex: number, r2 = r, lados = 14) => { const u = new T.Vector3(...a), v = new T.Vector3(...b), g = new T.CylinderGeometry(r2, r, u.distanceTo(v), lados); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().sub(u).normalize())); const m = u.add(v).multiplyScalar(0.5); return cor(g.translate(m.x, m.y, m.z), hex); };
const bloco = (w: number, h: number, d: number, p: V3, hex: number, rx = 0, r = 0.018) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); return cor(new T.ExtrudeGeometry(s, { depth: d - r, bevelSize: r * 0.5, bevelThickness: r * 0.5, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -(d - r) / 2).rotateX(rx).translate(...p), hex); };
const disco = (r: number, e: number, p: V3, hex: number, lados = 26) => cor(new T.CylinderGeometry(r, r, e, lados).rotateZ(Math.PI / 2).translate(...p), hex);

/** Roda deitada no eixo x, centrada na origem: pneu com perfil de moto, aro, raios, disco e cubo. */
function roda(R: number, larg: number, raios: number, discos: number, hexAro: number, coroa = false) {
  const h = larg * 0.5, perfil: T.Vector2[] = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI * 0.62 + (i / 14) * Math.PI * 1.24; perfil.push(new T.Vector2(R - h + Math.cos(a) * h, Math.sin(a) * larg * 0.5)); }
  const Ra = R - h * 1.3, f = [cor(new T.LatheGeometry(perfil, 46).rotateZ(Math.PI / 2), 0x17181a)], m: T.BufferGeometry[] = [], t: T.BufferGeometry[] = [];
  t.push(cor(new T.LatheGeometry([[Ra + 0.012, -larg * 0.4], [Ra - 0.012, -larg * 0.4], [Ra - 0.022, 0], [Ra - 0.012, larg * 0.4], [Ra + 0.012, larg * 0.4]].map(([a, b]) => new T.Vector2(a, b)), 46).rotateZ(Math.PI / 2), hexAro));
  for (let i = 0; i < raios; i++) { const a = (i / raios) * Math.PI * 2; if (raios > 12) m.push(barra([(i % 2 ? 1 : -1) * larg * 0.3, Math.cos(a) * 0.03, Math.sin(a) * 0.03], [0, Math.cos(a + 0.22) * Ra, Math.sin(a + 0.22) * Ra], 0.0022, 0xc9ced6, 0.0022, 4)); else for (const q of [-0.17, 0.17]) t.push(barra([0, Math.cos(a) * 0.045, Math.sin(a) * 0.045], [0, Math.cos(a + q) * Ra, Math.sin(a + q) * Ra], 0.0135, hexAro, 0.0105, 8)); }
  m.push(disco(0.045, larg * 0.95, [0, 0, 0], 0x8d949d)); const Rd = Math.min(Ra - 0.03, R * 0.5);
  for (let k = 0; k < discos; k++) { const x = (discos > 1 ? (k ? 1 : -1) : -1) * larg * 0.56; m.push(cor(new T.RingGeometry(Rd * 0.7, Rd, 36).rotateY(Math.PI / 2).translate(x + 0.003, 0, 0), 0xb9bec6), cor(new T.RingGeometry(Rd * 0.7, Rd, 36).rotateY(-Math.PI / 2).translate(x - 0.003, 0, 0), 0xb9bec6)); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; f.push(barra([x, Math.cos(a) * 0.04, Math.sin(a) * 0.04], [x, Math.cos(a) * Rd * 0.74, Math.sin(a) * Rd * 0.74], 0.007, 0x2a2d31, 0.007, 6)); } }
  if (coroa) m.push(disco(R * 0.36, 0.008, [larg * 0.62, 0, 0], 0x6c7178));
  return { fosco: junta(f), metal: junta(m), tinta: junta(t) };
}
interface Peca { m: Mat; g: T.BufferGeometry }
interface Planta { L: number; A: number; Lg: number; raio: number; eixos: [number, number]; larg: [number, number]; raios: number; aro: number; discos: number; postura: Postura; placa: V3; lanterna: V3; farol: V3; pecas: () => Peca[]; mesa: V3; giro?: V3 }
const ESPELHOS = (y: number, z: number, x = 0.36): Peca[] => [-1, 1].flatMap((s): Peca[] => [{ m: 'fosco', g: tubo([[s * (x - 0.1), y - 0.1, z + 0.04], [s * (x - 0.05), y - 0.02, z], [s * x, y + 0.04, z]], 0.006, 0x1a1c1f, 6) }, { m: 'fosco', g: corpo([{ z: z - 0.03, y: y + 0.06, w: 0.02, h: 0.015 }, { z: z - 0.01, y: y + 0.06, w: 0.06, h: 0.036 }, { z: z + 0.012, y: y + 0.06, w: 0.062, h: 0.038 }], 0x1a1c1f, 3).translate(s * (x + 0.03), 0, 0) }, { m: 'metal', g: corpo([{ z: z + 0.012, y: y + 0.06, w: 0.056, h: 0.033 }, { z: z + 0.015, y: y + 0.06, w: 0.054, h: 0.031 }], 0xdfe9f5, 1).translate(s * (x + 0.03), 0, 0) }]);
const GUIDAO = (y: number, z: number, x: number, recuo = 0.1): Peca[] => [{ m: 'fosco', g: tubo([[-x, y, z + recuo], [-x * 0.55, y + 0.015, z + recuo * 0.45], [-0.09, y - 0.02, z], [0.09, y - 0.02, z], [x * 0.55, y + 0.015, z + recuo * 0.45], [x, y, z + recuo]], 0.012, 0x23262a) }, ...[-1, 1].flatMap((s): Peca[] => [{ m: 'fosco', g: barra([s * (x - 0.115), y + 0.001, z + recuo * 0.87], [s * x, y, z + recuo], 0.018, 0x0f1011) }, { m: 'metal', g: tubo([[s * (x - 0.13), y + 0.004, z + recuo * 0.6], [s * (x - 0.06), y, z + recuo * 0.45], [s * (x + 0.01), y - 0.006, z + recuo * 0.55]], 0.005, 0xa8adb5, 6) }, { m: 'fosco', g: bloco(0.045, 0.035, 0.05, [s * (x - 0.14), y + 0.004, z + recuo * 0.75], 0x1b1d20, 0, 0.008) }])];
/** Garfo inclinado: tubo dourado em cima, canela e pinça embaixo. */
const GARFO = (r: number, zf: number, topo: V3, ouro: number, af = 0.095): Peca[] => [-1, 1].flatMap((s): Peca[] => { const x = s * af, meio: V3 = [x, r + (topo[1] - r) * 0.42, zf + (topo[2] - zf) * 0.42]; return [{ m: 'metal', g: barra([x, r - 0.02, zf], meio, 0.02, 0xb9bec6, 0.017) }, { m: 'metal', g: barra(meio, [x, topo[1], topo[2]], 0.027, ouro) }, { m: 'fosco', g: bloco(0.045, 0.11, 0.06, [x, r + 0.02, zf], 0x202327, -0.4, 0.012) }, { m: 'metal', g: bloco(0.034, 0.1, 0.05, [x - s * 0.012, r + 0.085, zf + 0.12], 0xb08a3c, 0.5, 0.01) }]; });
const PISCAS = (y: number, z: number, x: number): Peca[] => [-1, 1].flatMap((s): Peca[] => [{ m: 'fosco', g: barra([s * 0.06, y, z], [s * x, y, z], 0.007, 0x17181a) }, { m: 'luz', g: corpo([{ z: z - 0.022, y, w: 0.018, h: 0.012 }, { z, y, w: 0.034, h: 0.017 }, { z: z + 0.022, y, w: 0.018, h: 0.012 }], 0xff9a1c, 3).translate(s * x, 0, 0) }]);
const PEDAIS = (y: number, z: number, x = 0.2): Peca[] => [-1, 1].map((s): Peca => ({ m: 'fosco', g: barra([s * 0.12, y, z], [s * (x + 0.05), y, z], 0.012, 0x33373c) }));

const PLANTAS: Record<ModeloMoto, Planta> = {
  naked: {
    L: 2.13, A: 1.12, Lg: 0.79, raio: 0.32, eixos: [-0.76, 0.69], larg: [0.12, 0.185], raios: 5, aro: 0x1b1d20, discos: 2, mesa: [0, 0.94, -0.42],
    postura: { banco: [0, 0.83, 0.2], mao: [0.35, 0.99, -0.29], pe: [0.2, 0.34, 0.27], tronco: 0.36 }, placa: [0, 0.52, 0.98], lanterna: [0, 0.79, 0.77], farol: [0, 0.87, -0.72],
    pecas: () => [
      ...GARFO(0.32, -0.76, [0, 0.92, -0.45], 0xc79a3a, 0.1), { m: 'fosco', g: bloco(0.27, 0.045, 0.09, [0, 0.9, -0.44], 0x24272b, 0.42) }, { m: 'fosco', g: bloco(0.26, 0.05, 0.08, [0, 0.7, -0.54], 0x24272b, 0.42) },
      // Para-lama dianteiro
      { m: 'tinta', g: corpo([{ z: -0.96, y: 0.6, w: 0.05, h: 0.008 }, { z: -0.86, y: 0.655, w: 0.074, h: 0.014 }, { z: -0.74, y: 0.672, w: 0.08, h: 0.016 }, { z: -0.6, y: 0.62, w: 0.074, h: 0.014 }, { z: -0.52, y: 0.55, w: 0.05, h: 0.008 }], 0xffffff) },
      // Farol redondo com anel de luz
      { m: 'fosco', g: corpo([{ z: -0.7, y: 0.87, w: 0.1, h: 0.1, n: 2 }, { z: -0.64, y: 0.87, w: 0.104, h: 0.104, n: 2 }, { z: -0.56, y: 0.87, w: 0.07, h: 0.07, n: 2 }, { z: -0.53, y: 0.87, w: 0.02, h: 0.02, n: 2 }], 0x202226) }, { m: 'luz', g: cor(new T.TorusGeometry(0.077, 0.012, 10, 34).translate(0, 0.87, -0.703), 0xffffff) }, { m: 'luz', g: cor(new T.CircleGeometry(0.066, 28).rotateY(Math.PI).translate(0, 0.87, -0.705), 0x9fb4c8) }, { m: 'metal', g: bloco(0.13, 0.012, 0.012, [0, 0.87, -0.71], 0x30343a, 0, 0.004) },
      { m: 'fosco', g: bloco(0.15, 0.075, 0.025, [0, 1.0, -0.545], 0x111316, -0.75, 0.012) }, { m: 'luz', g: bloco(0.125, 0.052, 0.006, [0, 1.014, -0.532], 0x5f7f96, -0.75, 0.003) },
      // Tanque musculoso, com queda para o banco e os vãos dos joelhos
      { m: 'tinta', g: corpo([{ z: -0.43, y: 0.87, w: 0.05, h: 0.04 }, { z: -0.36, y: 0.875, w: 0.135, h: 0.085, n: 2.7 }, { z: -0.22, y: 0.88, w: 0.178, h: 0.118, n: 2.9 }, { z: -0.08, y: 0.868, w: 0.168, h: 0.115, n: 2.7 }, { z: 0.04, y: 0.835, w: 0.112, h: 0.088, n: 2.4 }, { z: 0.12, y: 0.805, w: 0.08, h: 0.05 }], 0xffffff) }, { m: 'metal', g: cor(new T.CylinderGeometry(0.034, 0.036, 0.014, 22).translate(0, 1.0, -0.21), 0x9aa0a8) },
      // Aletas laterais do tanque
      ...[-1, 1].map((s): Peca => ({ m: 'fosco', g: corpo([{ z: -0.5, y: 0.78, w: 0.012, h: 0.03 }, { z: -0.4, y: 0.79, w: 0.02, h: 0.078 }, { z: -0.26, y: 0.77, w: 0.018, h: 0.06 }, { z: -0.12, y: 0.755, w: 0.01, h: 0.02 }], 0x2b2e33).translate(s * 0.168, 0, 0) })),
      // Banco em dois níveis e rabeta curta
      { m: 'fosco', g: corpo([{ z: 0.06, y: 0.8, w: 0.075, h: 0.03 }, { z: 0.16, y: 0.795, w: 0.13, h: 0.036, n: 2.8 }, { z: 0.31, y: 0.802, w: 0.14, h: 0.04, n: 2.8 }, { z: 0.41, y: 0.85, w: 0.115, h: 0.042 }, { z: 0.55, y: 0.872, w: 0.1, h: 0.034 }, { z: 0.66, y: 0.872, w: 0.05, h: 0.018 }], 0x141517) },
      { m: 'tinta', g: corpo([{ z: 0.3, y: 0.745, w: 0.09, h: 0.03 }, { z: 0.44, y: 0.775, w: 0.12, h: 0.052 }, { z: 0.6, y: 0.815, w: 0.098, h: 0.045 }, { z: 0.73, y: 0.835, w: 0.05, h: 0.022 }], 0xffffff) }, { m: 'luz', g: bloco(0.1, 0.022, 0.03, [0, 0.8, 0.74], 0xff1c14, 0, 0.008) },
      { m: 'fosco', g: tubo([[0, 0.76, 0.6], [0, 0.66, 0.78], [0, 0.56, 0.94]], 0.018, 0x17181a) }, { m: 'fosco', g: bloco(0.2, 0.15, 0.01, [0, 0.52, 0.965], 0x17181a, -0.2, 0.01) }, ...PISCAS(0.63, 0.82, 0.13), ...PISCAS(0.79, -0.58, 0.18),
      // Quadro, motor de quatro cilindros e curvas do escape descendo para a direita
      ...[-1, 1].flatMap((s): Peca[] => [{ m: 'fosco', g: tubo([[s * 0.05, 0.82, -0.42], [s * 0.15, 0.74, -0.24], [s * 0.155, 0.62, 0.04], [s * 0.13, 0.42, 0.18]], 0.024, 0x23262a) }, { m: 'fosco', g: tubo([[s * 0.14, 0.62, 0.04], [s * 0.1, 0.72, 0.32], [s * 0.07, 0.78, 0.56]], 0.015, 0x23262a) }, { m: 'metal', g: tubo([[s * 0.11, 0.4, 0.2], [s * 0.125, 0.36, 0.42], [s * 0.12, 0.32, 0.69]], 0.03, 0x4a4f56) }]),
      { m: 'fosco', g: bloco(0.4, 0.22, 0.32, [0, 0.4, 0], 0x2a2d32, 0, 0.05) }, { m: 'fosco', g: bloco(0.37, 0.25, 0.2, [0, 0.58, -0.14], 0x34383e, 0.3, 0.02) }, { m: 'metal', g: bloco(0.36, 0.09, 0.2, [0, 0.72, -0.18], 0x555b63, 0.3, 0.03) }, ...[0, 1, 2, 3, 4, 5].map((i): Peca => ({ m: 'metal', g: bloco(0.385, 0.008, 0.21, [0, 0.49 + i * 0.03, -0.112 - i * 0.0095], 0x71777f, 0.3, 0.003) })),
      { m: 'metal', g: disco(0.095, 0.03, [0.21, 0.4, 0.04], 0x6a5a3a) }, { m: 'metal', g: disco(0.08, 0.03, [-0.21, 0.4, -0.04], 0x555b63) }, { m: 'metal', g: disco(0.05, 0.035, [0.21, 0.38, -0.12], 0x7d838b) },
      ...[-0.135, -0.045, 0.045, 0.135].map((x): Peca => ({ m: 'metal', g: tubo([[x, 0.64, -0.26], [x + 0.012, 0.58, -0.37], [x * 0.85 + 0.03, 0.42, -0.39], [x * 0.6 + 0.05, 0.27, -0.3], [x * 0.35 + 0.07, 0.19, -0.14], [0.08, 0.175, 0.02]], 0.0185, 0xa8814c) })),
      { m: 'metal', g: tubo([[0.08, 0.175, 0], [0.1, 0.18, 0.16], [0.16, 0.24, 0.3], [0.2, 0.31, 0.42]], 0.034, 0x858b93) }, { m: 'fosco', g: corpo([{ z: 0.28, y: 0.25, w: 0.035, h: 0.04 }, { z: 0.36, y: 0.29, w: 0.052, h: 0.062 }, { z: 0.56, y: 0.37, w: 0.055, h: 0.066 }, { z: 0.63, y: 0.4, w: 0.03, h: 0.036 }], 0x2b2e33).translate(0.2, 0, 0) },
      { m: 'fosco', g: bloco(0.34, 0.24, 0.035, [0, 0.52, -0.42], 0x15171a, 0.2, 0.01) }, ...Array.from({ length: 9 }, (_, i): Peca => ({ m: 'metal', g: bloco(0.3, 0.004, 0.008, [0, 0.42 + i * 0.025, -0.442 - (i - 4) * -0.005], 0x5a6068, 0, 0.001) })),
      { m: 'metal', g: tubo([[0.115, 0.4, 0.1], [0.118, 0.42, 0.4], [0.118, 0.43, 0.69]], 0.008, 0x8b7a4a, 5) }, { m: 'metal', g: tubo([[0.115, 0.32, 0.1], [0.118, 0.25, 0.4], [0.118, 0.21, 0.69]], 0.008, 0x8b7a4a, 5) }, { m: 'metal', g: barra([0, 0.4, 0.26], [0, 0.68, 0.2], 0.032, 0xc23028) },
      ...GUIDAO(1.0, -0.42, 0.38, 0.12), ...ESPELHOS(1.12, -0.42, 0.33), ...PEDAIS(0.33, 0.24),
    ],
  },
  rua: {
    L: 2.0, A: 1.1, Lg: 0.74, raio: 0.305, eixos: [-0.67, 0.64], larg: [0.085, 0.105], raios: 6, aro: 0x24272b, discos: 1, mesa: [0, 0.95, -0.36],
    postura: { banco: [0, 0.81, 0.2], mao: [0.33, 1.02, -0.23], pe: [0.19, 0.31, 0.12], tronco: 0.16 }, placa: [0, 0.54, 0.88], lanterna: [0, 0.76, 0.76], farol: [0, 0.88, -0.6],
    pecas: () => [
      ...GARFO(0.305, -0.67, [0, 0.92, -0.38], 0xaab0b8, 0.085), { m: 'fosco', g: bloco(0.22, 0.04, 0.07, [0, 0.88, -0.38], 0x24272b, 0.4) },
      { m: 'tinta', g: corpo([{ z: -0.88, y: 0.55, w: 0.04, h: 0.008 }, { z: -0.77, y: 0.622, w: 0.056, h: 0.013 }, { z: -0.62, y: 0.638, w: 0.06, h: 0.014 }, { z: -0.48, y: 0.55, w: 0.045, h: 0.008 }], 0xffffff) },
      { m: 'tinta', g: corpo([{ z: -0.62, y: 0.86, w: 0.05, h: 0.045 }, { z: -0.57, y: 0.88, w: 0.1, h: 0.1, n: 2.8 }, { z: -0.48, y: 0.93, w: 0.095, h: 0.09 }, { z: -0.42, y: 0.96, w: 0.06, h: 0.05 }], 0xffffff) }, { m: 'luz', g: corpo([{ z: -0.632, y: 0.855, w: 0.03, h: 0.02 }, { z: -0.6, y: 0.86, w: 0.078, h: 0.05, n: 2.6 }], 0xe6eef6, 3) }, { m: 'luz', g: bloco(0.11, 0.05, 0.006, [0, 1.01, -0.42], 0x5f7f96, -0.8, 0.003) },
      { m: 'tinta', g: corpo([{ z: -0.36, y: 0.85, w: 0.05, h: 0.04 }, { z: -0.27, y: 0.85, w: 0.13, h: 0.08, n: 2.7 }, { z: -0.12, y: 0.845, w: 0.135, h: 0.095, n: 2.7 }, { z: 0.02, y: 0.81, w: 0.09, h: 0.07 }, { z: 0.08, y: 0.79, w: 0.06, h: 0.04 }], 0xffffff) }, ...[-1, 1].map((s): Peca => ({ m: 'tinta', g: corpo([{ z: -0.42, y: 0.72, w: 0.012, h: 0.03 }, { z: -0.3, y: 0.74, w: 0.022, h: 0.085 }, { z: -0.14, y: 0.71, w: 0.014, h: 0.04 }], 0xffffff).translate(s * 0.135, 0, 0) })),
      { m: 'fosco', g: corpo([{ z: 0.02, y: 0.785, w: 0.07, h: 0.03 }, { z: 0.16, y: 0.775, w: 0.12, h: 0.035, n: 2.8 }, { z: 0.4, y: 0.79, w: 0.13, h: 0.038, n: 2.8 }, { z: 0.6, y: 0.805, w: 0.1, h: 0.028 }], 0x141517) }, { m: 'tinta', g: corpo([{ z: 0.24, y: 0.71, w: 0.08, h: 0.03 }, { z: 0.42, y: 0.735, w: 0.115, h: 0.045 }, { z: 0.62, y: 0.77, w: 0.085, h: 0.035 }, { z: 0.74, y: 0.785, w: 0.045, h: 0.018 }], 0xffffff) }, { m: 'luz', g: bloco(0.11, 0.045, 0.03, [0, 0.755, 0.73], 0xff1c14, 0, 0.012) }, { m: 'metal', g: tubo([[-0.12, 0.8, 0.5], [-0.12, 0.86, 0.7], [0, 0.87, 0.76], [0.12, 0.86, 0.7], [0.12, 0.8, 0.5]], 0.011, 0x8d949d) },
      { m: 'fosco', g: corpo([{ z: 0.62, y: 0.72, w: 0.05, h: 0.012 }, { z: 0.8, y: 0.6, w: 0.058, h: 0.012 }, { z: 0.92, y: 0.42, w: 0.05, h: 0.01 }], 0x17181a) }, ...PISCAS(0.68, 0.78, 0.13), ...PISCAS(0.8, -0.5, 0.17),
      ...[-1, 1].flatMap((s): Peca[] => [{ m: 'fosco', g: tubo([[s * 0.03, 0.84, -0.36], [s * 0.05, 0.6, -0.3], [s * 0.08, 0.28, -0.14], [s * 0.09, 0.26, 0.12]], 0.015, 0x202327) }, { m: 'fosco', g: tubo([[s * 0.09, 0.3, 0.12], [s * 0.095, 0.3, 0.4], [s * 0.095, 0.305, 0.64]], 0.018, 0x202327) }, { m: 'metal', g: barra([s * 0.115, 0.34, 0.6], [s * 0.115, 0.68, 0.46], 0.018, 0x9aa0a8) }, { m: 'fosco', g: barra([s * 0.115, 0.42, 0.567], [s * 0.115, 0.64, 0.477], 0.029, 0x1b1d20) }]),
      { m: 'metal', g: bloco(0.2, 0.17, 0.3, [0, 0.37, 0], 0x7b8189, 0, 0.05) }, ...[0, 1, 2, 3, 4, 5, 6].map((i): Peca => ({ m: 'metal', g: bloco(0.19, 0.01, 0.16, [0, 0.48 + i * 0.024, -0.09 - i * 0.005], 0x4a4f56, 0.2, 0.004) })), { m: 'metal', g: disco(0.07, 0.04, [0.11, 0.37, 0.03], 0x8d949d) }, { m: 'metal', g: disco(0.075, 0.04, [-0.11, 0.37, -0.02], 0x8d949d) },
      { m: 'metal', g: tubo([[0.02, 0.56, -0.18], [0.05, 0.44, -0.26], [0.1, 0.27, -0.16], [0.13, 0.25, 0.1], [0.16, 0.3, 0.3]], 0.016, 0xb0b5bc) }, { m: 'fosco', g: barra([0.16, 0.29, 0.26], [0.17, 0.42, 0.72], 0.036, 0x26292d, 0.043) }, { m: 'metal', g: barra([0.17, 0.418, 0.715], [0.172, 0.424, 0.735], 0.03, 0xc9ced6) },
      ...GUIDAO(1.03, -0.34, 0.36, 0.12), ...ESPELHOS(1.15, -0.34, 0.31), ...PEDAIS(0.29, 0.1),
    ],
  },
  policia: {
    L: 2.25, A: 1.42, Lg: 0.9, raio: 0.335, eixos: [-0.8, 0.72], larg: [0.11, 0.155], raios: 10, aro: 0x202327, discos: 2, mesa: [0, 1.06, -0.42], giro: [0, 1.2, 0.98],
    postura: { banco: [0, 0.87, 0.2], mao: [0.38, 1.11, -0.26], pe: [0.21, 0.35, 0.16], tronco: 0.12 }, placa: [0, 0.6, 1.03], lanterna: [0, 0.8, 0.92], farol: [0, 0.95, -0.74],
    pecas: () => [
      ...GARFO(0.335, -0.8, [0, 1.0, -0.45], 0xaab0b8, 0.1), { m: 'fosco', g: bloco(0.26, 0.045, 0.08, [0, 0.96, -0.45], 0x24272b, 0.42) },
      { m: 'tinta', g: corpo([{ z: -1.0, y: 0.6, w: 0.05, h: 0.008 }, { z: -0.88, y: 0.69, w: 0.07, h: 0.014 }, { z: -0.72, y: 0.7, w: 0.075, h: 0.016 }, { z: -0.58, y: 0.6, w: 0.055, h: 0.01 }], 0xffffff) },
      // Bico, carenagem e para-brisa alto
      { m: 'tinta', g: corpo([{ z: -1.0, y: 0.84, w: 0.02, h: 0.012 }, { z: -0.86, y: 0.87, w: 0.08, h: 0.03 }, { z: -0.7, y: 0.92, w: 0.15, h: 0.1, n: 2.7 }, { z: -0.52, y: 0.95, w: 0.2, h: 0.15, n: 2.7 }, { z: -0.3, y: 0.92, w: 0.23, h: 0.17, n: 2.7 }, { z: -0.06, y: 0.88, w: 0.19, h: 0.13, n: 2.5 }, { z: 0.08, y: 0.84, w: 0.1, h: 0.05 }], 0xffffff) }, ...[-1, 1].map((s): Peca => ({ m: 'luz', g: corpo([{ z: -0.82, y: 0.94, w: 0.03, h: 0.02 }, { z: -0.74, y: 0.96, w: 0.055, h: 0.042 }], 0xf4f8ff, 3).translate(s * 0.075, 0, 0) })),
      { m: 'luz', g: corpo([{ z: -0.66, y: 1.05, w: 0.13, h: 0.006 }, { z: -0.58, y: 1.2, w: 0.16, h: 0.006 }, { z: -0.48, y: 1.38, w: 0.12, h: 0.006 }], 0x7f98ab) }, { m: 'fosco', g: bloco(0.2, 0.09, 0.02, [0, 1.12, -0.5], 0x111316, -0.5, 0.01) },
      { m: 'fosco', g: corpo([{ z: 0.02, y: 0.85, w: 0.08, h: 0.03 }, { z: 0.16, y: 0.835, w: 0.15, h: 0.042, n: 2.8 }, { z: 0.36, y: 0.85, w: 0.16, h: 0.045, n: 2.8 }, { z: 0.6, y: 0.9, w: 0.14, h: 0.04 }, { z: 0.72, y: 0.9, w: 0.08, h: 0.02 }], 0x141517) }, { m: 'tinta', g: corpo([{ z: 0.22, y: 0.76, w: 0.1, h: 0.04 }, { z: 0.44, y: 0.79, w: 0.14, h: 0.06 }, { z: 0.7, y: 0.82, w: 0.1, h: 0.04 }, { z: 0.88, y: 0.82, w: 0.06, h: 0.02 }], 0xffffff) },
      // Baús laterais e traseiro
      ...[-1, 1].map((s): Peca => ({ m: 'tinta', g: bloco(0.2, 0.36, 0.46, [s * 0.33, 0.68, 0.64], 0xffffff, 0, 0.04) })), ...[-1, 1].map((s): Peca => ({ m: 'fosco', g: bloco(0.206, 0.02, 0.466, [s * 0.33, 0.74, 0.64], 0x17181a, 0, 0.008) })), { m: 'tinta', g: bloco(0.44, 0.28, 0.34, [0, 1.06, 0.82], 0xffffff, 0, 0.05) }, { m: 'luz', g: bloco(0.3, 0.035, 0.02, [0, 0.99, 0.995], 0xff1c14, 0, 0.008) }, { m: 'luz', g: bloco(0.12, 0.04, 0.03, [0, 0.8, 0.9], 0xff1c14, 0, 0.012) },
      { m: 'fosco', g: tubo([[0, 0.78, 0.8], [0, 0.7, 0.94], [0, 0.62, 1.0]], 0.018, 0x17181a) }, ...PISCAS(0.72, 0.95, 0.16), ...PISCAS(0.82, -0.58, 0.24),
      ...[-1, 1].flatMap((s): Peca[] => [{ m: 'fosco', g: tubo([[s * 0.04, 0.88, -0.4], [s * 0.13, 0.7, -0.2], [s * 0.13, 0.44, 0.16]], 0.022, 0x23262a) }, { m: 'metal', g: tubo([[s * 0.11, 0.42, 0.18], [s * 0.12, 0.38, 0.44], [s * 0.115, 0.335, 0.72]], 0.028, 0x4a4f56) }, { m: 'metal', g: tubo([[s * 0.16, 0.74, -0.42], [s * 0.27, 0.62, -0.32], [s * 0.27, 0.36, -0.24], [s * 0.15, 0.28, -0.1]], 0.014, 0x3a3e44) }]),
      { m: 'fosco', g: bloco(0.36, 0.24, 0.34, [0, 0.43, 0], 0x2a2d32, 0, 0.05) }, { m: 'metal', g: bloco(0.3, 0.26, 0.2, [0, 0.62, -0.14], 0x4a4f56, 0.35, 0.02) }, { m: 'metal', g: tubo([[0.05, 0.66, -0.28], [0.08, 0.5, -0.36], [0.1, 0.27, -0.2], [0.12, 0.25, 0.1], [0.2, 0.36, 0.4]], 0.026, 0x9aa0a8) }, { m: 'metal', g: barra([0.2, 0.36, 0.36], [0.2, 0.52, 0.86], 0.05, 0x8d949d, 0.056) }, { m: 'metal', g: bloco(0.3, 0.02, 0.34, [0, 0.27, -0.06], 0x9aa0a8, 0.05, 0.008) },
      ...GUIDAO(1.12, -0.4, 0.42, 0.15), ...[-1, 1].map((s): Peca => ({ m: 'fosco', g: corpo([{ z: -0.42, y: 1.13, w: 0.02, h: 0.03 }, { z: -0.37, y: 1.13, w: 0.08, h: 0.055 }, { z: -0.33, y: 1.13, w: 0.075, h: 0.05 }], 0x1b1d20, 3).translate(s * 0.37, 0, 0) })), ...ESPELHOS(1.25, -0.42, 0.36), ...PEDAIS(0.33, 0.14),
    ],
  },
  eletrica: {
    L: 1.75, A: 1.08, Lg: 0.62, raio: 0.255, eixos: [-0.57, 0.55], larg: [0.09, 0.09], raios: 28, aro: 0x202327, discos: 1, mesa: [0, 0.98, -0.36],
    postura: { banco: [0, 0.79, 0.2], mao: [0.29, 1.03, -0.22], pe: [0.15, 0.29, -0.02], tronco: 0.06 }, placa: [0, 0.48, 0.72], lanterna: [0, 0.6, 0.66], farol: [0, 0.78, -0.52],
    pecas: () => [
      ...GARFO(0.255, -0.57, [0, 0.8, -0.38], 0x23262a, 0.07), { m: 'fosco', g: barra([0, 0.76, -0.39], [0, 1.02, -0.32], 0.02, 0x23262a) },
      // Quadro em tubo com a bateria embaixo do banco comprido
      { m: 'tinta', g: tubo([[0, 0.76, -0.38], [0, 0.6, -0.24], [0, 0.42, -0.06], [0, 0.35, 0.1]], 0.034, 0xffffff) }, { m: 'tinta', g: tubo([[0, 0.7, -0.35], [0, 0.66, -0.1], [0, 0.66, 0.2], [0, 0.68, 0.46]], 0.026, 0xffffff) }, ...[-1, 1].flatMap((s): Peca[] => [{ m: 'tinta', g: tubo([[s * 0.03, 0.35, 0.08], [s * 0.07, 0.3, 0.3], [s * 0.075, 0.255, 0.55]], 0.016, 0xffffff) }, { m: 'metal', g: barra([s * 0.08, 0.28, 0.5], [s * 0.06, 0.62, 0.36], 0.014, 0xb0b5bc) }]),
      { m: 'fosco', g: bloco(0.12, 0.2, 0.3, [0, 0.52, 0.12], 0x1d2024, 0, 0.03) }, { m: 'luz', g: bloco(0.124, 0.012, 0.16, [0, 0.56, 0.12], 0x35d07f, 0, 0.004) },
      { m: 'fosco', g: corpo([{ z: -0.04, y: 0.725, w: 0.05, h: 0.025 }, { z: 0.1, y: 0.735, w: 0.1, h: 0.045, n: 2.8 }, { z: 0.4, y: 0.75, w: 0.11, h: 0.05, n: 2.8 }, { z: 0.56, y: 0.77, w: 0.07, h: 0.03 }], 0x4a2f1f) },
      { m: 'fosco', g: corpo([{ z: -0.8, y: 0.42, w: 0.035, h: 0.006 }, { z: -0.68, y: 0.54, w: 0.05, h: 0.01 }, { z: -0.52, y: 0.545, w: 0.05, h: 0.01 }, { z: -0.4, y: 0.46, w: 0.035, h: 0.006 }], 0x17181a) }, { m: 'fosco', g: corpo([{ z: 0.34, y: 0.48, w: 0.04, h: 0.006 }, { z: 0.46, y: 0.545, w: 0.055, h: 0.01 }, { z: 0.64, y: 0.54, w: 0.055, h: 0.01 }, { z: 0.8, y: 0.4, w: 0.04, h: 0.006 }], 0x17181a) },
      { m: 'fosco', g: corpo([{ z: -0.53, y: 0.78, w: 0.062, h: 0.062, n: 2 }, { z: -0.46, y: 0.78, w: 0.066, h: 0.066, n: 2 }, { z: -0.4, y: 0.78, w: 0.03, h: 0.03, n: 2 }], 0x17181a) }, { m: 'luz', g: cor(new T.CircleGeometry(0.052, 24).rotateY(Math.PI).translate(0, 0.78, -0.534), 0xf4f8ff) }, { m: 'luz', g: bloco(0.07, 0.03, 0.02, [0, 0.6, 0.66], 0xff1c14, 0, 0.008) },
      { m: 'metal', g: disco(0.075, 0.09, [0, 0.255, 0.55], 0x5a6068) }, { m: 'metal', g: disco(0.06, 0.012, [0.07, 0.33, 0.06], 0x8d949d) }, ...[-1, 1].flatMap((s): Peca[] => [{ m: 'metal', g: barra([s * 0.07, 0.33, 0.06], [s * 0.09, 0.3 + s * 0.02, -0.06], 0.009, 0xa8adb5) }, { m: 'fosco', g: bloco(0.09, 0.02, 0.07, [s * 0.14, 0.29 + s * 0.02, -0.07], 0x17181a, 0, 0.006) }]),
      ...GUIDAO(1.04, -0.31, 0.32, 0.11),
    ],
  },
};
export type Pintura = { tinta: number; aro?: number };
const PRONTAS = new Map<ModeloMoto, { corpo: Record<Mat, T.BufferGeometry>; rodas: ReturnType<typeof roda>[] }>();

/** Carrega a moto e quem vai em cima. Mesmo formato dos carros, para o jogo tratar os dois igual. */
export async function carregarMoto(nome: ModeloMoto, pinturas: Pintura[], pilotos: Parameters<typeof montado>[0][], leve = false) {
  let q = PRONTAS.get(nome); const p = PLANTAS[nome];
  if (!q) { const l = p.pecas(), por = (m: Mat) => junta(l.filter((k) => k.m === m).map((k) => k.g)); PRONTAS.set(nome, (q = { corpo: { tinta: por('tinta'), fosco: por('fosco'), metal: por('metal'), luz: por('luz') }, rodas: [roda(p.raio, p.larg[0], p.raios, p.discos, p.aro), roda(p.raio, p.larg[1], p.raios, 1, p.aro, nome !== 'eletrica')] })); }
  const gente = await Promise.all(pilotos.map((k) => montado(k, p.postura, leve ? 0.022 : 0.0095)));
  const copia = (g: T.BufferGeometry, cel: number) => (leve ? aliviar(g, cel) : g.clone()), geo = Object.fromEntries(Object.entries(q.corpo).map(([k, g]) => [k, copia(g, k === 'luz' ? 0.009 : 0.014)])) as Record<Mat, T.BufferGeometry>;
  const rodas = q.rodas.map((o) => ({ fosco: copia(o.fosco, 0.02), metal: copia(o.metal, 0.016), tinta: copia(o.tinta, 0.013) }));
  const mFosco = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.15 }), mMetal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.27, metalness: 0.85, envMapIntensity: 1.5 }), mLuz = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: 0xffffff, emissiveIntensity: 0 });
  mLuz.onBeforeCompile = (s, rd) => { T.Material.prototype.onBeforeCompile.call(mLuz, s, rd); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor * .8;'); };
  const tintas = pinturas.map((k) => new T.MeshPhysicalMaterial({ color: k.tinta, vertexColors: true, roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3 })), aros = pinturas.map((k) => new T.MeshStandardMaterial({ color: k.aro ?? 0xffffff, vertexColors: !k.aro, roughness: 0.35, metalness: 0.5 })), mGente = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const brilho = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), sombra = pintar(64, 128, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.scale(1, 2); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  // Moto oficial: faixa e nome nos baús.
  const nomeBau = (w: number, t: string, f = 58) => new T.MeshStandardMaterial({ roughness: 0.45, map: pintar(w, 128, (c) => { c.fillStyle = '#14285a'; c.fillRect(0, 0, w, 128); c.fillStyle = '#d9a72c'; c.fillRect(0, 112, w, 10); c.fillStyle = '#fff'; c.font = `850 ${f}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, 60, w - 24); }) });
  const placas = nome === 'policia' ? [{ g: new T.PlaneGeometry(0.4, 0.12).rotateY(-Math.PI / 2).translate(-0.4465, 0.67, 0.64), m: nomeBau(430, 'SOCIOEDUCATIVO', 46) }, { g: new T.PlaneGeometry(0.4, 0.12).rotateY(Math.PI / 2).translate(0.4465, 0.67, 0.64), m: nomeBau(430, 'SOCIOEDUCATIVO', 46) }, { g: new T.PlaneGeometry(0.36, 0.13).translate(0, 1.1, 1.007), m: nomeBau(360, 'AGENTE', 74) }] : [];
  const chao = new T.MeshBasicMaterial({ map: sombra, transparent: true, depthWrite: false }), gChao = new T.PlaneGeometry(0.95, p.L * 1.1).rotateX(-Math.PI / 2);
  const h = { L: p.L, A: p.A, Lg: p.Lg, raio: p.raio, rodas: p.eixos, placa: p.placa[1], giro: [p.giro?.[1] ?? p.A, p.giro?.[2] ?? 0] as const };
  return { h, planta: p, novo(i = 0) {
    const no = new T.Group(), casca = new T.Group(), sb = new T.Mesh(gChao, chao); sb.position.y = 0.02; no.add(sb, casca);
    const poe = (g: T.BufferGeometry, m: T.Material, em: T.Object3D = casca) => { const o = new T.Mesh(g, m); o.castShadow = true; o.receiveShadow = m === mGente; em.add(o); return o; };
    poe(geo.tinta, tintas[i % tintas.length]); poe(geo.fosco, mFosco); poe(geo.metal, mMetal); poe(geo.luz, mLuz);
    for (const k of placas) poe(k.g, k.m);
    const quem = gente.length ? poe(gente[i % gente.length], mGente) : null;
    const eixo = p.eixos.map((z, k) => { const e = new T.Group(), w = new T.Group(); poe(rodas[k].fosco, mFosco, w); poe(rodas[k].metal, mMetal, w); poe(rodas[k].tinta, aros[i % aros.length], w); e.add(w); e.position.set(0, p.raio, z); casca.add(e); return { e, w: w as T.Object3D, frente: false }; });
    const l = new T.Sprite(new T.SpriteMaterial({ map: brilho, color: 0xff2a1c, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.6 })); l.position.set(p.lanterna[0], p.lanterna[1], p.lanterna[2] + 0.05); l.scale.setScalar(0.3); casca.add(l);
    return { no, casca, rodas: eixo, lanternas: [l], h, brilho, quem };
  } };
}
