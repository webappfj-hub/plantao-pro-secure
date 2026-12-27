import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { comDistancia, deLonge } from './malhas';
import { LEVE, T, pintar } from './tres';
import { montado, pinturaCapacete, pinturaCostas, type Postura } from './piloto';
import { criarCorrente, type Volta } from './corrente';
import { desenharCiclo, desenharLcd, LCD, type Leitura } from './lcd';
import { lataria, real } from './reais';
import type { Gesto } from './festa';

/** Motos do jogo. Frente para -z, medidas em metros; as formas vêm de `reais.ts`. */
export type ModeloMoto = 'cb650' | 'naked' | 'bros' | 'titan' | 'biz' | 'eletrica' | 'gts' | 'mtb' | 'policia';
type V3 = [number, number, number];

/** Onde o piloto encosta, onde ficam a lanterna, a placa e, nas de corrida, o mostrador (centro, inclinação e largura). */
interface Planta { postura: Postura; placa: [number, number]; lanterna: V3; giro?: [number, number]; visor?: [V3, number, number]; /** Transmissão por corrente, à esquerda nas motos e à direita na bicicleta. */ corrente?: Volta }
const PLANTAS: Record<ModeloMoto, Planta> = {
  cb650: { postura: { banco: [0, 0.82, 0.24], mao: [0.345, 1.15, -0.29], pe: [0.2, 0.37, 0.22], tronco: 0.56 }, placa: [0.72, 0.95], lanterna: [0, 0.9, 0.86], visor: [[0, 1.19, -0.4], -0.85, 0.13], corrente: { pinhao: [0.1, 0.4, 0.05], coroa: [0.748, 0.317, 0.123], x: -0.108, cor: 0xd8b04a } },
  naked: { postura: { banco: [0, 0.84, 0.2], mao: [0.385, 1.02, -0.37], pe: [0.2, 0.37, 0.24], tronco: 0.64 }, placa: [0.72, 0.96], lanterna: [0, 0.99, 0.78], visor: [[0, 1.08, -0.42], -0.85, 0.12], corrente: { pinhao: [0.1, 0.36, 0.045], coroa: [0.72, 0.325, 0.105], x: -0.05 } },
  bros: { postura: { banco: [0, 0.94, 0.24], mao: [0.35, 1.17, -0.16], pe: [0.19, 0.4, 0.14], tronco: 0.34 }, placa: [0.68, 0.98], lanterna: [0, 0.9, 1.0], visor: [[0, 1.17, -0.27], -0.8, 0.12], corrente: { pinhao: [0.12, 0.43, 0.045], coroa: [0.682, 0.349, 0.125], x: -0.052 } },
  titan: { postura: { banco: [0, 0.8, 0.24], mao: [0.35, 1.03, -0.26], pe: [0.2, 0.3, 0.08], tronco: 0.42 }, placa: [0.62, 0.95], lanterna: [0, 0.78, 0.94], visor: [[0, 1.07, -0.36], -0.8, 0.12], corrente: { pinhao: [0.12, 0.385, 0.045], coroa: [0.645, 0.308, 0.088], x: -0.056 } },
  biz: { postura: { banco: [0, 0.82, 0.26], mao: [0.29, 1.0, -0.29], pe: [0.19, 0.25, 0.02], tronco: 0.08 }, placa: [0.5, 0.9], lanterna: [0, 0.7, 0.9], visor: [[0, 1.075, -0.29], -0.7, 0.11] },
  eletrica: { postura: { banco: [0, 0.86, 0.27], mao: [0.28, 1.13, -0.33], pe: [0.13, 0.3, 0.02], tronco: 0.1 }, placa: [0.5, 0.86], lanterna: [0, 0.58, 0.82], visor: [[0, 1.215, -0.33], -0.7, 0.09] },
  gts: { postura: { banco: [0, 0.73, 0.2], mao: [0.31, 0.95, -0.29], pe: [0.13, 0.34, -0.08], tronco: 0.05 }, placa: [0.5, 0.72], lanterna: [0, 0.54, 0.68], visor: [[0, 1.0, -0.34], -0.7, 0.12] },
  mtb: { postura: { banco: [0, 0.84, 0.24], mao: [0.29, 0.945, -0.43], pe: [0.14, 0.3, 0.14], tronco: 0.42 }, placa: [0.5, 0.86], lanterna: [0, 0.72, 0.36], visor: [[0, 0.985, -0.41], -0.8, 0.07], corrente: { pinhao: [0.158, 0.303, 0.088], coroa: [0.547, 0.353, 0.04], x: 0.056, fina: true } },
  policia: { postura: { banco: [0, 0.8, 0.18], mao: [0.39, 1.15, -0.33], pe: [0.2, 0.34, 0.12], tronco: 0.14 }, placa: [0.6, 0.98], lanterna: [0, 0.74, 0.88], giro: [1.42, 0.92] },
};
/** Tubos de um guidão numa malha só. */
const juntar = (l: V3[][]) => mergeGeometries([...l.map((p) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map((v) => new T.Vector3(...v))), p.length * 6, 0.011, 8)), ...[-1, 1].flatMap((q) => [new T.CylinderGeometry(0.062, 0.062, 0.014, 22).rotateX(Math.PI / 2).translate(q * 0.38, 1.16, -0.31), new T.CylinderGeometry(0.018, 0.018, 0.12, 12).rotateZ(Math.PI / 2).translate(q * 0.35, 0.95, -0.283)])]);
export type Pintura = { tinta: number };

type Alto = { ombro: V3; mao: V3 };
/** Dedos abertos do aceno, da joia e do V, vistos de longe: nascem do punho fechado, todos na mesma malha por gesto. */
let maos: { nome: Gesto['tipo']; g: T.BufferGeometry }[] | null = null; const mLuva = new T.MeshStandardMaterial({ color: 0x16171a, roughness: 0.62 });
function maosDoGesto() {
  const dedo = (de: V3, ate: V3, r: number) => { const a = new T.Vector3(...de), b = new T.Vector3(...ate), d = b.clone().sub(a); return new T.CapsuleGeometry(r, d.length(), 3, 8).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
  maos ??= ([['aceno', [dedo([-0.036, 0.02, 0], [-0.056, 0.092, 0], 0.0105), dedo([-0.013, 0.025, 0], [-0.019, 0.115, 0], 0.0115), dedo([0.011, 0.025, 0], [0.016, 0.12, 0], 0.0118), dedo([0.034, 0.02, 0], [0.051, 0.104, 0], 0.0115), dedo([0.035, -0.02, 0], [0.09, 0.03, 0], 0.013)]],
    ['vitoria', [dedo([-0.004, 0.025, 0], [-0.03, 0.13, 0], 0.0125), dedo([0.026, 0.02, 0], [0.066, 0.12, 0], 0.0125)]],
    ['joia', [dedo([0.03, -0.018, 0], [0.058, 0.066, 0], 0.0185)]]] as [Gesto['tipo'], T.BufferGeometry[]][]).map(([nome, l]) => ({ nome, g: mergeGeometries(l) }));
  const no = new T.Group(); for (const q of maos) { const o = new T.Mesh(q.g, mLuva); o.name = q.nome; o.castShadow = true; no.add(o); } return no;
}
/** Carrega a moto e quem vai em cima. Mesmo formato dos carros, para o jogo tratar os dois igual. */
export async function carregarMoto(nome: ModeloMoto, pinturas: Pintura[], pilotos: Parameters<typeof montado>[0][], leve = false, briga = false) {
  const q = await real(nome), p = PLANTAS[nome], d = q.d;
  const malhaDe = (k: (typeof pilotos)[number]) => leve ? (LEVE ? 0.026 : k.macacao !== undefined ? 0.017 : 0.022) : LEVE ? 0.014 : 0.0095, gente = await Promise.all(pilotos.map((k) => montado(k, p.postura, malhaDe(k), briga)));
  const geo = { corpo: q.corpo.clone(), vidro: q.vidro?.clone() }, rodas = q.rodas.map((g) => g.clone()), tintas = pinturas.map((k) => lataria(q, k.tinta, 1.55)), mRoda = lataria(q, null, 1.7), mGente = pilotos.map((k) => {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: k.macacao !== undefined ? 0.46 : 0.78 }); if (k.macacao === undefined) return m;
    // Macacão: a cor chega como distância até o recorte, e a borda é traçada no pixel, reta e com filete branco.
    m.customProgramCacheKey = () => 'macacao'; m.onBeforeCompile = (s, rd) => { T.Material.prototype.onBeforeCompile.call(m, s, rd); s.uniforms.uEquipe = { value: new T.Color(k.macacao) }; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uEquipe;\nvoid main() {').replace('#include <color_fragment>', 'float bd = vColor.r * .2 - .1, af = fwidth(bd) + .0004; vec3 co = mix(vec3(.014, .015, .018), vec3(.8), smoothstep(-af, af, bd)); co = mix(co, uEquipe, smoothstep(-af, af, bd - .017)); diffuseColor.rgb = co * vColor.g;'); }; return m;
  }), mVidro = new T.MeshPhysicalMaterial({ color: 0x1a232c, roughness: 0.08, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
  // Banco da motoneta: o modelo traz banco e carenagem na mesma tinta; aqui ele ganha o couro marrom.
  if (nome === 'biz') for (const m of tintas) { const antes = m.onBeforeCompile; m.customProgramCacheKey = () => 'lataria-banco'; m.onBeforeCompile = (s, rd) => { antes.call(m, s, rd); s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vPos;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPos = position;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vPos;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\nif (vPos.z > -.02 && vPos.y > .66) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .035, .016), texture2D(roughnessMap, vRoughnessMapUv).r);'); }; }
  const mElmo = pilotos.map((k) => new T.MeshPhysicalMaterial({ map: pinturaCapacete(k), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.1 })), mCostas = pilotos.map((k) => (k.macacao !== undefined && k.numero ? new T.MeshStandardMaterial({ map: pinturaCostas(k), transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }) : null));
  const brilho = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), sombra = pintar(64, 128, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.scale(1, 2); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  // Moto oficial: faixa e nome nos baús.
  const nomeBau = (w: number, t: string, f = 58) => new T.MeshStandardMaterial({ roughness: 0.45, map: pintar(w, 128, (c) => { c.fillStyle = '#14285a'; c.fillRect(0, 0, w, 128); c.fillStyle = '#d9a72c'; c.fillRect(0, 112, w, 10); c.fillStyle = '#fff'; c.font = `850 ${f}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, 60, w - 24); }) });
  // O corpo pende para dentro da curva e se abaixa na reta; as mãos, os pés e o banco ficam no lugar.
  const chutes = pilotos.map(() => ({ value: new T.Vector4() })), gestos = pilotos.map(() => ({ value: new T.Vector3() })), pendes = pilotos.map((_, i) => { const u = { value: new T.Vector2() }; for (const m of [mGente[i], mElmo[i], mCostas[i]]) if (m) {
    const antes = m.onBeforeCompile, chave = m.customProgramCacheKey(); m.customProgramCacheKey = () => `${chave.length > 40 ? 'gente' : chave}-pende${briga && m === mGente[i] ? '-briga' : ''}`;
    m.onBeforeCompile = (s, rd) => { antes.call(m, s, rd); s.uniforms.uPende = u; s.uniforms.uPega = { value: new T.Vector4(...p.postura.mao, p.postura.banco[1]) }; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec2 uPende; uniform vec4 uPega;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat pw = smoothstep(uPega.w - .04, uPega.w + .55, transformed.y) * smoothstep(.06, .34, distance(vec3(abs(transformed.x), transformed.yz), uPega.xyz)); transformed += pw * vec3(uPende.x, -uPende.y - abs(uPende.x) * .3, -uPende.y * .5);');
      // A perna do lado `uChute.z` sobe (x) e estica (y); na visão de quem pilota (w) o pé vai mais alto e à frente, para entrar no quadro; os pontos do resto do corpo têm deslocamento zero.
      if (briga && m === mGente[i]) { s.uniforms.uChute = chutes[i]; s.uniforms.uGesto = gestos[i]; s.uniforms.uOmbro = { value: new T.Vector3(...((gente[i].userData.alto as Alto | undefined)?.ombro ?? [0.2, 1.3, 0])) }; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec4 uChute; uniform vec3 uGesto; uniform vec3 uOmbro; attribute vec3 aBraco; attribute vec3 nBraco; attribute vec3 aArma; attribute vec3 aEstica; attribute vec3 nArma; attribute vec3 nEstica;\nvoid main() {\nfloat perna = step(0., position.x * uChute.z), braco = position.x < 0. ? uGesto.x : uGesto.y;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + perna * (nArma * uChute.x + nEstica * uChute.y) + braco * nBraco);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += perna * (aArma * uChute.x + aEstica * uChute.y + uChute.w * uChute.y * smoothstep(.05, .85, length(aEstica)) * vec3(.1 * uChute.z, .34, -.6));\n{ vec3 eixo = vec3(sign(position.x) * uOmbro.x, uOmbro.yz), a0 = transformed - eixo, a1 = a0 + aBraco, am = mix(a0, a1, braco); float anda = smoothstep(.01, .06, length(aBraco)); // o braço gira no ombro, sem encolher no meio do caminho\n transformed = eixo + am * mix(1., mix(length(a0), length(a1), braco) / max(.02, length(am)), anda) + vec3(position.x < 0. ? uGesto.z * length(aBraco) * .2 : 0., 0., 0.); }'); }
    };
  } return u; });
  const placas = nome === 'policia' ? [{ g: new T.PlaneGeometry(0.4, 0.12).rotateY(-Math.PI / 2).translate(-0.472, 0.72, 0.63), m: nomeBau(430, 'SOCIOEDUCATIVO', 46) }, { g: new T.PlaneGeometry(0.4, 0.12).rotateY(Math.PI / 2).translate(0.472, 0.72, 0.63), m: nomeBau(430, 'SOCIOEDUCATIVO', 46) }, { g: new T.PlaneGeometry(0.36, 0.13).translate(0, 1.17, 1.052), m: nomeBau(360, 'AGENTE', 74) }] : [];
  // O guidão da elétrica de carga é fino demais para o modelo leve: vai desenhado aqui, com os espelhos.
  const guidao = nome === 'gts' ? juntar([[[-0.4, 0.945, -0.27], [-0.24, 0.96, -0.31], [-0.16, 0.9, -0.36], [0, 0.88, -0.38], [0.16, 0.9, -0.36], [0.24, 0.96, -0.31], [0.4, 0.945, -0.27]], [[0, 0.78, -0.42], [0, 0.88, -0.38]], ...[-1, 1].map((q): V3[] => [[q * 0.24, 0.96, -0.31], [q * 0.27, 1.05, -0.33], [q * 0.36, 1.12, -0.31]])]) : null, mGuidao = new T.MeshStandardMaterial({ color: 0x111215, roughness: 0.5, metalness: 0.3 });
  const chao = new T.MeshBasicMaterial({ map: sombra, transparent: true, depthWrite: false }), gChao = new T.PlaneGeometry(0.95, d.L * 1.1).rotateX(-Math.PI / 2);
  const h = { L: d.L, A: d.A, Lg: d.Lg, raio: d.rodas[0]?.[3] ?? 0.24, placa: p.placa, giro: p.giro ?? ([d.A, 0] as const) };
  const corpoLonge = deLonge(geo.corpo, 0.05);
  return { h, novo(i = 0) {
    const no = new T.Group(), casca = new T.Group(), sb = new T.Mesh(gChao, chao); sb.position.y = 0.02; no.add(sb, casca);
    const poe = (g: T.BufferGeometry, m: T.Material, em: T.Object3D = casca) => { const o = new T.Mesh(g, m); o.castShadow = true; o.receiveShadow = mGente.includes(m as T.MeshStandardMaterial); em.add(o); return o; };
    const lata = poe(geo.corpo, tintas[i % tintas.length]); lata.receiveShadow = true; casca.add(comDistancia(lata, corpoLonge, 28)); if (geo.vidro) poe(geo.vidro, mVidro).castShadow = false;
    if (guidao) poe(guidao, mGuidao).name = 'guidao'; for (const k of placas) poe(k.g, k.m);
    const quem = gente.length ? poe(gente[i % gente.length], mGente[i % gente.length]) : null; if (quem) { const u = quem.geometry.userData as { elmo?: T.BufferGeometry; dorsal?: T.BufferGeometry }, mc = mCostas[i % gente.length]; if (u.elmo) poe(u.elmo, mElmo[i % gente.length], quem); if (u.dorsal && mc) { const o = poe(u.dorsal, mc, quem); o.castShadow = false; o.name = 'dorsal'; } }
    /** Perna do empurrão, para um lado (-1 ou 1): `arma` levanta o joelho e `estica` empurra, os dois de 0 a 1. */
    const golpe = chutes[i % Math.max(1, chutes.length)]; const chutar = (lado: number, arma: number, estica: number) => { golpe?.value.set(arma, estica, lado, golpe.value.w); };
    /** Braços erguidos, de 0 a 1 cada um, e o balanço do aceno. */
    const u = pendes[i % Math.max(1, pendes.length)], al = quem?.geometry.userData.alto as Alto | undefined, mg = p.postura.maoE ?? p.postura.mao; let mao: T.Group | null = null, tipo: Gesto['tipo'] = 'punho', ergue = 0, lado0 = 0, escondida = false;
    // A mão do piloto é um punho fechado; nos outros gestos os dedos se abrem a partir dele.
    const dedosNoAr = () => {
      if (!al || (!mao && (tipo === 'punho' || ergue < 0.5))) return; if (!mao) { mao = maosDoGesto(); casca.add(mao); }
      const abre = T.MathUtils.smoothstep(ergue, 0.55, 0.95); mao.visible = !escondida && tipo !== 'punho' && abre > 0.02; if (!mao.visible) return; for (const o of mao.children) o.visible = o.name === tipo;
      const s = new T.Vector3(-al.ombro[0], al.ombro[1], al.ombro[2]), a = new T.Vector3(-(mg[0] - 0.055), mg[1], mg[2]).sub(s), b = new T.Vector3(-al.mao[0], al.mao[1], al.mao[2]).sub(s), raio = T.MathUtils.lerp(a.length(), b.length(), ergue), d = a.distanceTo(b), v = u?.value;
      mao.position.copy(a.lerp(b, ergue).setLength(raio).add(s)); mao.position.x += lado0 * d * 0.2 + (v?.x ?? 0); if (v) { mao.position.y += -v.y - Math.abs(v.x) * 0.3; mao.position.z -= v.y * 0.5; } mao.rotation.z = -lado0 * 0.4; mao.scale.setScalar(Math.max(0.01, abre));
    };
    const erguer = (esq: number, dir: number, balanca = 0, gesto: Gesto['tipo'] = 'punho') => { gestos[i % Math.max(1, gestos.length)]?.value.set(esq, dir, balanca); tipo = gesto; ergue = esq; lado0 = balanca; dedosNoAr(); };
    /** Na visão de quem pilota, só a perna que empurra aparece. */
    const soPerna = (v: boolean) => { if (!quem) return; escondida = v; if (v && mao) mao.visible = false; const g = quem.geometry, [e, d2] = g.userData.pernas as number[], k = golpe.value; k.w = v ? 1 : 0; if (!v) g.setDrawRange(0, Infinity); else if (k.x + k.y < 0.02) g.setDrawRange(0, 0); else if (k.z < 0) g.setDrawRange(0, e); else g.setDrawRange(e, d2); for (const o of quem.children) o.visible = !v; };
    const eixo = d.rodas.map(([x, y, z], k) => { const e = new T.Group(), w: T.Object3D = poe(rodas[k], mRoda, e); e.position.set(x, y, z); casca.add(e); return { e, w, frente: false }; });
    const l = new T.Sprite(new T.SpriteMaterial({ map: brilho, color: 0xff2a1c, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.6 })); l.position.set(p.lanterna[0], p.lanterna[1], p.lanterna[2] + 0.05); l.scale.setScalar(0.3); casca.add(l);
    const corrente = p.corrente && !leve ? criarCorrente(p.corrente) : null; if (corrente) casca.add(corrente.no);
    // Mostrador do piloto: só na moto de quem joga, redesenhado poucas vezes por segundo.
    let painel: ((k: Leitura) => void) | null = null;
    if (p.visor && !leve) {
      const [c0, rx, w] = p.visor, q = LEVE ? 0.6 : 0.85, alto = w * (LCD[1] / LCD[0]), tl = pintar(LCD[0] * q, LCD[1] * q, () => undefined), c = (tl.image as HTMLCanvasElement).getContext('2d')!; c.scale(q, q); let velha = '', pintou = 0;
      const v = new T.Group(); v.add(new T.Mesh(new T.PlaneGeometry(w, alto), new T.MeshBasicMaterial({ map: tl, toneMapped: false }))); const caixa = new T.Mesh(new T.BoxGeometry(w + 0.012, alto + 0.012, 0.016), new T.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.5 })); caixa.position.z = -0.0092; v.add(caixa); v.rotation.x = rx; v.position.set(...c0); casca.add(v);
      const cor = nome === 'gts' ? '#2fc45a' : nome === 'biz' || nome === 'eletrica' ? '#ff7a1f' : undefined;
      painel = (k) => { const chave = `${Math.round(k.vel)}|${Math.round(k.giro * 25)}|${k.marcha}|${k.aviso}|${Math.ceil(k.tanque * 7)}|${k.turbo}|${k.freio}`; const agora = performance.now(); if (chave === velha || agora - pintou < 60) return; velha = chave; pintou = agora; if (nome === 'mtb') desenharCiclo(c, k); else desenharLcd(c, k, cor); tl.needsUpdate = true; };
      painel({ vel: 0, giro: 0, marcha: 0, tanque: 1, metros: 0, aviso: '' });
    }
    return { no, casca, rodas: eixo, lanternas: [l], h, corrente, brilho, quem, painel, chutar, erguer, soPerna, postura: p.postura, pender: (lado: number, baixo: number) => { if (u) u.value.set(lado, baixo); dedosNoAr(); } };
  } };
}
