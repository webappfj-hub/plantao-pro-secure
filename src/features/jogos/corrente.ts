import { T, pintar } from './tres';

/** Corrente e coroa de moto: a volta passa pelo pinhão e pela coroa, e os elos andam com a roda. Medidas em metros. */
export interface Volta { /** Centro (z, y) e raio do pinhão e da coroa. */ pinhao: [number, number, number]; coroa: [number, number, number]; x: number; cor?: number; fina?: boolean }
const PASSO = 0.0317; // dois elos da textura: placa externa e placa interna

/** Pontos da volta fechada, com a direção para fora em cada um. */
function volta({ pinhao: [z1, y1, r1], coroa: [z2, y2, r2] }: Volta) {
  const dz = z2 - z1, dy = y2 - y1, l = Math.hypot(dz, dy), base = Math.atan2(dy, dz), abre = Math.acos((r1 - r2) / l), p: [number, number, number, number][] = [];
  const arco = (z: number, y: number, r: number, de: number, ate: number, n: number) => { for (let i = 0; i <= n; i++) { const a = de + ((ate - de) * i) / n; p.push([z + Math.cos(a) * r, y + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); } };
  arco(z2, y2, r2, base - abre, base + abre, 22); arco(z1, y1, r1, base + abre, base - abre + Math.PI * 2, 12); p.push(p[0]);
  return p;
}
let elos: T.CanvasTexture | null = null;
/** Desenho de dois elos: metade de cima é o lado (placas em oito e pinos), a de baixo é o topo (roletes). */
const textura = () => elos ??= Object.assign(pintar(256, 128, (c) => {
  const placa = (x: number, h: number, claro: string, escuro: string) => { const g = c.createLinearGradient(0, 32 - h, 0, 32 + h); g.addColorStop(0, claro); g.addColorStop(1, escuro); c.fillStyle = g; for (const q of [-256, 0, 256]) { c.beginPath(); c.arc(x + q - 60, 32, h, 0, 7); c.arc(x + q + 60, 32, h, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + q - 60, 32 - h); c.quadraticCurveTo(x + q, 32 - h * 0.45, x + q + 60, 32 - h); c.lineTo(x + q + 60, 32 + h); c.quadraticCurveTo(x + q, 32 + h * 0.45, x + q - 60, 32 + h); c.fill(); } };
  c.clearRect(0, 0, 256, 128); placa(192, 25, '#8d8f94', '#4b4d52'); placa(64, 30, '#ffffff', '#a4a6ab');
  for (const x of [4, 128, 252]) { c.fillStyle = '#55575c'; c.beginPath(); c.arc(x, 32, 13, 0, 7); c.fill(); c.fillStyle = '#f2f2f2'; c.beginPath(); c.arc(x, 31, 9, 0, 7); c.fill(); }
  c.fillStyle = '#26272a'; c.fillRect(0, 64, 256, 64); for (const x of [0, 128, 256]) { const g = c.createLinearGradient(x - 26, 0, x + 26, 0); g.addColorStop(0, '#3a3b3f'); g.addColorStop(0.5, '#e4e5e8'); g.addColorStop(1, '#3a3b3f'); c.fillStyle = g; c.fillRect(x - 26, 76, 52, 40); }
  c.fillStyle = '#c9cace'; c.fillRect(0, 64, 256, 9); c.fillRect(0, 119, 256, 9);
}), { wrapS: T.RepeatWrapping, anisotropy: 4 });

/** Coroa dentada com furos, na espessura de verdade. */
function dentada(r: number) {
  const n = Math.max(14, Math.round((r * 2 * Math.PI) / (PASSO / 2))), f = new T.Shape(); for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2, k = r + (i % 4 < 2 ? 0.0035 : -0.0045); if (i) f.lineTo(Math.cos(a) * k, Math.sin(a) * k); else f.moveTo(Math.cos(a) * k, Math.sin(a) * k); }
  const furo = (x: number, y: number, q: number) => { const h = new T.Path(); h.absarc(x, y, q, 0, Math.PI * 2, true); f.holes.push(h); }; furo(0, 0, r * 0.4); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; furo(Math.cos(a) * r * 0.69, Math.sin(a) * r * 0.69, r * 0.17); }
  return new T.ExtrudeGeometry(f, { depth: 0.006, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -0.003).rotateY(Math.PI / 2);
}

export function criarCorrente(v: Volta) {
  const p = volta(v), esp = v.fina ? 0.0045 : 0.0095, alt = v.fina ? 0.0055 : 0.0095, P: number[] = [], U: number[] = [], N: number[] = [], ix: number[] = []; let s = 0; const total = p.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0), passo = total / Math.round(total / PASSO);
  p.forEach((q, i) => {
    if (i) s += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); const u = s / passo, [z, y, nz, ny] = q;
    // Quatro faces: dois lados com o recorte dos elos, dentro e fora com os roletes.
    for (const [x1, h1, x2, h2, v1, v2, nx, no] of [[-esp, -alt, -esp, alt, 0.5, 1, -1, 0], [esp, -alt, esp, alt, 0.5, 1, 1, 0], [-esp, alt * 0.55, esp, alt * 0.55, 0, 0.5, 0, 1], [-esp, -alt * 0.55, esp, -alt * 0.55, 0, 0.5, 0, -1]]) { P.push(v.x + x1, y + ny * h1, z + nz * h1, v.x + x2, y + ny * h2, z + nz * h2); U.push(u, v1, u, v2); for (let k = 0; k < 2; k++) N.push(nx, no * ny, no * nz); }
    if (i) for (let k = 0; k < 4; k++) { const a = (i - 1) * 8 + k * 2, b = i * 8 + k * 2; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(ix);
  const mapa = textura().clone(), m = new T.MeshStandardMaterial({ map: mapa, color: v.cor ?? 0xb9bcc2, metalness: 0.75, roughness: 0.34, alphaTest: 0.5, side: T.DoubleSide, envMapIntensity: 1.5 }), aco = new T.MeshStandardMaterial({ color: v.fina ? 0x9da1a8 : 0xc4c7cc, metalness: 0.85, roughness: 0.32, envMapIntensity: 1.5 });
  const no = new T.Group(), fita = new T.Mesh(g, m); fita.castShadow = true; no.add(fita);
  const [pin, cor] = ([v.pinhao, v.coroa] as const).map(([z, y, r]) => { const o = new T.Mesh(dentada(r - alt * 0.5), aco); o.position.set(v.x, y, z); o.castShadow = true; no.add(o); return o; });
  /** `d` é quanto a moto andou, em metros, neste quadro. */
  return { no, anda: (d: number, raioRoda: number) => { const giro = d / raioRoda, corre = giro * v.coroa[2]; cor.rotation.x -= giro; pin.rotation.x -= corre / v.pinhao[2]; mapa.offset.x = (mapa.offset.x + Math.min(corre / passo, 0.43)) % 1; }, fechar: () => { mapa.dispose(); } };
}
