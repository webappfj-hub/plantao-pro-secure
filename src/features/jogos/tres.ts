import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

/**
 * Curva do mundo: a rua dobra e cai no horizonte sem mudar a física, que segue em linha reta.
 * Vale para todo material; fica em zero nos jogos que não usam.
 */
export const curva = { value: new T.Vector2(0, 0) };
if (!T.ShaderChunk.common.includes('uCurva')) {
  T.ShaderChunk.common += '\nuniform vec2 uCurva;\n';
  T.ShaderChunk.project_vertex = T.ShaderChunk.project_vertex.replace('gl_Position =', 'float zc = mvPosition.z * mvPosition.z; mvPosition.x += uCurva.x * zc; mvPosition.y -= uCurva.y * zc;\ngl_Position =');
  T.Material.prototype.onBeforeCompile = (s) => { s.uniforms.uCurva = curva; };
}
/** Fundo distante: não acompanha a curva. */
export const semCurva = <M extends T.Material>(m: M) => { m.onBeforeCompile = (s) => { s.uniforms.uCurva = { value: new T.Vector2() }; }; return m; };

/** Base 3D dos jogos: renderizador, texturas e personagens articulados. */
export function criarPalco(cv: HTMLCanvasElement, sombras = true) {
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
  r.toneMapping = T.ACESFilmicToneMapping;
  r.shadowMap.enabled = sombras; r.shadowMap.type = T.PCFSoftShadowMap;
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, 0.05, 260);
  const medir = () => { const b = cv.getBoundingClientRect(); if (!b.width || !b.height) return; r.setSize(b.width, b.height, false); camera.aspect = b.width / b.height; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(medir); ro.observe(cv); medir();
  const fechar = () => {
    curva.value.set(0, 0);
    ro.disconnect();
    cena.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const k of ([] as T.Material[]).concat(m.material ?? [])) { for (const v of Object.values(k)) if (v instanceof T.Texture) v.dispose(); k.dispose(); } });
    r.dispose();
  };
  return { r, cena, camera, fechar };
}

export function tex(src: string, rx = 1, ry = 1) {
  const t = new T.TextureLoader().load(src);
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  return t;
}
/** Texto ou desenho em textura. */
export function pintar(w: number, h: number, f: (c: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/** Trama de tecido: relevo fino para a farda não parecer plástico. */
const trama = () => pintar(64, 64, (c) => { for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) { const v = 110 + ((x + y) % 4 ? 36 : 0) + Math.random() * 60; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, y, 2, 2); } });

/** Colete com tiras costuradas (MOLLE). */
const tiras = () => pintar(64, 128, (c) => { c.fillStyle = '#9a9a9a'; c.fillRect(0, 0, 64, 128); for (let y = 6; y < 128; y += 26) { c.fillStyle = '#ffffff'; c.fillRect(0, y, 64, 13); c.fillStyle = '#4a4a4a'; c.fillRect(0, y + 13, 64, 2.5); c.fillRect(0, y - 2, 64, 2); for (let x = 8; x < 64; x += 22) { c.fillStyle = '#555'; c.fillRect(x, y, 2, 13); } } });

export interface Pessoa { no: T.Group; osso: (n: string) => T.Object3D | undefined; pose: (ciclo: number, correndo: number, parado: number, dt: number) => void; /** Balança um osso para a frente (positivo) ou para trás, por cima da animação do quadro. */ girar: (osso: string, ang: number) => void }
/** Carrega o personagem uma vez; `novo` devolve cópias que dividem malha e tecido. */
export async function molde(url: string, cores: Record<string, number> = {}, passada: 'Run' | 'Walk' = 'Run'): Promise<{ novo: () => Pessoa }> {
  const g = await new GLTFLoader().loadAsync(url), pano = trama();
  pano.wrapS = pano.wrapT = T.RepeatWrapping; pano.repeat.set(6, 6);
  g.scene.rotation.y = Math.PI;
  g.scene.traverse((o) => {
    const m = o as T.SkinnedMesh; if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    const k = m.material as T.MeshStandardMaterial;
    if (cores[k.name] !== undefined) k.color.set(cores[k.name]);
    k.vertexColors = true;
    if (k.name === 'colete') { const t = tiras(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.6, 0.42); k.map = t; k.bumpMap = t; k.bumpScale = 3; k.color.set(0x2a2d33); }
    else if (!/pele|bota|cabelo/.test(k.name)) { k.bumpMap = pano; k.bumpScale = 0.9; }
  });
  return { novo() {
    const corpo = clone(g.scene), no = new T.Group(); no.add(corpo);
    const mx = new T.AnimationMixer(corpo), acao = (n: string) => { const a = mx.clipAction(T.AnimationClip.findByName(g.animations, n)); a.play(); return a; };
    const corre = acao(passada), para = acao('Idle'), dur = corre.getClip().duration;
    const antes = new Map<T.Object3D, T.Quaternion>(), qa = new T.Quaternion(), qb = new T.Quaternion(), ex = new T.Vector3();
    return {
      no, osso: (n) => corpo.getObjectByName(n),
      /** `ciclo` (0 a 1) comanda a passada, para o pé e o som baterem juntos. */
      pose(ciclo, correndo, parado, dt) {
        antes.forEach((q, b) => b.quaternion.copy(q)); antes.clear(); // o mixer não reescreve osso parado
        corre.setEffectiveWeight(correndo); para.setEffectiveWeight(parado); corre.setEffectiveTimeScale(0);
        corre.time = (((ciclo % 1) + 1) % 1) * dur; mx.update(dt);
      },
      girar(n, ang) {
        const b = corpo.getObjectByName(n); if (!b?.parent) return; if (!antes.has(b)) antes.set(b, b.quaternion.clone());
        no.getWorldQuaternion(qa); b.parent.getWorldQuaternion(qb).invert(); ex.set(1, 0, 0).applyQuaternion(qa).applyQuaternion(qb);
        b.quaternion.premultiply(qa.setFromAxisAngle(ex, ang));
      },
    };
  } };
}
export const pessoa = async (url: string, cores?: Record<string, number>) => (await molde(url, cores)).novo();
export { T };
