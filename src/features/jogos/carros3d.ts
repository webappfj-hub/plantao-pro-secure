import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { lataria, real } from './reais';
import { comDistancia, deLonge, juntarParadas } from './malhas';
import { T, pintar } from './tres';

/** Carros do jogo. Frente para -z, medidas em metros; as formas vêm de `reais.ts`. */
export type Modelo = 'caminhonete' | 'van' | 'suv' | 'caminhao' | 'kombi' | 'onibus' | 'gt3' | 'serie3' | 'superesportivo' | 'crossover' | 'popular' | 'compacto';
type Cor = [number, number, number];

/** Reflexos de estúdio para a pintura brilhar; devolve como desfazer. */
export function reflexos(r: T.WebGLRenderer, cena: T.Scene, forca: number) { const p = new T.PMREMGenerator(r), a = p.fromScene(new RoomEnvironment(), 0.04); cena.environment = a.texture; cena.environmentIntensity = forca; p.dispose(); return () => a.dispose(); }

interface Ficha { cor?: number; /** Altura e profundidade da placa. */ placa?: [number, number]; /** Lanternas traseiras: meio vão, altura e profundidade. */ luz: [number, number, number]; /** Giroflex: altura e profundidade. */ giro?: [number, number] }
const FICHAS: Record<Modelo, Ficha> = {
  caminhonete: { cor: 0x16294f, placa: [0.6, 2.6], luz: [0.86, 1.02, 2.62], giro: [1.87, 0.25] },
  suv: { cor: 0x14161a, placa: [0.9, 2.13], luz: [0.8, 1.05, 2.05], giro: [1.74, 0.2] },
  van: { cor: 0xffffff, placa: [0.9, 2.7], luz: [0.84, 0.95, 2.68], giro: [2.6, -0.2] },
  caminhao: { cor: 0xd8dade, luz: [0.72, 0.55, 5.2] }, kombi: { cor: 0x2b7fa3, luz: [0.56, 0.62, 2.1] }, onibus: { luz: [1.05, 0.95, 5.76] },
  gt3: { cor: 0xf2f4f7, luz: [0.68, 0.84, 2.24] }, serie3: { cor: 0xe9ecef, luz: [0.68, 0.86, 2.2] }, superesportivo: { cor: 0x0d8fae, luz: [0.72, 0.74, 2.16] },
  crossover: { cor: 0x0f5fc4, luz: [0.62, 0.95, 1.98] }, popular: { cor: 0xd3d7da, luz: [0.6, 0.86, 1.86] }, compacto: { cor: 0xc8141c, luz: [0.6, 0.92, 1.78] },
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

/** Camuflagem do carro de pista: lado esquerdo, lado direito e vista de cima, um terço da folha cada. */
const CAMUFLAGEM = (numero: string, base: Cor | null) => pintar(1024, 768, (c) => {
  const tom = (k: number) => (base ? `#${new T.Color(...base).multiplyScalar(k).getHexString()}` : ''), cores = [tom(1) || '#1f56c4', tom(0.5) || '#143a94', tom(1.7) || '#2f74e6', '#f3f5f8', '#d3dae4', base ? '#14171c' : '#d9202a'];
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 3; n++) {
    c.save(); c.translate(0, n * 256); c.beginPath(); c.rect(0, 0, 1024, 256); c.clip();
    // Da frente (u = 0) para trás: branco no capô, azul no meio, vermelho cortando a porta e a traseira.
    c.fillStyle = n === 2 ? '#f3f5f8' : cores[0]; c.fillRect(0, 0, 1024, 256);
    const q = 32; for (let y = 0; y < 8; y++) for (let x = 0; x < 32; x++) { const u = x / 32 + (y - 4) * 0.012, azul = n === 2 ? Math.abs(y - 3.5) > 2 - u * 2.2 : u > 0.12, k = rnd(); c.fillStyle = azul ? cores[k < 0.5 ? 0 : k < 0.72 ? 1 : k < 0.88 ? 2 : 3] : cores[k < 0.74 ? 3 : k < 0.92 ? 4 : 0]; c.fillRect(x * q, y * q, q * (k > 0.6 ? 2 : 1), q); }
    const fita = (a: number, l: number, cor: string) => { c.fillStyle = cor; c.beginPath(); c.moveTo(a, 256); c.lineTo(a + l, 256); c.lineTo(a + l + 120, 0); c.lineTo(a + 120, 0); c.fill(); };
    fita(n === 2 ? 620 : 505, 92, cores[5]); fita(n === 2 ? 712 : 597, 26, '#f3f5f8'); fita(n === 2 ? 830 : 815, 60, cores[5]);
    if (n < 2) { c.save(); c.translate(430, 122); c.scale(n ? -1 : 1, 1); c.fillStyle = '#0c0f14'; c.fillRect(-46, -52, 92, 108); c.fillStyle = '#fff'; c.font = '900 92px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(numero, 0, 8); c.restore(); }
    c.restore();
  }
});
/** Projeta a camuflagem na lataria: pelos lados nas portas e por cima no capô e no teto. */
function camuflar(m: T.MeshStandardMaterial, L: number, A: number, Lg: number, numero: string, base: Cor | null) {
  const folha = { value: CAMUFLAGEM(numero, base) }, medida = { value: new T.Vector3(L, A, Lg) }, antes = m.onBeforeCompile; Object.assign(m, { camuflagem: folha.value }); m.customProgramCacheKey = () => 'lataria-camuflagem';
  m.onBeforeCompile = (s, rd) => {
    antes.call(m, s, rd); s.uniforms.uFolha = folha; s.uniforms.uMedida = medida;
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vPos, vNor;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPos = position; vNor = normal;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D uFolha; uniform vec3 uMedida; varying vec3 vPos, vNor;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\n{ vec3 n = abs(normalize(vNor)); float u = clamp(vPos.z / uMedida.x + .5, .002, .998), cima = step(max(n.x, n.z * .6), n.y), v = cima > .5 ? clamp(vPos.x / uMedida.z + .5, .01, .99) : clamp((vPos.y - .1) / (uMedida.y * .8), .01, .99), f = cima > .5 ? 2. : vPos.x < 0. ? 0. : 1.; vec3 a = texture2D(uFolha, vec2(u, 1. - (f + 1. - v) / 3.)).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, a, texture2D(roughnessMap, vRoughnessMapUv).r); }');
  };
}
/** Aerofólio, lâmina da frente e difusor do carro de pista. */
function asas(L: number, A: number, cor: Cor | null) {
  const g = new T.Group(), carbono = new T.MeshStandardMaterial({ color: 0x15171b, roughness: 0.42, metalness: 0.25 }), azul = new T.MeshStandardMaterial({ color: cor ? new T.Color(...cor) : 0x1f56c4, roughness: 0.35 });
  const por = (w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material = carbono, rx = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o); };
  const zt = L / 2 - 0.12, y = A - 0.03; por(1.9, 0.03, 0.34, 0, y, zt, carbono, 0.12); por(1.9, 0.02, 0.1, 0, y + 0.06, zt + 0.2, azul, 0.5);
  for (const s of [-1, 1]) { por(0.025, 0.24, 0.46, s * 0.96, y - 0.02, zt + 0.02); por(0.03, 0.42, 0.1, s * 0.42, y - 0.17, zt - 0.1, carbono, -0.25); por(0.02, 0.06, 0.34, s * 0.92, 0.34, -L / 2 + 0.52); por(0.04, 0.06, 2.1, s * 0.97, 0.17, -0.1); }
  por(1.86, 0.022, 0.26, 0, 0.13, -L / 2 + 0.16); por(1.5, 0.03, 0.4, 0, 0.17, L / 2 - 0.08, carbono, -0.3); for (let i = -2; i < 3; i++) por(0.02, 0.13, 0.36, i * 0.3, 0.17, L / 2 - 0.06);
  juntarParadas(g); return g;
}

/** `cores` cria uma pintura por item; `null` usa a cor original do modelo. */
export async function carregarCarro(nome: Modelo, cores: (Cor | null)[] = [null], numeros: string[] = []) {
  const q = await real(nome), f = FICHAS[nome], d = nome === 'superesportivo' ? { ...q.d, Lg: 2.06 } : q.d, meio = d.L / 2;
  const h = { L: d.L, A: d.A, Lg: d.Lg, raio: d.rodas[0][3], placa: f.placa ?? [0.6, meio], giro: f.giro ?? [d.A, 0] } as const;
  // Quem usa recebe cópias, que podem ser descartadas com a cena.
  const copia = (g: T.BufferGeometry) => g.clone(), corpo = copia(q.corpo), adesivos = q.adesivos && copia(q.adesivos), rodasG = q.rodas.map(copia), corpoLonge = deLonge(corpo, 0.09), rodasLonge = rodasG.map((g) => deLonge(g, 0.05));
  const pinturas = cores.map((c) => lataria(q, c ? new T.Color(...c).multiplyScalar(0.85) : (f.cor ?? null))), mRoda = lataria(q, null, 0.9);
  const asa = nome === 'gt3' ? asas(d.L, d.A, cores.length === 1 ? cores[0] : null) : null; if (asa) pinturas.forEach((m, i) => camuflar(m, d.L, d.A, d.Lg, numeros[i] ?? String(i + 1), cores[i]));
  const arte = ARTE[nome], mAdesivo = arte && new T.MeshStandardMaterial({ map: pintar(...FOLHA, (c) => pintaArte(c, arte)), transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -1 }); if (mAdesivo?.map) { mAdesivo.map.anisotropy = 8; mAdesivo.map.flipY = false; }
  const brilho = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const sombra = pintar(64, 128, (c) => { const g = c.createRadialGradient(32, 32, 3, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.6, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.scale(1, 2); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const chao = new T.MeshBasicMaterial({ map: sombra, transparent: true, depthWrite: false }), gChao = new T.PlaneGeometry(h.Lg * 1.36, h.L * 1.16).rotateX(-Math.PI / 2);
  const base = f.giro && { g: new T.BoxGeometry(1.24, 0.06, 0.24).translate(0, f.giro[0] - 0.06, f.giro[1]), m: new T.MeshStandardMaterial({ color: 0x0c0e11, roughness: 0.6 }) };
  return { h, novo(i = 0) {
    const no = new T.Group(), casca = new T.Group(), sb = new T.Mesh(gChao, chao); sb.position.y = 0.02; no.add(sb, casca);
    const poe = (g: T.BufferGeometry, m: T.Material, sombra: boolean) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = sombra; casca.add(o); return o; };
    casca.add(comDistancia(poe(corpo, pinturas[i % pinturas.length], true), corpoLonge, 20)); if (adesivos && mAdesivo) poe(adesivos, mAdesivo, false); if (base) poe(base.g, base.m, true); if (asa) casca.add(asa.clone());
    const rodas = d.rodas.map(([x, y, z]) => { const e = new T.Group(), k = x < 0 ? 0 : 1, roda = new T.Mesh(rodasG[k], mRoda); roda.castShadow = true; const w = comDistancia(roda, rodasLonge[k], 16); e.add(w); e.position.set(x, y, z); no.add(e); return { e, w, frente: z < -meio * 0.3 }; });
    const lanternas = [-1, 1].map((s) => { const l = new T.Sprite(new T.SpriteMaterial({ map: brilho, color: 0xff2a1c, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.6 })); l.position.set(s * f.luz[0], f.luz[1], f.luz[2] + 0.06); l.scale.setScalar(0.4); casca.add(l); return l; });
    return { no, casca, rodas, lanternas, h, brilho };
  } };
}
export type Carro = ReturnType<Awaited<ReturnType<typeof carregarCarro>>['novo']>;
