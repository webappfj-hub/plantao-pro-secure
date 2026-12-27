import * as T from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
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
// A sombra é medida pela luz, no mundo reto: dobrada, sairia de baixo do carro.
T.MeshDepthMaterial.prototype.onBeforeCompile = (s) => { s.uniforms.uCurva = { value: new T.Vector2() }; };
/** Fundo distante: não acompanha a curva. */
export const semCurva = <M extends T.Material>(m: M) => { m.onBeforeCompile = (s) => { s.uniforms.uCurva = { value: new T.Vector2() }; }; return m; };

/** Celular, tablet ou computador com poucos núcleos: os jogos já começam com menos detalhe. */
export const LEVE = typeof window !== 'undefined' && (!!window.matchMedia?.('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 2);

/** Base 3D dos jogos: renderizador, texturas e personagens articulados. */
export function criarPalco(cv: HTMLCanvasElement, sombras = true, nitidez = LEVE ? 1.3 : 1.75) {
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(nitidez, devicePixelRatio || 1));
  r.toneMapping = T.ACESFilmicToneMapping;
  r.shadowMap.enabled = sombras; r.shadowMap.type = LEVE ? T.PCFShadowMap : T.PCFSoftShadowMap;
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, 0.05, 260);
  const medir = () => { const b = cv.getBoundingClientRect(); if (!b.width || !b.height) return; r.setSize(b.width, b.height, false); camera.aspect = b.width / b.height; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(medir); ro.observe(cv); medir();
  // Aparelho que não acompanha: baixa a nitidez aos poucos e, se ainda faltar, tira as sombras.
  let vigia = 0, antes = 0, soma = 0, conta = -20;
  const vigiar = (t: number) => { vigia = requestAnimationFrame(vigiar); const d = t - antes; antes = t; if (d > 400) { soma = 0; conta = -20; return; } if (++conta <= 0) return; soma += d; if (conta < 24) return; if (soma / conta > 21) { const q = r.getPixelRatio(); if (q > 0.7) { r.setPixelRatio(Math.max(0.7, q * 0.8)); medir(); } else if (r.shadowMap.enabled) { r.shadowMap.enabled = false; cena.traverse((o) => { if ((o as T.Light).isLight) o.castShadow = false; }); } } soma = 0; conta = -10; };
  vigia = requestAnimationFrame(vigiar);
  const fechar = () => {
    curva.value.set(0, 0);
    ro.disconnect(); cancelAnimationFrame(vigia);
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

/** Letreiro das costas da farda. */
const dizeres = () => pintar(512, 218, (c) => { c.fillStyle = '#eef0f3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 116px Archivo, Arial, sans-serif'; c.fillText('AGENTE', 256, 76, 470); c.font = '800 56px Archivo, Arial, sans-serif'; c.fillText('SOCIOEDUCATIVO', 256, 172, 470); });

export interface Pessoa { no: T.Group; osso: (n: string) => T.Object3D | undefined; pose: (ciclo: number, correndo: number, parado: number, dt: number) => void; /** Balança um osso para a frente (positivo) ou para trás, por cima da animação do quadro. */ girar: (osso: string, ang: number) => void; /** Vira um osso para que o osso filho aponte para um lugar do mundo. */ mirar: (osso: string, filho: string, alvo: T.Vector3) => void }
/** Carrega o personagem uma vez; `novo` devolve cópias que dividem malha e tecido. */
export async function molde(url: string, cores: Record<string, number> = {}, passada: 'Run' | 'Walk' = 'Run'): Promise<{ novo: () => Pessoa }> {
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url), pano = trama(), fios = (g.parser.json as { asset: { extras?: { trama?: number } } }).asset.extras?.trama ?? 6;
  pano.wrapS = pano.wrapT = T.RepeatWrapping; pano.repeat.set(fios, fios);
  g.scene.rotation.y = Math.PI;
  g.scene.traverse((o) => {
    const m = o as T.SkinnedMesh; if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    const k = m.material as T.MeshStandardMaterial;
    if (cores[k.name] !== undefined) k.color.set(cores[k.name]);
    k.vertexColors = true;
    if (/dizeres/.test(k.name)) { k.map = dizeres(); k.vertexColors = false; k.transparent = true; k.depthWrite = false; k.polygonOffset = true; k.polygonOffsetFactor = -2; m.castShadow = false; }
    else if (!/pele|bota|cabelo|detalhe/.test(k.name)) { k.bumpMap = pano; k.bumpScale = 0.9; }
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
      mirar(n, filho, alvo) {
        const b = corpo.getObjectByName(n), f = corpo.getObjectByName(filho); if (!b?.parent || !f) return; if (!antes.has(b)) antes.set(b, b.quaternion.clone());
        const o = b.getWorldPosition(new T.Vector3()), de = f.getWorldPosition(new T.Vector3()).sub(o).normalize(), para2 = alvo.clone().sub(o).normalize(); qa.setFromUnitVectors(de, para2); b.parent.getWorldQuaternion(qb);
        b.quaternion.premultiply(qb.clone().invert().multiply(qa).multiply(qb)); b.updateMatrixWorld(true);
      },
    };
  } };
}
export const pessoa = async (url: string, cores?: Record<string, number>) => (await molde(url, cores)).novo();
export { T };
