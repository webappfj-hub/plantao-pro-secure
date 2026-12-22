import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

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

export interface Pessoa { no: T.Group; osso: (n: string) => T.Object3D | undefined; pose: (ciclo: number, correndo: number, parado: number, dt: number) => void }
export async function pessoa(url: string): Promise<Pessoa> {
  const g = await new GLTFLoader().loadAsync(url), no = new T.Group(), pano = trama();
  pano.wrapS = pano.wrapT = T.RepeatWrapping; pano.repeat.set(6, 6);
  g.scene.rotation.y = Math.PI; no.add(g.scene);
  g.scene.traverse((o) => {
    const m = o as T.SkinnedMesh; if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    const k = m.material as T.MeshStandardMaterial;
    if (!/pele|bota|cabelo/.test(k.name)) { k.bumpMap = pano; k.bumpScale = 0.7; }
  });
  const mx = new T.AnimationMixer(g.scene), acao = (n: string) => { const a = mx.clipAction(T.AnimationClip.findByName(g.animations, n)); a.play(); return a; };
  const corre = acao('Run'), para = acao('Idle'), dur = corre.getClip().duration;
  return {
    no, osso: (n) => g.scene.getObjectByName(n),
    /** `ciclo` (0 a 1) comanda a passada, para o pé e o som baterem juntos. */
    pose(ciclo, correndo, parado, dt) {
      corre.setEffectiveWeight(correndo); para.setEffectiveWeight(parado); corre.setEffectiveTimeScale(0);
      corre.time = (((ciclo % 1) + 1) % 1) * dur; mx.update(dt);
    },
  };
}
export { T };
