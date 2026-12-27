import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import agenteUrl from '@/assets/jogos3d/agente.glb?url';
import fugaUrl from '@/assets/jogos3d/fuga.glb?url';
import fuga2Url from '@/assets/jogos3d/fuga2.glb?url';
import { maoFechada } from './luva';
import { T, molde, pintar, type Pessoa } from './tres';

/** Onde o corpo encosta na moto, do lado direito: banco, punho e pedal. `tronco` é a inclinação para a frente. */
export interface Postura { banco: [number, number, number]; mao: [number, number, number]; pe: [number, number, number]; tronco: number; /** Punho esquerdo, quando o guidão do modelo está virado (x positivo). */ maoE?: [number, number, number] }
export interface Quem { corpo: 'agente' | 'moletom' | 'camisa'; cores?: Record<string, number>; capacete?: number; /** Cor do desenho do capacete. */ risco?: number; /** Altura em relação ao adulto. */ altura?: number; /** Macacão de couro de corrida, na cor da equipe, com nome e número nas costas. */ macacao?: number; nome?: string; numero?: string }
const CORPOS = { agente: agenteUrl, moletom: fugaUrl, camisa: fuga2Url };
const moldes = new Map<string, ReturnType<typeof molde>>();
const base = (u: string) => { let m = moldes.get(u); if (!m) { m = molde(u); moldes.set(u, m); m.catch(() => moldes.delete(u)); } return m; };

/** Dobra um braço ou uma perna até a ponta chegar no alvo; `polo` diz para onde o cotovelo ou o joelho aponta. */
export function dobrar(p: Pessoa, a: string, b: string, c: string, alvo: T.Vector3, polo: T.Vector3) {
  const em = (n: string) => p.osso(n)!.getWorldPosition(new T.Vector3()), A = em(a), B = em(b), C = em(c), l1 = A.distanceTo(B), l2 = B.distanceTo(C), dir = alvo.clone().sub(A), d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.004, dir.length())); dir.normalize();
  const k = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), lado = polo.clone().addScaledVector(dir, -polo.dot(dir)).normalize();
  p.mirar(a, b, A.clone().addScaledVector(dir, l1 * k).addScaledVector(lado, l1 * Math.sqrt(1 - k * k))); p.mirar(b, c, A.clone().addScaledVector(dir, d));
}
const pinta = (g: T.BufferGeometry, hex: number) => { const c = new T.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
/** Capacete fechado: queixeira, viseira saltada e aerofólio atrás. A pintura vem de `pinturaCapacete`. */
function capacete() {
  const g = new T.SphereGeometry(1, 40, 30), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = Math.max(0, -z), a = Math.atan2(x, -z), alto = Math.asin(Math.max(-1, Math.min(1, y))), queixo = f ** 1.6 * Math.exp(-(((y + 0.62) / 0.3) ** 2)), vis = T.MathUtils.smoothstep(1.2 - Math.abs(a), 0, 0.12) * T.MathUtils.smoothstep(0.27 - Math.abs(alto - 0.07), 0, 0.06), asa = Math.max(0, z) ** 3 * Math.exp(-(((y - 0.18) / 0.2) ** 2)), nuca = Math.max(0, z) * Math.max(0, -y - 0.45);
    p.setXYZ(i, x * (0.121 + vis * 0.004 - Math.max(0, -y - 0.5) * 0.028), y * (y < 0 ? 0.152 : 0.132) + asa * 0.012, z * (z > 0 ? 0.146 : 0.142) - queixo * 0.036 - vis * 0.004 + asa * 0.032 - nuca * 0.05);
  }
  g.computeVertexNormals(); // a emenda da textura fica do lado, onde a normal precisa ser igual dos dois lados
  const n = g.attributes.normal; for (let j = 0; j <= 30; j++) { const a = j * 41, b = a + 40, v = new T.Vector3().fromBufferAttribute(n, a).add(new T.Vector3().fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return g;
}
const css = (h: number) => `#${h.toString(16).padStart(6, '0')}`;
/** Desenho do capacete aberto em mapa: a frente fica em 3/4 da largura e a nuca em 1/4. */
export function pinturaCapacete(k: Quem) {
  const base = css(k.capacete ?? 0xf1f0ec), claro = new T.Color(base).getHSL({ h: 0, s: 0, l: 0 }).l > 0.62, risco = css(k.risco ?? (claro ? 0x15171b : 0xf1f0ec));
  return pintar(1024, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 1024, 512); const espelha = (f: () => void, eixo: number) => { f(); c.save(); c.translate(eixo * 2, 0); c.scale(-1, 1); f(); c.restore(); };
    // Lança que nasce na viseira e afina na nuca, com filete paralelo
    for (const eixo of [768, 256]) espelha(() => { c.fillStyle = risco; c.beginPath(); if (eixo === 768) { c.moveTo(940, 150); c.lineTo(1024, 190); c.lineTo(1024, 290); c.lineTo(930, 330); } else { c.moveTo(512, 190); c.bezierCurveTo(420, 200, 360, 170, 290, 110); c.bezierCurveTo(350, 230, 420, 270, 512, 290); } c.fill(); c.strokeStyle = '#0c0e11'; c.lineWidth = 7; c.beginPath(); if (eixo === 256) { c.moveTo(512, 318); c.bezierCurveTo(420, 300, 340, 250, 284, 170); } else { c.moveTo(1024, 318); c.lineTo(940, 352); } c.stroke(); }, eixo);
    c.fillStyle = '#0c0e11'; c.beginPath(); c.moveTo(150, 400); c.quadraticCurveTo(256, 340, 362, 400); c.lineTo(362, 512); c.lineTo(150, 512); c.fill(); c.fillRect(0, 440, 1024, 72);
    // Entradas e saídas de ar
    c.fillStyle = '#0c0e11'; for (const x of [224, 288]) { c.beginPath(); c.roundRect(x - 20, 168, 40, 13, 6); c.fill(); } for (const x of [724, 812]) { c.beginPath(); c.roundRect(x - 18, 118, 36, 11, 5); c.fill(); } c.beginPath(); c.roundRect(728, 356, 80, 20, 9); c.fill();
    if (k.numero) { c.fillStyle = claro ? '#0c0e11' : '#fff'; c.font = '900 74px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(256, 268); c.scale(0.9, 1); c.fillText(k.numero, 0, 0); c.restore(); }
    // Viseira fumê com borda de borracha e reflexo do céu
    c.fillStyle = '#08090b'; c.beginPath(); c.roundRect(570, 186, 396, 116, 44); c.fill(); const g = c.createLinearGradient(0, 196, 0, 292); g.addColorStop(0, '#5d7084'); g.addColorStop(0.3, '#27313c'); g.addColorStop(1, '#0b0f14'); c.fillStyle = g; c.beginPath(); c.roundRect(582, 196, 372, 94, 36); c.fill(); for (const x of [574, 962]) { c.fillStyle = '#8d949d'; c.beginPath(); c.arc(x, 244, 13, 0, 7); c.fill(); }
  });
}
/** Nome e número da equipe, para as costas do macacão. */
export const pinturaCostas = (k: Quem) => pintar(384, 288, (c) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(8,10,14,.85)'; c.lineJoin = 'round'; c.font = '850 58px Archivo, Arial, sans-serif'; c.lineWidth = 10; const n = (k.nome ?? '').toUpperCase(); c.strokeText(n, 192, 46, 360); c.fillText(n, 192, 46, 360); c.font = '900 170px Archivo, Arial, sans-serif'; c.lineWidth = 16; c.strokeText(k.numero ?? '', 192, 176); c.fillText(k.numero ?? '', 192, 176); });
/** Recortes do couro: cada ponto sabe em que parte do corpo está e a que altura dela. */
function couro(p: Pessoa) {
  const em = (n: string) => p.osso(n)!.getWorldPosition(new T.Vector3()), H = em('Hips'), N = em('Neck'), eixo = N.clone().sub(H).normalize(), costas = new T.Vector3(0, -eixo.z, eixo.y);
  const partes: { q: 'tronco' | 'braco' | 'antebraco' | 'coxa' | 'canela' | 'mao'; a: T.Vector3; b: T.Vector3; s: number }[] = [{ q: 'tronco', a: H, b: N, s: 0 }];
  for (const [s, l] of [[-1, 'Left'], [1, 'Right']] as const) { const pe = em(`${l}Foot`), mao = em(`${l}Hand`), cot = em(`${l}ForeArm`); partes.push({ q: 'braco', a: em(`${l}Arm`), b: cot, s }, { q: 'antebraco', a: cot, b: mao, s }, { q: 'mao', a: mao, b: mao.clone().add(mao.clone().sub(cot).setLength(0.12)), s }, { q: 'coxa', a: em(`${l}UpLeg`), b: em(`${l}Leg`), s }, { q: 'canela', a: em(`${l}Leg`), b: pe, s }); }
  const d = new T.Vector3(), r = new T.Vector3();
  /** Distância, em metros, até a borda do recorte: negativo é couro preto, positivo é a cor da equipe. */
  const borda = (v: T.Vector3) => {
    let m = 9, k = partes[0], t = 0; for (const o of partes) { d.copy(o.b).sub(o.a); const u = Math.max(0, Math.min(1, r.copy(v).sub(o.a).dot(d) / d.lengthSq())), q = r.copy(o.a).addScaledVector(d, u).distanceTo(v) - (o.q === 'tronco' ? 0.09 : 0); if (q < m) { m = q; k = o; t = u; } }
    const lado = Math.abs(v.x - H.x), fora = (v.x - (k.a.x + (k.b.x - k.a.x) * t)) * k.s;
    return Math.max(-0.1, Math.min(0.1, k.q === 'tronco' ? Math.min((t - 0.24) * 0.5 - lado * 0.6, (0.97 - t) * 0.5) : k.q === 'braco' ? (0.72 - t) * 0.28 : k.q === 'antebraco' ? (0.09 - Math.abs(t - 0.45)) * 0.25 : k.q === 'coxa' ? Math.min(fora, (0.76 - t) * 0.42) : k.q === 'canela' ? (0.16 - Math.abs(t - 0.5)) * 0.42 : -0.1));
  };
  return { borda, H, N, eixo, costas };
}
/** Quanto cada ponto anda da pose de pilotar até a perna armada e até a perna esticada, com o giro da normal. */
const DESLOCA = ['aArma', 'aEstica', 'nArma', 'nEstica', 'aBraco', 'nBraco'];
/** Malha mais leve para quem aparece longe ou em grupo: junta os vértices de cada cubinho de `cel` metros. */
export function aliviar(g: T.BufferGeometry, cel: number, cores = true, juntos: Float32Array[] = []) {
  const p = g.attributes.position, no = g.attributes.normal, c = g.attributes.color, n = g.index ? g.index.count : p.count, casa = new Map<string, number>(), P: number[] = [], N: number[] = [], C: number[] = [], q: number[] = [], ix: number[] = [], t = [0, 0, 0], J = juntos.map(() => [] as number[]);
  for (let k = 0; k < n; k += 3) {
    for (let j = 0; j < 3; j++) {
      const i = g.index ? g.index.getX(k + j) : k + j, nx = no.getX(i), ny = no.getY(i), nz = no.getZ(i), eixo = Math.abs(nx) > Math.abs(ny) && Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 0 : 1) : Math.abs(ny) > Math.abs(nz) ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5;
      const chave = `${Math.round(p.getX(i) / cel)},${Math.round(p.getY(i) / cel)},${Math.round(p.getZ(i) / cel)},${eixo}${juntos[4] && Math.hypot(juntos[4][i * 3], juntos[4][i * 3 + 1], juntos[4][i * 3 + 2]) > 0.06 ? 'b' : ''}${cores ? `,${Math.round(c.getX(i) * 5)}${Math.round(c.getY(i) * 5)}${Math.round(c.getZ(i) * 5)}` : ''}`;
      let v = casa.get(chave); if (v === undefined) { v = q.length; casa.set(chave, v); q.push(0); P.push(0, 0, 0); N.push(0, 0, 0); C.push(0, 0, 0); for (const j2 of J) j2.push(0, 0, 0); }
      juntos.forEach((a, m) => { for (let e = 0; e < 3; e++) J[m][v! * 3 + e] += a[i * 3 + e]; });
      q[v]++; P[v * 3] += p.getX(i); P[v * 3 + 1] += p.getY(i); P[v * 3 + 2] += p.getZ(i); N[v * 3] += nx; N[v * 3 + 1] += ny; N[v * 3 + 2] += nz; C[v * 3] += c.getX(i); C[v * 3 + 1] += c.getY(i); C[v * 3 + 2] += c.getZ(i); t[j] = v;
    }
    if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) ix.push(...t);
  }
  for (let v = 0; v < q.length; v++) { const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { P[v * 3 + k] /= q[v]; C[v * 3 + k] /= q[v]; N[v * 3 + k] /= l; for (const j of J) j[v * 3 + k] /= q[v]; } }
  const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(P, 3)); s.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); s.setAttribute('color', new T.Float32BufferAttribute(C, 3)); s.setIndex(ix); J.forEach((j, m) => s.setAttribute(DESLOCA[m], new T.Float32BufferAttribute(j, 3))); return s;
}
/** Funde a pessoa, na pose em que está, numa malha só: uma chamada de desenho em vez de oito. */
function fundir(p: Pessoa, k: Quem, guidao?: V3, esquerda = guidao) {
  const e = k.altura ?? 1;
  p.no.updateMatrixWorld(true); const roupa = k.macacao !== undefined ? couro(p) : null, l: T.BufferGeometry[] = [], v = new T.Vector3(), w = new T.Vector3(), c = new T.Color(), cv = new T.Color();
  p.no.traverse((o) => {
    const m = o as T.SkinnedMesh; if (!m.isSkinnedMesh) return; const mt = m.material as T.MeshStandardMaterial; if (/dizeres/.test(mt.name) || (k.capacete !== undefined && /cabelo|bone/.test(mt.name))) return;
    m.skeleton.update(); const po2 = m.geometry.attributes.position, no2 = m.geometry.attributes.normal, vc = m.geometry.attributes.color, n = po2.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); c.set(k.cores?.[mt.name] ?? mt.color);
    const luva = /pele/.test(mt.name) && k.capacete !== undefined, maos = ['LeftHand', 'RightHand'].map((q2) => p.osso(q2)!.getWorldPosition(new T.Vector3())), r3 = new T.Vector3(), punhos = ['Left', 'Right'].map((q2, j) => ({ n: `${q2}Hand`, m: maos[j], d: maos[j].clone().sub(p.osso(`${q2}ForeArm`)!.getWorldPosition(new T.Vector3())).normalize() }));
    // Só a mão se recolhe para dentro do punho: um ponto do peito perto dela fica onde está.
    const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, daMao = (i: number, nome: string) => [0, 1, 2, 3].some((c2) => sw.getComponent(i, c2) > 0.05 && m.skeleton.bones[si.getComponent(i, c2)].name.includes(nome));
    for (let i = 0; i < n; i++) {
      m.applyBoneTransform(i, v.fromBufferAttribute(po2, i)); m.applyBoneTransform(i, w.fromBufferAttribute(po2, i).addScaledVector(cv2.fromBufferAttribute(no2, i), 0.004)); v.applyMatrix4(m.matrixWorld); w.applyMatrix4(m.matrixWorld).sub(v).normalize();
      if (guidao) for (const q2 of punhos) { if (!daMao(i, q2.n)) continue; const u = r3.copy(v).sub(q2.m).dot(q2.d); if (u > 0.012 && r3.length() < 0.26 * e) v.copy(q2.m).addScaledVector(q2.d, 0.012); }
      P.set([v.x, v.y, v.z], i * 3); N.set([w.x, w.y, w.z], i * 3); if (vc) cv.fromBufferAttribute(vc as T.BufferAttribute, i); else cv.setRGB(1, 1, 1); if (roupa) { C.set([roupa.borda(v) * 5 + 0.5, 0.55 + 0.45 * Math.min(1, (cv.r + cv.g + cv.b) / 3), 0], i * 3); } else if (luva && maos.some((q2) => q2.distanceTo(v) < 0.2 * e)) C.set([0.02, 0.021, 0.024], i * 3); else C.set([c.r * cv.r, c.g * cv.g, c.b * cv.b], i * 3);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(m.geometry.index!.clone()); l.push(g);
  });
  if (roupa) { // Corcova do macacão, que emenda no capacete
    const g = new T.SphereGeometry(1, 18, 14), m = new T.Matrix4().makeBasis(new T.Vector3(1, 0, 0), roupa.eixo, roupa.costas), c2 = roupa.H.clone().lerp(roupa.N, 0.9).addScaledVector(roupa.costas, 0.07); g.scale(0.06, 0.1, 0.04).applyMatrix4(m).translate(c2.x, c2.y, c2.z); g.deleteAttribute('uv'); const n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([1, 1, 0], i * 3); g.setAttribute('color', new T.BufferAttribute(C, 3)); l.push(g);
  }
  if (guidao) for (const s of [-1, 1]) { // Punho fechado no guidão, com o pulso virado para o antebraço
    const g = maoFechada(), q = g.attributes.position, n = q.count, C = g.attributes.color, m = p.osso(s < 0 ? 'LeftHand' : 'RightHand')!.getWorldPosition(new T.Vector3()), ld = s < 0 ? esquerda! : guidao, alvo = new T.Vector3(s * (ld[0] - 0.055), ld[1], ld[2] + 0.012), d = m.sub(alvo), giro = Math.atan2(-d.y, d.z) - 0.64, abre = Math.atan2(d.x, Math.max(0.05, d.z)) * 0.6;
    g.scale(s * 0.92 * e, 0.92 * e, 0.92 * e); if (s < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } const no = g.attributes.normal; for (let i = 0; i < n; i++) no.setX(i, -no.getX(i)); }
    g.rotateX(giro).rotateY(abre).translate(alvo.x, alvo.y, alvo.z); for (let i = 0; i < n; i++) if (roupa) C.setXYZ(i, 0, Math.min(1, C.getX(i) * 26), 0); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(a)) g.deleteAttribute(a); l.push(g);
  }
  return mergeGeometries(l);
}
/** Pessoa já sentada na moto. `cel` maior que zero usa a malha leve; `chute` grava também as poses das duas pernas no empurrão. */
export async function montado(k: Quem, po: Postura, cel = 0, chute = false) {
  const p = (await base(CORPOS[k.corpo])).novo(), e = k.altura ?? 1; p.no.scale.setScalar(e); p.pose(0, 0, 1, 0); p.no.updateMatrixWorld(true);
  const q = p.osso('Hips')!.getWorldPosition(new T.Vector3()); p.no.position.set(po.banco[0] - q.x, po.banco[1] + 0.085 * e - q.y, po.banco[2] - q.z);
  p.girar('Hips', -po.tronco * 0.4); p.girar('Spine', -po.tronco * 0.45); p.girar('Spine1', -po.tronco * 0.45); p.girar('Neck', po.tronco * 0.7); p.girar('Head', po.tronco * 0.45); p.no.updateMatrixWorld(true);
  // A pose de descanso é meio torcida: alinha quadril, ombros e cabeça com a moto, cada um no mundo.
  const reto = (osso: string, a: string, b: string) => { const o = p.osso(osso)!, l = p.osso(b)!.getWorldPosition(new T.Vector3()).sub(p.osso(a)!.getWorldPosition(new T.Vector3())).normalize(), pai = o.parent!.getWorldQuaternion(new T.Quaternion()), w = new T.Quaternion().setFromUnitVectors(l, new T.Vector3(Math.sign(l.x), 0, 0)); o.quaternion.premultiply(pai.clone().invert().multiply(w).multiply(pai)); p.no.updateMatrixWorld(true); };
  const prumo = (osso: string, a: string, b: string) => { const o = p.osso(osso)!, l = p.osso(b)!.getWorldPosition(new T.Vector3()).sub(p.osso(a)!.getWorldPosition(new T.Vector3())), pai = o.parent!.getWorldQuaternion(new T.Quaternion()), w = new T.Quaternion().setFromUnitVectors(l.clone().normalize(), new T.Vector3(0, l.y, l.z).normalize()); o.quaternion.premultiply(pai.clone().invert().multiply(w).multiply(pai)); p.no.updateMatrixWorld(true); };
  reto('Hips', 'LeftUpLeg', 'RightUpLeg'); prumo('Spine', 'Hips', 'Neck'); reto('Spine1', 'LeftArm', 'RightArm'); prumo('Neck', 'Neck', 'Head'); { const c = p.osso('Hips')!.getWorldPosition(new T.Vector3()); p.no.position.x += po.banco[0] - c.x; p.no.updateMatrixWorld(true); }
  for (const [s, n] of [[-1, 'Left'], [1, 'Right']] as const) {
    dobrar(p, `${n}UpLeg`, `${n}Leg`, `${n}Foot`, new T.Vector3(s * (po.pe[0] + 0.02), po.pe[1] + 0.1, po.pe[2] + 0.07), new T.Vector3(s * 0.32, 0.25, -1));
    p.mirar(`${n}Foot`, `${n}ToeBase`, new T.Vector3(s * (po.pe[0] + 0.03), po.pe[1] + 0.02, po.pe[2] - 0.09));
  }
  const noGuidao = () => { for (const [s, n] of [[-1, 'Left'], [1, 'Right']] as const) { const mao = (s < 0 && po.maoE) || po.mao; dobrar(p, `${n}Arm`, `${n}ForeArm`, `${n}Hand`, new T.Vector3(s * (mao[0] - 0.035), mao[1] + 0.045, mao[2] + 0.085), new T.Vector3(s * 0.62, -0.85, 0.3)); } p.no.updateMatrixWorld(true); }; noGuidao();
  const todo = fundir(p, k, po.mao, po.maoE); let juntos: Float32Array[] = [], alto: { ombro: V3; mao: V3 } | null = null;
  const cab = p.osso('Head')!.getWorldPosition(new T.Vector3()), olhos = p.osso('Head')!.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.075, -0.05)), costas = k.macacao !== undefined && k.numero ? couro(p) : null;
  if (chute) {
    // Os dois braços erguidos, com o punho fechado: cada lado sobe sozinho, para acenar ou comemorar.
    const om = p.osso('RightArm')!.getWorldPosition(new T.Vector3()), pu: V3 = [Math.abs(om.x) + 0.2 * e, om.y + 0.47 * e, om.z - 0.09 * e]; alto = { ombro: [Math.abs(om.x), om.y, om.z], mao: pu };
    for (const [s, n] of [[-1, 'Left'], [1, 'Right']] as const) dobrar(p, `${n}Arm`, `${n}ForeArm`, `${n}Hand`, new T.Vector3(s * pu[0], pu[1] - 0.09 * e, pu[2] + 0.02), new T.Vector3(s, -0.2, -0.25));
    p.no.updateMatrixWorld(true); const erguida = fundir(p, k, [pu[0] + 0.055, pu[1], pu[2] - 0.012]); noGuidao();
    // Primeiro o joelho sobe e recolhe o pé; depois a perna estica de lado, com a sola na frente. A malha é a mesma, só os pontos andam.
    const pose = (pe: V3, polo: V3, bico: V3) => { for (const [s, n] of [[-1, 'Left'], [1, 'Right']] as const) { dobrar(p, `${n}UpLeg`, `${n}Leg`, `${n}Foot`, new T.Vector3(s * pe[0], po.banco[1] + pe[1], po.banco[2] + pe[2]), new T.Vector3(s * polo[0], polo[1], polo[2])); p.mirar(`${n}Foot`, `${n}ToeBase`, new T.Vector3(s * bico[0], po.banco[1] + bico[1], po.banco[2] + bico[2])); } return fundir(p, k, po.mao, po.maoE); };
    const poses = [pose([0.4, -0.16, -0.2], [0.55, 0.75, -1], [0.47, -0.07, -0.33]), pose([0.8, -0.2, -0.4], [0.3, 0.7, -1], [0.86, -0.06, -0.52])];
    juntos = ['position', 'normal'].flatMap((a) => poses.map((q2) => { const de = todo.attributes[a].array, ate = q2.attributes[a].array; return Float32Array.from(ate, (v, i) => v - de[i]); }));
    juntos.push(...['position', 'normal'].map((a) => Float32Array.from(erguida.attributes[a].array, (v, i) => v - todo.attributes[a].array[i])));
  }
  const g = cel ? aliviar(todo, cel, k.macacao === undefined, juntos) : todo; if (!cel) juntos.forEach((a, m) => g.setAttribute(DESLOCA[m], new T.BufferAttribute(a, 3))); g.userData.olhos = olhos; if (alto) g.userData.alto = alto;
  // Na visão de quem pilota os braços são outros (veja `bracos.ts`); daqui só aparece a perna que empurra.
  const pos = g.attributes.position, anda = g.attributes.aEstica, ix = Array.from(g.index!.array), pernas: number[][] = [[], []], resto: number[] = []; for (let i = 0; i < ix.length; i += 3) { const t = ix.slice(i, i + 3), perna = !!anda && t.every((q) => Math.hypot(anda.getX(q), anda.getY(q), anda.getZ(q)) > 0.12); (perna ? pernas[pos.getX(t[0]) > 0 ? 1 : 0] : resto).push(...t); }
  g.setIndex([...pernas[0], ...pernas[1], ...resto]); g.userData.pernas = pernas.map((l) => l.length);
  if (k.capacete !== undefined) g.userData.elmo = capacete().rotateX(-po.tronco * 0.16).scale(e, e, e).translate(cab.x, cab.y + 0.07 * e, cab.z - 0.014);
  if (k.macacao !== undefined && k.numero) { // As costas são medidas na malha, para o número assentar sem flutuar
    const r = costas!, v = new T.Vector3(), q = new T.PlaneGeometry(0.25, 0.188, 8, 6), pl = q.attributes.position, P: [number, number, number][] = []; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).sub(r.H); if (Math.abs(v.x) < 0.17 && v.dot(r.costas) > 0) P.push([v.x, v.dot(r.eixo), v.dot(r.costas)]); }
    const meio = r.N.distanceTo(r.H) * 0.57; for (let i = 0; i < pl.count; i++) { const x = pl.getX(i), y = pl.getY(i) + meio; let d = 0; for (const o of P) if (Math.abs(o[0] - x) < 0.028 && Math.abs(o[1] - y) < 0.028 && o[2] > d) d = o[2]; v.copy(r.H).addScaledVector(r.eixo, y).addScaledVector(r.costas, d + 0.007); pl.setXYZ(i, r.H.x + x, v.y, v.z); } q.computeVertexNormals(); g.userData.dorsal = q;
  }
  return g;
}
/** Gente parada na beira, olhando a pista. */
export async function emPe(k: Quem, cel = 0.026) {
  const p = (await base(CORPOS[k.corpo])).novo(); p.no.scale.setScalar(k.altura ?? 1); p.pose(0.4, 0, 1, 0); p.no.updateMatrixWorld(true); return aliviar(fundir(p, k), cel);
}
const cv2 = new T.Vector3();
type V3 = [number, number, number];
