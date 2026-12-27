import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import url from '@/assets/jogos3d/bracos.glb?url';
import type { Gesto } from './festa';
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
  /** Mão fora da barra: quanto os dedos se afastam entre si e o giro de cada junta do polegar. */ solta?: { leque: [number, number, number, number]; polegar: [number, number, number][]; quanto: number };
}
const ESCALA = 0.0084, Y = new T.Vector3(0, -1, 0), Z = new T.Vector3(0, 0, 1);
/** Junta de cada lado do modelo: ombro, cotovelo, pulso, palma, polegar e os dedos do indicador ao mínimo. */
const LADOS = [{ m: 1, braco: ['joint_00', 'joint2_01', 'joint3_03', 'joint4_02'], polegar: ['joint21_020', 'joint22_021', 'joint23_022'], dedos: [['joint5_05', 'joint18_04', 'joint19_07', 'joint20_06'], ['joint6_08', 'joint7_09', 'joint8_010', 'joint9_011'], ['joint10_012', 'joint11_013', 'joint12_014', 'joint13_015'], ['joint14_016', 'joint15_017', 'joint16_018', 'joint17_019']] },
  { m: -1, braco: ['joint24_023', 'joint25_025', 'joint26_024', 'joint27_026'], polegar: ['joint44_043', 'joint45_044', 'joint46_045'], dedos: [['joint28_027', 'joint29_028', 'joint30_029', 'joint31_030'], ['joint32_031', 'joint33_032', 'joint34_033', 'joint35_034'], ['joint36_035', 'joint37_036', 'joint38_037', 'joint39_038'], ['joint40_039', 'joint41_040', 'joint42_041', 'joint43_042']] }];
/** Polegar em volta da barra, junta por junta. */
const BARRA = [[-0.1, -0.35, 0.1], [-0.05, -0.55, -0.1], [0, -0.75, -0.35]];
/** Giro que leva o par (direção, referência) do repouso ao par pedido. */
const giro = (d0: T.Vector3, r0: T.Vector3, d1: T.Vector3, r1: T.Vector3) => { const b = (d: T.Vector3, r: T.Vector3) => { const x = d.clone().normalize(), y = r.clone().addScaledVector(x, -r.dot(x)).normalize(); return new T.Matrix4().makeBasis(x, y, new T.Vector3().crossVectors(x, y)); }; return new T.Quaternion().setFromRotationMatrix(b(d1, r1).multiply(b(d0, r0).transpose())); };

/**
 * Macacão de piloto: afina a manga folgada do modelo em volta do osso e grava, em cada ponto,
 * a distância até o pulso e o lado do braço, para o punho da luva e a faixa saírem no lugar certo.
 */
function ajustarManga(q: T.SkinnedMesh, lados: { ombro: T.Vector3; cotovelo: T.Vector3; punho: T.Vector3 }[]) {
  const g = q.geometry, n = g.attributes.position.count, pos = new Float32Array(n * 3), dado = new Float32Array(n * 3), w = new T.Vector3(), p = new T.Vector3(), a = new T.Vector3(), ab = new T.Vector3(), novo = new T.Vector3(), d = new T.Vector3();
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(g.attributes.position as T.BufferAttribute, i); w.copy(p); q.applyBoneTransform(i, w); w.applyMatrix4(q.matrixWorld);
    const L = lados[Math.sign(w.x) === Math.sign(lados[0].punho.x) ? 0 : 1], perto = (x: T.Vector3, y: T.Vector3, livre: boolean) => { ab.copy(y).sub(x); const k = Math.max(0, w.clone().sub(x).dot(ab) / ab.lengthSq()); a.copy(x).addScaledVector(ab, livre ? k : Math.min(1, k)); return k; };
    const kf = perto(L.cotovelo, L.punho, true), longe = (1 - kf) * L.cotovelo.distanceTo(L.punho); if (kf <= 0) perto(L.ombro, L.cotovelo, false);
    const fino = 1 - 0.36 * T.MathUtils.smoothstep(longe, 1, 9); novo.copy(w).sub(a); const ang = Math.atan2(novo.z, novo.x * Math.sign(L.punho.x));
    novo.multiplyScalar(fino).add(a); d.copy(novo).sub(w);
    // No repouso a pele é a do modelo: o recuo volta para o espaço da malha por diferenças.
    const J = new T.Matrix3(), o = p.clone(); q.applyBoneTransform(i, o); o.applyMatrix4(q.matrixWorld); const col = [0, 1, 2].map((e) => { const u = p.clone(); u.setComponent(e, u.getComponent(e) + 1); q.applyBoneTransform(i, u); return u.applyMatrix4(q.matrixWorld).sub(o); });
    J.set(col[0].x, col[1].x, col[2].x, col[0].y, col[1].y, col[2].y, col[0].z, col[1].z, col[2].z).invert(); p.add(d.applyMatrix3(J)).toArray(pos, i * 3); dado[i * 3] = longe; dado[i * 3 + 1] = Math.cos(ang); dado[i * 3 + 2] = Math.sin(ang);
  }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aManga', new T.BufferAttribute(dado, 3));
}

export async function carregarBracos(manga: number) {
  const s = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).scene, no = new T.Group(), tinta = { value: new T.Color(manga) }; no.add(s); s.updateMatrixWorld(true);
  let mat: T.MeshStandardMaterial | null = null; const malhas: T.SkinnedMesh[] = [];
  s.traverse((o) => { const q = o as T.SkinnedMesh; if (!q.isSkinnedMesh) return; q.frustumCulled = false; malhas.push(q); mat = q.material as T.MeshStandardMaterial; });
  const m = mat!; m.map!.anisotropy = 4; m.envMapIntensity = 0.8; m.roughness = 1; m.metalness = 0; m.normalScale.setScalar(0.55); m.customProgramCacheKey = () => 'bracos2';
  m.onBeforeCompile = (q, r) => { T.Material.prototype.onBeforeCompile.call(m, q, r); q.uniforms.uTinta = tinta;
    q.vertexShader = q.vertexShader.replace('void main() {', 'attribute vec3 aManga;\nvarying vec3 vManga;\nvoid main() {\nvManga = aManga;');
    // Luva preta de punho longo, vivo colorido e macacão escuro com faixa na cor do carro.
    q.fragmentShader = q.fragmentShader.replace('void main() {', 'uniform vec3 uTinta;\nvarying vec3 vManga;\nvoid main() {').replace('#include <map_fragment>', `#include <map_fragment>
      float pano = dot(diffuseColor.rgb, vec3(.3, .59, .11)), d = vManga.x, passo = fwidth(d) + .02;
      vec3 vivo = uTinta * 1.5 + .03, tecido = vec3(.026, .029, .036), luva = vec3(.017, .018, .021);
      float punho = smoothstep(7.4 - passo, 7.4 + passo, d + vManga.z * 1.1), fio = smoothstep(.55 + passo, .55 - passo, abs(d + vManga.z * 1.1 - 7.4));
      float lado = vManga.y + (d - 8.) * .012, faixa = smoothstep(.72, .75, lado) * punho, risco = (smoothstep(.55, .57, lado) - smoothstep(.62, .64, lado)) * punho;
      vec3 roupa = mix(mix(luva, tecido, punho), vivo, max(fio, faixa)); roupa = mix(roupa, vec3(.62, .64, .67), risco);
      diffuseColor.rgb = roupa * (.62 + pano * .75);`); };
  const osso = (n: string) => { const o = s.getObjectByName(n)!; return { o, q: o.getWorldQuaternion(new T.Quaternion()), p: o.getWorldPosition(new T.Vector3()) }; };
  const onde = (n: string) => s.getObjectByName(n)!.getWorldPosition(new T.Vector3()), eixos = LADOS.map((l) => ({ ombro: onde(l.braco[0]), cotovelo: onde(l.braco[1]), punho: onde(l.braco[2]) })); for (const q of malhas) { q.skeleton.update(); ajustarManga(q, eixos); }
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
      const e = new T.Quaternion(), lq = new T.Quaternion(), eixo = v();
      L.ded.forEach((dd, i) => { const q = k.dedos?.[i] ?? 1; let soma = 0, pai = p; dd.forEach((j, n) => { soma += [0.62, 1.0, 0.95, 0.42][n] * q; e.setFromAxisAngle(eixo.set(0, 0, 1), -L.m * soma); if (k.solta) e.premultiply(lq.setFromAxisAngle(eixo.set(1, 0, 0), k.solta.leque[i] * k.solta.quanto)); pai = poe(j, pai, qh.clone().multiply(e).multiply(j.q)); }); });
      let pai = p; L.pol.forEach((j, n) => { const s2 = k.solta, [ex, ey, ez] = BARRA[n].map((a, i) => (s2 ? a + (s2.polegar[n][i] - a) * s2.quanto : a)); e.setFromEuler(new T.Euler(ex, L.m * ey, L.m * ez)); pai = poe(j, pai, qh.clone().multiply(e).multiply(j.q)); });
    },
    sombra(on: boolean) { for (const q of malhas) q.castShadow = on; },
    fechar() { for (const q of malhas) q.geometry.dispose(); m.map?.dispose(); m.normalMap?.dispose(); m.roughnessMap?.dispose(); m.dispose(); },
  };
}
export type Bracos = Awaited<ReturnType<typeof carregarBracos>>;

/** Cada gesto: dedos, abertura entre eles, polegar, para onde a mão vira e onde ela para em relação ao alvo. */
const RETO = [[0, 0, 0], [0, 0, 0], [0, 0, 0]] as [number, number, number][];
const POSES: Record<Gesto['tipo'], { dedos: NonNullable<Pega['dedos']>; leque: [number, number, number, number]; pol: [number, number, number][]; t: [number, number, number]; f: [number, number, number]; em: [number, number, number] }> = {
  aceno: { dedos: [0.06, 0.03, 0.05, 0.1], leque: [0, 0, 0, 0], pol: RETO, t: [1, 0, 0], f: [0, 1, -0.12], em: [0, 0, 0] },
  joia: { dedos: [1.4, 1.4, 1.4, 1.4], leque: [0, 0, 0, 0], pol: [[-0.35, 0, 0], [-0.55, 0, 0], [-0.7, 0, 0]], t: [-0.12, 1, 0.12], f: [0.72, 0.12, -0.68], em: [0.02, -0.03, 0] },
  vitoria: { dedos: [0, 0, 1.4, 1.4], leque: [-0.13, 0.13, 0, 0], pol: [[0.5, -0.9, 0.2], [0.6, -1.2, 0], [0.7, -1.5, 0]], t: [1, 0, 0], f: [0.06, 1, -0.1], em: [0, 0, 0] },
  punho: { dedos: [1.4, 1.4, 1.4, 1.4], leque: [0, 0, 0, 0], pol: [[0.3, -0.9, -0.3], [0.3, -1.3, -0.6], [0.3, -1.6, -0.8]], t: [1, 0, 0], f: [0.05, 1, -0.1], em: [0, 0.03, 0] },
};
/** A mão esquerda no ar, na frente de quem dirige: aberta no aceno, joia, V de vitória ou punho fechado. `de` é a pega de onde ela sai. */
export function gesticular(b: Bracos, de: Pega, ate: { em: T.Vector3; ombro: T.Vector3; /** Traz a ponta da mão para perto de quem olha, quando a base é inclinada. */ tomba?: number }, g: Gesto) {
  const e = g.ergue, k = POSES[g.tipo], v = (a: [number, number, number]) => new T.Vector3(...a), mix = (a: T.Vector3, q: T.Vector3) => a.clone().lerp(q, e);
  // No aceno o antebraço vai e vem e a mão chega um pouco depois.
  b.pegar(0, { em: mix(de.em, v(k.em).add(ate.em)).add(new T.Vector3(g.balanca * 0.065, -Math.abs(g.balanca) * 0.008, 0)), polegar: mix(de.polegar, v(k.t).add(new T.Vector3(0, -g.balanca * 0.38, 0))), frente: mix(de.frente, v(k.f).add(new T.Vector3(g.balanca * 0.38, 0, ate.tomba ?? 0))), ombro: mix(de.ombro, ate.ombro), cotovelo: mix(de.cotovelo, new T.Vector3(-0.8, -0.7, 0.2)),
    dedos: k.dedos.map((d, i) => (de.dedos?.[i] ?? 1) * (1 - e) + d * e) as Pega['dedos'], solta: { leque: k.leque, polegar: k.pol, quanto: e } });
}
/** Mãos no guidão: a direita abre e fecha o acelerador, o indicador e o médio buscam o freio, e o corpo pende na curva. */
export function guiar(b: Bracos, po: { mao: [number, number, number]; maoE?: [number, number, number] }, k: { gas: number; freio: number; troca: number; pende: number; salto: number; gesto?: Gesto }) {
  for (const lado of [0, 1] as const) {
    const q = lado ? 1 : -1, m = (!lado && po.maoE) || po.mao, solta = lado ? k.freio : k.troca, om = new T.Vector3(q * (m[0] - 0.02) - k.pende * 0.1, m[1] + 0.07 + k.salto + q * k.pende * 0.05, m[2] + 0.49 - k.gas * 0.02);
    const pega: Pega = { em: new T.Vector3(q * (m[0] - 0.05), m[1], m[2]), polegar: new T.Vector3(-q, 0, lado || !po.maoE ? -0.06 : 0), frente: new T.Vector3(0, -0.28 + (lado ? k.gas * 0.34 - 0.12 : 0), -1), ombro: om, cotovelo: new T.Vector3(q * (0.75 + q * k.pende * 0.5), -0.8, 0.1), dedos: [1 - solta * 0.62, 1 - solta * 0.5, 1, 1] };
    if (!lado && k.gesto?.ergue) gesticular(b, pega, { em: new T.Vector3(-0.2, m[1] + 0.25, m[2] - 0.08), ombro: om }, k.gesto); else b.pegar(lado, pega);
  }
}

/** O braço de quem dirige para fora da janela: só aparece durante um gesto ou na comemoração. O outro fica guardado dentro do carro. */
export async function bracoNaJanela(manga: number, h: { Lg: number; A: number }) {
  const b = await carregarBracos(manga), v = -h.Lg * 0.36, y = h.A * 0.72; b.no.visible = false; b.sombra(true); b.material.envMapIntensity = 1;
  b.pegar(1, { em: new T.Vector3(0.1, y - 0.3, 0), polegar: new T.Vector3(-1, 0, 0), frente: new T.Vector3(0, 0, -1), ombro: new T.Vector3(0.1, y - 0.25, 0.45), cotovelo: new T.Vector3(0, -1, 0) });
  return { no: b.no, fechar: b.fechar, mostrar(g: Gesto) {
    b.no.visible = g.ergue > 0.02; if (!b.no.visible) return;
    // O ombro fica atrás do vidro e não sai dali: só o antebraço passa pelo vão da janela.
    const ombro = new T.Vector3(v + 0.2, y - 0.02, -0.02), de: Pega = { em: new T.Vector3(v + 0.14, y - 0.12, -0.42), polegar: new T.Vector3(1, 0, 0), frente: new T.Vector3(0, 0.4, -1), ombro, cotovelo: new T.Vector3(-0.6, -0.5, 0.3) };
    gesticular(b, de, { em: new T.Vector3(v - 0.27, y + 0.36, -0.14), ombro }, g);
  } };
}
export type BracoFora = Awaited<ReturnType<typeof bracoNaJanela>>;
