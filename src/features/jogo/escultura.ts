import { T } from '@/features/jogos/tres';

/** Corpo orgânico esculpido por volumes: cápsulas que se fundem, com cortes para olhos e boca. */
type P3 = [number, number, number];
export interface Volume { a: P3; b?: P3; r: number; r2?: number; osso: string; /** Maciez da fusão com o resto. */ k?: number; cor?: number; /** Quanto brilha em brasa, de 0 a 1. */ brasa?: number; /** Comprimento do pelo, de 0 (pele lisa) a 1. */ pelo?: number; corta?: boolean }
export interface Corpo { ossos: Record<string, { em: P3; pai?: string }>; volumes: Volume[]; min: P3; max: P3; grao: number; rugas?: number }

/** Repete no lado direito tudo que termina em E (esquerda, x negativo). */
export const espelhar = (v: Volume[]): Volume[] => v.flatMap((q) => (q.osso.endsWith('E') || q.a[0] !== 0 || (q.b && q.b[0] !== 0) ? [q, { ...q, osso: q.osso.endsWith('E') ? `${q.osso.slice(0, -1)}D` : q.osso, a: [-q.a[0], q.a[1], q.a[2]] as P3, b: q.b && ([-q.b[0], q.b[1], q.b[2]] as P3) }] : [q]));
export const espelharOssos = (o: Corpo['ossos']): Corpo['ossos'] => { const s = { ...o }; for (const [n, v] of Object.entries(o)) if (n.endsWith('E')) s[`${n.slice(0, -1)}D`] = { em: [-v.em[0], v.em[1], v.em[2]], pai: v.pai?.endsWith('E') ? `${v.pai.slice(0, -1)}D` : v.pai }; return s; };

export function esculpir(c: Corpo) {
  const nomes = Object.keys(c.ossos), vs = c.volumes.map((v) => { const b = v.b ?? v.a, d = [b[0] - v.a[0], b[1] - v.a[1], b[2] - v.a[2]]; return { ax: v.a[0], ay: v.a[1], az: v.a[2], dx: d[0], dy: d[1], dz: d[2], dd: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9, r: v.r, r2: v.r2 ?? v.r, k: v.k ?? 0.05, corta: !!v.corta, i: nomes.indexOf(v.osso), cor: new T.Color(v.cor ?? 0x4a3a36), brasa: v.brasa ?? 0, pelo: v.pelo ?? 0, preso: /queixo|presa/.test(v.osso) ? 60 : 26 }; });
  const cheios = vs.filter((v) => !v.corta), cortes = vs.filter((v) => v.corta), rugas = c.rugas ?? 0.006;
  const dist = (v: (typeof vs)[number], x: number, y: number, z: number) => { const px = x - v.ax, py = y - v.ay, pz = z - v.az, h = Math.max(0, Math.min(1, (px * v.dx + py * v.dy + pz * v.dz) / v.dd)); return Math.hypot(px - v.dx * h, py - v.dy * h, pz - v.dz * h) - v.r - (v.r2 - v.r) * h; };
  const campo = (x: number, y: number, z: number) => {
    let d = 9; for (const v of cheios) { const e = dist(v, x, y, z); if (e > d + v.k) continue; const h = Math.max(v.k - Math.abs(d - e), 0) / v.k; d = Math.min(d, e) - h * h * v.k * 0.25; }
    if (d < 0.1) { for (const v of cortes) { const e = -dist(v, x, y, z), h = Math.max(v.k - Math.abs(d - e), 0) / v.k; d = Math.max(d, e) + h * h * v.k * 0.25; } d += rugas * (Math.sin(x * 34 + y * 11) * Math.sin(y * 41 - z * 9) + 0.6 * Math.sin(z * 53 + x * 21) * Math.sin(y * 67)); }
    return d;
  };
  // Malha por redes de superfície: um vértice por célula atravessada pela pele.
  const g = c.grao, n = [0, 1, 2].map((i) => Math.ceil((c.max[i] - c.min[i]) / g) + 1), [nx, ny, nz] = n, f = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx;) { const d = campo(c.min[0] + i * g, c.min[1] + j * g, c.min[2] + k * g); f[id(i, j, k)] = d; const pula = Math.max(1, Math.min(nx - i, Math.floor((Math.abs(d) - 0.05) / g * 0.8))); for (let q = 1; q < pula; q++) f[id(i + q, j, k)] = d > 0 ? g : -g; i += pula; }
  const qual = new Int32Array(f.length).fill(-1), pos: number[] = [], ix: number[] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, m = 0; const v = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => f[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]); if (v.every((q) => q < 0) || v.every((q) => q >= 0)) continue;
    for (let a = 0; a < 8; a++) for (const e of [1, 2, 4]) { if (a & e) continue; const b = a | e; if (v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + (e === 1 ? t : 0); sy += ((a >> 1) & 1) + (e === 2 ? t : 0); sz += (a >> 2) + (e === 4 ? t : 0); m++; }
    qual[id(i, j, k)] = pos.length / 3; pos.push(c.min[0] + (i + sx / m) * g, c.min[1] + (j + sy / m) * g, c.min[2] + (k + sz / m) * g);
  }
  const face = (a: number, b: number, d: number, e: number, vira: boolean) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (vira) ix.push(a, d, b, a, e, d); else ix.push(a, b, d, a, d, e); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = f[id(i, j, k)] < 0;
    if (o !== f[id(i + 1, j, k)] < 0) face(qual[id(i, j - 1, k - 1)], qual[id(i, j, k - 1)], qual[id(i, j, k)], qual[id(i, j - 1, k)], !o);
    if (o !== f[id(i, j + 1, k)] < 0) face(qual[id(i - 1, j, k - 1)], qual[id(i - 1, j, k)], qual[id(i, j, k)], qual[id(i, j, k - 1)], !o);
    if (o !== f[id(i, j, k + 1)] < 0) face(qual[id(i - 1, j - 1, k)], qual[id(i, j - 1, k)], qual[id(i, j, k)], qual[id(i - 1, j, k)], !o);
  }
  const t = pos.length / 3, nor = new Float32Array(t * 3), cor = new Float32Array(t * 3), br = new Float32Array(t), pl = new Float32Array(t), si = new Uint16Array(t * 4), sw = new Float32Array(t * 4), e = 0.006, peso = new Float32Array(nomes.length);
  for (let v = 0; v < t; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; let a = campo(x + e, y, z) - campo(x - e, y, z), b = campo(x, y + e, z) - campo(x, y - e, z), d = campo(x, y, z + e) - campo(x, y, z - e); const l = Math.hypot(a, b, d) || 1; a /= l; b /= l; d /= l; nor.set([a, b, d], v * 3);
    peso.fill(0); let cr = 0, cg = 0, cb = 0, cw = 0, bz = 0, pz = 0; for (const q of cheios) { const s = Math.max(0, dist(q, x, y, z)), p = Math.exp(-s * q.preso), pc = Math.exp(-s * 95); peso[q.i] = Math.max(peso[q.i], p); cr += q.cor.r * pc; cg += q.cor.g * pc; cb += q.cor.b * pc; bz += q.brasa * pc; pz += q.pelo * pc; cw += pc; }
    // Dobras mais escuras: a pele ganha profundidade sem textura.
    const ao = Math.max(0.12, Math.min(1, campo(x + a * 0.07, y + b * 0.07, z + d * 0.07) / 0.07)) * 0.8 + 0.2; cor.set([(cr / cw) * ao, (cg / cw) * ao, (cb / cw) * ao], v * 3); pl[v] = pz / cw; br[v] = bz / cw + Math.max(0, 0.42 - ao) * 0.5;
    const o = Array.from(peso.keys()).sort((p, q) => peso[q] - peso[p]).slice(0, 4), soma = o.reduce((p, q) => p + peso[q] ** 2, 0) || 1; o.forEach((q, i) => { si[v * 4 + i] = q; sw[v * 4 + i] = peso[q] ** 2 / soma; });
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('color', new T.BufferAttribute(cor, 3)); geo.setAttribute('brasa', new T.BufferAttribute(br, 1)); geo.setAttribute('pelo', new T.BufferAttribute(pl, 1)); geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); geo.setIndex(ix);
  return { geo, novo(mat: T.Material) {
    const ossos: Record<string, T.Bone> = {}, lista = nomes.map((nome) => { const b = new T.Bone(); b.name = nome; ossos[nome] = b; return b; }), raiz = lista[0];
    nomes.forEach((nome) => { const o = c.ossos[nome], p = o.pai ? c.ossos[o.pai].em : [0, 0, 0]; ossos[nome].position.set(o.em[0] - p[0], o.em[1] - p[1], o.em[2] - p[2]); if (o.pai) ossos[o.pai].add(ossos[nome]); });
    const m = new T.SkinnedMesh(geo, mat); m.add(raiz); m.updateMatrixWorld(true); m.bind(new T.Skeleton(lista)); m.castShadow = true; m.frustumCulled = false; return { m, ossos };
  } };
}

/** Pele úmida com poros, veios em brasa e desmanche em cinza. */
export function pele(rugoso = 0.5) {
  const un = { uBrasa: { value: 0.5 }, uSome: { value: 0 }, uFlash: { value: 0 }, uCor: { value: new T.Color(1, 0.24, 0.05) } }, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: rugoso, metalness: 0.05 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, un, { uCurva: { value: new T.Vector2() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float brasa; varying float vBrasa; varying vec3 vLugar;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBrasa = brasa; vLugar = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uBrasa; uniform float uSome; uniform float uFlash; uniform vec3 uCor; varying float vBrasa; varying vec3 vLugar;
float hq(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float rq(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hq(i), hq(i + vec3(1,0,0)), f.x), mix(hq(i + vec3(0,1,0)), hq(i + vec3(1,1,0)), f.x), f.y), mix(mix(hq(i + vec3(0,0,1)), hq(i + vec3(1,0,1)), f.x), mix(hq(i + vec3(0,1,1)), hq(i + vec3(1,1,1)), f.x), f.y), f.z); }
float poro(vec3 p){ return rq(p * 38.) * .6 + rq(p * 95.) * .4; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat some = rq(vLugar * 11.) * .7 + rq(vLugar * 30.) * .3; if (some < uSome * 1.05) discard; float grao = poro(vLugar); diffuseColor.rgb *= .55 + grao * .9;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 gq = vec3(poro(vLugar + vec3(.004,0,0)), poro(vLugar + vec3(0,.004,0)), poro(vLugar + vec3(0,0,.004))) - grao; normal = normalize(normal - (viewMatrix * vec4(gq, 0.)).xyz * 1.5);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat veia = smoothstep(.12, 0., abs(rq(vLugar * 9.) - .5)) * .35; totalEmissiveRadiance += uCor * (vBrasa * (1.4 + veia * 3.) * uBrasa + veia * uBrasa * .12 + uFlash * 1.3 + smoothstep(.12, 0., some - uSome * 1.05) * step(.01, uSome) * 5.);');
  };
  return { m, un };
}

/** Pelagem: cascas da mesma malha, cada uma um pouco mais afastada, furadas até sobrarem só os fios. */
export function pelagem(un: ReturnType<typeof pele>['un'], camadas = 6, comprimento = 0.055) {
  return Array.from({ length: camadas }, (_, i) => {
    const k = (i + 1) / camadas, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
    m.customProgramCacheKey = () => 'pelagem';
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, un, { uCurva: { value: new T.Vector2() }, uFio: { value: k }, uLongo: { value: comprimento } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pelo; uniform float uFio; uniform float uLongo; varying float vPelo; varying vec3 vLugar;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPelo = pelo; vLugar = position; float tufo = .7 + .3 * sin(position.x * 31. + position.y * 17.) * sin(position.z * 27. - position.y * 23.); transformed += (objectNormal + vec3(0., -.75 * uFio, .3 * uFio)) * uLongo * uFio * pelo * tufo;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uFio; uniform float uSome; uniform float uFlash; uniform vec3 uCor; varying float vPelo; varying vec3 vLugar;
float hq(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 cq = vLugar * vec3(150., 105., 150.); float fio = hq(floor(cq)); if (vPelo < .08 || fio < uFio * .92 + .06 || uSome > .02 && hq(floor(vLugar * 22.)) < uSome * 1.1) discard; diffuseColor.rgb *= (.4 + 1.15 * uFio) * (.7 + .6 * hq(floor(cq) + 7.));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uCor * uFlash * .9;');
    };
    return m;
  });
}
