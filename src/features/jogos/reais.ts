import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { T } from './tres';

/**
 * Veículos de verdade: modelos 3D abertos, preparados para celular (veja CREDITOS em `creditos.ts`).
 * Cada arquivo traz `corpo`, `roda0`/`roda1` e, quando existe, `vidro` e `adesivos`, tudo em metros e com a frente para -z.
 */
const ARQUIVOS = import.meta.glob<string>('@/assets/jogos3d/veic/*.glb', { query: '?url', import: 'default', eager: true });
const url = (nome: string) => Object.entries(ARQUIVOS).find(([k]) => k.endsWith(`/${nome}.glb`))?.[1];
interface Medidas { L: number; A: number; Lg: number; /** x, y, z e raio de cada roda. */ rodas: [number, number, number, number][] }
export interface Real { corpo: T.BufferGeometry; vidro: T.BufferGeometry | null; adesivos: T.BufferGeometry | null; rodas: T.BufferGeometry[]; cor: T.Texture; orm: T.Texture; d: Medidas }

/** Tira a malha do formato compactado e a deixa em metros. */
function solta(o: T.Mesh) {
  const g = new T.BufferGeometry(), v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(o.matrixWorld);
  for (const n of ['position', 'normal', 'uv']) {
    const a = o.geometry.attributes[n]; if (!a) continue; const w = n === 'uv' ? 2 : 3, s = new Float32Array(a.count * w);
    for (let i = 0; i < a.count; i++) { if (w === 2) { s[i * 2] = a.getX(i); s[i * 2 + 1] = a.getY(i); continue; } v.fromBufferAttribute(a, i); if (n === 'position') v.applyMatrix4(o.matrixWorld); else v.applyMatrix3(nm).normalize(); v.toArray(s, i * 3); }
    g.setAttribute(n, new T.BufferAttribute(s, w));
  }
  g.setIndex(o.geometry.index); return g;
}
const PRONTOS = new Map<string, Promise<Real>>();
export function real(nome: string): Promise<Real> {
  let q = PRONTOS.get(nome); if (q) return q;
  q = (async () => {
    const u = url(nome); if (!u) throw new Error(`veículo sem arquivo: ${nome}`);
    const s = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(u)).scene; s.updateMatrixWorld(true);
    const pega = (n: string) => { const o = s.getObjectByName(n) as T.Mesh | undefined; return o ? solta(o) : null; }, m = (s.getObjectByName('corpo') as T.Mesh).material as T.MeshStandardMaterial;
    m.map!.anisotropy = 4;
    return { corpo: pega('corpo')!, vidro: pega('vidro'), adesivos: pega('adesivos'), rodas: [pega('roda0'), pega('roda1')].filter((g): g is T.BufferGeometry => !!g), cor: m.map!, orm: m.roughnessMap!, d: s.userData as Medidas };
  })();
  PRONTOS.set(nome, q); q.catch(() => PRONTOS.delete(nome)); return q;
}
/** Lataria do modelo: o canal vermelho do mapa diz onde é pintura, e só ali entra a cor pedida. */
export function lataria(q: Real, tinta: T.ColorRepresentation | null, brilho = 1.15) {
  const m = new T.MeshStandardMaterial({ map: q.cor, roughnessMap: q.orm, metalnessMap: q.orm, roughness: 1, metalness: 1, side: T.DoubleSide, envMapIntensity: brilho }), uTinta = { value: new T.Color(tinta ?? 0xffffff) };
  m.customProgramCacheKey = () => 'lataria';
  m.onBeforeCompile = (s, rd) => { T.Material.prototype.onBeforeCompile.call(m, s, rd); s.uniforms.uTinta = uTinta; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uTinta;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(1.), uTinta, texture2D(roughnessMap, vRoughnessMapUv).r);'); };
  return m;
}
