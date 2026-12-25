import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import url from '@/assets/jogos3d/bracos.glb?url';
import { T } from './tres';

/**
 * Braços de quem dirige, vistos de dentro: manga e luva de verdade, com ossos em todos os dedos.
 * A mão fecha em torno de uma barra e o ombro, o cotovelo e o pulso se ajeitam sozinhos a cada quadro.
 */
export interface Pega {
  /** Centro da barra dentro da mão. */ em: T.Vector3;
  /** Para onde aponta o lado do polegar, ao longo da barra. */ polegar: T.Vector3;
  /** Do pulso para os nós dos dedos. */ frente: T.Vector3;
  ombro: T.Vector3; cotovelo: T.Vector3;
  /** Quanto cada dedo fecha, do indicador ao mínimo, de 0 a 1. */ dedos?: [number, number, number, number];
}
const ESCALA = 0.0084, Y = new T.Vector3(0, -1, 0), Z = new T.Vector3(0, 0, 1);
/** Junta de cada lado do modelo: ombro, cotovelo, pulso, palma, polegar e os dedos do indicador ao mínimo. */
const LADOS = [{ m: 1, braco: ['joint_00', 'joint2_01', 'joint3_03', 'joint4_02'], polegar: ['joint21_020', 'joint22_021', 'joint23_022'], dedos: [['joint5_05', 'joint18_04', 'joint19_07', 'joint20_06'], ['joint6_08', 'joint7_09', 'joint8_010', 'joint9_011'], ['joint10_012', 'joint11_013', 'joint12_014', 'joint13_015'], ['joint14_016', 'joint15_017', 'joint16_018', 'joint17_019']] },
  { m: -1, braco: ['joint24_023', 'joint25_025', 'joint26_024', 'joint27_026'], polegar: ['joint44_043', 'joint45_044', 'joint46_045'], dedos: [['joint28_027', 'joint29_028', 'joint30_029', 'joint31_030'], ['joint32_031', 'joint33_032', 'joint34_033', 'joint35_034'], ['joint36_035', 'joint37_036', 'joint38_037', 'joint39_038'], ['joint40_039', 'joint41_040', 'joint42_041', 'joint43_042']] }];
/** Giro que leva o par (direção, referência) do repouso ao par pedido. */
const giro = (d0: T.Vector3, r0: T.Vector3, d1: T.Vector3, r1: T.Vector3) => { const b = (d: T.Vector3, r: T.Vector3) => { const x = d.clone().normalize(), y = r.clone().addScaledVector(x, -r.dot(x)).normalize(); return new T.Matrix4().makeBasis(x, y, new T.Vector3().crossVectors(x, y)); }; return new T.Quaternion().setFromRotationMatrix(b(d1, r1).multiply(b(d0, r0).transpose())); };

export async function carregarBracos(manga: number) {
  const s = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).scene, no = new T.Group(), tinta = { value: new T.Color(manga) }; no.add(s); s.updateMatrixWorld(true);
  let mat: T.MeshStandardMaterial | null = null; const malhas: T.SkinnedMesh[] = [];
  s.traverse((o) => { const q = o as T.SkinnedMesh; if (!q.isSkinnedMesh) return; q.frustumCulled = false; malhas.push(q); mat = q.material as T.MeshStandardMaterial; });
  const m = mat!; m.map!.anisotropy = 4; m.envMapIntensity = 0.8; m.roughness = 1; m.metalness = 0; m.customProgramCacheKey = () => 'bracos';
  m.onBeforeCompile = (q, r) => { T.Material.prototype.onBeforeCompile.call(m, q, r); q.uniforms.uTinta = tinta; q.fragmentShader = q.fragmentShader.replace('void main() {', 'uniform vec3 uTinta;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(1.), uTinta, texture2D(roughnessMap, vRoughnessMapUv).r);'); };
  const osso = (n: string) => { const o = s.getObjectByName(n)!; return { o, q: o.getWorldQuaternion(new T.Quaternion()), p: o.getWorldPosition(new T.Vector3()) }; };
  const lados = LADOS.map((l) => ({ m: l.m, b: l.braco.map(osso), pol: l.polegar.map(osso), ded: l.dedos.map((d) => d.map(osso)) }));
  const raiz = lados[0].b[0].o.parent!, qRaiz = raiz.getWorldQuaternion(new T.Quaternion()), inv = raiz.matrixWorld.clone().invert(); no.scale.setScalar(ESCALA);
  type Osso = ReturnType<typeof osso>; const poe = (j: Osso, pai: T.Quaternion, w: T.Quaternion) => { j.o.quaternion.copy(pai).invert().multiply(w); return w; };
  const v = () => new T.Vector3();
  return { no, material: m, tinta,
    /** `lado` 0 é a mão esquerda, 1 a direita. Tudo no espaço de quem recebeu `no`, em metros. */
    pegar(lado: 0 | 1, k: Pega) {
      const L = lados[lado], [U, F, H, P] = L.b, t = k.polegar.clone().normalize(), f = k.frente.clone().addScaledVector(t, -k.frente.dot(t)).normalize();
      const qh = giro(Y, Z, f, t), punho = v().set(-2.7 * L.m, -12.6, 0.4).applyQuaternion(qh).negate().add(k.em.clone().divideScalar(ESCALA)), om = k.ombro.clone().divideScalar(ESCALA);
      const l1 = U.p.distanceTo(F.p), l2 = F.p.distanceTo(H.p), dir = punho.clone().sub(om); let d = dir.length(); dir.normalize(); const max = (l1 + l2) * 0.985; if (d > max) { om.addScaledVector(dir, d - max); d = max; }
      const c = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), polo = k.cotovelo.clone().addScaledVector(dir, -k.cotovelo.dot(dir)).normalize(), cot = om.clone().addScaledVector(dir, l1 * c).addScaledVector(polo, l1 * Math.sqrt(1 - c * c));
      U.o.position.copy(om).applyMatrix4(inv); const atras = Z.clone().negate(), du = cot.clone().sub(om), df = punho.clone().sub(cot);
      const qu = giro(F.p.clone().sub(U.p), atras, du, polo), livre = giro(H.p.clone().sub(F.p), atras, df, polo), mao = giro(H.p.clone().sub(F.p), Z, df, t);
      const a = poe(U, qRaiz, qu.multiply(U.q)), b = poe(F, a, livre.slerp(mao, 0.6).multiply(F.q)), h = poe(H, b, qh.clone().multiply(H.q)), p = poe(P, h, qh.clone().multiply(P.q));
      const e = new T.Quaternion(), eixo = v();
      L.ded.forEach((dd, i) => { const q = k.dedos?.[i] ?? 1; let soma = 0, pai = p; dd.forEach((j, n) => { soma += [0.62, 1.0, 0.95, 0.42][n] * q; e.setFromAxisAngle(eixo.set(0, 0, 1), -L.m * soma); pai = poe(j, pai, qh.clone().multiply(e).multiply(j.q)); }); });
      let pai = p; L.pol.forEach((j, n) => { e.setFromEuler(new T.Euler([-0.1, -0.05, 0][n], L.m * [-0.35, -0.55, -0.75][n], L.m * [0.1, -0.1, -0.35][n])); pai = poe(j, pai, qh.clone().multiply(e).multiply(j.q)); });
    },
    sombra(on: boolean) { for (const q of malhas) q.castShadow = on; },
    fechar() { for (const q of malhas) q.geometry.dispose(); m.map?.dispose(); m.normalMap?.dispose(); m.roughnessMap?.dispose(); m.dispose(); },
  };
}
export type Bracos = Awaited<ReturnType<typeof carregarBracos>>;

/** Mãos no guidão: a direita abre e fecha o acelerador, o indicador e o médio buscam o freio, e o corpo pende na curva. */
export function guiar(b: Bracos, po: { mao: [number, number, number]; maoE?: [number, number, number] }, k: { gas: number; freio: number; troca: number; pende: number; salto: number }) {
  for (const lado of [0, 1] as const) {
    const q = lado ? 1 : -1, m = (!lado && po.maoE) || po.mao, solta = lado ? k.freio : k.troca, om = new T.Vector3(q * (m[0] - 0.02) - k.pende * 0.1, m[1] + 0.07 + k.salto + q * k.pende * 0.05, m[2] + 0.49 - k.gas * 0.02);
    b.pegar(lado, { em: new T.Vector3(q * (m[0] - 0.05), m[1], m[2]), polegar: new T.Vector3(-q, 0, lado || !po.maoE ? -0.06 : 0), frente: new T.Vector3(0, -0.28 + (lado ? k.gas * 0.34 - 0.12 : 0), -1), ombro: om, cotovelo: new T.Vector3(q * (0.75 + q * k.pende * 0.5), -0.8, 0.1), dedos: [1 - solta * 0.62, 1 - solta * 0.5, 1, 1] });
  }
}
