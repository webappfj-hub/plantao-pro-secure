import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T } from './tres';

/** Funde as peças paradas de mesmo material numa só: menos ordens de desenho por quadro. `fora` são grupos que se mexem. */
export function juntarParadas(raiz: T.Object3D, fora: T.Object3D[] = []) {
  raiz.updateMatrixWorld(true); const inv = raiz.matrixWorld.clone().invert(), grupos = new Map<string, T.Mesh[]>();
  const ve = (o: T.Object3D) => {
    if (fora.includes(o) || !o.visible) return; for (const f of o.children) ve(f);
    const m = o as T.Mesh, k = m.material as T.Material; if (o === raiz || !m.isMesh || (m as T.InstancedMesh).isInstancedMesh || (m as T.SkinnedMesh).isSkinnedMesh || Array.isArray(k) || k.transparent || m.children.length || m.name || m.matrixWorld.determinant() < 0 || Object.keys(m.geometry.morphAttributes).length) return;
    const g = m.geometry, chave = [k.uuid, m.castShadow, m.receiveShadow, m.renderOrder, ...Object.keys(g.attributes).sort()].join(); grupos.set(chave, [...(grupos.get(chave) ?? []), m]);
  };
  ve(raiz);
  for (const l of grupos.values()) {
    if (l.length < 2) continue; const p = l[0], partes = l.map((m) => (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(inv.clone().multiply(m.matrixWorld))), g = mergeGeometries(partes); if (!g) continue;
    const u = new T.Mesh(g, p.material); u.castShadow = p.castShadow; u.receiveShadow = p.receiveShadow; u.renderOrder = p.renderOrder; raiz.add(u); for (const m of l) { m.removeFromParent(); m.geometry.dispose(); } for (const q of partes) q.dispose();
  }
}

/** Malha para ver de longe: os mesmos vértices, com um só por cubinho de `cel` metros. A pintura continua no lugar. */
export function deLonge(g: T.BufferGeometry, cel: number) {
  const p = g.attributes.position, no = g.attributes.normal, uv = g.attributes.uv, n = g.index ? g.index.count : p.count, casa = new Map<string, number>(), vez = new Int32Array(p.count).fill(-1), ix: number[] = [];
  const quem = (i: number) => {
    if (vez[i] >= 0) return vez[i]; const x = no.getX(i), y = no.getY(i), z = no.getZ(i), a = Math.abs(x), b = Math.abs(y), c = Math.abs(z), lado = a > b && a > c ? (x > 0 ? 0 : 1) : b > c ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
    const k = `${Math.round(p.getX(i) / cel)},${Math.round(p.getY(i) / cel)},${Math.round(p.getZ(i) / cel)},${lado}${uv ? `,${Math.round(uv.getX(i) * 14)},${Math.round(uv.getY(i) * 14)}` : ''}`, v = casa.get(k) ?? i; casa.set(k, v); return (vez[i] = v);
  };
  for (let k = 0; k < n; k += 3) { const [a, b, c] = [0, 1, 2].map((j) => quem(g.index ? g.index.getX(k + j) : k + j)); if (a !== b && b !== c && a !== c) ix.push(a, b, c); }
  const s = new T.BufferGeometry(); for (const [nome, q] of Object.entries(g.attributes)) s.setAttribute(nome, q); s.setIndex(ix); return s;
}
/** Troca sozinha entre a malha completa e a leve, conforme a distância de quem olha. */
export function comDistancia(perto: T.Mesh, leve: T.BufferGeometry, metros: number) {
  const l = new T.LOD(), longe = new T.Mesh(leve, perto.material); longe.castShadow = false; longe.receiveShadow = perto.receiveShadow; l.addLevel(perto, 0); l.addLevel(longe, metros, 0.05); return l;
}
