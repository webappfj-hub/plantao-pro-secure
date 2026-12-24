import { DO_AUTOR, outdoor, QUANTOS } from './cartazes';
import asfaltoImg from '@/assets/jogos3d/asfalto.webp';
import terraImg from '@/assets/jogos3d/terra.webp';
import gramaImg from '@/assets/jogos3d/grama.webp';
import fachadaImg from '@/assets/jogos3d/fachada.webp';
import casasImg from '@/assets/jogos3d/casas.webp';
import pisoImg from '@/assets/jogos3d/piso.webp';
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
  /** Nome da cidade nas placas. */
  nome?: string;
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

  // Relevo: o terreno sobe longe da via. Repete a cada trecho, por isso só usa ondas inteiras.
  const relevo = L.lados === 'mata' || L.lados === 'vila', pe = L.meia + (L.lados === 'vila' ? 20 : 7), f1 = rnd() * 6, f2 = rnd() * 6, w1 = (Math.PI * 2) / TRECHO;
  const altura = (x: number, z: number) => { if (!relevo) return 0; const k = Math.min(1, Math.max(0, (Math.abs(x) - pe) / 30)), s = x > 0 ? 1.7 : 0; return k * k * (3 - 2 * k) * (4.6 + 2.6 * Math.sin(z * w1 + f1 + s) + 1.7 * Math.sin(z * w1 * 3 + f2 + s * 2) + Math.sin(z * w1 * 5 + x * 0.2)); };
  if (relevo) for (const [raio, alt, mistura] of [[140, 17, 0.34], [128, 10, 0.5]]) {
    const n = 160, v: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, h = alt * (0.5 + 0.28 * Math.sin(a * 5 + raio) + 0.16 * Math.sin(a * 13 + 1) + 0.07 * Math.sin(a * 41)); v.push(Math.cos(a) * raio, -6, Math.sin(a) * raio, Math.cos(a) * raio, h, Math.sin(a) * raio); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const gm = new T.BufferGeometry(); gm.setAttribute('position', new T.Float32BufferAttribute(v, 3)); gm.setIndex(ix);
    const serra = new T.Mesh(gm, semCurva(new T.MeshBasicMaterial({ color: neblina.clone().lerp(new T.Color(cn.mato[0]), mistura), side: T.DoubleSide, fog: false, toneMapped: false }))); horizonte.add(serra); serra.position.y = -46;
  }

  // Chão em faixas curtas, para dobrar liso na curva.
  const rolar: { t: T.Texture; m: number }[] = [];
  const faixa = (src: string, larg: number, lado: number, y: number, extra: T.MeshStandardMaterialParameters = {}, x = 0) => {
    const t = tex(src, larg / lado, TRECHO * 1.2 / lado), m = new T.Mesh(new T.PlaneGeometry(larg, TRECHO * 1.2, 4, 90), new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.8, roughness: 0.95, ...extra }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, -TRECHO * 0.6 + 14); m.receiveShadow = true; g.add(m); rolar.push({ t, m: lado }); return m;
  };
  const verde = { noite: 0x7d8f86, cidade: 0xa08c78, amanhecer: 0xc2b894, rio: 0xc4a878, dia: 0xc3c79a }[L.cena];
  faixa(gramaImg, 130, 3.2, -0.04, { color: verde });
  // Manchas de terra e capim seco quebram o gramado repetido.
  { const m = pintar(512, 512, (c) => { for (let i = 0; i < 46; i++) { const px = rnd() * 512, py = rnd() * 512, q = 24 + rnd() * 74, tom = i % 3 ? '92,74,44' : '34,46,24'; for (const oy of [-512, 0, 512]) for (const ox of [-512, 0, 512]) { const d = c.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, q); d.addColorStop(0, `rgba(${tom},.5)`); d.addColorStop(1, `rgba(${tom},0)`); c.fillStyle = d; c.fillRect(px + ox - q, py + oy - q, q * 2, q * 2); } } }); m.wrapS = m.wrapT = T.RepeatWrapping; m.repeat.set(4, (TRECHO * 1.2) / 30);
    const p = new T.Mesh(new T.PlaneGeometry(120, TRECHO * 1.2, 4, 90), new T.MeshLambertMaterial({ map: m, transparent: true, depthWrite: false })); p.rotation.x = -Math.PI / 2; p.position.set(0, -0.03, -TRECHO * 0.6 + 14); g.add(p); rolar.push({ t: m, m: 30 }); }
  if (L.chao === 'terra') {
    const borda = pintar(256, 512, (c) => { const d = c.createImageData(256, 512); for (let py = 0; py < 512; py++) { const a = (py / 512) * Math.PI * 2, l = 22 + Math.sin(a * 3) * 7 + Math.sin(a * 7 + 1) * 5, q = 22 + Math.sin(a * 2 + 2) * 8 + Math.sin(a * 5) * 5; for (let px = 0; px < 256; px++) { const v = Math.min((px - l) / 26, (256 - q - px) / 26) + (rnd() - 0.5) * 0.5, o = (py * 256 + px) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = Math.max(0, Math.min(255, v * 255)); d.data[o + 3] = 255; } } c.putImageData(d, 0, 0); });
    borda.colorSpace = T.NoColorSpace; borda.wrapS = borda.wrapT = T.RepeatWrapping; borda.repeat.set(1, (TRECHO * 1.2) / 18);
    faixa(terraImg, L.meia * 2 + 2, 3.7, 0, { alphaMap: borda, transparent: true, roughness: cn.chuva ? 0.6 : 0.95 }); rolar.push({ t: borda, m: 18 });
  } else if (L.chao === 'asfalto') {
    if (!L.rodovia) for (const s of [-1, 1]) { faixa(pisoImg, 2.2, 1.6, 0.14, { color: escuro ? 0xb9b7b4 : 0xd8d4cc }, s * (L.meia + 1.22)); }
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
      espalha(chaoP(0.14, 4.6), branco, seg(12).flatMap((z) => [-1, 1].map((s): [number, number, number] => [s * 1.72, 0.012, z])));
      espalha(chaoP(0.16, 5), branco, seg(24).flatMap((z) => [-1, 1].map((s): [number, number, number] => [s * 5.3, 0.012, z])));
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
  if (relevo) for (const s of [-1, 1]) {
    const nx = 12, nz = 40, v: number[] = [], uv: number[] = [], ix: number[] = [], larg = 52;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = s * (pe - 0.5 + (i / nx) * larg), z = -(j / nz) * TRECHO; v.push(x, altura(x, z) - 0.035, z); uv.push(x / 3.2, -z / 3.2); if (i < nx && j < nz) { const a = j * (nx + 1) + i, b = a + nx + 1; if (s > 0) ix.push(a, a + 1, b, a + 1, b + 1, b); else ix.push(a, b, a + 1, a + 1, b, b + 1); } }
    const gm = new T.BufferGeometry(); gm.setAttribute('position', new T.Float32BufferAttribute(v, 3)); gm.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); gm.setIndex(ix); gm.computeVertexNormals();
    const m = new T.Mesh(gm, new T.MeshStandardMaterial({ map: tex(gramaImg), color: new T.Color(verde).multiplyScalar(0.86), roughness: 1 })); m.receiveShadow = true; bloco.add(m);
  }
  // Capim alto na beira, para a via não terminar em linha reta.
  if (L.lados !== 'cidade') {
    const fio = pintar(256, 128, (c) => { for (let i = 0; i < 90; i++) { const x = 14 + rnd() * 228, h = 40 + rnd() * 80, d = (rnd() - 0.5) * 46, v = 70 + rnd() * 80; c.strokeStyle = `rgb(${v * 0.86},${v},${v * 0.42})`; c.lineWidth = 2 + rnd() * 2.4; c.beginPath(); c.moveTo(x, 128); c.quadraticCurveTo(x + d * 0.2, 128 - h * 0.6, x + d, 128 - h); c.stroke(); } });
    const mt = new T.MeshLambertMaterial({ map: fio, alphaTest: 0.35, side: T.DoubleSide, color: new T.Color(verde).multiplyScalar(escuro ? 1.1 : 1.5) }), itens: [number, number, number, number, number][] = [];
    for (let i = 0; i < 210; i++) { const s = rnd() < 0.5 ? -1 : 1; if (L.lados === 'muro' && s < 0 && rnd() < 0.5) continue; const x = s * (L.meia + (L.rodovia ? 1.2 : L.chao === 'terra' ? 0.7 : 2.6) + rnd() ** 2 * 9), e = 0.6 + rnd() * 0.8; itens.push([x, 0.27 * e + altura(x, 0), -rnd() * TRECHO, rnd() * 3, e]); }
    espalha(new T.PlaneGeometry(1.2, 0.6), mt, itens);
  }
  // Rede elétrica com fios em curva.
  if (L.lados !== 'cidade') {
    const lado = L.meia + (L.rodovia ? 4.4 : 3.4), zs = seg(4), conc = new T.MeshStandardMaterial({ color: 0x8b8a86, roughness: 0.95 });
    espalha(new T.CylinderGeometry(0.1, 0.17, 8.6, 9), conc, zs.map((z) => [lado, 4.3, z]), true); espalha(new T.BoxGeometry(1.9, 0.12, 0.12), conc, zs.map((z) => [lado, 8, z]));
    const fios: number[] = []; for (const z of zs) for (const dx of [-0.85, 0, 0.85]) for (let k = 0; k < 10; k++) for (const q of [k, k + 1]) { const u = q / 10; fios.push(lado + dx, 8.1 - Math.sin(u * Math.PI) * 0.75, z - u * (TRECHO / 4)); }
    bloco.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(fios, 3)), new T.LineBasicMaterial({ color: 0x15171a })));
  }
  if (L.rodovia) {
    const chapa = (w: number, h: number, linhas: string[]) => new T.MeshStandardMaterial({ roughness: 0.6, emissive: 0xffffff, emissiveIntensity: escuro ? 0.5 : 0.08, map: pintar(w, h, (c) => { c.fillStyle = '#0b6b3f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(9, 9, w - 18, h - 18); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; linhas.forEach((l, i) => { c.font = `800 ${i ? 56 : 74}px Archivo, Arial, sans-serif`; c.fillText(l, w / 2, (h * (i + 1)) / (linhas.length + 1), w - 50); }); }) });
    const verso = new T.MeshStandardMaterial({ color: 0x6d747d, roughness: 0.6, metalness: 0.4 });
    const painel = (m: T.MeshStandardMaterial, w: number, h: number, x: number, y: number, z: number) => { m.emissiveMap = m.map; const p = new T.Mesh(new T.BoxGeometry(w, h, 0.08), [verso, verso, verso, verso, m, verso]); p.position.set(x, y, z); bloco.add(p); };
    // Pórtico sobre a pista.
    const zp = -86; espalha(new T.CylinderGeometry(0.17, 0.2, 7.4, 12), metal, [-1, 1].map((s) => [s * (L.meia + 1.5), 3.7, zp]), true);
    for (const y of [6.3, 7.2]) espalha(new T.BoxGeometry(L.meia * 2 + 3.2, 0.13, 0.13), metal, [[0, y, zp]]);
    painel(chapa(560, 230, [(L.nome ?? 'Centro').toUpperCase(), 'CENTRO SOCIOEDUCATIVO']), 5, 2.05, -2.9, 6.5, zp + 0.14); painel(chapa(560, 230, ['BR-364', 'RIO BRANCO']), 5, 2.05, 2.9, 6.5, zp + 0.14);
    painel(chapa(420, 260, ['BR-364', 'km ' + (40 + Math.floor(rnd() * 500))]), 2, 1.25, L.meia + 2.4, 2.7, -34); espalha(new T.CylinderGeometry(0.05, 0.05, 3.2, 8), metal, [[L.meia + 1.8, 1.6, -34.1], [L.meia + 3, 1.6, -34.1]]);
    // Refletivos da defensa.
    espalha(new T.BoxGeometry(0.05, 0.1, 0.09), new T.MeshBasicMaterial({ color: 0xffb21e }), seg(15).flatMap((z) => [-1, 1].map((s): [number, number, number] => [s * (L.meia + 0.85), 0.84, z])));
  }
  if (cn.chuva) espalha(new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2).scale(1, 1, 1.8), new T.MeshStandardMaterial({ color: 0x1a2230, roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.55, depthWrite: false }), Array.from({ length: 16 }, () => [(rnd() - 0.5) * L.meia * 1.8, 0.016, -rnd() * TRECHO, 0, 0.35 + rnd() * 0.7]));
  // Construções.
  const predios = (cid: boolean) => {
    const img = tex(cid ? fachadaImg : casasImg);
    const mats = (cid ? [0xffffff, 0xcfd6e0, 0xe8d3c0, 0xb9c4bd] : [0xffffff, 0xe9e4dc]).map((color) => new T.MeshStandardMaterial({ map: img, bumpMap: img, bumpScale: 2, color, roughness: 0.92, emissive: escuro ? 0xffffff : 0, emissiveMap: escuro ? img : null, emissiveIntensity: escuro ? (cid ? 0.32 : 0.1) : 0 }));
    const telha = new T.MeshStandardMaterial({ color: 0x9a4d30, roughness: 0.9 });
    for (const s of [-1, 1]) { if (L.lados === 'muro' && s < 0) continue; for (let z = -4; z > -TRECHO + 4;) { const w = cid ? 9 + rnd() * 6 : 6.5 + rnd() * 2.5, h = cid ? 8 + rnd() * 16 : 3.1, d = cid ? 9 : 6; if (rnd() < (cid ? 0.9 : 0.72)) { const m = mats[Math.floor(rnd() * mats.length)]; if (cid) { const b = new T.BoxGeometry(d, h, w), uv = b.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(w / 9)), uv.getY(i) * Math.max(1, Math.round(h / 8))); const p = new T.Mesh(b, m); p.position.set(s * (L.meia + 3 + d / 2), h / 2, z - w / 2); bloco.add(p); } else { const bx = new T.BoxGeometry(d, h, w), uq = bx.attributes.uv, qx = rnd() < 0.5 ? 0 : 0.5, qy = rnd() < 0.5 ? 0 : 0.5; for (let i = 0; i < uq.count; i++) uq.setXY(i, qx + 0.004 + uq.getX(i) * 0.492, qy + 0.006 + uq.getY(i) * 0.488); const p = new T.Mesh(bx, m), x = s * (L.meia + 5.5 + rnd() * 2 + d / 2); p.position.set(x, h / 2, z - w / 2); const f = new T.Shape([new T.Vector2(-d / 2 - 0.6, 0), new T.Vector2(d / 2 + 0.6, 0), new T.Vector2(0, 1.7)]), te = new T.Mesh(new T.ExtrudeGeometry(f, { depth: w + 0.8, bevelEnabled: false }), telha); te.position.set(x, h, z - w - 0.4); bloco.add(p, te); } } z -= w + (cid ? 1 + rnd() * 3 : 3 + rnd() * 5); } }
  };
  if (L.lados === 'cidade') predios(true); if (L.lados === 'vila' || (L.lados === 'muro' && L.chao === 'asfalto')) predios(false);
  if (L.lados === 'muro') { const t = tex(paredeImg, TRECHO / 4, 1), m = new T.Mesh(new T.PlaneGeometry(TRECHO, 4.2, 60, 1), new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.5, roughness: 0.9 })); m.rotation.y = Math.PI / 2; m.position.set(-L.meia - 3.6, 2.1, -TRECHO / 2); bloco.add(m); espalha(new T.CylinderGeometry(0.16, 0.16, 4.02, 7).rotateX(Math.PI / 2), metal, seg(30).map((z) => [-L.meia - 3.6, 4.35, z])); }
  // Outdoors na beira da estrada e assinatura do desenvolvedor.
  const placas: { x: number; z: number }[] = [];
  { const cid = L.lados === 'cidade', la = cid ? 3.4 : 6.6, al = cid ? 1.9 : 3.3, n0 = Math.floor(rnd() * QUANTOS);
    [[-1, 0.22, n0], [1, 0.52, DO_AUTOR], [-1, 0.82, n0 + 2]].forEach(([s, k, n]) => { const z = -TRECHO * k, muro = L.lados === 'muro' && s < 0, o = outdoor(n, muro ? 5.6 : la, muro ? 2.8 : al, muro ? 3.7 : cid ? 5.6 : 7.6, escuro), x = s * (L.meia + (muro ? 3.5 : cid ? 1.9 : s > 0 ? 9 : 6.2)); o.position.set(x, 0, z); o.rotation.y = muro ? Math.PI / 2 : -s * 0.3; bloco.add(o); if (!cid && !muro) placas.push({ x, z }); }); }
  // Vegetação em cartões cruzados.
  const mata = L.lados === 'mata' ? 3.1 : L.lados === 'cidade' ? 0.22 : 1.3;
  ([[palmeiraImg, 7.5, 0.55, 34], [arvoreImg, 7.4, 0.78, 44], [moitaImg, 1.5, 1.25, 60]] as const).forEach(([src, alt, prop, qtd], tipo) => {
    const mat = new T.MeshLambertMaterial({ map: tex(src), alphaTest: 0.45, side: T.DoubleSide }); mat.color.set(1, 0.92, 0.68).multiplyScalar(1.4 + cn.claro * 1.1 + (escuro ? 1 : 0.6));
    const itens: [number, number, number, number, number][] = [];
    for (let i = 0; i < qtd * mata; i++) { const s = rnd() < 0.5 ? -1 : 1; if (L.lados === 'muro' && s < 0) continue; const longe = L.lados === 'cidade' ? 1.9 : L.lados === 'mata' ? (tipo === 2 ? 1.4 : 3) : 13, x = s * (L.meia + longe + (L.rodovia ? 1.5 : 0) + rnd() ** 1.6 * (L.lados === 'cidade' ? 0.4 : 36)), e = 0.62 + rnd() * 0.8, ry = rnd() * 3, z = -rnd() * TRECHO; if (tipo < 2 && placas.some((o) => z > o.z - 3 && z < o.z + 26 && Math.abs(x) < Math.abs(o.x) + 5 && x * o.x > 0)) continue; for (const q of [0, 1.57]) itens.push([x, (alt * e) / 2 - 0.08 + altura(x, z), z, ry + q, e]); }
    espalha(new T.PlaneGeometry(alt * prop, alt), mat, itens);
    // Cada árvore com seu tom: mata de verdade não é uma cor só.
    const im = bloco.children[bloco.children.length - 1] as T.InstancedMesh, tom = new T.Color(); if (im?.isInstancedMesh && itens.length) for (let i = 0; i < itens.length; i += 2) { const v = 0.55 + rnd() * 0.5; tom.setRGB(v * (0.92 + rnd() * 0.3), v, v * (0.75 + rnd() * 0.25)); im.setColorAt(i, tom); if (i + 1 < itens.length) im.setColorAt(i + 1, tom); }
  });
  const outro = bloco.clone(); g.add(bloco, outro);
  let chuva: T.LineSegments | null = null;
  if (cn.chuva) { const a: number[] = []; for (let i = 0; i < 700; i++) { const x = (rnd() - 0.5) * 24, y = rnd() * 9, z = -rnd() * 26 + 6; a.push(x, y, z, x + 0.03, y + 0.38, z); } chuva = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(a, 3)), new T.LineBasicMaterial({ color: 0xaec4e6, transparent: true, opacity: 0.28 })); chuva.frustumCulled = false; g.add(chuva); }

  return {
    cn, escuro, sol,
    /** Põe algo parado na beira, que passa junto com o cenário. */
    encostar(o: T.Object3D) { bloco.add(o); outro.add(o.clone()); },
    /** `andou` em metros; `x` é onde está a câmera; `dobra` curva a rua. */
    mover(andou: number, x: number, t: number, dobra = 0) {
      for (const { t: k, m } of rolar) k.offset.y = (andou / m) % 1;
      const z = andou % TRECHO; bloco.position.z = z + 14; outro.position.z = z + 14 - TRECHO;
      horizonte.position.x = x; horizonte.rotation.y = Math.PI / 4 - dobra * 60;
      sol.position.x = x - 7; sol.target.position.x = x;
      if (chuva) { chuva.position.y = -((t / 1000) * 13) % 4.5; chuva.position.x = x * 0.6; }
      curva.value.set(dobra, 0.00013);
    },
    /** Para o retrovisor: leva um dos trechos para trás da viatura enquanto a imagem é tirada. */
    olharAtras(v: boolean) { outro.position.z += (v ? 2 : -2) * TRECHO; },
    fim() { cena.remove(g); g.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const k of ([] as T.Material[]).concat(m.material ?? [])) { for (const v of Object.values(k)) if (v instanceof T.Texture) v.dispose(); k.dispose(); } }); sol.shadow.map?.dispose(); },
  };
}
export type Mundo = ReturnType<typeof montarMundo>;
