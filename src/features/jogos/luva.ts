import { T } from './tres';
import { esculpir, type Volume } from '@/features/jogo/escultura';

/**
 * Mão de luva tática fechada em torno de uma barra no eixo X, em metros.
 * O dorso olha para +z e para cima, os dedos passam por cima da barra e o punho sai por trás e por baixo.
 */
const PANO = 0x20242a, COURO = 0x111418, PLACA = 0x3a4048, FITA = 0x2a2f36;
let pronta: T.BufferGeometry | null = null;
function fazer() {
  const v: Volume[] = [], osso = 'mao', p = (a: [number, number, number], b: [number, number, number], r: number, r2 = r, cor = PANO, k = 0.05) => v.push({ a, b, r, r2, osso, cor, k });
  // Palma e dorso, com o volume da base do polegar
  p([-0.24, -0.02, 0.36], [0.26, -0.04, 0.37], 0.17, 0.17, PANO, 0.12); p([-0.2, -0.24, 0.5], [0.2, -0.24, 0.5], 0.155, 0.155, PANO, 0.14); p([0, -0.42, 0.66], [0, -0.52, 0.76], 0.2, 0.215, PANO, 0.14); p([0.26, -0.2, 0.36], [0.36, -0.12, 0.26], 0.13, 0.115, COURO, 0.1);
  // Quatro dedos em três ossos cada
  [[-0.345, 0.9, 0.088], [-0.115, 1, 0.098], [0.115, 1.03, 0.1], [0.34, 0.97, 0.097]].forEach(([x, c, r]) => {
    const n: [number, number, number][] = [[x * 0.92, 0.12, 0.3], [x, 0.29 * c, 0.05], [x, 0.17 * c, -0.25], [x * 0.98, -0.12 * c, -0.27], [x * 0.95, -0.24 * c, -0.1]];
    p(n[0], n[1], r * 1.1, r, PANO, 0.035); p(n[1], n[2], r, r * 0.95, PANO, 0.02); p(n[2], n[3], r * 0.95, r * 0.9, COURO, 0.02); p(n[3], n[4], r * 0.9, r * 0.78, COURO, 0.02);
    p([x * 0.92, 0.155, 0.33], [x * 0.92, 0.2, 0.25], r * 1.02, r * 0.9, PLACA, 0.012); p([x, 0.3 * c, 0.02], [x, 0.29 * c, -0.05], r * 0.82, r * 0.76, PLACA, 0.012);
  });
  // Polegar cruzado por baixo, sobre a ponta dos dedos
  p([0.36, -0.12, 0.28], [0.47, -0.16, 0.02], 0.108, 0.1, PANO, 0.05); p([0.47, -0.16, 0.02], [0.33, -0.24, -0.2], 0.1, 0.078, COURO, 0.03);
  // Punho com fita
  p([-0.09, -0.56, 0.8], [0.09, -0.56, 0.8], 0.2, 0.2, FITA, 0.02); p([0.02, -0.4, 0.86], [0.12, -0.42, 0.85], 0.06, 0.06, PLACA, 0.02);
  const { geo } = esculpir({ ossos: { mao: { em: [0, 0, 0] } }, volumes: v, min: [-0.6, -0.86, -0.46], max: [0.66, 0.5, 1.12], grao: 0.034, rugas: 0.003 });
  for (const n of ['skinIndex', 'skinWeight', 'brasa']) geo.deleteAttribute(n); return geo.scale(0.1, 0.1, 0.1);
}
/** Geometria da mão direita; para a esquerda, use escala x negativa. */
export const maoFechada = () => (pronta ??= fazer()).clone();

/** Antebraço com punho da manga e dobras de tecido, de `de` até `para`. */
export function manga(de: T.Vector3, para: T.Vector3, tecido: T.Material, r = 0.05) {
  const d = para.clone().sub(de), n = d.length(), pts: T.Vector2[] = [new T.Vector2(r * 0.62, 0), new T.Vector2(r * 0.94, 0.004), new T.Vector2(r, 0.012), new T.Vector2(r, 0.034), new T.Vector2(r * 0.93, 0.04)];
  for (let i = 1; i <= 16; i++) { const k = i / 16; pts.push(new T.Vector2(r * (0.98 + k * 0.62) + Math.sin(i * 2.4) * r * 0.05 * (1 - k * 0.5), 0.04 + (n - 0.04) * k)); }
  const g = new T.LatheGeometry(pts, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)); if (y < 0.05) continue; const o = 1 + Math.sin(a * 2 + y * 38) * 0.028 + Math.sin(a * 3 - y * 61) * 0.02; p.setX(i, p.getX(i) * o); p.setZ(i, p.getZ(i) * o); } g.computeVertexNormals();
  const m = new T.Mesh(g, tecido); m.position.copy(de); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
}
