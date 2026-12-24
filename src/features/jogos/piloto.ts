import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import agenteUrl from '@/assets/jogos3d/agente.glb?url';
import fugaUrl from '@/assets/jogos3d/fuga.glb?url';
import fuga2Url from '@/assets/jogos3d/fuga2.glb?url';
import { T, molde, type Pessoa } from './tres';

/** Onde o corpo encosta na moto, do lado direito: banco, punho e pedal. `tronco` é a inclinação para a frente. */
export interface Postura { banco: [number, number, number]; mao: [number, number, number]; pe: [number, number, number]; tronco: number }
export interface Quem { corpo: 'agente' | 'moletom' | 'camisa'; cores?: Record<string, number>; capacete?: number; /** Altura em relação ao adulto. */ altura?: number }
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
/** Capacete fechado: casco liso, queixeira para a frente e viseira escura recortada no próprio casco. */
function capacete(hex: number) {
  const g = new T.SphereGeometry(1, 34, 28).toNonIndexed(), p = g.attributes.position, dir: T.Vector3[] = [];
  for (let i = 0; i < p.count; i++) { const v = new T.Vector3().fromBufferAttribute(p, i), f = Math.max(0, -v.z), queixo = f * Math.max(0, 1 - Math.abs(v.y + 0.62) / 0.5); dir.push(v); p.setXYZ(i, v.x * (0.13 - f * 0.01), v.y * (v.y < 0 ? 0.168 : 0.135), v.z * (v.z > 0 ? 0.146 : 0.15) - queixo * 0.034); }
  const liso = new T.SphereGeometry(1, 34, 28).toNonIndexed().attributes.normal; g.setAttribute('normal', liso); pinta(g, hex); const c = g.attributes.color, n = new T.Color(0x07090d), q = new T.Color(0x17181a);
  // A viseira é pintada por gomo inteiro da esfera, para a borda sair reta.
  const da = (Math.PI * 2) / 34, dt = Math.PI / 28;
  for (let i = 0; i < p.count; i += 3) { const m = dir[i].clone().add(dir[i + 1]).add(dir[i + 2]).normalize(), a = Math.round(Math.atan2(m.x, -m.z) / da) * da, alto = Math.PI / 2 - (Math.floor(Math.acos(m.y) / dt) + 0.5) * dt, vis = Math.abs(a) < 1.12 && alto > -0.22 && alto < 0.38, borda = alto < -1.2; if (vis || borda) for (let k = 0; k < 3; k++) c.setXYZ(i + k, ...((vis ? n : q).toArray() as [number, number, number])); }
  return [g];
}
/** Malha mais leve para quem aparece longe ou em grupo: junta os vértices de cada cubinho de `cel` metros. */
export function aliviar(g: T.BufferGeometry, cel: number) {
  const p = g.attributes.position, no = g.attributes.normal, c = g.attributes.color, n = g.index ? g.index.count : p.count, casa = new Map<string, number>(), P: number[] = [], N: number[] = [], C: number[] = [], q: number[] = [], ix: number[] = [], t = [0, 0, 0];
  for (let k = 0; k < n; k += 3) {
    for (let j = 0; j < 3; j++) {
      const i = g.index ? g.index.getX(k + j) : k + j, nx = no.getX(i), ny = no.getY(i), nz = no.getZ(i), eixo = Math.abs(nx) > Math.abs(ny) && Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 0 : 1) : Math.abs(ny) > Math.abs(nz) ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5;
      const chave = `${Math.round(p.getX(i) / cel)},${Math.round(p.getY(i) / cel)},${Math.round(p.getZ(i) / cel)},${eixo},${Math.round(c.getX(i) * 5)}${Math.round(c.getY(i) * 5)}${Math.round(c.getZ(i) * 5)}`;
      let v = casa.get(chave); if (v === undefined) { v = q.length; casa.set(chave, v); q.push(0); P.push(0, 0, 0); N.push(0, 0, 0); C.push(0, 0, 0); }
      q[v]++; P[v * 3] += p.getX(i); P[v * 3 + 1] += p.getY(i); P[v * 3 + 2] += p.getZ(i); N[v * 3] += nx; N[v * 3 + 1] += ny; N[v * 3 + 2] += nz; C[v * 3] += c.getX(i); C[v * 3 + 1] += c.getY(i); C[v * 3 + 2] += c.getZ(i); t[j] = v;
    }
    if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) ix.push(...t);
  }
  for (let v = 0; v < q.length; v++) { const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { P[v * 3 + k] /= q[v]; C[v * 3 + k] /= q[v]; N[v * 3 + k] /= l; } }
  const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(P, 3)); s.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); s.setAttribute('color', new T.Float32BufferAttribute(C, 3)); s.setIndex(ix); return s;
}
/** Funde a pessoa, na pose em que está, numa malha só: uma chamada de desenho em vez de oito. */
function fundir(p: Pessoa, k: Quem, giraCapacete = 0) {
  const e = k.altura ?? 1;
  p.no.updateMatrixWorld(true); const l: T.BufferGeometry[] = [], v = new T.Vector3(), w = new T.Vector3(), c = new T.Color(), cv = new T.Color();
  p.no.traverse((o) => {
    const m = o as T.SkinnedMesh; if (!m.isSkinnedMesh) return; const mt = m.material as T.MeshStandardMaterial; if (/dizeres/.test(mt.name) || (k.capacete !== undefined && /cabelo|bone/.test(mt.name))) return;
    m.skeleton.update(); const po2 = m.geometry.attributes.position, no2 = m.geometry.attributes.normal, vc = m.geometry.attributes.color, n = po2.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); c.set(k.cores?.[mt.name] ?? mt.color);
    const luva = /pele/.test(mt.name) && k.capacete !== undefined, maos = ['LeftHand', 'RightHand'].map((q2) => p.osso(q2)!.getWorldPosition(new T.Vector3()));
    for (let i = 0; i < n; i++) {
      m.applyBoneTransform(i, v.fromBufferAttribute(po2, i)); m.applyBoneTransform(i, w.fromBufferAttribute(po2, i).addScaledVector(cv2.fromBufferAttribute(no2, i), 0.004)); v.applyMatrix4(m.matrixWorld); w.applyMatrix4(m.matrixWorld).sub(v).normalize();
      P.set([v.x, v.y, v.z], i * 3); N.set([w.x, w.y, w.z], i * 3); if (vc) cv.fromBufferAttribute(vc as T.BufferAttribute, i); else cv.setRGB(1, 1, 1); if (luva && maos.some((q2) => q2.distanceTo(v) < 0.2 * e)) C.set([0.02, 0.021, 0.024], i * 3); else C.set([c.r * cv.r, c.g * cv.g, c.b * cv.b], i * 3);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(m.geometry.index!.clone()); l.push(g);
  });
  const cabeca = p.osso('Head')!.getWorldPosition(new T.Vector3());
  if (k.capacete !== undefined) for (const g of capacete(k.capacete)) { g.scale(e, e, e).rotateX(giraCapacete).translate(cabeca.x, cabeca.y + 0.062 * e, cabeca.z - 0.014); g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); l.push(g); }
  return mergeGeometries(l);
}
/** Pessoa já sentada na moto. `cel` maior que zero usa a malha leve. */
export async function montado(k: Quem, po: Postura, cel = 0) {
  const p = (await base(CORPOS[k.corpo])).novo(), e = k.altura ?? 1; p.no.scale.setScalar(e); p.pose(0, 0, 1, 0); p.no.updateMatrixWorld(true);
  const q = p.osso('Hips')!.getWorldPosition(new T.Vector3()); p.no.position.set(po.banco[0] - q.x, po.banco[1] + 0.085 * e - q.y, po.banco[2] - q.z);
  p.girar('Hips', -po.tronco * 0.4); p.girar('Spine', -po.tronco * 0.45); p.girar('Spine1', -po.tronco * 0.45); p.girar('Neck', po.tronco * 0.7); p.girar('Head', po.tronco * 0.45); p.no.updateMatrixWorld(true);
  for (const [s, n] of [[-1, 'Left'], [1, 'Right']] as const) {
    dobrar(p, `${n}UpLeg`, `${n}Leg`, `${n}Foot`, new T.Vector3(s * (po.pe[0] + 0.02), po.pe[1] + 0.1, po.pe[2] + 0.07), new T.Vector3(s * 0.32, 0.25, -1));
    p.mirar(`${n}Foot`, `${n}ToeBase`, new T.Vector3(s * (po.pe[0] + 0.03), po.pe[1] + 0.02, po.pe[2] - 0.09));
    dobrar(p, `${n}Arm`, `${n}ForeArm`, `${n}Hand`, new T.Vector3(s * (po.mao[0] - 0.035), po.mao[1] + 0.045, po.mao[2] + 0.085), new T.Vector3(s * 0.8, -0.65, 0.35));
  }
  const todo = fundir(p, k, -po.tronco * 0.12), olhos = p.osso('Head')!.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.075, -0.05)), g = cel ? aliviar(todo, cel) : todo; g.userData.olhos = olhos;
  // Índices que servem à visão de quem pilota vêm primeiro: braços e mãos à frente do rosto.
  const pos = g.attributes.position, ix = Array.from(g.index!.array), frente: number[] = [], resto: number[] = []; for (let i = 0; i < ix.length; i += 3) { const t = ix.slice(i, i + 3); (t.every((q) => pos.getZ(q) < olhos.z + 0.1 && pos.getY(q) < olhos.y - 0.2 && pos.getY(q) > po.mao[1] - 0.16) ? frente : resto).push(...t); }
  g.setIndex([...frente, ...resto]); g.userData.frente = frente.length; return g;
}
/** Gente parada na beira, olhando a pista. */
export async function emPe(k: Quem, cel = 0.026) {
  const p = (await base(CORPOS[k.corpo])).novo(); p.no.scale.setScalar(k.altura ?? 1); p.pose(0.4, 0, 1, 0); p.no.updateMatrixWorld(true); return aliviar(fundir(p, k), cel);
}
const cv2 = new T.Vector3();
