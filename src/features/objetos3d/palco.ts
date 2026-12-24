import { T } from '@/features/jogos/tres';
import { reflexos } from '@/features/jogos/carros3d';

/** O que o dedo ou o mouse está fazendo sobre uma peça. */
export interface Toque { raio: T.Raycaster; ponto?: T.Vector3; uv?: T.Vector2; dx: number; dy: number; andou: number }
export interface Alvo {
  cursor?: string;
  /** Com `arrasta`, a peça prende o ponteiro; sem ela, arrastar gira a cena. */
  pega?: (t: Toque) => void; arrasta?: (t: Toque) => void; solta?: (t: Toque) => void;
  toque?: (t: Toque) => void; passa?: (dentro: boolean) => void;
}
export const alvo = <O extends T.Object3D>(o: O, a: Alvo) => { o.userData.alvo = a; return o; };

interface Opcoes { fov?: number; dist: number; centro?: [number, number, number]; az?: number; el?: number; azLim?: number; elLim?: [number, number]; aspecto?: number; reflexo?: number; exposicao?: number }
export const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Aproximação suave que não depende da taxa de quadros. */
export const chega = (a: number, b: number, vel: number, dt: number) => lerp(a, b, 1 - Math.exp(-vel * dt));

/** Mesa de exposição: luz de estúdio, giro com inércia e peças que respondem ao toque. Só desenha quando algo se mexe e está à vista. */
export function criarMesa(cv: HTMLCanvasElement, o: Opcoes) {
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = o.exposicao ?? 1;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(o.fov ?? 32, 1, 0.1, 120), centro = new T.Vector3(...(o.centro ?? [0, 0, 0]));
  const soltaReflexo = reflexos(r, cena, o.reflexo ?? 0.6);
  const giro = { az: o.az ?? 0, el: o.el ?? 0.4, dist: o.dist, vaz: o.az ?? 0, vel: o.el ?? 0.4 };
  const [elMin, elMax] = o.elLim ?? [0.05, 1.3];
  let aberto = true, visivel = true, quadro = 0, ate = 0, antes = 0, folga = 1;
  const passos: ((dt: number, t: number) => boolean | void)[] = [];

  const medir = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); camera.aspect = w / h; folga = Math.max(1, (o.aspecto ?? 1) / camera.aspect); camera.updateProjectionMatrix(); acorda();
  };
  function desenha(agora: number) {
    quadro = 0; if (!aberto || !visivel) return;
    const dt = Math.min(0.05, (agora - antes) / 1000 || 0.016); antes = agora;
    giro.az = chega(giro.az, giro.vaz, 9, dt); giro.el = chega(giro.el, giro.vel, 9, dt);
    let vivo = Math.abs(giro.az - giro.vaz) + Math.abs(giro.el - giro.vel) > 0.0005;
    for (const p of passos) if (p(dt, agora / 1000)) vivo = true;
    const d = giro.dist * folga;
    camera.position.set(centro.x + Math.sin(giro.az) * Math.cos(giro.el) * d, centro.y + Math.sin(giro.el) * d, centro.z + Math.cos(giro.az) * Math.cos(giro.el) * d);
    camera.lookAt(centro); r.render(cena, camera);
    if (vivo || agora < ate) quadro = requestAnimationFrame(desenha);
  }
  function acorda(ms = 300) { ate = Math.max(ate, performance.now() + ms); if (!quadro && aberto && visivel) { antes = performance.now(); quadro = requestAnimationFrame(desenha); } }

  const ro = new ResizeObserver(medir), io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) acorda(); });
  ro.observe(cv); io.observe(cv);

  const raio = new T.Raycaster(), seta = new T.Vector2();
  const mira = (x: number, y: number) => { const b = cv.getBoundingClientRect(); seta.set(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2); raio.setFromCamera(seta, camera); };
  const acha = () => {
    for (const h of raio.intersectObjects(cena.children, true)) {
      if ((h.object as T.Sprite).isSprite && !h.object.userData.alvo) continue;
      let k: T.Object3D | null = h.object, visto = true; for (let q: T.Object3D | null = k; q; q = q.parent) if (!q.visible) visto = false;
      if (!visto || h.object.userData.fantasma) continue;
      for (; k; k = k.parent) if (k.userData.alvo) return { a: k.userData.alvo as Alvo, h };
      return null; // peça comum na frente
    }
    return null;
  };
  let preso: { a?: Alvo; id: number; x: number; y: number; andou: number } | null = null, sobre: Alvo | null = null;
  const aoMover: ((x: T.Raycaster) => void)[] = [];
  const baixo = (e: PointerEvent) => {
    if (preso || e.button) return;
    mira(e.clientX, e.clientY); const c = acha();
    preso = { a: c?.a, id: e.pointerId, x: e.clientX, y: e.clientY, andou: 0 };
    try { cv.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ }
    c?.a.pega?.({ raio, ponto: c.h.point, uv: c.h.uv, dx: 0, dy: 0, andou: 0 });
    if (c?.a.arrasta) cv.style.cursor = 'grabbing';
    acorda();
  };
  const move = (e: PointerEvent) => {
    mira(e.clientX, e.clientY); aoMover.forEach((f) => f(raio));
    if (!preso) {
      if (e.pointerType === 'touch') return;
      const c = acha()?.a ?? null;
      if (c !== sobre) { sobre?.passa?.(false); sobre = c; c?.passa?.(true); cv.style.cursor = c?.cursor ?? (c?.arrasta ? 'grab' : c?.toque ? 'pointer' : 'grab'); }
      acorda(); return;
    }
    if (e.pointerId !== preso.id) return;
    const dx = e.clientX - preso.x, dy = e.clientY - preso.y; preso.x = e.clientX; preso.y = e.clientY; preso.andou += Math.abs(dx) + Math.abs(dy);
    if (preso.a?.arrasta) preso.a.arrasta({ raio, dx, dy, andou: preso.andou });
    else {
      giro.vaz -= dx * 0.009; if (o.azLim) giro.vaz = T.MathUtils.clamp(giro.vaz, -o.azLim, o.azLim);
      giro.vel = T.MathUtils.clamp(giro.vel + dy * 0.006, elMin, elMax);
    }
    acorda();
  };
  const cima = (e: PointerEvent) => {
    if (!preso || e.pointerId !== preso.id) return;
    const p = preso; preso = null; mira(e.clientX, e.clientY);
    const c = p.andou < 7 && e.type === 'pointerup' ? acha() : null;
    p.a?.solta?.({ raio, dx: 0, dy: 0, andou: p.andou });
    if (c && c.a === p.a) c.a.toque?.({ raio, ponto: c.h.point, uv: c.h.uv, dx: 0, dy: 0, andou: p.andou });
    cv.style.cursor = 'grab'; acorda();
  };
  const sai = () => { sobre?.passa?.(false); sobre = null; acorda(); };
  // No celular a página continua rolando, menos quando o dedo começa em cima de uma peça que se arrasta.
  const dedo = (e: TouchEvent) => { const t = e.touches[0]; mira(t.clientX, t.clientY); if (acha()?.a.arrasta) e.preventDefault(); };
  cv.style.touchAction = 'pan-y'; cv.style.cursor = 'grab';
  cv.addEventListener('pointerdown', baixo); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', cima); cv.addEventListener('pointercancel', cima); cv.addEventListener('pointerleave', sai);
  cv.addEventListener('touchstart', dedo, { passive: false });
  medir();

  return {
    r, cena, camera, centro, giro, passos, aoMover, acorda,
    livre: () => !preso,
    fechar() {
      aberto = false; cancelAnimationFrame(quadro); ro.disconnect(); io.disconnect(); soltaReflexo(); limpar(cena); r.dispose(); r.forceContextLoss();
    },
  };
}
export type Mesa = ReturnType<typeof criarMesa>;

/** Libera malhas, materiais e texturas de um galho da cena. */
export function limpar(raiz: T.Object3D) {
  raiz.traverse((x) => { const m = x as T.Mesh; m.geometry?.dispose(); for (const k of ([] as T.Material[]).concat(m.material ?? [])) { for (const v of Object.values(k)) if (v instanceof T.Texture) v.dispose(); k.dispose(); } });
}
/** Cor de uma variável do tema, já resolvida pelo navegador. */
export function corDoTema(el: Element, nome: string, reserva: string) {
  const s = document.createElement('i'); s.style.color = `var(${nome}, ${reserva})`; el.appendChild(s);
  const c = document.createElement('canvas').getContext('2d')!; c.fillStyle = reserva; c.fillStyle = getComputedStyle(s).color; s.remove();
  return new T.Color(String(c.fillStyle).startsWith('#') ? String(c.fillStyle) : reserva);
}
export const plastico = (cor: number | string, rug = 0.6, extra: T.MeshPhysicalMaterialParameters = {}) => new T.MeshPhysicalMaterial({ color: cor, roughness: rug, metalness: 0, ...extra });
export const metal = (cor: number | string, rug = 0.35) => new T.MeshStandardMaterial({ color: cor, roughness: rug, metalness: 0.9 });
export function malha(g: T.BufferGeometry, m: T.Material | T.Material[], x = 0, y = 0, z = 0) { const k = new T.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; return k; }
/** Bloco com cantos arredondados, de pé (profundidade em z). */
export function bloco(w: number, h: number, d: number, raio: number, chanfro = 0.04) {
  const s = new T.Shape(), x = w / 2 - chanfro, y = h / 2 - chanfro, k = Math.max(0.001, Math.min(raio, x, y));
  s.moveTo(-x + k, -y); s.lineTo(x - k, -y); s.absarc(x - k, -y + k, k, -Math.PI / 2, 0, false); s.lineTo(x, y - k); s.absarc(x - k, y - k, k, 0, Math.PI / 2, false);
  s.lineTo(-x + k, y); s.absarc(-x + k, y - k, k, Math.PI / 2, Math.PI, false); s.lineTo(-x, -y + k); s.absarc(-x + k, -y + k, k, Math.PI, Math.PI * 1.5, false);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - chanfro * 2), bevelEnabled: true, bevelThickness: chanfro, bevelSize: chanfro, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -d / 2 + chanfro); return g;
}
export function sol(mesa: Mesa, x: number, y: number, z: number, forca: number, area: number, cor = 0xffffff) {
  const l = new T.DirectionalLight(cor, forca); l.position.set(x, y, z); l.castShadow = true;
  const c = l.shadow.camera; c.left = c.bottom = -area; c.right = c.top = area; c.near = 0.5; c.far = 60; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02;
  mesa.cena.add(l, l.target); return l;
}
