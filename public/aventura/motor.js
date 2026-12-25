// Motor visual: bonecos articulados a partir da pintura, cenário vivo, chão, luzes, raios e partículas.
import * as T from '../vassoura/three.module.min.js';
import PECAS from './pecas.js';
export { T };
T.ColorManagement.enabled = false; // as pinturas saem na tela com a cor original
export const lim = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, suave = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const { sin, cos, abs, PI, hypot, random, floor } = Math;

/* ---------- Imagens ---------- */
const cache = new Map();
export function imagem(nome, repete) {
  if (!cache.has(nome)) cache.set(nome, new Promise((ok, erro) => new T.TextureLoader().load(new URL('arte/' + nome + '.webp', import.meta.url).href, (t) => { t.colorSpace = T.NoColorSpace; t.anisotropy = 4; if (repete) t.wrapS = t.wrapT = T.MirroredRepeatWrapping; else { t.generateMipmaps = true; } ok(t); }, undefined, () => { cache.delete(nome); erro(new Error('imagem ' + nome)); })));
  return cache.get(nome);
}
export const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; return t; };
export const LUZ = tela(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });

/* ---------- Bonecos ---------- */
const VS = 'attribute float sombra; varying vec2 vU; varying float vS; void main(){ vU=uv; vS=sombra; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const FS = 'uniform sampler2D map; uniform vec3 tom; uniform vec4 clarao; uniform float alfa; varying vec2 vU; varying float vS; void main(){ vec4 c=texture2D(map,vU); if(c.a<.02) discard; vec3 k=c.rgb*tom*vS; k=mix(k,clarao.rgb,clarao.a); gl_FragColor=vec4(k,c.a*alfa); }';
const matPeca = (map) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { map: { value: map }, tom: { value: new T.Color(1, 1, 1) }, clarao: { value: new T.Vector4(1, 1, 1, 0) }, alfa: { value: 1 } }, transparent: true, depthWrite: false, side: T.DoubleSide });
// Giro d em torno de (px,py); eixo y para baixo, ângulo contado a partir de "para baixo", crescendo para a frente.
const gira = (px, py, d, dx = 0, dy = 0) => { const c = cos(d), s = sin(d); return [c, s, -s, c, px - c * px - s * py + dx, py + s * px - c * py + dy]; };
const junta = (A, B) => [A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3], A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3], A[0] * B[4] + A[1] * B[5] + A[4], A[2] * B[4] + A[3] * B[5] + A[5]];
const ponto = (M, x, y) => [M[0] * x + M[1] * y + M[4], M[2] * x + M[3] * y + M[5]];
const ID = [1, 0, 0, 1, 0, 0], ang = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = lim(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return hypot(x - a[0] - dx * t, y - a[1] - dy * t); };

export class Boneco {
  /** alt = altura em unidades; topo = linha do alto da cabeça; cx = centro entre os pés; copias = peças repetidas [nome, dx, dy, sombra, antes] */
  constructor(nome, map, { alt, topo = 0, cx, copias = [], escuro = {}, iguala }) {
    const D = PECAS[nome]; this.d = D; this.k = alt / (D.pe - topo); this.cx = cx ?? D.w / 2; this.pe = D.pe; this.partes = [];
    let lista = D.p.map((p) => ({ ...p, id: p.n, dx: 0, dy: 0, s: escuro[p.n] ?? 1 }));
    if (iguala) lista = lista.map((o) => { if (o.id !== iguala[0]) return o; const p = D.p.find((q) => q.n === iguala[1]), dx = o.b[0][0] - p.b[0][0], dy = o.b[0][1] - p.b[0][1]; return { ...p, id: o.id, dx, dy, s: 1, b: p.b.map(([x, y]) => [x + dx, y + dy]) }; }); // desenho encurtado: usa o da outra perna
    for (const [n, id, dx, dy, s] of copias) { const o = D.p.find((p) => p.n === n); lista = [{ ...o, id, dx, dy, s, b: o.b && o.b.map(([x, y]) => [x + dx, y + dy]) }, ...lista]; }
    const R = [], uv = [], so = [], ix = []; let n = 0;
    for (const p of lista) {
      const nx = Math.max(2, Math.ceil(p.w / 30)), ny = Math.max(2, Math.ceil(p.h / 30)); p.i0 = n; p.w2 = []; p.w3 = null; const pe = /^perna/.test(p.id) && p.b?.length > 2 && [p.b[2][0] - p.b[1][0], p.b[2][1] - p.b[1][1]]; if (pe) p.w3 = [];
      const L = p.b && p.b.length > 2 ? hypot(p.b[1][0] - p.b[0][0], p.b[1][1] - p.b[0][1]) * 0.55 : 1;
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const x = p.x + p.dx + (p.w * i) / nx, y = p.y + p.dy + (p.h * j) / ny; R.push(x, y);
        uv.push((p.a[0] + (p.w * i) / nx) / D.aw, 1 - (p.a[1] + (p.h * j) / ny) / D.ah); so.push(p.s);
        p.w2.push(p.b && p.b.length > 2 ? suave(0, 1, 0.5 + (seg(x, y, p.b[0], p.b[1]) - seg(x, y, p.b[1], p.b[2])) / L) : 0);
        if (pe) p.w3.push(suave(0.86, 1.08, ((x - p.b[1][0]) * pe[0] + (y - p.b[1][1]) * pe[1]) / (pe[0] ** 2 + pe[1] ** 2)));
        if (i < nx && j < ny) { const a = n + j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
      }
      n += (nx + 1) * (ny + 1); p.i1 = n; this.partes.push(p); this[p.id] = p; p.M = ID; p.N = null;
    }
    this.R = new Float32Array(R); this.P = new Float32Array(n * 3);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('sombra', new T.Float32BufferAttribute(so, 1)); g.setIndex(ix);
    this.mat = matPeca(map); this.no = new T.Mesh(g, this.mat); this.no.frustumCulled = false; this.no.renderOrder = 10; this.fase = random() * 6; this.f = {}; this.grava();
  }
  /** Aplica as matrizes de cada peça; dobra(parte,x,y) devolve um desvio extra (cabelo, saia, asa). */
  grava(dobra) {
    const { R, P, k, cx, pe } = this;
    for (const p of this.partes) { const A = p.M, B = p.N, C = p.Q; for (let i = p.i0; i < p.i1; i++) {
      const x = R[i * 2], y = R[i * 2 + 1]; let u = A[0] * x + A[1] * y + A[4], v = A[2] * x + A[3] * y + A[5]; const w = p.w2[i - p.i0];
      if (B && w > 0) { u += (B[0] * x + B[1] * y + B[4] - u) * w; v += (B[2] * x + B[3] * y + B[5] - v) * w; }
      if (C) { const z = p.w3[i - p.i0]; if (z > 0) { u += (C[0] * x + C[1] * y + C[4] - u) * z; v += (C[2] * x + C[3] * y + C[5] - v) * z; } }
      if (dobra) { const d = dobra(p, x, y); if (d) { u += d[0]; v += d[1]; } }
      P[i * 3] = (u - cx) * k; P[i * 3 + 1] = (pe - v) * k; P[i * 3 + 2] = 0; } }
    this.no.geometry.attributes.position.needsUpdate = true;
  }
  /** Perna de duas juntas nos ângulos absolutos t1 (coxa) e t2 (canela). */
  perna(p, t1, t2, base = ID) { const [a, b, c] = p.b, r1 = ang(a, b), r2 = ang(b, c), d1 = t1 - r1, d2 = t2 - r2 - d1; p.M = junta(base, gira(a[0], a[1], d1)); p.N = junta(p.M, gira(b[0], b[1], d2)); return ponto(p.N, c[0], c[1])[1] - c[1]; }
  /** Leva o tornozelo ao ponto (X para a frente, Y para baixo, a partir do quadril) e gira o pé em relação ao chão. */
  alcanca(p, X, Y, pe, base) {
    const [a, b, c] = p.b, l1 = hypot(b[0] - a[0], b[1] - a[1]), l2 = hypot(c[0] - b[0], c[1] - b[1]), h = hypot(X, Y) || 1, d = lim(h, abs(l1 - l2) + 2, (l1 + l2) * 0.995); X *= d / h; Y *= d / h;
    const t1 = Math.atan2(X, Y) + Math.acos(lim((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), t2 = Math.atan2(X - l1 * sin(t1), Y - l1 * cos(t1)); this.perna(p, t1, t2, base);
    p.Q = junta(p.N, gira(c[0], c[1], lim(pe - (t2 - ang(b, c)), -1, 1)));
  }
  /** Ponto da pintura em unidades do mundo, relativo ao nó. */
  onde(p, x, y, junta2) { const [u, v] = ponto((junta2 && p.N) || p.M, x, y); return [(u - this.cx) * this.k * this.no.scale.x, (this.pe - v) * this.k * this.no.scale.y]; }
  tom(c) { this.mat.uniforms.tom.value.copy(c); }
  clarao(r, g, b, a) { this.mat.uniforms.clarao.value.set(r, g, b, a); }
  solta() { this.no.removeFromParent(); this.no.geometry.dispose(); this.mat.dispose(); }
}

/* ---------- Animação dos heróis ---------- */
const HEROI = {
  enzo: { alt: 1.98, topo: 18, cx: 250, quadril: [262, 392], cint: 400 },
  sophia: { alt: 1.98, topo: 140, cx: 180, quadril: [172, 468], cint: 440, iguala: ['perna1', 'perna2'] },
  bela: { alt: 1.66, topo: 16, cx: 280, quadril: [272, 420], cint: 420 },
  agente: { alt: 2.08, topo: 24, cx: 172, quadril: [172, 372], cint: 9999 },
  bloco: { alt: 1.72, topo: 16, cx: 190 },
};
export const criaHeroi = (n, map) => { const b = new Boneco(n, map, HEROI[n]); b.nome = n; b.q = HEROI[n]; b.s = { corre: 0, ar: 0, at: 0, esp: 0, vento: 0 }; return b; };
/** e = { v (velocidade para a frente), ar, vy, at (0..1 do golpe, <0 parado), esp, plana, festa } */
export function animaHeroi(b, dt, e) {
  e.vy ??= 0;
  if (b.nome === 'bloco') { // sentado num disco que flutua: inclina para onde vai e sobe e desce de leve
    const s = b.s, r = 1 - Math.exp(-dt * 9); b.fase += dt * 2.4; s.corre = mix(s.corre, lim(e.v / 5, -1, 1), r); s.at = mix(s.at, e.at >= 0 || e.esp ? 1 : 0, r); const f = b.fase, t = s.corre * 0.16 + lim(e.vy, -8, 8) * -0.008, base = gira(200, 575, t, 0, -26 + sin(f) * 9);
    b.disco.M = base; b.torso.M = junta(base, gira(170, 560, -s.at * 0.07 + sin(f * 0.8) * 0.01)); const c = b.cabeca.b[0]; b.cabeca.M = junta(b.torso.M, gira(c[0], c[1], -t * 0.6 + sin(f * 0.7) * 0.05 + (e.festa ? sin(f * 5) * 0.18 : 0), 0, e.festa ? -abs(sin(f * 4)) * 14 : 0)); b.grava(); return;
  }
  const s = b.s, q = b.q, segue = (k, v, r) => { s[k] = mix(s[k], v, 1 - Math.exp(-dt * r)); return s[k]; };
  const corre = segue('corre', e.ar ? 0 : lim(abs(e.v) / 4.5, 0, 1), 14), ar = segue('ar', e.ar ? 1 : 0, 20), esp = segue('esp', e.esp ? 1 : 0, 14), arranque = lim(e.v / 6, -1.4, 1.4) - s.vento, vento = segue('vento', lim(e.v / 6, -1, 1), 6);
  b.fase += dt * (1.6 + corre * 6); const f = b.fase, at = e.at >= 0 ? e.at : -1, golpe = at >= 0 ? sin(PI * Math.min(1, at * 1.25)) : 0, resp = sin(f * 1.1) * (1 - corre);
  if (e.ar) { s.cai = e.vy; s.pouso = 0; } else if (s.cai != null) { s.forca = lim(-s.cai / 15, 0.15, 1); s.cai = null; s.pouso = 0.001; } if (s.pouso) { s.pouso += dt; if (s.pouso > 0.5) s.pouso = 0; }
  // Passada: enquanto apoiado, o pé anda para trás na mesma velocidade do chão; depois sobe, dobra o joelho e volta à frente.
  const L = b.perna2.b, tam = hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]) + hypot(L[2][0] - L[1][0], L[2][1] - L[1][1]), apoio = mix(0.6, 0.37, corre), frente = mix(0.2, 0.42, corre), tras = mix(-0.24, -0.58, corre);
  const antes = s.ph || 0; s.ph = antes + (Math.sign(e.v) * Math.min(2.5, ((abs(e.v) / b.k) * apoio) / ((frente - tras) * tam)) * dt); if (corre > 0.3 && floor(s.ph * 2) !== floor(antes * 2)) b.pisou = 1;
  const pe = (n) => { n -= floor(n); if (n < apoio) { const u = n / apoio, z = suave(0.55, 1, u); return [mix(frente, tras, u), 0.17 * z * corre, 0.24 * (1 - Math.min(1, u * 6)) * corre - 0.7 * z * corre]; } const u = (n - apoio) / (1 - apoio); return [mix(tras, frente, suave(0, 0.94, u)), 0.17 * (1 - u) * (1 - u) * corre + mix(0.1, 0.3, corre) * sin(PI * u ** 0.8), mix(-0.7, 0.24, suave(0.2, 0.95, u)) * corre]; };
  const agacha = s.pouso ? s.forca * 0.2 * tam * (s.pouso * 16) * Math.exp(1 - s.pouso * 16) : 0, solo = (L[2][1] - L[0][1]) / tam, quica = -0.035 * cos(4 * PI * (s.ph - apoio / 2)) * corre * tam;
  const avanco = b.nome === 'enzo' ? golpe * 26 : 0, queda = Math.max(0, solo - 0.9) * tam * corre - quica + agacha + (resp + 1) * 2, raiz = [1, 0, 0, 1, avanco, queda], sobe = lim(e.vy / 9, -1, 1);
  for (const [p, n, lado] of [[b.perna1, s.ph, -1], [b.perna2, s.ph + 0.5, 1]]) {
    const [x, y, g] = pe(n), chao = p.b[2][1] - p.b[0][1], abre = q.iguala ? lado * 0.2 * tam : (p.b[2][0] - p.b[0][0]) * 0.8, v = suave(-1, 1, sobe);
    let X = mix(abre - avanco + (lado > 0 ? golpe * (1 - corre) * 0.12 * tam : 0), x * tam, corre), Y = chao - queda - y * tam * corre, G = g * corre;
    X = mix(X, (lado > 0 ? mix(0.24, 0.34, v) : mix(-0.2, -0.46, v)) * tam, ar); Y = mix(Y, (lado > 0 ? mix(0.86, 0.56, v) : mix(0.76, 0.82, v)) * tam, ar); G = mix(G, lado > 0 ? mix(0.05, -0.25, v) : -0.75, ar); b.alcanca(p, X, Y, G, raiz);
  }
  const inclina = -0.12 * corre * Math.sign(e.v || 1) - 0.2 * lim(arranque, -1, 1) - 0.05 * ar - agacha * 0.003 + (b.nome === 'enzo' ? -0.12 * golpe : 0.05 * golpe);
  const tr = junta(raiz, gira(q.quadril[0], q.quadril[1], inclina)); b.torso.M = tr;
  const c = b.cabeca.b[0]; b.cabeca.M = junta(tr, gira(c[0], c[1], -inclina * 0.7 + resp * 0.02 + (e.festa ? sin(f * 3) * 0.1 : 0), 0, resp * 1.5));
  const bal = -cos(2 * PI * s.ph - 0.5) * corre;
  if (b.nome === 'enzo') {
    const o = b.braco1.b[0], x = b.escudo.b[0]; b.braco1.M = junta(tr, gira(o[0], o[1], bal * 0.55 + golpe * 0.6 - ar * 0.4 + (e.festa ? -1.9 : 0))); b.braco1.N = junta(b.braco1.M, gira(b.braco1.b[1][0], b.braco1.b[1][1], bal * 0.3 + corre * 0.4));
    b.escudo.M = junta(tr, gira(x[0], x[1], -0.1 - bal * 0.07 + golpe * 0.32 + resp * 0.012 + esp * 0.12, -34 + golpe * 62 + esp * 22, resp * 2 - 10 - esp * 12));
  } else if (b.nome === 'sophia') {
    const mira = Math.max(golpe, esp, at >= 0 ? 1 : 0), m = segue('at', mira, 26), o = b.bracoA.b[0], t = b.bracoT.b[0], puxa = at >= 0 && at < 0.45 ? at / 0.45 : 0;
    b.bracoA.M = junta(tr, gira(o[0], o[1], mix(-0.62 + bal * 0.22, 0.02 + (e.mira || 0), m) + (e.festa ? 1.3 : 0))); b.bracoT.M = junta(tr, gira(t[0], t[1], mix(0.7 - bal * 0.25, (e.mira || 0) * 0.6, m), -puxa * 14 * m, 0));
  } else if (b.nome !== 'agente') {
    const o = b.braco1.b[0], x = b.braco2.b[0], m = segue('at', at >= 0 || esp ? 1 : 0, 24); b.braco1.M = junta(tr, gira(o[0], o[1], bal * 0.6 - ar * 0.5 + (e.festa ? -1.6 : 0))); b.braco1.N = junta(b.braco1.M, gira(b.braco1.b[1][0], b.braco1.b[1][1], bal * 0.3));
    b.braco2.M = junta(tr, gira(x[0], x[1], mix(-0.55 - bal * 0.35, -0.12 + golpe * 0.12, m) + (e.festa ? 0.3 : 0))); b.braco2.N = junta(b.braco2.M, gira(b.braco2.b[1][0], b.braco2.b[1][1], mix(-0.3, -0.55, m)));
  }
  const ci = q.cint, so = f * 1.3, cx = c[0], cy = c[1] - 60;
  b.grava((p, x, y) => {
    if (p.id === 'torso' && y > ci) { const h = (y - ci) / 120; return [(-vento * 20 + sin(so + h * 2) * (2 + corre * 5)) * h * h, -ar * 6 * h]; }
    if (p.id === 'cabeca') { const l = lim((cx - 28 - x) / 90, 0, 1.6) * lim((y - cy + 60) / 100, 0.2, 1.2), k = b.nome === 'enzo' || b.nome === 'agente' ? 0 : l; return k ? [(-vento * 16 + sin(so + x * 0.03) * (2 + corre * 4)) * k, (sin(so * 1.2 + x * 0.04) * (1.5 + corre * 6) - ar * e.vy * 1.1) * k] : null; }
    return null;
  });
}

/* ---------- Animação das criaturas ---------- */
export const criaCao = (m) => new Boneco('cao', m, { alt: 1.45, topo: 20, cx: 205, copias: [['frente', 'frente2', 16, -8, 0.62], ['tras', 'tras2', 62, -10, 0.62]] });
export function animaCao(b, dt, e) {
  b.fase += dt * (2 + abs(e.v) * 2.3); const f = b.fase, c = lim(abs(e.v) / 3, 0, 1), salto = e.ar ? 1 : 0, r = [1, 0, 0, 1, 0, -abs(sin(f)) * 16 * c], t = junta(r, gira(250, 250, sin(f) * 0.07 * c + (e.prep ? 0.12 : 0) + salto * 0.12));
  const pat = (p, fase, frente) => { const g = sin(fase) * 0.8 * c; b.perna(p, salto ? (frente ? 1.1 : -0.8) : mix(frente ? 0.12 : -0.1, g + 0.08, c), salto ? (frente ? 1.25 : -1) : mix(0.02, g - 0.55 * Math.max(0, cos(fase)) * (frente ? -1 : 1), c), t); };
  pat(b.tras, f, 0); pat(b.tras2, f + 0.7, 0); pat(b.frente, f + PI, 1); pat(b.frente2, f + PI + 0.7, 1); b.corpo.M = t;
  const h = b.cabeca.b[0], k = b.cauda.b[0]; b.cabeca.M = junta(t, gira(h[0], h[1], sin(f * 0.8) * 0.06 + (e.prep ? -0.25 : 0) + salto * 0.2)); b.cauda.M = junta(t, gira(k[0], k[1], sin(f * 1.6) * 0.22 - c * 0.3)); b.grava();
}
export const criaDragao = (m) => { const b = new Boneco('dragao', m, { alt: 8.2, topo: 20, cx: 720 }); return b; };
/** e = { boca (0..1), mira (giro da cabeça), bate (força da asa), dor } */
export function animaDragao(b, dt, e) {
  b.fase += dt * (1.5 + (e.bate || 0) * 5); const f = b.fase, bate = 0.13 + (e.bate || 0) * 0.42, s = (b.d.h / 930), A = b.asaT, B = b.asaF, p = A.b[0], q = B.b[0], resp = sin(f * 1.1), alto = -(e.sobe || 0);
  const r = [1, 0, 0, 1, 0, 0]; A.M = junta(r, gira(p[0], p[1], sin(f) * bate, 0, resp * 4 + alto)); B.M = junta(r, gira(q[0], q[1], -sin(f) * bate, 0, resp * 4 + alto));
  const px = 1090 * s, py = 300 * s, hx = 740 * s; b.corpo.M = ID; const m = (e.mira || 0) + sin(f * 0.7) * 0.05, rec = e.recuo || 0;
  b.grava((o, x, y) => {
    if (o.id !== 'corpo') { const d = o.id === 'asaT' ? (p[0] - x) / 500 : (x - q[0]) / 420; return [0, sin(f - 0.9 - d * 1.3) * bate * 90 * d * d]; }
    const baixo = suave(690 * s, 430 * s, y), k = suave(px, hx, x) * suave(560 * s, 400 * s, y), a = m * k, c = cos(a), n = sin(a), dx = x - px, dy = y - py;
    return [c * dx + n * dy - dx + rec * 60 * k, -n * dx + c * dy - dy + resp * 4 * baixo + alto * baixo * 0.3];
  });
}
export const criaRainha = (m) => new Boneco('rainha', m, { alt: 5.6, topo: 130, cx: 740 });
/** Vilã final: capa e cajado balançam, asas batem (bate 0..1), braço do cajado reage ao ataque (at). */
export function animaRainha(b, dt, e) {
  b.fase += dt * (1.9 + (e.bate || 0) * 5); const f = b.fase, k = 0.12 + (e.bate || 0) * 0.34, a = b.asaE, d = b.asaD, r = a.b[0], q = d.b[0];
  a.M = gira(r[0], r[1], sin(f) * k); d.M = gira(q[0], q[1], -sin(f) * k); b.tudo.M = gira(740, 420, sin(f * 0.5) * 0.02 + (e.at || 0) * 0.1);
  b.grava((p, x, y) => { if (p.id !== 'tudo') { const t = abs(x - (p.id === 'asaE' ? r[0] : q[0])) / 620; return [0, sin(f - 0.8 - t * 1.4) * k * 110 * t * t]; } const X = x - 370, Y = y - 140, h = Math.max(0, (Y - 370) / 380), g = Math.max(0, (X - 470) / 200) * suave(200, 340, Y); return [sin(f + h * 3) * 24 * h * h + sin(f * 1.3 + Y * 0.01) * 16 * g, sin(f * 1.4 + X * 0.02) * 7 * h - (e.at || 0) * 38 * suave(200, 40, X) * suave(300, 100, Y) + cos(f + X * 0.02) * 8 * g]; });
}
/** Peça única que balança: feiticeira, corvo, boneco de palha e estátua. */
export function animaSolto(b, tipo, dt, e = {}) {
  b.fase += dt * (tipo === 'corvo' ? 11 : 2.2); const f = b.fase, D = b.d;
  if (tipo === 'corvo') { const c = D.w * 0.42; b.grava((p, x, y) => { const d = abs(x - c) / D.w; return [0, -sin(f - d * 1.2) * d * d * 330 + 6 * sin(f + 1.6)]; }); }
  else if (tipo === 'bruxa') { const o = b.tudo; o.M = gira(330, 330, sin(f * 0.6) * 0.03 + (e.at || 0) * 0.12); b.grava((p, x, y) => { const h = Math.max(0, (y - 370) / 380), g = Math.max(0, (x - 470) / 200) * suave(200, 340, y); return [sin(f + h * 3) * 22 * h * h - (e.v || 0) * 7 * h * h + sin(f * 1.3 + y * 0.01) * 16 * g, sin(f * 1.4 + x * 0.02) * 7 * h - (e.at || 0) * 34 * suave(200, 40, x) * suave(300, 100, y) + cos(f + x * 0.02) * 8 * g]; }); }
  else if (tipo === 'mago') { b.tudo.M = gira(276, D.pe, sin(f * 0.6) * 0.02 + (e.at || 0) * 0.09); b.grava((p, x, y) => { const h = lim((y - 330) / 260, 0, 1) * lim((690 - y) / 60, 0, 1), m = suave(400, 540, x) * suave(320, 160, y), g = suave(130, 40, x) * suave(300, 150, y); return [sin(f + h * 2.6 + x * 0.006) * 15 * h - (e.v || 0) * 5 * h + (e.at || 0) * 26 * m, sin(f * 1.3) * 7 * m + sin(f * 1.1 + 1) * 8 * g - (e.at || 0) * 12 * m]; }); }
  else { b.tudo.M = gira(D.w / 2, D.pe, e.gira || 0); b.grava(); }
}

/* ---------- Cenário ---------- */
export class Fundo {
  constructor() {
    this.mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: null }, t: { value: 0 }, off: { value: new T.Vector2() }, esc: { value: new T.Vector2(1, 1) }, quedas: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, lagos: { value: [0, 1, 2].map(() => new T.Vector4()) }, nevoa: { value: new T.Color() }, raio: { value: new T.Vector4() }, corRaio: { value: new T.Color() }, clar: { value: 0 }, corClar: { value: new T.Color(1, 1, 1) } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy*2.,.999,1.); }',
      fragmentShader: `uniform sampler2D map; uniform float t,clar; uniform vec2 off,esc; uniform vec4 quedas[4],lagos[3],raio; uniform vec3 nevoa,corRaio,corClar; varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float cx(vec2 u,vec4 r){vec2 a=smoothstep(r.xy,r.xy+(r.zw-r.xy)*.22,u)*(1.-smoothstep(r.zw-(r.zw-r.xy)*.22,r.zw,u));return a.x*a.y*step(.0001,r.z);}
void main(){ vec2 u=off+(v-.5)*esc; float q=0.,l=0.; for(int i=0;i<4;i++)q=max(q,cx(u,quedas[i])); for(int i=0;i<3;i++)l=max(l,cx(u,lagos[i]));
 vec2 d=u; d.x+=q*(n(vec2(u.x*90.,u.y*26.+t*5.))-.5)*.004; d.y+=q*(n(vec2(u.x*60.,u.y*18.+t*4.))-.5)*.012; d+=l*vec2(sin(u.y*190.+t*2.2+n(u*30.)*4.)*.0016,sin(u.x*70.+t*1.6)*.0009);
 d+=(vec2(n(u*3.+t*.12),n(u*3.+9.-t*.1))-.5)*.0014;
 vec3 c=texture2D(map,d).rgb; float lu=dot(c,vec3(.33)); c+=q*smoothstep(.55,.95,n(vec2(u.x*150.,u.y*11.+t*3.4)))*lu*.42; c+=l*smoothstep(.72,1.,n(vec2(u.x*70.+t*.5,u.y*210.-t*.8)))*.28*lu;
 float an=dot(u-raio.xy,vec2(cos(raio.z),sin(raio.z))); float ra=n(vec2(an*16.+t*.05,t*.12))*n(vec2(an*41.-t*.08,3.)); c+=corRaio*raio.w*smoothstep(.18,.6,ra)*smoothstep(1.1,.1,distance(u,raio.xy));
 c=mix(c,nevoa,smoothstep(.42,-.05,v.y)*.62); vec2 e=v-.5; c*=1.-dot(e,e)*.55; c=mix(c,corClar,clar); gl_FragColor=vec4(c*.95,1.); }` });
    this.no = new T.Mesh(new T.PlaneGeometry(1, 1), this.mat); this.no.frustumCulled = false; this.no.renderOrder = -100;
  }
  usa(map, f) { const u = this.mat.uniforms; u.map.value = map; const cx = (l, n) => Array.from({ length: n }, (_, i) => { const r = (l || [])[i]; return r ? new T.Vector4(r[0] / 1344, 1 - r[3] / 756, r[2] / 1344, 1 - r[1] / 756) : new T.Vector4(); }); u.quedas.value = cx(f.quedas, 4); u.lagos.value = cx(f.lagos, 3); u.nevoa.value.set(f.nevoa); const r = f.raio || [0.8, 1.1, 0.5, 0, 0xffffff]; u.raio.value.set(r[0], r[1], r[2], r[3]); u.corRaio.value.set(r[4]); this.alto = f.alto ?? 0.62; }
  passo(dt, prog, asp, sub) { const u = this.mat.uniforms; u.t.value += dt; const img = 1344 / 756; let ey = 0.86, ex = (ey * asp) / img; if (ex > 0.9) { ey *= 0.9 / ex; ex = 0.9; } u.esc.value.set(ex, ey); u.off.value.set(mix(ex / 2, 1 - ex / 2, lim(prog, 0, 1)), lim(this.alto + sub, ey / 2, 1 - ey / 2)); u.clar.value = Math.max(0, u.clar.value - dt * 2.4); }
  pisca(c, k) { this.mat.uniforms.corClar.value.set(c); this.mat.uniforms.clar.value = k; }
}
const TUFO = tela(512, 128, (c, w, h) => { c.lineCap = 'round'; for (let i = 0; i < 260; i++) { const x = (i / 260) * w, g = 26 + ((i * 37) % 61), t = (((i * 53) % 21) - 10) * 1.6, v = (i * 29) % 3; c.strokeStyle = ['#2c4a1c', '#4f7a2b', '#86a945'][v]; c.lineWidth = 3.4 - v * 0.5; c.beginPath(); c.moveTo(x, h + 4); c.quadraticCurveTo(x + t * 0.3, h - g * 0.6, x + t, h - g); c.stroke(); } });
const HERA = tela(256, 256, (c) => { for (let i = 0; i < 15; i++) { const x = 8 + i * 17.2, L = 60 + ((i * 67) % 170); c.strokeStyle = '#2d4a20'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 8, L / 2, x - 3, L); c.stroke(); for (let y = 0; y < L; y += 9) { const l = (y / 9) % 2 ? 1 : -1; c.fillStyle = ['#3c6427', '#557f33', '#789c44'][(i + y) % 3]; c.save(); c.translate(x + l * 5, y); c.rotate(l * 0.7); c.beginPath(); c.ellipse(0, 0, 7.5 - (y / L) * 3, 4, 0, 0, 7); c.fill(); c.restore(); } } });
const plano = (map, w, h, o = {}) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide, ...o }));
export class Chao {
  constructor(piso, muro) { this.piso = piso; this.muro = muro; this.no = new T.Group(); this.mover = []; }
  /** Faz a malha de um bloco: tampo pintado, frente de pedra escurecendo para baixo, lados, capim e hera. */
  bloco(w, h, cor, { capim = 1, fundo = 2.6, frente = 0.95, x = 0, nevoa = 0x101820, fino = 0, hera = 1 } = {}) {
    const P = [], U = [], C = [], I = [], base = new T.Color(cor), nv = new T.Color(nevoa), t = new T.Color(); const g = new T.Group();
    const face = (pts, uvs, tons) => { const a = P.length / 3; pts.forEach((p, i) => { P.push(...p); U.push(...uvs[i]); t.copy(base).multiplyScalar(tons[i]); if (tons[i] < 0.4) t.lerp(nv, 0.75); C.push(t.r, t.g, t.b); }); I.push(a, a + 1, a + 2, a, a + 2, a + 3); };
    const faz = (map) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P.splice(0), 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U.splice(0), 2)); q.setAttribute('color', new T.Float32BufferAttribute(C.splice(0), 3)); q.setIndex(I.splice(0)); const m = new T.Mesh(q, new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide })); g.add(m); };
    const a = -w / 2, b = w / 2, u0 = (x + a) / 5.2, u1 = (x + b) / 5.2, z0 = -fundo, z1 = frente;
    face([[a, 0, z0], [a, 0, z1], [b, 0, z1], [b, 0, z0]], [[u0, 1], [u0, 1 - (z1 - z0) / 2.6], [u1, 1 - (z1 - z0) / 2.6], [u1, 1]], [0.7, 1.12, 1.12, 0.7]); faz(this.piso);
    const n = fino ? 1 : Math.ceil(h / 1.45), dh = fino ? h : 1.45, m0 = (x + a) / 5.4, m1 = (x + b) / 5.4;
    for (let i = 0; i < n; i++) { const y0 = -i * dh, y1 = -(i + 1) * dh, k = (y) => mix(1.05, 0.12, suave(0, 5.2, -y)); face([[a, y0, z1], [a, y1, z1], [b, y1, z1], [b, y0, z1]], [[m0, 1 + i * 0], [m0, 0], [m1, 0], [m1, 1]], [k(y0), k(y1), k(y1), k(y0)]); for (const s of [a, b]) face([[s, y0, z0], [s, y1, z0], [s, y1, z1], [s, y0, z1]], [[0, 1], [0, 0], [(z1 - z0) / 5.4, 0], [(z1 - z0) / 5.4, 1]], [k(y0) * 0.5, k(y1) * 0.4, k(y1) * 0.62, k(y0) * 0.7]); } faz(this.muro);
    if (capim) { const verde = new T.Color(cor).lerp(new T.Color(0xffffff), 0.25), tf = (z, al, dy, br) => { const m = plano(TUFO.clone(), w, al, { color: verde.clone().multiplyScalar(br) }); m.material.map.wrapS = T.RepeatWrapping; m.material.map.repeat.set(w / 2.6, 1); m.material.map.offset.x = (x * 0.37) % 1; m.material.map.needsUpdate = true; m.position.set(0, al / 2 + dy, z); g.add(m); return m; }; tf(z0 + 0.1, 0.6, -0.04, 0.72).renderOrder = 1; const f = tf(z1 + 0.02, 0.42, -0.14, 1.05); f.renderOrder = 14;
      if (hera && !fino) for (let i = 0; i < w / 5; i++) { const m = plano(HERA, 1.5 + (i % 3) * 0.5, 1.5 + ((i * 7) % 4) * 0.35, { color: verde }); m.position.set(a + 0.9 + ((i * 4.7 + abs(x)) % Math.max(0.1, w - 1.8)), -m.geometry.parameters.height / 2 + 0.05, z1 + 0.03); m.renderOrder = 13; g.add(m); } }
    this.no.add(g); return g;
  }
  limpa() { this.no.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map && o.material.map.isCanvasTexture && o.material.map !== HERA) o.material.map.dispose(); o.material.dispose(); } }); this.no.clear(); }
}
export const OBJ = {"w":1400,"h":1186,"o":{"guard":[6,6,313,659],"arco":[331,6,358,404],"pedra":[701,6,186,398],"lampiao":[899,6,127,392],"cristalz":[1038,6,286,346],"altar":[6,677,342,326],"cristal":[360,677,262,316],"cristalr":[634,677,230,274],"lapide":[876,677,153,225],"lanterna":[1041,677,129,216],"arvore":[1182,677,178,208],"barris":[6,1015,257,169],"tocha":[275,1015,227,96]}};
export function objeto(map, nome, alt, cor = 0xffffff) { const [x, y, w, h] = OBJ.o[nome], m = plano(map, (alt * w) / h, alt, { color: cor }), u = m.geometry.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (x + u.getX(i) * w) / OBJ.w, 1 - (y + (1 - u.getY(i)) * h) / OBJ.h); m.geometry.translate(0, alt / 2, 0); m.renderOrder = 4; return m; }
export function agua(cor, larg) { const m = new T.Mesh(new T.PlaneGeometry(larg, 16).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, cor: { value: new T.Color(cor) } }, vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: `uniform float t; uniform vec3 cor; varying vec3 p; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 q=p.xz*vec2(.7,1.5); float a=n(q+t*.5)+n(q*2.3-t*.7)*.6; float b=smoothstep(.98,1.12,a)*.55+smoothstep(.62,.95,a)*.16; gl_FragColor=vec4(cor*(.62+a*.22)+b*vec3(.75,1.,1.),.9*smoothstep(-8.,-4.,p.z)); }` })); m.position.z = -1; m.renderOrder = 2; return m; }

/* ---------- Efeitos ---------- */
const NP = 900;
export class Efeitos {
  constructor(cena) {
    this.cena = cena; this.t = 0;
    const pool = (blend, ordem) => { const g = new T.BufferGeometry(), p = new Float32Array(NP * 3), c = new Float32Array(NP * 4), s = new Float32Array(NP); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('cor', new T.BufferAttribute(c, 4)); g.setAttribute('tam', new T.BufferAttribute(s, 1)); const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { map: { value: LUZ }, px: { value: 800 } }, vertexShader: 'attribute vec4 cor; attribute float tam; uniform float px; varying vec4 c; void main(){ c=cor; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=tam*px/-q.z; }', fragmentShader: 'uniform sampler2D map; varying vec4 c; void main(){ float a=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(c.rgb,c.a*a); }' })); m.frustumCulled = false; m.renderOrder = ordem; cena.add(m); return { p, c, s, g, m, v: Array.from({ length: NP }, () => null), i: 0 }; };
    this.luz = pool(T.AdditiveBlending, 22); this.po = pool(T.NormalBlending, 12);
    this.sp = Array.from({ length: 70 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: LUZ, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.visible = false; m.renderOrder = 21; cena.add(m); return { m, viva: 0 }; });
    this.raios = Array.from({ length: 12 }, () => { const n = 18, g = new T.BufferGeometry(), p = new Float32Array(n * 4 * 3), u = [], ix = []; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { u.push(0, 0.5, 1, 0.5); if (i < n - 1) { const a = k * n * 2 + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: LUZ, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.frustumCulled = false; m.visible = false; m.renderOrder = 23; cena.add(m); return { m, p, n, viva: 0 }; });
  }
  /** Partícula: o = { x,y,z,vx,vy,g,tam,cresce,cor,a,vida,arr } ; fumaca = usa mistura normal. */
  solta(o, fumaca) { const q = fumaca ? this.po : this.luz; const c = new T.Color(o.cor ?? 0xffffff); q.v[q.i] = { z: 0.2, vx: 0, vy: 0, g: 0, tam: 0.2, cresce: 0, a: 1, vida: 0.6, arr: 0, ...o, r: c.r, gr: c.g, b: c.b, t: 0 }; q.i = (q.i + 1) % NP; }
  estouro(x, y, n, cor, f = 5, o = {}) { for (let i = 0; i < n; i++) { const a = random() * PI * 2, v = f * (0.25 + random() * 0.85); this.solta({ x, y, vx: cos(a) * v, vy: sin(a) * v, g: 7, cor: Array.isArray(cor) ? cor[i % cor.length] : cor, tam: 0.1 + random() * 0.2, vida: 0.3 + random() * 0.45, arr: 2, ...o }); } }
  poeira(x, y, n = 5, cor = 0xcbb994, f = 1) { for (let i = 0; i < n; i++) this.solta({ x: x + (random() - 0.5) * 0.5, y: y + 0.08, vx: (random() - 0.5) * 2.4 * f, vy: random() * 0.9 * f, g: -0.4, cor, tam: 0.35 + random() * 0.4, cresce: 0.9, a: 0.36, vida: 0.4 + random() * 0.4, arr: 2 }, true); }
  /** Luz ou figura que nasce, cresce e some. */
  brilho(x, y, tam, cor, vida = 0.25, o = {}) { const s = this.sp.find((q) => q.viva <= 0) || this.sp[0]; s.viva = s.total = vida; s.o = { cresce: 1.6, z: 0.3, giro: 0, rot: 0, lx: 1, ly: 1, a: 1, map: LUZ, vx: 0, ...o }; s.tam = tam; s.m.material.map = s.o.map; s.m.material.color.set(cor); s.m.position.set(x, y, s.o.z); s.m.rotation.z = s.o.rot; s.m.visible = true; return s; }
  raio(ax, ay, bx, by, cor = 0x7fd0ff, vida = 0.2, larg = 0.2, zig = 0.35) { const r = this.raios.find((q) => q.viva <= 0) || this.raios[0]; Object.assign(r, { ax, ay, bx, by, viva: vida, total: vida, larg, zig, muda: 0 }); r.m.material.color.set(cor); r.m.visible = true; return r; }
  passo(dt, px) {
    this.t += dt;
    for (const q of [this.luz, this.po]) { q.m.material.uniforms.px.value = px; for (let i = 0; i < NP; i++) { const o = q.v[i]; if (!o) { q.c[i * 4 + 3] = 0; q.s[i] = 0; continue; } o.t += dt; if (o.t >= o.vida) { q.v[i] = null; q.s[i] = 0; continue; } const k = o.t / o.vida; o.vy -= o.g * dt; const f = Math.exp(-o.arr * dt); o.vx *= f; o.vy *= f; o.x += o.vx * dt; o.y += o.vy * dt; if (o.onda) o.x += sin(this.t * 2 + i) * o.onda * dt; q.p[i * 3] = o.x; q.p[i * 3 + 1] = o.y; q.p[i * 3 + 2] = o.z; q.c[i * 4] = o.r; q.c[i * 4 + 1] = o.gr; q.c[i * 4 + 2] = o.b; q.c[i * 4 + 3] = o.a * Math.min(1, k * 8) * (1 - k); q.s[i] = Math.max(0, o.tam + o.cresce * o.t); } for (const a of ['position', 'cor', 'tam']) q.g.attributes[a].needsUpdate = true; }
    for (const s of this.sp) if (s.viva > 0) { s.viva -= dt; const k = 1 - Math.max(0, s.viva) / s.total, o = s.o, e = s.tam * mix(1, o.cresce, 1 - (1 - k) * (1 - k)); s.m.position.x += o.vx * dt; s.m.scale.set(e * o.lx, e * o.ly, 1); s.m.rotation.z += o.giro * dt; s.m.material.opacity = o.a * (1 - k * k); if (s.viva <= 0) s.m.visible = false; }
    for (const r of this.raios) if (r.viva > 0) { r.viva -= dt; r.muda -= dt; if (r.muda <= 0) { r.muda = 0.045; const dx = r.bx - r.ax, dy = r.by - r.ay, L = hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; let d = 0; const z = []; for (let i = 0; i < r.n; i++) { d = d * 0.55 + (random() - 0.5) * r.zig * 2; z.push(d * sin((i / (r.n - 1)) * PI)); } for (let k = 0; k < 2; k++) for (let i = 0; i < r.n; i++) { const u = i / (r.n - 1), x = r.ax + dx * u + nx * z[i], y = r.ay + dy * u + ny * z[i], w = r.larg * (k ? 0.45 : 2.6), a = (k * r.n * 2 + i * 2) * 3; r.p.set([x + nx * w, y + ny * w, 0.25, x - nx * w, y - ny * w, 0.25], a); } r.m.geometry.attributes.position.needsUpdate = true; } r.m.material.opacity = Math.min(1, (r.viva / r.total) * 1.6); if (r.viva <= 0) r.m.visible = false; }
  }
  limpa() { for (const q of [this.luz, this.po]) q.v.fill(null); for (const s of [...this.sp, ...this.raios]) { s.viva = 0; s.m.visible = false; } }
}
export const ARCO = tela(256, 256, (c) => { for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(255,255,255,${0.02 + i * 0.011})`; c.lineWidth = 44 - i * 1.6; c.beginPath(); c.arc(98, 128, 92, -1.15 + i * 0.012, 1.15 - i * 0.012); c.stroke(); } });
export const ANEL = tela(256, 256, (c) => { for (let i = 0; i < 18; i++) { c.strokeStyle = `rgba(255,255,255,${0.03 + i * 0.02})`; c.lineWidth = 30 - i * 1.5; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.stroke(); } });
export const RUNAS = tela(256, 256, (c) => { c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 4; for (const r of [120, 92]) { c.beginPath(); c.arc(128, 128, r, 0, 7); c.stroke(); } c.font = '700 22px serif'; c.textAlign = 'center'; [...'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ'].forEach((l, i) => { c.save(); c.translate(128, 128); c.rotate((i / 12) * PI * 2); c.fillText(l, 0, -98); c.restore(); }); c.lineWidth = 3; for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i <= 3; i++) { const a = (i / 3) * PI * 2 + k * PI - PI / 2; c[i ? 'lineTo' : 'moveTo'](128 + cos(a) * 88, 128 + sin(a) * 88); } c.stroke(); } });
