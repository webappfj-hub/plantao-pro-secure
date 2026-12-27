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

/** Corta as peças compridas ao longo da pista, para paredes, cercas e fios dobrarem junto com a rua na curva. Só cria pontos onde a aresta passa de `passo` metros. */
export function fatiar(raiz: T.Object3D, passo = 4) {
  for (const o of raiz.children) {
    const m = o as T.Mesh; if (!m.isMesh || (m as T.InstancedMesh).isInstancedMesh || m.name || Object.keys(m.geometry.morphAttributes).length || Math.abs(m.rotation.x) + Math.abs(m.rotation.y) + Math.abs(m.rotation.z) > 0.001) continue;
    const g0 = m.geometry; g0.computeBoundingBox(); if (g0.boundingBox!.max.z - g0.boundingBox!.min.z < passo) continue;
    const g = g0.index ? g0.toNonIndexed() : g0, nomes = Object.keys(g.attributes), tam = nomes.map((n) => g.attributes[n].itemSize), de = nomes.map((n) => g.attributes[n].array), sai = nomes.map(() => [] as number[]), iz = nomes.indexOf('position'), n = g.attributes.position.count;
    type Ponto = number[][]; const ler = (i: number): Ponto => nomes.map((_, k) => Array.from({ length: tam[k] }, (_, e) => de[k][i * tam[k] + e])), meio = (a: Ponto, b: Ponto): Ponto => a.map((v, k) => v.map((q, e) => (q + b[k][e]) / 2)), dz = (a: Ponto, b: Ponto) => Math.abs(a[iz][2] - b[iz][2]);
    let cortou = false; const corta = (a: Ponto, b: Ponto, c: Ponto) => { const ab = dz(a, b), bc = dz(b, c), ca = dz(c, a), maior = Math.max(ab, bc, ca); if (maior <= passo) { for (const q of [a, b, c]) q.forEach((v, k) => sai[k].push(...v)); return; } cortou = true; if (maior === ab) { const q = meio(a, b); corta(a, q, c); corta(q, b, c); } else if (maior === bc) { const q = meio(b, c); corta(a, b, q); corta(a, q, c); } else { const q = meio(c, a); corta(a, b, q); corta(q, b, c); } };
    for (let i = 0; i < n; i += 3) corta(ler(i), ler(i + 1), ler(i + 2)); if (!cortou) continue;
    const f = new T.BufferGeometry(); nomes.forEach((k, j) => { const q = g.attributes[k]; f.setAttribute(k, new T.BufferAttribute(new (q.array.constructor as Float32ArrayConstructor)(sai[j]), q.itemSize, q.normalized)); }); m.geometry = f; g0.dispose();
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
