import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T, pintar } from './tres';

/**
 * Veículos modelados em código: nada para baixar. Cada um é uma casca curva (lataria), uma cabine
 * de vidro e peças que acompanham a curva: faróis, grade, lanternas, frisos, maçanetas e pintura.
 */
export type Modelo = 'caminhonete' | 'van' | 'suv' | 'sedan' | 'hatch' | 'caminhao';
type Cor = [number, number, number];

/** Reflexo de estúdio na pintura e no vidro. */
export function reflexos(r: T.WebGLRenderer, cena: T.Scene, forca: number) { const p = new T.PMREMGenerator(r), a = p.fromScene(new RoomEnvironment(), 0.04); cena.environment = a.texture; cena.environmentIntensity = forca; p.dispose(); return () => a.dispose(); }

/** Curva suave que passa pelos pontos [entrada, saída]. */
const curva = (p: [number, number][]) => (v: number) => {
  const n = p.length; if (v <= p[0][0]) return p[0][1]; if (v >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (v > p[i + 1][0]) i++;
  const [x0, y0] = p[i], [x1, y1] = p[i + 1], h = x1 - x0, t = (v - x0) / h, inc = (k: number) => (k <= 0 || k >= n - 1 ? (k <= 0 ? (p[1][1] - p[0][1]) / (p[1][0] - p[0][0]) : (p[n - 1][1] - p[n - 2][1]) / (p[n - 1][0] - p[n - 2][0])) : (p[k + 1][1] - p[k - 1][1]) / (p[k + 1][0] - p[k - 1][0]));
  const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * inc(i) + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * inc(i + 1);
};
type F1 = (v: number) => number;
/** Superfície lateral: em cada altura, um contorno arredondado visto de cima. */
interface Forma { W: F1; zf: F1; zr: F1; n: number; mf: number; mr: number; topo: F1; baixo: F1; rs: number; coroa: number; cols: number[] }
const ponto = (f: Forma, th: number, y: number, rec = 0) => {
  const a = f.zf(y) + rec, b = f.zr(y) - rec, c = (a + b) / 2, l = (b - a) / 2, W = f.W(y) - rec;
  if (Math.abs(th) > 100) { const z = Math.abs(th) - 1000, t = Math.min(1, Math.abs(z - c) / l); return new T.Vector3(W * Math.sign(th) * (1 - t ** (z < c ? f.mf : f.mr)) ** (1 / f.n), y, z); }
  const s = Math.sin(th), k = Math.cos(th);
  return new T.Vector3(W * Math.sign(s) * Math.abs(s) ** (2 / f.n), y, c - l * Math.sign(k) * Math.abs(k) ** (2 / (k > 0 ? f.mf : f.mr)));
};
/** Na lateral o lugar é dado direto por z; `ponto` reconhece pelo valor alto. */
const emZ = (z: number) => 1000 + z;
/** Ângulo do contorno a partir da fração da largura (frente ou traseira) ou da posição z (lateral). */
const porX = (f: Forma, x: number, tras = false) => { const a = Math.asin(Math.min(1, Math.abs(x)) ** (f.n / 2)); return Math.sign(x || 1) * (tras ? Math.PI - a : a); };
const porZ = (f: Forma, z: number, y: number, rec = 0) => { const a = f.zf(y) + rec, b = f.zr(y) - rec, t = Math.max(-1, Math.min(1, (z - (a + b) / 2) / ((b - a) / 2))); return Math.acos(-Math.sign(t) * Math.abs(t) ** ((t < 0 ? f.mf : f.mr) / 2)); };

const malha = (pos: number[], ix: number[], cor: number[] | null, uv: number[] | null = null) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); if (cor) g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const TONS = new Map<number, T.Color>(); const tom = (h: number) => { let c = TONS.get(h); if (!c) TONS.set(h, (c = new T.Color(h))); return c; };

const FX = [0, 0.16, 0.32, 0.47, 0.61, 0.73, 0.83, 0.905, 0.955];
/** Casca fechada por cima. Devolve a parte de baixo e a de cima (a partir de `corte` metros do topo). */
function casca(f: Forma, linhas: number, corte = 0) {
  // As colunas da lateral só começam depois da quina, para a malha nunca dobrar sobre si.
  const ym = f.topo(0), za = ponto(f, porX(f, 0.955), ym, f.rs).z + 0.03, zb = ponto(f, porX(f, 0.955, true), ym, f.rs).z - 0.03;
  const lado = [...FX.map((x) => ({ x, z: 0, t: 0 })), ...f.cols.filter((z) => z > za && z < zb).map((z) => ({ x: 0, z, t: 1 })), ...FX.slice().reverse().map((x) => ({ x, z: 0, t: 2 }))], anel = [...lado.map((c) => ({ ...c, s: 1 })), ...lado.slice(1, -1).reverse().map((c) => ({ ...c, s: -1 }))], N = anel.length;
  const pos: number[] = [], cor: number[] = [], ix: number[] = [], alto: number[] = [], arco = 4, tampa = 5;
  const onde = (c: (typeof anel)[number], y: number, rec: number) => { const p = ponto(f, c.t === 1 ? emZ(c.z) : porX(f, c.x, c.t === 2), y, rec); p.x = Math.abs(p.x) * c.s; if (c.t !== 1 && c.x === 0) p.x = 0; return p; };
  const zDe = (c: (typeof anel)[number]) => (c.t === 1 ? c.z : c.t === 0 ? f.zf(0.6) : f.zr(0.6));
  for (let r = 0; r <= linhas + arco + tampa; r++) for (const c of anel) {
    let p: T.Vector3; const z0 = zDe(c), cima = f.topo(z0), pe = f.baixo(z0);
    if (r <= linhas) p = onde(c, pe + (cima - f.rs - pe) * (r / linhas), 0);
    else { const a = (Math.min(r - linhas, arco) / arco) * (Math.PI / 2); p = onde(c, cima - f.rs + Math.sin(a) * f.rs, f.rs * (1 - Math.cos(a))); if (r > linhas + arco) { const k = 1 - (r - linhas - arco) / tampa; p.x *= k; p.y = f.topo(p.z) + f.coroa * (1 - k * k); } }
    pos.push(p.x, p.y, p.z); const ao = 0.5 + 0.5 * T.MathUtils.smoothstep(p.y, 0.12, 0.62); cor.push(ao, ao, ao); alto.push(r > linhas ? 1 : corte && cima - p.y < corte ? 1 : 0);
  }
  const baixo: number[] = [], cimaIx: number[] = [];
  for (let r = 0; r < linhas + arco + tampa; r++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = r * N + i, b = r * N + j, c = a + N, d = b + N, q = [a, c, b, b, c, d]; ix.push(...q); (alto[a] && alto[b] ? cimaIx : baixo).push(...q); }
  const inteira = malha(pos, ix, cor); const parte = (l: number[]) => { const g = inteira.clone(); g.setIndex(l); return g; };
  return { inteira, baixo: parte(baixo), cima: parte(cimaIx) };
}
/** Peça que acompanha a casca. `a` e `y` são funções de (u, v) de 0 a 1. */
function remendo(f: Forma, a: (u: number, y: number) => number, y: (u: number, v: number) => number, nu: number, nv: number, fora: number, cor: number, canto = 0) {
  const pos: number[] = [], c: number[] = [], uv: number[] = [], ix: number[] = [], t = tom(cor);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    let u = i / nu; const v = j / nv; if (canto) { const d = Math.max(0, canto - Math.min(v, 1 - v)) / canto, m = canto * 0.45 * (1 - Math.sqrt(1 - d * d)); u = m + u * (1 - 2 * m); }
    const yy = y(u, v), th = a(u, yy), p = ponto(f, th, yy), e = 0.004, du = ponto(f, th + e, yy).sub(ponto(f, th - e, yy)), dv = ponto(f, th, yy + e).sub(ponto(f, th, yy - e)), n = dv.cross(du).normalize(); if (n.x * p.x + n.z * (p.z - (f.zf(yy) + f.zr(yy)) / 2) < 0) n.negate(); p.addScaledVector(n, fora);
    pos.push(p.x, p.y, p.z); c.push(t.r, t.g, t.b); uv.push(u, v);
  }
  // A volta do contorno depende do lado: confere a primeira face e acerta.
  const q = (nu + 1) * Math.floor(nv / 2) + Math.floor(nu / 2), P = (k: number) => new T.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]), o = P(q), nn = P(q + 1).sub(o).cross(P(q + nu + 1).sub(o)), vira = nn.x * o.x + nn.z * (o.z - (f.zf(o.y) + f.zr(o.y)) / 2) < 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i, l = k + nu + 1; if (vira) ix.push(k, l, k + 1, k + 1, l, l + 1); else ix.push(k, k + 1, l, k + 1, l + 1, l); }
  return malha(pos, ix, c, uv);
}
const tinge = (g: T.BufferGeometry, cor: number) => { const n = g.attributes.position.count, t = tom(cor), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([t.r, t.g, t.b], i * 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
const caixa = (w: number, h: number, d: number, x: number, y: number, z: number, cor: number, r = 0.02, rx = 0, ry = 0) => { if (r <= 0.012) return tinge(new T.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z), cor); const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); const e = Math.min(r * 0.6, d * 0.3); return tinge(new T.ExtrudeGeometry(s, { depth: d - 2 * e, bevelEnabled: true, bevelSize: e * 0.7, bevelThickness: e, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, -d / 2 + e).rotateX(rx).rotateY(ry).translate(x, y, z), cor); };
const tubo = (p: [number, number, number][], r: number, cor: number) => tinge(new T.TubeGeometry(new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...q)), false, 'catmullrom', 0.2), p.length * 4, r, 6), cor);
const junta = (l: T.BufferGeometry[]) => { const g = mergeGeometries(l.map((k) => { const s = k.index ? k.toNonIndexed() : k; for (const n of Object.keys(s.attributes)) if (!['position', 'normal', 'color'].includes(n)) s.deleteAttribute(n); return s; })); l.forEach((k) => k.dispose()); return g!; };

/** Roda completa olhando para +x: pneu com ombro, aro de cinco raios duplos, disco e porcas. */
function roda(r: number, aco: boolean) {
  const l = 0.115, pneu = tinge(new T.LatheGeometry([[0.66, -l], [0.8, -l * 1.08], [0.93, -l * 0.98], [0.985, -l * 0.78], [1, -l * 0.4], [1, l * 0.4], [0.985, l * 0.78], [0.93, l * 0.98], [0.8, l * 1.08], [0.66, l], [0.63, l * 0.86]].reverse().map(([a, b]) => new T.Vector2(a * r, b)), 24), 0x17181a), p = [pneu];
  p.push(tinge(new T.LatheGeometry([[0.64, l * 0.9], [0.615, l * 0.8], [0.59, -l * 0.3], [0, -l * 0.35]].map(([a, b]) => new T.Vector2(a * r, b)), 20), aco ? 0x5b6066 : 0x2a2d31), tinge(new T.TorusGeometry(r * 0.625, 0.009, 4, 24).rotateX(Math.PI / 2).translate(0, l * 0.92, 0), aco ? 0x9aa0a6 : 0xd3d8dd));
  if (aco) { p.push(tinge(new T.CylinderGeometry(r * 0.2, r * 0.42, 0.05, 20).translate(0, l * 0.35, 0), 0xa8adb2)); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; p.push(tinge(new T.CylinderGeometry(r * 0.065, r * 0.065, 0.012, 8).translate(Math.cos(a) * r * 0.48, l * 0.12, Math.sin(a) * r * 0.48), 0x15171a)); } }
  else {
    p.push(tinge(new T.CylinderGeometry(r * 0.44, r * 0.44, 0.02, 24).translate(0, -l * 0.05, 0), 0x7d8287));
    for (let i = 0; i < 5; i++) for (const q of [-1, 1]) { const a = (i / 5) * 6.283 + q * 0.17, b = new T.BoxGeometry(r * 0.46, 0.026, r * 0.075); const v = b.attributes.position; for (let k = 0; k < v.count; k++) { const e = v.getX(k) > 0 ? 1 : 0; v.setY(k, v.getY(k) + (e ? l * 0.72 : l * 0.42)); } b.translate(r * 0.38, 0, 0).rotateY(-a); b.computeVertexNormals(); p.push(tinge(b, 0xc9ced3)); }
    p.push(tinge(new T.CylinderGeometry(r * 0.13, r * 0.17, 0.03, 18).translate(0, l * 0.5, 0), 0xb4babf), tinge(new T.CylinderGeometry(r * 0.07, r * 0.07, 0.01, 14).translate(0, l * 0.66, 0), 0x202326));
  }
  return junta(p).rotateZ(-Math.PI / 2);
}

interface Ficha {
  L: number; W: number; A: number; raio: number; eixos: [number, number]; soleira: number; cinta: [number, number][];
  /** Cabine: base e teto em z, na frente e atrás; meia largura embaixo e em cima. */
  cab: [number, number, number, number]; cw: [number, number]; portas: number[]; colunas: [number, number][]; pintada?: boolean; cor: number; reta?: number; /** Altura da cabine, quando não é a do veículo. */ alto?: number;
}
const FICHAS: Record<Modelo, Ficha> = {
  sedan: { L: 4.74, W: 0.93, A: 1.44, raio: 0.34, eixos: [-1.42, 1.42], soleira: 0.2, cinta: [[-2.37, 0.7], [-1.95, 0.81], [-1.05, 0.93], [0, 0.94], [1.2, 0.98], [1.75, 1.03], [2.37, 1.0]], cab: [-1.05, -0.2, 1.86, 0.86], cw: [0.82, 0.6], portas: [-0.86, 0.2, 1.12], colunas: [[0.16, 0.24], [1.02, 9]], cor: 0xa8121a },
  hatch: { L: 4.02, W: 0.89, A: 1.48, raio: 0.32, eixos: [-1.27, 1.25], soleira: 0.21, cinta: [[-2, 0.74], [-1.55, 0.87], [-0.82, 0.97], [0.5, 0.99], [2, 1.05]], cab: [-0.92, -0.22, 1.95, 1.42], cw: [0.79, 0.61], portas: [-0.72, 0.28, 1.05], colunas: [[0.24, 0.32], [1.08, 9]], cor: 0xc9cdd2 },
  suv: { L: 4.78, W: 0.97, A: 1.8, raio: 0.39, eixos: [-1.42, 1.4], soleira: 0.33, cinta: [[-2.39, 0.94], [-1.95, 1.06], [-1.05, 1.13], [0.6, 1.14], [2.39, 1.2]], cab: [-1.1, -0.38, 2.3, 1.98], cw: [0.88, 0.7], portas: [-0.9, 0.16, 1.12], colunas: [[0.12, 0.2], [1.12, 1.22], [1.98, 9]], cor: 0x14161a, reta: 1 },
  caminhonete: { L: 5.3, W: 0.96, A: 1.82, raio: 0.4, eixos: [-1.62, 1.55], soleira: 0.36, cinta: [[-2.65, 0.96], [-2.2, 1.07], [-1.25, 1.13], [0.9, 1.14], [2.65, 1.17]], cab: [-1.32, -0.62, 0.98, 0.72], cw: [0.86, 0.69], portas: [-1.08, -0.1, 0.84], colunas: [[-0.14, -0.06], [0.74, 9]], cor: 0x16294f, reta: 1 },
  van: { L: 5.95, W: 1.0, A: 2.56, raio: 0.36, eixos: [-1.95, 1.75], soleira: 0.28, cinta: [[-2.97, 0.92], [-2.6, 1.1], [-2.05, 1.3], [0, 1.32], [2.97, 1.32]], cab: [-2.2, -1.3, 2.95, 2.88], cw: [0.985, 0.84], portas: [-1.72, -0.78, 0.55], colunas: [], pintada: true, cor: 0xe9ecef, reta: 2 },
  caminhao: { L: 6.9, W: 1.06, A: 3.12, raio: 0.45, eixos: [-2.35, 1.75], soleira: 0.42, cinta: [[-3.45, 1.4], [-1.5, 1.42]], cab: [-3.42, -3.14, -1.5, -1.56], cw: [1.04, 0.93], portas: [-2.0], colunas: [], pintada: true, cor: 0xeceef0, reta: 2, alto: 2.5 },
};

/** Pincel em metros: as letras nunca esticam e cada lado do carro tem o próprio desenho. */
interface Pincel { /** Letreiro centrado em (meio, y); diminui por igual até caber na largura. */ texto(t: string, meio: number, y: number, largura: number, alto: number, cor: string): void; /** Faixa de `a` até `b`; `inclina` puxa o topo para a frente do carro. */ faixa(a: number, b: number, y0: number, y1: number, cor: string, inclina?: number): void }
/** Pinturas oficiais. `area` e `areaTras` são a parte da lataria coberta: [início, fim, embaixo, em cima]. */
const ARTE: Partial<Record<Modelo, { area: [number, number, number, number]; lado: (p: Pincel) => void; areaTras: [number, number, number, number]; tras: (p: Pincel) => void }>> = {
  // O nome fica sempre entre as caixas de roda, abaixo das maçanetas.
  caminhonete: { area: [-1.2, 1.2, 0.5, 1.0], areaTras: [-0.7, 0.7, 0.75, 0.94], lado(p) { p.texto('SOCIOEDUCATIVO', -0.27, 0.84, 1.44, 0.19, '#f3f5f7'); p.faixa(-0.99, 0.45, 0.7, 0.722, '#d9b24a'); p.faixa(0.62, 0.74, 0.52, 0.95, '#f3f5f7', 0.12); p.faixa(0.8, 0.92, 0.52, 0.95, '#f3f5f7', 0.12); }, tras(p) { p.texto('SOCIOEDUCATIVO', 0, 0.845, 1.16, 0.17, '#f3f5f7'); } },
  suv: { area: [-1.9, 2.05, 0.55, 1.0], areaTras: [-0.7, 0.7, 0.65, 0.83], lado(p) { p.faixa(-1.86, 2.02, 0.925, 0.965, '#c9a24a'); p.texto('SOCIOEDUCATIVO', -0.01, 0.755, 1.6, 0.21, '#f3f5f7'); }, tras(p) { p.texto('SOCIOEDUCATIVO', 0, 0.74, 1.12, 0.165, '#d9b24a'); } },
  van: { area: [-2.35, 2.75, 0.8, 1.2], areaTras: [-0.76, 0.76, 1.03, 1.24], lado(p) { p.faixa(-2.33, 2.73, 0.9, 1.15, '#17325f'); p.faixa(-2.33, 2.73, 0.86, 0.885, '#d9b24a'); p.texto('SOCIOEDUCATIVO ACRE', 0.2, 1.025, 2.7, 0.2, '#ffffff'); }, tras(p) { p.texto('SOCIOEDUCATIVO', 0, 1.13, 1.3, 0.18, '#17325f'); } },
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

const PRETO = 0x101215, FOSCO = 0x1c1f23, CROMO = 0xb9bfc5;
function construir(nome: Modelo) {
  const f = FICHAS[nome], h = f.L / 2, cam = nome === 'caminhao', fimB = cam ? -1.5 : h, reta = f.reta ?? 0, arcoR = f.raio + 0.075, cinta = curva(f.cinta);
  const arco = (z: number) => { let y = f.soleira; for (const e of f.eixos) { const d = Math.abs(z - e); if (d < arcoR) y = Math.max(y, f.raio + Math.sqrt(arcoR * arcoR - d * d)); } return y; };
  const cols: number[] = []; const de = -h + 0.44, ate = fimB - (cam ? 0.12 : 0.42); for (const e of f.eixos) for (let i = 0; i <= 12; i++) cols.push(e + Math.cos((i / 12) * Math.PI) * arcoR * (i === 0 || i === 12 ? 1.0005 : 1)); for (let z = de; z <= ate; z += 0.26) if (!f.eixos.some((e) => Math.abs(z - e) < arcoR + 0.05)) cols.push(z);
  const base = f.cinta[0][1], corpo: Forma = {
    W: curva([[0.15, f.W * 0.93], [f.soleira + 0.16, f.W * 0.985], [f.soleira + 0.36, f.W], [base, f.W * 0.985], [base + 0.4, f.W * 0.95]]),
    zf: cam ? curva([[0.3, -h + 0.04], [0.8, -h], [1.4, -h + 0.02]]) : curva([[f.soleira, -h + 0.13], [f.soleira + 0.14, -h + 0.02], [base * 0.72, -h], [base, -h + (reta ? 0.07 : 0.12)], [base + 0.3, -h + 0.3]]),
    zr: cam ? () => fimB : curva([[f.soleira, h - 0.12], [f.soleira + 0.16, h - 0.01], [base * 0.8, h], [base + 0.35, h - (reta ? 0.03 : 0.09)]]),
    n: reta === 2 ? 5 : reta ? 3.4 : 2.7, mf: reta === 2 ? 11 : reta ? 11 : 9, mr: reta === 2 ? 26 : reta ? 18 : 11, topo: cinta, baixo: arco, rs: reta === 2 ? 0.05 : 0.075, coroa: reta === 2 ? 0.02 : 0.045, cols: cols.filter((z) => z > de - 0.01 && z < ate + 0.01).sort((a, b) => a - b),
  };
  const [bf, tf, br, tr] = f.cab, yb = cinta(bf) - 0.12, H = f.alto ?? f.A, rampa = (a: number, b: number, e: number) => (y: number) => a + (b - a) * Math.max(0, Math.min(1, (y - yb) / (H - yb))) ** e;
  const cabine: Forma = { W: rampa(f.cw[0], f.cw[1], 1.25), zf: rampa(bf, tf, 1.08), zr: rampa(br, tr, 1.25), n: reta === 2 ? 5.5 : 4, mf: reta === 2 ? 12 : 9, mr: reta === 2 ? 26 : reta ? 14 : 8, topo: (z) => H - 0.02 - (z < tf + 0.6 ? 0.03 * (1 - Math.max(0, z - tf) / 0.6) : z > tr - 0.8 ? 0.035 * Math.max(0, (z - tr + 0.8) / 0.8) : 0), baixo: () => yb, rs: reta === 2 ? 0.13 : 0.085, coroa: 0.03, cols: Array.from({ length: 14 }, (_, i) => bf + 0.42 + ((br - bf - 0.84) * i) / 13) };
  if (cam) cabine.cols = [-3.0, -2.7, -2.4, -2.1, -1.8, -1.62];
  const tinta: T.BufferGeometry[] = [], vidro: T.BufferGeometry[] = [], peca: T.BufferGeometry[] = [], luz: T.BufferGeometry[] = [];
  const L2 = [-1, 1], lado = (F: Forma, s: number, z0: number, z1: number) => (u: number) => s * emZ(z0 + (z1 - z0) * u), frente = (F: Forma, a: number, b: number, tras = false) => (u: number) => { const x = a + (b - a) * u; return porX(F, x, tras); }, faixaY = (a: number, b: number) => (_: number, v: number) => a + (b - a) * v;
  const risco = (F: Forma, s: number, z: number, y0: number, y1: number, g = 0.007) => peca.push(remendo(F, (u) => s * emZ(z - g + 2 * g * u), faixaY(y0, y1), 1, 8, 0.0025, 0x08090b));

  tinta.push(casca(corpo, 11).inteira);
  const cb = casca(cabine, 9, 0.13); if (f.pintada) tinta.push(cb.inteira); else { vidro.push(cb.baixo); tinta.push(cb.cima); }
  const yc = (z: number) => cinta(z) - 0.03, yt = H - 0.1;
  if (!f.pintada) {
    // Colunas: a da frente dobra a quina do para-brisa; as outras ficam na lateral.
    for (const s of L2) {
      tinta.push(remendo(cabine, (u) => s * (porX(cabine, 0.9) + u * 0.2), faixaY(yb + 0.03, yt), 5, 7, 0.006, 0xffffff));
      f.colunas.forEach(([a, b], i) => { const fim = b === 9; const g = fim ? remendo(cabine, (u, y) => { const de0 = porZ(cabine, a + (y - yb) * -0.12, y), ate0 = porX(cabine, 0.86, true); return s * (de0 + (ate0 - de0) * u); }, faixaY(yb + 0.03, yt), 9, 7, 0.006, 0xffffff) : remendo(cabine, lado(cabine, s, a, b), faixaY(yb + 0.03, yt), 2, 6, 0.005, i || f.colunas.length < 2 ? 0xffffff : 0x0c0d0f); (i === 0 && !fim ? peca : tinta).push(g); });
      peca.push(remendo(cabine, lado(cabine, s, bf + 0.3, Math.min(br - 0.3, nome === 'sedan' ? 1.2 : br - 0.3)), (u, v) => cinta(bf + 0.3 + (br - bf - 0.6) * u) + 0.004 + v * 0.018, 14, 1, 0.012, reta ? PRETO : CROMO));
    }
  } else {
    const jan = (s: number, a: number, b: number, y0: number, y1: number) => { peca.push(remendo(cabine, lado(cabine, s, a - 0.03, b + 0.03), faixaY(y0 - 0.03, y1 + 0.03), 8, 8, 0.004, PRETO, 0.14)); vidro.push(remendo(cabine, lado(cabine, s, a, b), faixaY(y0, y1), 8, 8, 0.008, 0xffffff, 0.16)); };
    const pb = porX(cabine, cam ? 0.93 : 0.92), y0 = cam ? 1.5 : 1.36, y1 = cam ? 2.12 : 2.16; peca.push(remendo(cabine, (u) => -pb - 0.03 + 2 * (pb + 0.03) * u, faixaY(y0 - 0.05, y1 + 0.05), 16, 6, 0.004, PRETO, 0.1)); vidro.push(remendo(cabine, (u) => -pb + 2 * pb * u, faixaY(y0, y1), 16, 6, 0.008, 0xffffff, 0.12));
    for (const s of L2) { if (cam) { const g = (o: number) => remendo(cabine, lado(cabine, s, -2.98 - o, -2.02 + o), (u, v) => { const b0 = 1.5 - o, b1 = 2.1 + o; return b0 + (b1 - b0) * v * (0.72 + 0.28 * Math.min(1, u * 3)); }, 8, 8, 0.004 + (o ? 0 : 0.004), o ? PRETO : 0xffffff, 0.12); peca.push(g(0.03)); vidro.push(g(0)); } else { for (const o of [0.03, 0]) (o ? peca : vidro).push(remendo(cabine, lado(cabine, s, -1.86 - o, -0.86 + o), (u, v) => 1.4 - o + (0.68 + 2 * o) * v * (0.42 + 0.58 * Math.min(1, u * 1.9)), 10, 8, o ? 0.004 : 0.008, o ? PRETO : 0xffffff, 0.1)); jan(s, -0.62, 0.5, 1.48, 2.1); jan(s, 0.68, 1.72, 1.48, 2.1); jan(s, 1.86, 2.68, 1.48, 2.1); } }
    if (!cam) for (const s of L2) { const a = s * 0.07, b = s * 0.86; peca.push(remendo(cabine, frente(cabine, a, b, true), faixaY(1.42, 2.14), 6, 6, 0.004, PRETO, 0.12)); vidro.push(remendo(cabine, frente(cabine, s * 0.1, s * 0.83, true), faixaY(1.45, 2.11), 6, 6, 0.008, 0xffffff, 0.14)); }
  }

  /* Frente: grade, faróis com projetor e luz diurna, para-choque com entrada de ar */
  const yf = base * (reta ? 0.7 : 0.78), alt = reta ? 0.2 : 0.12, sx = reta === 2 ? 0.56 : 0.54;
  peca.push(remendo(corpo, frente(corpo, -sx - 0.02, sx + 0.02), faixaY(yf - alt / 2 - 0.02, yf + alt / 2 + 0.02), 16, 4, 0.006, cam ? 0x2a2d31 : CROMO, 0.2), remendo(corpo, frente(corpo, -sx, sx), faixaY(yf - alt / 2, yf + alt / 2), 16, 4, 0.011, 0x0b0c0e, 0.2));
  for (let i = 0; i < (reta ? 4 : 3); i++) { const y = yf - alt / 2 + (alt * (i + 0.6)) / (reta ? 4.2 : 3.2); peca.push(remendo(corpo, frente(corpo, -sx + 0.02, sx - 0.02), faixaY(y - 0.006, y + 0.006), 14, 1, 0.02, 0x3a3f45)); }
  peca.push(tinge(new T.CylinderGeometry(0.052, 0.052, 0.014, 22).rotateX(Math.PI / 2).translate(0, yf, corpo.zf(yf) - 0.03), 0xdfe3e7));
  const ye = f.soleira + 0.1; peca.push(remendo(corpo, frente(corpo, -0.72, 0.72), faixaY(ye - 0.06, ye + 0.09), 16, 3, 0.008, 0x0d0e10, 0.3), remendo(corpo, (u, y) => { const a = porZ(corpo, de + 0.1, y); return -a + 2 * a * u; }, faixaY(f.soleira - 0.005, f.soleira + 0.05), 24, 2, 0.012, FOSCO));
  for (const s of L2) {
    const a = porX(corpo, reta === 2 ? 0.66 : 0.6), b = porZ(corpo, -h + (reta ? 0.34 : 0.5), yf), ang = (d: number) => (u: number) => s * (a - d + (b - a + (d ? 2 * d : 0)) * u), y0 = yf - alt * 0.42, y1 = yf + alt * (reta ? 0.5 : 0.72), fy = (o: number) => (u: number, v: number) => y0 - o + (y1 - y0 + 2 * o) * (reta ? v : v * (1 - 0.45 * u) + 0.42 * u);
    peca.push(remendo(corpo, ang(0.03), fy(0.012), 9, 4, 0.007, 0x15181b, 0.2)); vidro.push(remendo(corpo, ang(0.01), fy(0), 9, 4, 0.013, 0xffffff, 0.2));
    for (const k of [0.2, 0.5]) luz.push(remendo(corpo, (u) => s * (a + (b - a) * (k - 0.09 + 0.18 * u)), (u, v) => { const m = fy(0)(k, 0.5), r = alt * 0.26; return m - r + 2 * r * v; }, 6, 6, 0.018, 0xf4f8ff, 0.5));
    luz.push(remendo(corpo, ang(-0.02), (u, v) => fy(0)(u, 0) + 0.012 + v * 0.014, 10, 1, 0.018, 0xffffff));
    if (!cam) { luz.push(remendo(corpo, frente(corpo, s * 0.74, s * 0.84), faixaY(ye - 0.02, ye + 0.05), 3, 3, 0.014, 0xffe9b8, 0.4)); }
  }

  /* Traseira: lanternas que abraçam a quina, tampa, para-choque e difusor */
  if (!cam) {
    const yl = nome === 'van' ? 0.98 : nome === 'sedan' ? 0.86 : base * 0.98, al = nome === 'van' ? 0.42 : reta ? 0.34 : 0.15;
    for (const s of L2) {
      const a = porX(corpo, nome === 'van' ? 0.86 : reta ? 0.8 : 0.52, true), b = porZ(corpo, h - (reta ? 0.2 : 0.44), yl), ang = (u: number) => s * (a + (b - a) * u);
      peca.push(remendo(corpo, (u) => s * (a + 0.02 + (b - a - 0.04) * u), faixaY(yl - al / 2 - 0.012, yl + al / 2 + 0.012), 8, 5, 0.006, 0x14080a, 0.12)); luz.push(remendo(corpo, ang, faixaY(yl - al / 2, yl + al * 0.28), 8, 5, 0.012, 0xb3101a, 0.12), remendo(corpo, ang, faixaY(yl + al * 0.32, yl + al / 2), 8, 2, 0.012, reta ? 0xdedede : 0xe8202a, 0.1));
      luz.push(remendo(corpo, frente(corpo, s * 0.6, s * 0.76, true), faixaY(f.soleira + 0.12, f.soleira + 0.15), 3, 1, 0.02, 0xa3121a));
    }
    if (!reta) { luz.push(remendo(corpo, frente(corpo, -0.54, 0.54, true), faixaY(yl + 0.03, yl + 0.045), 14, 1, 0.012, 0xd01822)); }
    peca.push(remendo(corpo, (u, y) => { const a = porZ(corpo, h - 0.5, y); return a + (2 * Math.PI - 2 * a) * u; }, faixaY(f.soleira - 0.005, f.soleira + (reta ? 0.17 : 0.1)), 26, 3, 0.014, FOSCO)); if (nome === 'caminhonete') peca.push(caixa(1.5, 0.1, 0.12, 0, f.soleira + 0.16, h + 0.02, CROMO, 0.03));
    if (nome === 'van') peca.push(remendo(corpo, frente(corpo, -0.006, 0.006, true), faixaY(0.45, 1.28), 1, 8, 0.004, 0x0a0b0c), remendo(cabine, frente(cabine, -0.006, 0.006, true), faixaY(1.28, 2.38), 1, 8, 0.004, 0x0a0b0c));
    else for (const y of nome === 'sedan' ? [1.0] : [f.soleira + 0.3]) peca.push(remendo(corpo, frente(corpo, -0.8, 0.8, true), faixaY(y - 0.005, y + 0.005), 12, 1, 0.003, 0x08090b));
    peca.push(caixa(0.2, 0.035, 0.02, 0, base * 0.98 + (nome === 'van' ? 0.1 : 0.02), h + 0.012, PRETO, 0.01)); for (const s of nome === 'sedan' ? L2 : []) peca.push(caixa(0.15, 0.06, 0.08, s * 0.58, f.soleira + 0.05, h - 0.01, CROMO, 0.025));
  }

  /* Laterais: portas, maçanetas, frisos, molduras das rodas e retrovisores */
  for (const s of L2) {
    f.portas.forEach((z, i) => { const no = Math.min(...f.eixos.map((e) => Math.abs(z - e))) < arcoR + 0.03; risco(corpo, s, z, no ? f.raio + arcoR + 0.02 : f.soleira + 0.06, cinta(z) - 0.05); if (i < f.portas.length - 1 || cam) { const zm = cam ? -2.18 : f.portas[i + 1] - 0.17, y = cinta(zm) - 0.13, p = ponto(corpo, emZ(zm), y); tinta.push(caixa(0.022, 0.034, 0.17, s * (p.x + 0.022), y, zm, 0xffffff, 0.01)); peca.push(remendo(corpo, lado(corpo, s, zm - 0.07, zm + 0.07), faixaY(y - 0.03, y + 0.026), 4, 3, 0.002, 0x0d0e10, 0.4)); } });
    if (!cam) peca.push(remendo(corpo, lado(corpo, s, f.eixos[0] + arcoR + 0.02, f.eixos[1] - arcoR - 0.02), faixaY(f.soleira - 0.004, f.soleira + (reta ? 0.1 : 0.05)), 14, 2, 0.012, FOSCO));
    for (const e of f.eixos) { if (cam && e > 0) continue; const N = 18, pos: number[] = [], ix: number[] = [], w = reta ? 0.05 : 0.018; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI; for (const [r, o] of [[arcoR - 0.012, -0.05], [arcoR - 0.006, 0.014], [arcoR + w, 0.012], [arcoR + w + 0.004, -0.004]]) { const z = e - Math.cos(a) * r, y = f.raio + Math.sin(a) * r, p = ponto(corpo, emZ(z), y); pos.push(s * (p.x + o), y, z); } } for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; if (s < 0) ix.push(a, b, a + 1, b, b + 1, a + 1); else ix.push(a, a + 1, b, b, a + 1, b + 1); } (reta === 1 ? peca : tinta).push(tinge(malha(pos, ix, null), reta === 1 ? FOSCO : 0xffffff)); }
    const zr = cam ? -3.18 : bf + (reta === 2 ? 0.5 : 0.42), yr = (cam ? 1.75 : cinta(zr) + (reta === 2 ? 0.22 : 0.1)), xr = f.cw[0] + (cam ? 0.2 : 0.14), gde = reta === 2 ? 1.7 : 1;
    (cam ? peca : tinta).push(caixa(0.16, 0.12 * gde, 0.1, s * xr, yr, zr, cam ? PRETO : 0xffffff, 0.035)); peca.push(caixa(0.14, 0.095 * gde, 0.012, s * xr, yr, zr + 0.053, 0x8fa3b4, 0.025), tubo([[s * (xr - 0.05), yr - 0.02, zr], [s * (f.cw[0] - 0.05), yr - 0.05, zr + 0.02]], 0.018, PRETO));
  }

  /* O que é só de cada um */
  for (const e of f.eixos) if (!cam || e < 0) peca.push(tinge(new T.CylinderGeometry(arcoR + 0.012, arcoR + 0.012, (f.W - 0.27) * 2, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, f.raio, e), 0x08090a));
  peca.push(tinge(new T.BoxGeometry(f.W * 1.45, 0.34, (cam ? 6.6 : f.L - 0.5)).translate(0, f.soleira + 0.2, cam ? 0 : 0), 0x070809));
  if (nome === 'caminhonete') { const z0 = br + 0.04, z1 = h - 0.1; peca.push(caixa(f.W * 1.78, 0.03, z1 - z0, 0, cinta(1.8) + 0.055, (z0 + z1) / 2, 0x15171a, 0.012, 0), tubo([[-0.7, 1.12, 1.18], [-0.62, 1.56, 1.1], [0, 1.6, 1.08], [0.62, 1.56, 1.1], [0.7, 1.12, 1.18]], 0.033, 0x0e1013)); for (const s of L2) peca.push(tubo([[s * 0.62, 1.54, 1.1], [s * 0.74, 1.3, 1.6], [s * 0.78, 1.17, 1.95]], 0.028, 0x0e1013)); for (let i = 0; i < 4; i++) peca.push(caixa(f.W * 1.7, 0.012, 0.03, 0, cinta(1.8) + 0.076, z0 + 0.25 + i * 0.35, 0x24272b, 0.005)); }
  if (nome === 'suv') for (const s of L2) peca.push(tubo([[s * 0.6, H - 0.04, -0.2], [s * 0.62, H + 0.045, 0], [s * 0.62, H + 0.045, 1.6], [s * 0.6, H - 0.03, 1.8]], 0.018, 0x9aa1a8));
  if (nome === 'hatch' || nome === 'suv') tinta.push(caixa(cabine.W(H) * 1.75, 0.035, 0.24, 0, H - 0.075, tr + 0.09, 0xffffff, 0.012, 0.1));
  if (nome === 'sedan') peca.push(caixa(0.05, 0.05, 0.16, 0, H + 0.02, tr - 0.1, PRETO, 0.02, 0.2));
  const oficial = nome in ARTE; if (oficial) peca.push(caixa(1.24, 0.045, 0.24, 0, H + 0.035, tf + (nome === 'van' ? 0.5 : 0.4), 0x0c0e11, 0.015));
  let bau: T.BufferGeometry | null = null;
  if (cam) {
    bau = junta([caixa(2.24, 2.06, 4.72, 0, 2.08, 1.06, 0xffffff, 0.03)]); const z1 = 3.44;
    for (const x of [-1.11, 1.11]) for (const z of [-1.29, z1 - 0.03]) peca.push(caixa(0.05, 2.1, 0.05, x, 2.08, z, 0xaab0b6, 0.012)); for (const y of [1.06, 3.1]) { for (const x of [-1.11, 1.11]) peca.push(caixa(0.05, 0.06, 4.74, x, y, 1.06, 0xaab0b6, 0.012)); peca.push(caixa(2.24, 0.06, 0.05, 0, y, z1 - 0.01, 0xaab0b6, 0.012)); }
    for (let i = 1; i < 9; i++) for (const x of [-1.125, 1.125]) peca.push(caixa(0.012, 1.98, 0.03, x, 2.08, -1.3 + i * 0.52, 0x8d8f86, 0.004)); peca.push(caixa(0.02, 1.98, 0.02, 0, 2.08, z1, 0x2b2e32, 0.004)); for (const x of [-0.42, 0.42]) { peca.push(tubo([[x, 1.12, z1 + 0.03], [x, 3.04, z1 + 0.03]], 0.018, 0xc4cace), caixa(0.22, 0.035, 0.03, x * 0.75, 1.7, z1 + 0.05, 0xc4cace, 0.01)); }
    peca.push(caixa(2.1, 0.13, 0.07, 0, 0.62, z1 - 0.02, 0xd9dde0, 0.02), caixa(0.5, 0.32, 0.9, 0.78, 0.68, -0.4, 0x9aa1a8, 0.08), caixa(0.4, 0.3, 0.6, -0.8, 0.68, -0.5, 0x24272b, 0.04)); for (let i = 0; i < 9; i++) peca.push(caixa(0.115, 0.1, 0.01, -0.94 + i * 0.235, 0.62, z1 + 0.018, 0xc01a20, 0.004));
    for (const s of L2) { luz.push(caixa(0.3, 0.12, 0.03, s * 0.86, 0.84, z1, 0xb3101a, 0.02)); peca.push(caixa(0.3, 0.34, 0.02, s * 0.84, 0.42, 2.36, 0x111214, 0.01), caixa(0.03, 0.03, 2.4, s * 1.02, 0.78, 0.0, 0xb4babf, 0.01), caixa(0.03, 0.03, 2.4, s * 1.02, 0.56, 0.0, 0xb4babf, 0.01)); }
    peca.push(caixa(1.7, 0.42, 0.3, 0, 2.66, -1.95, 0xeceef0, 0.08, -0.45));
  }
  const arte = ARTE[nome]; let adesivos: T.BufferGeometry | null = null;
  if (arte) {
    const [z0, z1, y0, y1] = arte.area, [xa, xb, yt0, yt1] = arte.areaTras, com = (g: T.BufferGeometry, vira: boolean, n: number) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, vira ? 1 - uv.getX(i) : uv.getX(i), 1 - (n + 1 - uv.getY(i)) / 3); g.deleteAttribute('color'); return g; };
    // Em metros também na traseira: a peça anda em x por igual, sem apertar as letras das pontas.
    const Wt = corpo.W((yt0 + yt1) / 2);
    adesivos = mergeGeometries([com(remendo(corpo, lado(corpo, -1, z0, z1), faixaY(y0, y1), 40, 5, 0.008, 0xffffff), false, 0), com(remendo(corpo, lado(corpo, 1, z0, z1), faixaY(y0, y1), 40, 5, 0.008, 0xffffff), true, 1), com(remendo(corpo, frente(corpo, xa / Wt, xb / Wt, true), faixaY(yt0, yt1), 24, 3, 0.0045, 0xffffff), false, 2)]);
  }
  return { f, tinta: junta(tinta), vidro: junta(vidro), peca: junta(peca), luz: junta(luz), bau, adesivos, rodas: [roda(f.raio, cam).rotateY(Math.PI), roda(f.raio, cam)], yPlaca: nome === 'van' ? 0.62 : nome === 'suv' ? 0.92 : nome === 'caminhonete' ? 0.66 : nome === 'sedan' ? 0.62 : 0.66 };
}
const PRONTOS = new Map<Modelo, ReturnType<typeof construir>>();

/** `cores` cria uma pintura por item; `null` usa a cor original do modelo. */
export async function carregarCarro(nome: Modelo, cores: (Cor | null)[] = [null]) {
  // A forma fica guardada; quem usa recebe cópias rasas, que podem ser descartadas com a cena.
  let q = PRONTOS.get(nome); if (!q) { await new Promise((r) => setTimeout(r)); PRONTOS.set(nome, (q = construir(nome))); }
  const { f } = q, h = { L: f.L, A: f.A, Lg: f.W * 2, raio: f.raio, rodas: f.eixos, placa: q.yPlaca, giro: [f.A + 0.095, f.cab[1] + (nome === 'van' ? 0.5 : 0.4)] as const }, copia = (g: T.BufferGeometry) => g.clone();
  const geo = { tinta: copia(q.tinta), vidro: copia(q.vidro), peca: copia(q.peca), luz: copia(q.luz), bau: q.bau && copia(q.bau), adesivos: q.adesivos && copia(q.adesivos), rodas: q.rodas.map(copia) };
  const lataria = (c: T.ColorRepresentation) => new T.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: 0.38, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.25 });
  const pinturas = cores.map((c) => lataria(c && nome !== 'caminhao' ? new T.Color(...c).multiplyScalar(0.8) : f.cor)), baus = nome === 'caminhao' ? cores.map((c) => new T.MeshStandardMaterial({ color: c ? new T.Color(...c).multiplyScalar(0.85) : 0xd9a01e, vertexColors: true, roughness: 0.55, metalness: 0.1 })) : [];
  const mVidro = new T.MeshPhysicalMaterial({ color: 0x0b1016, roughness: 0.12, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.55 }), mPeca = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.25 }), mLuz = new T.MeshStandardMaterial({ color: 0x555555, vertexColors: true, roughness: 0.25 }), mRoda = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 });
  mLuz.onBeforeCompile = new Proxy(T.Material.prototype.onBeforeCompile, { apply(alvo, eu, a) { Reflect.apply(alvo, eu, a); a[0].fragmentShader = a[0].fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor * .85;'); } });
  const arte = ARTE[nome], mAdesivo = arte && new T.MeshStandardMaterial({ map: pintar(...FOLHA, (c) => pintaArte(c, arte)), transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -1 }); if (mAdesivo?.map) mAdesivo.map.anisotropy = 8;
  const brilho = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const sombra = pintar(64, 128, (c) => { const g = c.createRadialGradient(32, 32, 3, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.6, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.scale(1, 2); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const chao = new T.MeshBasicMaterial({ map: sombra, transparent: true, depthWrite: false }), gChao = new T.PlaneGeometry(h.Lg * 1.36, h.L * 1.16).rotateX(-Math.PI / 2);
  return { h, novo(i = 0) {
    const no = new T.Group(), corpo = new T.Group(), sb = new T.Mesh(gChao, chao); sb.position.y = 0.02; no.add(sb, corpo);
    const poe = (g: T.BufferGeometry | null, m: T.Material | undefined, sombra = false) => { if (!g || !m) return; const o = new T.Mesh(g, m); o.castShadow = sombra; o.receiveShadow = sombra; corpo.add(o); };
    poe(geo.tinta, pinturas[i % pinturas.length], true); poe(geo.vidro, mVidro, true); poe(geo.peca, mPeca); poe(geo.luz, mLuz); poe(geo.bau, baus[i % Math.max(1, baus.length)], true); poe(geo.adesivos, mAdesivo);
    const rodas = f.eixos.flatMap((z) => [-1, 1].map((s) => { const e = new T.Group(), w = new T.Mesh(geo.rodas[s < 0 ? 0 : 1], mRoda); w.castShadow = true; e.add(w); e.position.set(s * (f.W - 0.135), f.raio, z); no.add(e); return { e, w, frente: z < 0 }; }));
    const yl = nome === 'caminhao' ? 0.84 : nome === 'van' ? 0.98 : nome === 'sedan' ? 0.86 : f.cinta[0][1] * 0.98;
    const lanternas = [-1, 1].map((s) => { const q2 = new T.Sprite(new T.SpriteMaterial({ map: brilho, color: 0xff2a1c, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.6 })); q2.position.set(s * f.W * 0.82, yl, h.L / 2 + 0.06); q2.scale.setScalar(0.4); corpo.add(q2); return q2; });
    return { no, casca: corpo, rodas, lanternas, h, brilho };
  } };
}
export type Carro = ReturnType<Awaited<ReturnType<typeof carregarCarro>>['novo']>;
