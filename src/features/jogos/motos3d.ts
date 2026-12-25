import { LEVE, T, pintar } from './tres';
import { montado, pinturaCapacete, pinturaCostas, type Postura } from './piloto';
import { lataria, real } from './reais';

/** Motos do jogo. Frente para -z, medidas em metros; as formas vêm de `reais.ts`. */
export type ModeloMoto = 'esporte' | 'naked' | 'cross' | 'trail' | 'classica' | 'rua' | 'policia' | 'scooter';
type V3 = [number, number, number];

/** Onde o piloto encosta, onde ficam a lanterna, a placa e, nas de corrida, o mostrador (centro, inclinação e largura). */
interface Planta { postura: Postura; placa: [number, number]; lanterna: V3; giro?: [number, number]; visor?: [V3, number, number] }
const PLANTAS: Record<ModeloMoto, Planta> = {
  esporte: { postura: { banco: [0, 0.79, 0.24], mao: [0.34, 0.93, -0.35], pe: [0.19, 0.39, 0.33], tronco: 0.68 }, placa: [0.7, 0.98], lanterna: [0, 0.96, 0.84], visor: [[0, 1.0, -0.5], -0.95, 0.13] },
  naked: { postura: { banco: [0, 0.84, 0.2], mao: [0.385, 1.02, -0.37], pe: [0.2, 0.37, 0.24], tronco: 0.38 }, placa: [0.72, 0.96], lanterna: [0, 0.99, 0.78], visor: [[0, 1.08, -0.42], -0.85, 0.12] },
  cross: { postura: { banco: [0, 0.81, 0.24], mao: [0.315, 1.13, -0.28], pe: [0.19, 0.36, 0.2], tronco: 0.22 }, placa: [0.65, 1.02], lanterna: [0, 0.83, 1.0], visor: [[0, 1.14, -0.41], -0.8, 0.12] },
  trail: { postura: { banco: [0, 0.84, 0.2], mao: [0.36, 1.16, -0.29], pe: [0.2, 0.32, 0.08], tronco: 0.16 }, placa: [0.62, 1.0], lanterna: [0, 0.83, 1.02] },
  classica: { postura: { banco: [0, 0.89, 0.24], mao: [0.39, 1.15, -0.47], maoE: [0.42, 1.16, -0.15], pe: [0.23, 0.33, 0.12], tronco: 0.32 }, placa: [0.66, 1.0], lanterna: [0, 0.8, 1.05] },
  rua: { postura: { banco: [0, 0.73, 0.26], mao: [0.33, 1.05, -0.29], pe: [0.19, 0.3, 0.1], tronco: 0.14 }, placa: [0.62, 0.88], lanterna: [0, 0.74, 0.86] },
  policia: { postura: { banco: [0, 0.8, 0.18], mao: [0.39, 1.15, -0.33], pe: [0.2, 0.34, 0.12], tronco: 0.14 }, placa: [0.6, 0.98], lanterna: [0, 0.74, 0.88], giro: [1.42, 0.92] },
  scooter: { postura: { banco: [0, 0.82, 0.18], mao: [0.22, 0.93, -0.15], pe: [0.13, 0.33, -0.12], tronco: 0.06 }, placa: [0.5, 0.86], lanterna: [0, 0.6, 0.84] },
};
export type Pintura = { tinta: number };

/** Carrega a moto e quem vai em cima. Mesmo formato dos carros, para o jogo tratar os dois igual. */
export async function carregarMoto(nome: ModeloMoto, pinturas: Pintura[], pilotos: Parameters<typeof montado>[0][], leve = false, briga = false) {
  const q = await real(nome), p = PLANTAS[nome], d = q.d;
  const malhaDe = (k: (typeof pilotos)[number]) => leve ? (LEVE ? 0.026 : k.macacao !== undefined ? 0.017 : 0.022) : LEVE ? 0.014 : 0.0095, gente = await Promise.all(pilotos.map((k) => montado(k, p.postura, malhaDe(k)))), chutes = briga ? await Promise.all(pilotos.map((k) => montado(k, p.postura, malhaDe(k), true))) : [];
  const geo = { corpo: q.corpo.clone(), vidro: q.vidro?.clone() }, rodas = q.rodas.map((g) => g.clone()), tintas = pinturas.map((k) => lataria(q, k.tinta)), mRoda = lataria(q, null, 1), mGente = pilotos.map((k) => {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: k.macacao !== undefined ? 0.46 : 0.78 }); if (k.macacao === undefined) return m;
    // Macacão: a cor chega como distância até o recorte, e a borda é traçada no pixel, reta e com filete branco.
    m.customProgramCacheKey = () => 'macacao'; m.onBeforeCompile = (s, rd) => { T.Material.prototype.onBeforeCompile.call(m, s, rd); s.uniforms.uEquipe = { value: new T.Color(k.macacao) }; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uEquipe;\nvoid main() {').replace('#include <color_fragment>', 'float bd = vColor.r * .2 - .1, af = fwidth(bd) + .0004; vec3 co = mix(vec3(.014, .015, .018), vec3(.8), smoothstep(-af, af, bd)); co = mix(co, uEquipe, smoothstep(-af, af, bd - .017)); diffuseColor.rgb = co * vColor.g;'); }; return m;
  }), mVidro = new T.MeshPhysicalMaterial({ color: 0x1a232c, roughness: 0.08, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
  const mElmo = pilotos.map((k) => new T.MeshPhysicalMaterial({ map: pinturaCapacete(k), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.1 })), mCostas = pilotos.map((k) => (k.macacao !== undefined && k.numero ? new T.MeshStandardMaterial({ map: pinturaCostas(k), transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }) : null));
  const brilho = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), sombra = pintar(64, 128, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.scale(1, 2); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  // Moto oficial: faixa e nome nos baús.
  const nomeBau = (w: number, t: string, f = 58) => new T.MeshStandardMaterial({ roughness: 0.45, map: pintar(w, 128, (c) => { c.fillStyle = '#14285a'; c.fillRect(0, 0, w, 128); c.fillStyle = '#d9a72c'; c.fillRect(0, 112, w, 10); c.fillStyle = '#fff'; c.font = `850 ${f}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, 60, w - 24); }) });
  // O corpo pende para dentro da curva e se abaixa na reta; as mãos, os pés e o banco ficam no lugar.
  const pendes = pilotos.map((_, i) => { const u = { value: new T.Vector2() }; for (const m of [mGente[i], mElmo[i], mCostas[i]]) if (m) {
    const antes = m.onBeforeCompile, chave = m.customProgramCacheKey(); m.customProgramCacheKey = () => `${chave.length > 40 ? 'gente' : chave}-pende`;
    m.onBeforeCompile = (s, rd) => { antes.call(m, s, rd); s.uniforms.uPende = u; s.uniforms.uPega = { value: new T.Vector4(...p.postura.mao, p.postura.banco[1]) }; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec2 uPende; uniform vec4 uPega;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat pw = smoothstep(uPega.w - .04, uPega.w + .55, transformed.y) * smoothstep(.06, .34, distance(vec3(abs(transformed.x), transformed.yz), uPega.xyz)); transformed += pw * vec3(uPende.x, -uPende.y - abs(uPende.x) * .3, -uPende.y * .5);'); };
  } return u; });
  const placas = nome === 'policia' ? [{ g: new T.PlaneGeometry(0.4, 0.12).rotateY(-Math.PI / 2).translate(-0.472, 0.72, 0.63), m: nomeBau(430, 'SOCIOEDUCATIVO', 46) }, { g: new T.PlaneGeometry(0.4, 0.12).rotateY(Math.PI / 2).translate(0.472, 0.72, 0.63), m: nomeBau(430, 'SOCIOEDUCATIVO', 46) }, { g: new T.PlaneGeometry(0.36, 0.13).translate(0, 1.17, 1.052), m: nomeBau(360, 'AGENTE', 74) }] : [];
  const chao = new T.MeshBasicMaterial({ map: sombra, transparent: true, depthWrite: false }), gChao = new T.PlaneGeometry(0.95, d.L * 1.1).rotateX(-Math.PI / 2);
  const h = { L: d.L, A: d.A, Lg: d.Lg, raio: d.rodas[0]?.[3] ?? 0.24, placa: p.placa, giro: p.giro ?? ([d.A, 0] as const) };
  return { h, novo(i = 0) {
    const no = new T.Group(), casca = new T.Group(), sb = new T.Mesh(gChao, chao); sb.position.y = 0.02; no.add(sb, casca);
    const poe = (g: T.BufferGeometry, m: T.Material, em: T.Object3D = casca) => { const o = new T.Mesh(g, m); o.castShadow = true; o.receiveShadow = mGente.includes(m as T.MeshStandardMaterial); em.add(o); return o; };
    poe(geo.corpo, tintas[i % tintas.length]).receiveShadow = true; if (geo.vidro) poe(geo.vidro, mVidro).castShadow = false;
    for (const k of placas) poe(k.g, k.m);
    const chute = chutes[i % Math.max(1, chutes.length)], quem = gente.length ? poe(gente[i % gente.length], mGente[i % gente.length]) : null; if (quem) { const u = quem.geometry.userData as { elmo?: T.BufferGeometry; dorsal?: T.BufferGeometry }, mc = mCostas[i % gente.length]; if (u.elmo) poe(u.elmo, mElmo[i % gente.length], quem); if (u.dorsal && mc) { const o = poe(u.dorsal, mc, quem); o.castShadow = false; o.name = 'dorsal'; } }
    /** Estica a perna para um lado (-1 ou 1); 0 volta à pose de pilotar. */
    let pose = 0; const chutar = (lado: number) => { if (!quem || !chute || lado === pose) return; pose = lado; quem.geometry = lado ? chute : gente[i % gente.length]; quem.scale.x = lado < 0 ? -1 : 1; for (const o of quem.children) if (o.name === 'dorsal') o.visible = !lado; };
    const eixo = d.rodas.map(([x, y, z], k) => { const e = new T.Group(), w: T.Object3D = poe(rodas[k], mRoda, e); e.position.set(x, y, z); casca.add(e); return { e, w, frente: false }; });
    const l = new T.Sprite(new T.SpriteMaterial({ map: brilho, color: 0xff2a1c, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.6 })); l.position.set(p.lanterna[0], p.lanterna[1], p.lanterna[2] + 0.05); l.scale.setScalar(0.3); casca.add(l);
    // Mostrador do piloto: só na moto de quem joga, redesenhado poucas vezes por segundo.
    let painel: ((vel: number, giro: number, marcha: number, pos: string) => void) | null = null;
    if (p.visor && !leve) {
      const [c0, rx, w] = p.visor, tl = pintar(384, 176, () => undefined), c = (tl.image as HTMLCanvasElement).getContext('2d')!, v = new T.Mesh(new T.PlaneGeometry(w, w * 0.458).rotateX(rx).translate(...c0), new T.MeshBasicMaterial({ map: tl, toneMapped: false })); let velha = ''; casca.add(v);
      painel = (vel, giro, marcha, pos) => {
        const n = Math.round(Math.max(0, Math.min(1, giro)) * 22), chave = `${Math.round(vel)}|${n}|${marcha}|${pos}`; if (chave === velha) return; velha = chave;
        c.fillStyle = '#070a0e'; c.fillRect(0, 0, 384, 176); for (let i = 0; i < 22; i++) { c.fillStyle = i < n ? (i > 18 ? '#ff4a3a' : i > 14 ? '#ffc93c' : '#e9eef4') : '#1c242e'; c.fillRect(14 + i * 16.3, 34 - i * 0.9, 12, 20 + i * 0.9); }
        c.textBaseline = 'alphabetic'; c.textAlign = 'right'; c.fillStyle = '#fff'; c.font = '850 84px Archivo, Arial, sans-serif'; c.fillText(String(Math.round(vel)), 252, 144); c.textAlign = 'left'; c.fillStyle = '#93a1b1'; c.font = '700 22px Archivo, Arial, sans-serif'; c.fillText('km/h', 262, 144); c.fillText(pos, 262, 96); c.fillStyle = '#ffc93c'; c.font = '900 70px Archivo, Arial, sans-serif'; c.fillText(marcha ? String(marcha) : 'N', 22, 140); tl.needsUpdate = true;
      };
      painel(0, 0, 0, '');
    }
    return { no, casca, rodas: eixo, lanternas: [l], h, brilho, quem, painel, chutar, postura: p.postura, pender: (lado: number, baixo: number) => { const u = pendes[i % Math.max(1, pendes.length)]; if (u) u.value.set(lado, baixo); } };
  } };
}
