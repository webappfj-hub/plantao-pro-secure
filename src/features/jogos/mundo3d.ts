import asfaltoImg from '@/assets/jogos3d/asfalto.webp';
import terraImg from '@/assets/jogos3d/terra.webp';
import gramaImg from '@/assets/jogos3d/grama.webp';
import fachadaImg from '@/assets/jogos3d/fachada.webp';
import casasImg from '@/assets/jogos3d/casas.webp';
import paredeImg from '@/assets/jogos3d/parede.webp';
import palmeiraImg from '@/assets/jogos2/palmeira.webp';
import arvoreImg from '@/assets/jogos2/arvore.webp';
import moitaImg from '@/assets/jogos2/moita.webp';
import { CENARIOS, type CenarioId } from './cenarios';
import { T, curva, pintar, semCurva, tex } from './tres';

export interface Local {
  cena: CenarioId;
  chao: 'terra' | 'asfalto' | 'grama';
  /** Metade da largura da via, em metros. */
  meia: number;
  lados: 'mata' | 'vila' | 'cidade' | 'muro';
  rodovia?: boolean;
}
const LUZ = { noite: 0x9db8ff, cidade: 0xff9a7a, amanhecer: 0xffd9b0, rio: 0xffa65c, dia: 0xfff4dc } as const;
const TRECHO = 120;

/** Constrói um lugar inteiro. O cenário anda em direção à câmera e se repete a cada trecho. */
export function montarMundo(cena: T.Scene, r: T.WebGLRenderer, L: Local) {
  const cn = CENARIOS[L.cena], escuro = cn.noite > 0.5, g = new T.Group(); cena.add(g);
  const rnd = Math.random, neblina = new T.Color(`rgb(${cn.nevoa})`);
  r.toneMappingExposure = escuro ? 1.2 : 1;
  cena.background = neblina; cena.fog = new T.Fog(neblina, escuro ? 18 : 34, escuro ? 88 : 112);
  g.add(new T.HemisphereLight(L.cena === 'dia' ? 0xcfe4ff : neblina.clone().lerp(new T.Color(0xffffff), escuro ? 0.4 : 0.6), new T.Color(cn.mato[1]), escuro ? 1.5 : 1.7));
  const sol = new T.DirectionalLight(LUZ[L.cena], escuro ? 1 : 2.9);
  sol.position.set(-7, 12, 7); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 18, bottom: -9, near: 1, far: 46 }); sol.target.position.set(0, 0, -6); g.add(sol, sol.target);

  const ceu = tex(cn.fundo); ceu.wrapS = T.MirroredRepeatWrapping; ceu.repeat.set(4, 1); ceu.offset.x = rnd();
  const horizonte = new T.Mesh(new T.CylinderGeometry(150, 150, 101, 48, 1, true), semCurva(new T.MeshBasicMaterial({ map: ceu, side: T.BackSide, fog: false, toneMapped: false })));
  horizonte.position.y = 46; horizonte.rotation.y = Math.PI / 4; g.add(horizonte);

  // Chão em faixas curtas, para dobrar liso na curva.
  const rolar: { t: T.Texture; m: number }[] = [];
  const faixa = (src: string, larg: number, lado: number, y: number, extra: T.MeshStandardMaterialParameters = {}, x = 0) => {
    const t = tex(src, larg / lado, TRECHO * 1.2 / lado), m = new T.Mesh(new T.PlaneGeometry(larg, TRECHO * 1.2, 4, 90), new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.8, roughness: 0.95, ...extra }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, -TRECHO * 0.6 + 14); m.receiveShadow = true; g.add(m); rolar.push({ t, m: lado }); return m;
  };
  faixa(gramaImg, 100, 3.2, -0.04);
  if (L.chao === 'terra') {
    const borda = pintar(256, 512, (c) => { const d = c.createImageData(256, 512); for (let py = 0; py < 512; py++) { const a = (py / 512) * Math.PI * 2, l = 22 + Math.sin(a * 3) * 7 + Math.sin(a * 7 + 1) * 5, q = 22 + Math.sin(a * 2 + 2) * 8 + Math.sin(a * 5) * 5; for (let px = 0; px < 256; px++) { const v = Math.min((px - l) / 26, (256 - q - px) / 26) + (rnd() - 0.5) * 0.5, o = (py * 256 + px) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = Math.max(0, Math.min(255, v * 255)); d.data[o + 3] = 255; } } c.putImageData(d, 0, 0); });
    borda.colorSpace = T.NoColorSpace; borda.wrapS = borda.wrapT = T.RepeatWrapping; borda.repeat.set(1, (TRECHO * 1.2) / 18);
    faixa(terraImg, L.meia * 2 + 2, 3.7, 0, { alphaMap: borda, transparent: true, roughness: cn.chuva ? 0.6 : 0.95 }); rolar.push({ t: borda, m: 18 });
  } else if (L.chao === 'asfalto') {
    if (!L.rodovia) for (const s of [-1, 1]) { faixa(paredeImg, 2.2, 2.2, 0.1, { color: 0x9a9890, map: null, bumpMap: null }, s * (L.meia + 1.2)); }
    faixa(asfaltoImg, L.meia * 2, 3.9, 0, { roughness: cn.chuva ? 0.24 : 0.88, metalness: cn.chuva ? 0.12 : 0, bumpScale: cn.chuva ? 0.7 : 1.4, color: cn.noite < 0.5 ? 0xb4b4b6 : 0xa9abb2 });
  }

  // Tudo que passa pela beira fica em dois trechos iguais que se revezam.
  const bloco = new T.Group(), o3 = new T.Object3D();
  const espalha = (geo: T.BufferGeometry, mat: T.Material, itens: [number, number, number, number?, number?][], sombra = false) => { if (!itens.length) return; const m = new T.InstancedMesh(geo, mat, itens.length); itens.forEach(([x, y, z, ry = 0, e = 1], i) => { o3.position.set(x, y, z); o3.rotation.set(0, ry, 0); o3.scale.setScalar(e); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); }); m.castShadow = sombra; m.frustumCulled = false; bloco.add(m); };
  const seg = (n: number) => Array.from({ length: n }, (_, i) => -((i + 0.5) / n) * TRECHO);
  const branco = new T.MeshStandardMaterial({ color: 0xe4e6ea, roughness: 0.7 }), metal = new T.MeshStandardMaterial({ color: 0xaab2bf, roughness: 0.45, metalness: 0.6 });
  const chaoP = (w: number, l: number) => { const p = new T.PlaneGeometry(w, l); p.rotateX(-Math.PI / 2); return p; };
  if (L.chao === 'asfalto') {
    if (L.rodovia) {
      espalha(chaoP(0.14, 4.6), branco, seg(12).flatMap((z) => [-1, 1].map((s): [number, number, number] => [s * L.meia * 0.31, 0.012, z])));
      espalha(chaoP(0.16, 5), branco, seg(24).flatMap((z) => [-1, 1].map((s): [number, number, number] => [s * (L.meia - 0.35), 0.012, z])));
      espalha(new T.BoxGeometry(0.06, 0.32, 4.02), metal, seg(30).flatMap((z) => [-1, 1].map((s): [number, number, number] => [s * (L.meia + 0.9), 0.62, z])));
      espalha(new T.BoxGeometry(0.12, 0.75, 0.12), metal, seg(30).flatMap((z) => [-1, 1].map((s): [number, number, number] => [s * (L.meia + 0.97), 0.37, z + 2])));
    } else espalha(chaoP(0.13, 2.6), new T.MeshStandardMaterial({ color: 0xe0b23c, roughness: 0.7 }), seg(20).map((z) => [0, 0.012, z]));
  }
  if (L.chao === 'asfalto' || L.lados === 'vila') {
    const p = new T.CylinderGeometry(0.07, 0.11, 7, 8), n = seg(5).flatMap((z, i) => [[(i % 2 ? 1 : -1) * (L.meia + 1.7), z]] as [number, number][]);
    espalha(p, metal, n.map(([x, z]) => [x, 3.5, z])); espalha(new T.BoxGeometry(1.5, 0.1, 0.2), metal, n.map(([x, z]) => [x - Math.sign(x) * 0.7, 6.95, z]));
    const luz = pintar(64, 64, (c) => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,236,190,1)'); q.addColorStop(0.2, 'rgba(255,205,120,.6)'); q.addColorStop(1, 'rgba(255,180,80,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); });
    if (cn.noite > 0.4) for (const [x, z] of n) { const s = new T.Sprite(new T.SpriteMaterial({ map: luz, blending: T.AdditiveBlending, depthWrite: false })); s.scale.setScalar(2.6); s.position.set(x - Math.sign(x) * 1.3, 6.85, z); bloco.add(s); const m = new T.Mesh(chaoP(8, 9), new T.MeshBasicMaterial({ map: luz, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false })); m.position.set(x - Math.sign(x) * 1.6, 0.03, z); bloco.add(m); }
  }
  // Construções.
  const predios = (cid: boolean) => {
    const img = tex(cid ? fachadaImg : casasImg);
    const mats = (cid ? [0xffffff, 0xcfd6e0, 0xe8d3c0, 0xb9c4bd] : [0xffffff, 0xe9e4dc]).map((color) => new T.MeshStandardMaterial({ map: img, bumpMap: img, bumpScale: 2, color, roughness: 0.92, emissive: escuro ? 0xffffff : 0, emissiveMap: escuro ? img : null, emissiveIntensity: escuro ? (cid ? 0.32 : 0.1) : 0 }));
    const telha = new T.MeshStandardMaterial({ color: 0x9a4d30, roughness: 0.9 });
    for (const s of [-1, 1]) { if (L.lados === 'muro' && s < 0) continue; for (let z = -4; z > -TRECHO + 4;) { const w = cid ? 9 + rnd() * 6 : 6.5 + rnd() * 2.5, h = cid ? 8 + rnd() * 16 : 3.1, d = cid ? 9 : 6; if (rnd() < (cid ? 0.9 : 0.72)) { const m = mats[Math.floor(rnd() * mats.length)]; if (cid) { const b = new T.BoxGeometry(d, h, w), uv = b.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(w / 9)), uv.getY(i) * Math.max(1, Math.round(h / 8))); const p = new T.Mesh(b, m); p.position.set(s * (L.meia + 3 + d / 2), h / 2, z - w / 2); bloco.add(p); } else { const bx = new T.BoxGeometry(d, h, w), uq = bx.attributes.uv, qx = rnd() < 0.5 ? 0 : 0.5, qy = rnd() < 0.5 ? 0 : 0.5; for (let i = 0; i < uq.count; i++) uq.setXY(i, qx + 0.004 + uq.getX(i) * 0.492, qy + 0.006 + uq.getY(i) * 0.488); const p = new T.Mesh(bx, m), x = s * (L.meia + 5.5 + rnd() * 2 + d / 2); p.position.set(x, h / 2, z - w / 2); const f = new T.Shape([new T.Vector2(-d / 2 - 0.6, 0), new T.Vector2(d / 2 + 0.6, 0), new T.Vector2(0, 1.7)]), te = new T.Mesh(new T.ExtrudeGeometry(f, { depth: w + 0.8, bevelEnabled: false }), telha); te.position.set(x, h, z - w - 0.4); bloco.add(p, te); } } z -= w + (cid ? 1 + rnd() * 3 : 3 + rnd() * 5); } }
  };
  if (L.lados === 'cidade') predios(true); if (L.lados === 'vila' || (L.lados === 'muro' && L.chao === 'asfalto')) predios(false);
  if (L.lados === 'muro') { const t = tex(paredeImg, TRECHO / 4, 1), m = new T.Mesh(new T.PlaneGeometry(TRECHO, 4.2, 60, 1), new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.5, roughness: 0.9 })); m.rotation.y = Math.PI / 2; m.position.set(-L.meia - 3.6, 2.1, -TRECHO / 2); bloco.add(m); espalha(new T.CylinderGeometry(0.16, 0.16, 4.02, 7).rotateX(Math.PI / 2), metal, seg(30).map((z) => [-L.meia - 3.6, 4.35, z])); }
  // Vegetação em cartões cruzados.
  const mata = L.lados === 'mata' ? 1 : L.lados === 'cidade' ? 0.22 : 0.5;
  ([[palmeiraImg, 7.5, 0.55, 34], [arvoreImg, 7.4, 0.78, 44], [moitaImg, 1.5, 1.25, 60]] as const).forEach(([src, alt, prop, qtd], tipo) => {
    const mat = new T.MeshLambertMaterial({ map: tex(src), alphaTest: 0.45, side: T.DoubleSide }); mat.color.set(1, 0.92, 0.68).multiplyScalar(1.4 + cn.claro * 1.1 + (escuro ? 1 : 0.6));
    const itens: [number, number, number, number, number][] = [];
    for (let i = 0; i < qtd * mata; i++) { const s = rnd() < 0.5 ? -1 : 1; if (L.lados === 'muro' && s < 0) continue; const longe = L.lados === 'cidade' ? 1.9 : L.lados === 'mata' ? (tipo === 2 ? 1.4 : 3) : 13, x = s * (L.meia + longe + (L.rodovia ? 1.5 : 0) + rnd() ** 1.6 * (L.lados === 'cidade' ? 0.4 : 24)), e = 0.7 + rnd() * 0.6, ry = rnd() * 3, z = -rnd() * TRECHO; for (const q of [0, 1.57]) itens.push([x, (alt * e) / 2 - 0.05, z, ry + q, e]); }
    espalha(new T.PlaneGeometry(alt * prop, alt), mat, itens);
  });
  const outro = bloco.clone(); g.add(bloco, outro);
  let chuva: T.LineSegments | null = null;
  if (cn.chuva) { const a: number[] = []; for (let i = 0; i < 700; i++) { const x = (rnd() - 0.5) * 24, y = rnd() * 9, z = -rnd() * 26 + 6; a.push(x, y, z, x + 0.03, y + 0.38, z); } chuva = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(a, 3)), new T.LineBasicMaterial({ color: 0xaec4e6, transparent: true, opacity: 0.28 })); chuva.frustumCulled = false; g.add(chuva); }

  return {
    cn, escuro, sol,
    /** `andou` em metros; `x` é onde está a câmera; `dobra` curva a rua. */
    mover(andou: number, x: number, t: number, dobra = 0) {
      for (const { t: k, m } of rolar) k.offset.y = (andou / m) % 1;
      const z = andou % TRECHO; bloco.position.z = z + 14; outro.position.z = z + 14 - TRECHO;
      horizonte.position.x = x; horizonte.rotation.y = Math.PI / 4 - dobra * 60;
      sol.position.x = x - 7; sol.target.position.x = x;
      if (chuva) { chuva.position.y = -((t / 1000) * 13) % 4.5; chuva.position.x = x * 0.6; }
      curva.value.set(dobra, 0.00013);
    },
    fim() { cena.remove(g); g.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const k of ([] as T.Material[]).concat(m.material ?? [])) { for (const v of Object.values(k)) if (v instanceof T.Texture) v.dispose(); k.dispose(); } }); sol.shadow.map?.dispose(); },
  };
}
export type Mundo = ReturnType<typeof montarMundo>;
