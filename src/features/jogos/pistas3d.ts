import publicoImg from '@/assets/jogos2/publico.webp';
import casasImg from '@/assets/jogos3d/casas.webp';
import fachadaImg from '@/assets/jogos3d/fachada.webp';
import palmeiraImg from '@/assets/jogos2/palmeira.webp';
import arvoreImg from '@/assets/jogos2/arvore.webp';
import terraImg from '@/assets/jogos3d/terra.webp';
import gramaImg from '@/assets/jogos3d/grama.webp';
import moitaImg from '@/assets/jogos2/moita.webp';
import { juntarParadas } from './malhas';
import { LEVE, T, pintar, semCurva, tex } from './tres';

/** Lugares de corrida: autódromo, costa, rua fechada, avenida de neon e trilha de barro. */
export type Tema = 'feijo' | 'gp' | 'serra' | 'litoral' | 'rua' | 'neon' | 'trilha';
type Item = [number, number, number, number?, number?];
export interface Canteiro { bloco: T.Group; espalha: (g: T.BufferGeometry, m: T.Material, i: Item[], sombra?: boolean) => void; meia: number; escuro: boolean; chuva: boolean; trecho: number; brasil?: boolean; prova: string; metal: T.Material; branco: T.Material }

const rnd = Math.random, FONTE = 'Archivo, Arial, sans-serif';
const deita = (w: number, l: number, n = 1) => new T.PlaneGeometry(w, l, 1, n).rotateX(-Math.PI / 2);
const repete = (t: T.Texture, x: number, y: number) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 4; return t; };

/** Gente de pé em recortes, tudo numa malha só. Cada ponto é [x, y, z, luz]; `lado` é para onde ela fica virada. */
export function plateia(pontos: [number, number, number, number][], escuro: boolean) {
  const P: number[] = [], U: number[] = [], C: number[] = [], N: number[] = [], I: number[] = [];
  for (const [px, py, pz, claro] of pontos) {
    const k = 0.9 + rnd() * 0.16, lw = 0.54 * k, lh = 2.13 * k, a = (px < 0 ? -1 : 1) * (0.75 + rnd() * 0.3), n = Math.floor(rnd() * 16), cu = (n % 8) / 8, cv = 1 - Math.floor(n / 8) / 2, luz = (0.72 + rnd() * 0.34) * claro, b = P.length / 3, vira = rnd() < 0.5;
    for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(px + Math.sin(a) * lw * u, py + lh * v, pz + Math.cos(a) * lw * u); U.push(cu + ((vira ? -u : u) * 0.49 + 0.5) / 8, cv - (1 - v * 0.985) / 2); C.push(luz, luz, luz); N.push(-0.2, 0.9, 0.38); }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new T.BufferGeometry(); for (const [n, l, k] of [['position', P, 3], ['uv', U, 2], ['color', C, 3], ['normal', N, 3]] as const) g.setAttribute(n, new T.Float32BufferAttribute(l, k)); g.setIndex(I);
  const mt = new T.MeshLambertMaterial({ map: tex(publicoImg), vertexColors: true, alphaTest: 0.45, side: T.DoubleSide, color: escuro ? 0x9aa6bc : 0xffffff });
  // Recorte visto pelas costas recebe a mesma luz da frente, para não virar silhueta na câmera de frente.
  mt.customProgramCacheKey = () => 'plateia'; mt.onBeforeCompile = (q, r) => { T.Material.prototype.onBeforeCompile.call(mt, q, r); q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
  const m = new T.Mesh(g, mt); m.frustumCulled = false; return m;
}

const ANUNCIO = ["FRANC D'NIS", 'CAMPEONATO DE VELOCIDADE', 'DESENVOLVIDO POR FRANC DENIS', 'GRANDE PRÊMIO', "PATROCÍNIO FRANC D'NIS", 'ACPLANTAO.ONLINE'], TOM = ['#ffc22e', '#14285a', '#c8202a', '#f1f0ec', '#0b6b3f', '#10131a'];
/** Faixa de propaganda: uma textura comprida com os seis anúncios da casa. */
const banner = (h: number) => pintar(2048, 80, (c) => { ANUNCIO.forEach((t, i) => { const w = 2048 / 6; c.fillStyle = TOM[i]; c.fillRect(i * w, 0, w, 80); c.fillStyle = i === 0 || i === 3 ? '#10131a' : '#fff'; c.font = `900 ${Math.min(46, 34 + h * 8)}px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, i * w + w / 2, 42, w - 26); }); });

/** Zebra dos dois lados, com a área de escape pintada logo atrás. */
export function zebras(k: Canteiro) {
  const [A, B] = k.brasil ? ['#1f8a45', '#f2c81e'] : ['#c8202a', '#f1f0ec'];
  const z = repete(pintar(64, 256, (c) => { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? B : A; c.fillRect(0, i * 64, 64, 64); } for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(20,20,22,${rnd() * 0.16})`; c.fillRect(rnd() * 64, rnd() * 256, 1 + rnd() * 2, 6 + rnd() * 22); } }), 1, k.trecho / 12);
  const verde = k.brasil || k.escuro ? null : tex(gramaImg, 0.5, k.trecho / 3), tinta = verde ?? repete(pintar(128, 256, (c) => { c.fillStyle = k.brasil ? '#1d4f9c' : '#2c7a48'; c.fillRect(0, 0, 128, 256); for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(${i % 2 ? '10,14,12' : '235,240,235'},${rnd() * 0.13})`; c.fillRect(rnd() * 128, rnd() * 256, 1 + rnd() * 3, 2 + rnd() * 9); } }), 1, k.trecho / 5);
  for (const s of [-1, 1]) {
    const g = new T.PlaneGeometry(1.05, k.trecho, 6, 60).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.cos((p.getX(i) / 1.05) * Math.PI) * 0.055 + 0.012); g.computeVertexNormals();
    const o = new T.Mesh(g, new T.MeshStandardMaterial({ map: z, roughness: k.chuva ? 0.3 : 0.6 })); o.position.set(s * (k.meia + 0.45), 0, -k.trecho / 2); o.receiveShadow = true; k.bloco.add(o);
    const t = new T.Mesh(deita(1.5, k.trecho, 60), new T.MeshStandardMaterial({ map: tinta, roughness: verde ? 1 : k.chuva ? 0.3 : 0.8, color: verde ? 0xb9c983 : 0xffffff })); t.position.set(s * (k.meia + 1.7), 0.011, -k.trecho / 2); t.receiveShadow = true; k.bloco.add(t);
    k.espalha(deita(0.13, 5.02), k.branco, Array.from({ length: 24 }, (_, i) => [s * (k.meia - 0.16), 0.013, -(i + 0.5) * (k.trecho / 24)]));
  }
}

/** Muro baixo com propaganda e alambrado, a `x` metros do meio. */
function muro(k: Canteiro, x: number, h: number, grade = true, arte = banner(h)) {
  const s = Math.sign(x), L = k.trecho, faixa = repete(arte, 2, 1), conc = new T.Mesh(new T.BoxGeometry(0.3, h, L, 1, 1, 60), new T.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.9 })); conc.position.set(x, h / 2, -L / 2); conc.castShadow = true;
  const m = new T.MeshStandardMaterial({ map: faixa, roughness: 0.6 }); if (k.escuro) { m.emissive.set(0xffffff); m.emissiveMap = faixa; m.emissiveIntensity = 0.4; }
  const p = new T.Mesh(new T.PlaneGeometry(L, h - 0.14, 60, 1), m); p.rotation.y = (-s * Math.PI) / 2; p.position.set(x - s * 0.16, h / 2, -L / 2); k.bloco.add(conc, p);
  if (!grade) return;
  const tela = repete(pintar(64, 64, (c) => { c.strokeStyle = 'rgba(205,212,222,.85)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(64, 64); c.moveTo(64, 0); c.lineTo(0, 64); c.stroke(); }), L / 0.7, 4);
  const f = new T.Mesh(new T.PlaneGeometry(L, 2.6, 60, 1), new T.MeshLambertMaterial({ map: tela, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false })); f.rotation.y = Math.PI / 2; f.position.set(x, h + 1.3, -L / 2); k.bloco.add(f);
  k.espalha(new T.CylinderGeometry(0.045, 0.045, 2.7, 7), k.metal, Array.from({ length: 24 }, (_, i) => [x, h + 1.3, -(i + 0.5) * (L / 24)]));
}

/** Bandeira do Brasil num canto do desenho. */
function bandeira(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  c.fillStyle = '#0b8a43'; c.fillRect(x, y, w, h); const mx = x + w / 2, my = y + h / 2, a = w * 0.4, b = h * 0.38; c.fillStyle = '#f7d117'; c.beginPath(); c.moveTo(mx - a, my); c.lineTo(mx, my - b); c.lineTo(mx + a, my); c.lineTo(mx, my + b); c.fill();
  const r = h * 0.2; c.save(); c.beginPath(); c.arc(mx, my, r, 0, 7); c.clip(); c.fillStyle = '#1b3f94'; c.fillRect(mx - r, my - r, r * 2, r * 2); c.strokeStyle = '#fff'; c.lineWidth = r * 0.26; c.beginPath(); c.arc(mx - r * 0.4, my + r * 2.1, r * 2.2, -2.2, -0.9); c.stroke(); c.restore();
}
/** Mureta do Grande Prêmio na serra: o nome do jogo em itálico entre bandeiras. */
const bannerSerra = () => pintar(2048, 96, (c) => { c.fillStyle = '#0d1014'; c.fillRect(0, 0, 2048, 96); ['PERSEGUIÇÃO', "FRANC D'NIS", 'PERSEGUIÇÃO', 'GRANDE PRÊMIO'].forEach((t, i) => { const x = i * 512; bandeira(c, x + 6, 6, 118, 84); c.fillStyle = '#0b6b3f'; c.fillRect(x + 128, 6, 8, 84); c.fillStyle = i % 2 ? '#ffc22e' : '#fff'; c.font = `italic 900 58px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x + 326, 51, 350); }); });

/** Pórtico de treliça sobre a pista, com o nome da prova. */
function portal(k: Canteiro, z: number, texto: string, fundo = '#10131a') {
  const w = k.meia * 2 + 7, m = new T.MeshStandardMaterial({ roughness: 0.55, map: pintar(1536, 128, (c) => { c.fillStyle = fundo; c.fillRect(0, 0, 1536, 128); c.fillStyle = '#10131a'; c.fillRect(0, 0, 150, 128); c.fillRect(1386, 0, 150, 128); for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) { c.fillStyle = '#f4f4f1'; c.fillRect(x * 30, y * 32, 30, 32); c.fillRect(1386 + x * 30, y * 32, 30, 32); } c.fillStyle = fundo === '#10131a' ? '#ffc93c' : '#fff'; c.font = `italic 900 78px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, 768, 68, 1160); }) });
  if (k.escuro) { m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.7; }
  const p = new T.Mesh(new T.BoxGeometry(w, 1.35, 0.5), [k.metal, k.metal, k.metal, k.metal, m, m]); p.position.set(0, 7.1, z); p.castShadow = true; k.bloco.add(p);
  k.espalha(new T.CylinderGeometry(0.2, 0.24, 7.9, 12), k.metal, [-1, 1].map((s) => [s * (w / 2 - 0.3), 3.95, z]), true);
}

/** Autódromo: torre de controle, telão e portal. As arquibancadas ficam em `mundo3d`. */
export function autodromoExtra(k: Canteiro) {
  const b = k.bloco, xt = k.meia + 14, zt = -63, vidro = new T.MeshStandardMaterial({ color: 0x24394a, roughness: 0.12, metalness: 0.7, emissive: k.escuro ? 0xffd9a0 : 0, emissiveIntensity: 0.45 }), casca = new T.MeshStandardMaterial({ color: 0xe9ecf0, roughness: 0.6 }), por = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; b.add(o); return o; };
  // Torre: base com boxes, haste e cabine envidraçada com beiral.
  por(new T.BoxGeometry(9, 4.6, 15), casca, xt, 2.3, zt); por(new T.BoxGeometry(9.1, 1.3, 14.2), vidro, xt, 3.3, zt); por(new T.CylinderGeometry(1.7, 2.1, 11, 20), casca, xt, 9.6, zt); por(new T.CylinderGeometry(3.7, 2.7, 1.2, 20), casca, xt, 15.4, zt); por(new T.CylinderGeometry(4, 3.6, 2.5, 20), vidro, xt, 17.2, zt); por(new T.CylinderGeometry(4.6, 4.4, 0.5, 20), casca, xt, 18.7, zt); por(new T.CylinderGeometry(0.06, 0.1, 5, 8), k.metal, xt, 21.3, zt);
  const nome = por(new T.PlaneGeometry(7.5, 1.6), new T.MeshBasicMaterial({ toneMapped: false, map: pintar(600, 128, (c) => { c.fillStyle = '#14285a'; c.fillRect(0, 0, 600, 128); c.fillStyle = '#fff'; c.font = `italic 900 74px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CONTROLE', 300, 68, 560); }) }), xt - 4.56, 1.4, zt); nome.rotation.y = -Math.PI / 2; nome.castShadow = false;
  // Telão com a classificação e o desenho da pista.
  const tela = pintar(768, 432, (c) => { const g = c.createLinearGradient(0, 0, 768, 432); g.addColorStop(0, '#0d1b3a'); g.addColorStop(1, '#0a0f1c'); c.fillStyle = g; c.fillRect(0, 0, 768, 432); c.fillStyle = '#c8202a'; c.fillRect(0, 0, 768, 74); c.fillStyle = '#fff'; c.font = `italic 900 46px ${FONTE}`; c.textBaseline = 'middle'; c.fillText(k.prova, 24, 40, 720); c.strokeStyle = '#fff'; c.lineWidth = 12; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, r = 92 + 26 * Math.sin(a * 3) + 16 * Math.sin(a * 5 + 1); c.lineTo(590 + Math.cos(a) * r * 1.2, 258 + Math.sin(a) * r); } c.closePath(); c.stroke(); ['Nº 8', 'Nº 27', 'Nº 64', 'Nº 33', 'Nº 91'].forEach((n, i) => { c.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.12)'; c.fillRect(20, 96 + i * 62, 380, 54); c.fillStyle = '#ffc93c'; c.font = `900 34px ${FONTE}`; c.fillText(String(i + 1), 40, 125 + i * 62); c.fillStyle = '#fff'; c.fillText(n, 92, 125 + i * 62); }); });
  const lado = -(k.meia + 12.5), t = por(new T.BoxGeometry(9.4, 5.4, 0.5), [k.metal, k.metal, k.metal, k.metal, new T.MeshBasicMaterial({ map: tela, toneMapped: false }), k.metal] as unknown as T.Material, lado, 7.2, -46); t.rotation.y = 0.5; k.espalha(new T.CylinderGeometry(0.2, 0.24, 5, 10), k.metal, [[lado - 2.6, 2.5, -44.6], [lado + 2.6, 2.5, -47.4]]);
  portal(k, -112, k.prova);
}

/**
 * Serra à beira-mar no fim da tarde: baía com ponte pênsil de um lado, morro com casas coloridas do outro e um túnel no caminho.
 * Devolve a água, que anda sozinha, o que fica no horizonte e o túnel, que passa uma vez a cada volta das placas.
 */
export function serra(k: Canteiro, altura: (x: number, z: number) => number, ceu: T.Color) {
  const L = k.trecho, b = k.bloco, M = k.meia, xe = -(M + 3.3), xd = M + 3.3, longe = new T.Group(), silhueta = (cor: number, m = 0.4) => semCurva(new T.MeshBasicMaterial({ color: new T.Color(cor).lerp(ceu, m), fog: false, toneMapped: false }));
  zebras(k); muro(k, xe, 1.05, true, bannerSerra()); muro(k, xd, 1.15, true, bannerSerra());
  // Encosta de pedra e mato até a água.
  const pedra = new T.MeshStandardMaterial({ color: 0x8a7564, roughness: 1, flatShading: true }), rocha = new T.IcosahedronGeometry(1, 1), pr = rocha.attributes.position; for (let i = 0; i < pr.count; i++) { const x = pr.getX(i), y = pr.getY(i), z = pr.getZ(i), q = 0.82 + 0.3 * Math.abs(Math.sin(x * 5.1 + y * 7.7 + z * 3.3)); pr.setXYZ(i, x * q * 1.3, y * q * 0.75, z * q); } rocha.computeVertexNormals();
  k.espalha(rocha, pedra, Array.from({ length: 34 }, () => [xe - 5 - rnd() * 4.5, 0.1, -rnd() * L, rnd() * 6, 0.5 + rnd() * 1.1]));
  const mar = repete(pintar(512, 512, (c) => { c.fillStyle = '#9aa6a8'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 1000; i++) { const y = rnd() * 512, x = rnd() * 512, w = 16 + rnd() * 70; c.strokeStyle = rnd() > 0.4 ? `rgba(255,226,176,${rnd() * 0.5})` : `rgba(30,48,66,${rnd() * 0.45})`; c.lineWidth = 1 + rnd() * 2.2; for (const d of [-512, 0, 512]) { c.beginPath(); c.moveTo(x + d, y); c.quadraticCurveTo(x + d + w / 2, y - 3 - rnd() * 4, x + d + w, y); c.stroke(); } } }), 9, L / 10);
  const agua = new T.Mesh(deita(130, L, 60), new T.MeshStandardMaterial({ map: mar, color: 0x7d94a6, roughness: 0.16, metalness: 0.35, emissive: 0xff9a4a, emissiveMap: mar, emissiveIntensity: 0.16 })); agua.position.set(xe - 75, 0.012, -L / 2); b.add(agua);
  const pal = new T.MeshLambertMaterial({ map: tex(palmeiraImg), alphaTest: 0.45, side: T.DoubleSide, color: new T.Color(1, 0.86, 0.6).multiplyScalar(2.3) }), alto = 8.5; k.espalha(new T.PlaneGeometry(alto * 0.55, alto), pal, Array.from({ length: 12 }, () => ({ x: xe - 3 - rnd() * 4, z: -rnd() * L, e: 0.75 + rnd() * 0.45, r: rnd() * 3 })).flatMap((p): Item[] => [0, 1.57].map((q) => [p.x, (alto * p.e) / 2 - 0.1, p.z, p.r + q, p.e])));
  // Paredão de pedra cortado no morro.
  const g = new T.PlaneGeometry(L, 4.4, 60, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) / 4.4 + 0.5, u = (x / L) * Math.PI * 2; p.setZ(i, -y * 1.7 + 0.55 * Math.sin(u * 9 + y * 5) * Math.sin(u * 23 + y * 11) + 0.3 * Math.sin(u * 41 + y * 17)); p.setY(i, p.getY(i) + y * 0.8 * Math.sin(u * 5)); } const gp = g.toNonIndexed(); gp.computeVertexNormals();
  const par = new T.Mesh(gp, new T.MeshStandardMaterial({ map: tex(terraImg, L / 7, 1), color: 0xb9a08c, roughness: 1, side: T.DoubleSide })); par.rotation.y = -Math.PI / 2; par.position.set(M + 9.4, 2, -L / 2); par.receiveShadow = true; b.add(par);
  // Casas coloridas subindo o morro.
  const casas = tex(casasImg), telha = new T.MeshStandardMaterial({ color: 0xa8583a, roughness: 0.9 }), tons = [0xe58a5a, 0xf0c46a, 0x7fb3b8, 0xe9dcc6, 0xc9685a, 0x9dbb8a].map((c) => new T.MeshStandardMaterial({ map: casas, color: c, roughness: 0.95, emissive: 0xffb35c, emissiveMap: casas, emissiveIntensity: 0.12 }));
  for (let i = 0, n = LEVE ? 20 : 34; i < n; i++) {
    const f = i % 3, x = M + 15 + f * 9 + rnd() * 3, z = -((i + 0.5) / n) * L, w = 4.6 + rnd() * 2, h = rnd() < 0.45 ? 5.6 : 3.2, y = altura(x - 2, z) - 0.6, c = new T.BoxGeometry(4.6, h, w), uv = c.attributes.uv, qx = rnd() < 0.5 ? 0 : 0.5, qy = rnd() < 0.5 ? 0 : 0.5; for (let j = 0; j < uv.count; j++) uv.setXY(j, qx + 0.004 + uv.getX(j) * 0.492, qy + 0.006 + uv.getY(j) * 0.488);
    const o = new T.Mesh(c, tons[i % 6]); o.position.set(x, y + h / 2, z); const t = new T.Mesh(new T.BoxGeometry(5.1, 0.26, w + 0.5), telha); t.position.set(x, y + h + 0.1, z); t.rotation.z = -0.1; b.add(o, t);
  }
  // Torcida num degrau de concreto entre a mureta e o paredão.
  const pts: [number, number, number, number][] = [], deg = new T.MeshStandardMaterial({ color: 0x9a948c, roughness: 0.9 }); for (let f = 0; f < 3; f++) { const h = 0.8 + f * 0.55, x = M + 5 + f, o = new T.Mesh(new T.BoxGeometry(1, h, 40, 1, 1, 16), deg); o.position.set(x, h / 2, -86); b.add(o); for (let i = 0; i < 54; i++) if (rnd() > 0.14) pts.push([x, h, -105.6 + i * 0.73, 1 - f * 0.05]); } b.add(plateia(pts, false));
  // Setas de curva.
  const seta = pintar(128, 128, (c) => { c.fillStyle = '#10131a'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#ffc22e'; c.lineWidth = 24; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(84, 14); c.lineTo(42, 64); c.lineTo(84, 114); c.stroke(); }), ms = new T.MeshStandardMaterial({ map: seta, roughness: 0.6, emissive: 0xffffff, emissiveMap: seta, emissiveIntensity: 0.25 });
  for (const z of [-20, -30, -40]) { const o = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), ms); o.position.set(M + 2.7, 1.9, z); b.add(o); k.espalha(new T.CylinderGeometry(0.04, 0.04, 1.5, 7), k.metal, [[M + 2.7, 0.75, z - 0.05]]); }
  portal(k, -112, k.prova, '#0b6b3f');

  // Horizonte: ponte pênsil, orla de prédios, morros com a igreja no alto e o dirigível.
  const aco = silhueta(0x2a2f3c, 0.12), por = (gm: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, ry = 0) => { const o = new T.Mesh(gm, m); o.position.set(x, y, z); o.rotation.y = ry; longe.add(o); return o; };
  const A = new T.Vector3(-138, 9, -96), B = new T.Vector3(-26, 9, -160), d = B.clone().sub(A), compr = d.length(), ang = Math.atan2(-d.z, d.x), no = (u: number, y: number) => A.clone().addScaledVector(d, u).setY(y), cabo = (us: number[], f: (u: number) => number) => new T.TubeGeometry(new T.CatmullRomCurve3(us.map((u) => no(u, f(u)))), 24, 0.32, 5), meio = no(0.5, 9);
  por(new T.BoxGeometry(compr, 1.1, 3), aco, meio.x, 9, meio.z, ang); for (const u of [0.24, 0.76]) for (const q of [-1.6, 1.6]) { const o = no(u, 0); por(new T.BoxGeometry(1.7, 34, 1.3), aco, o.x + Math.sin(ang) * q, 14, o.z + Math.cos(ang) * q, ang); } for (const u of [0.24, 0.76]) { const o = no(u, 0); for (const y of [16, 23, 30]) por(new T.BoxGeometry(1.4, 1.2, 4), aco, o.x, y, o.z, ang); }
  const cat = (u: number) => 11 + 19.5 * ((u - 0.5) / 0.26) ** 2, us = (a: number, q: number) => Array.from({ length: 9 }, (_, i) => a + ((q - a) * i) / 8); longe.add(new T.Mesh(cabo(us(0.24, 0.76), cat), aco), new T.Mesh(cabo(us(0, 0.24), (u) => 9.5 + 21 * (u / 0.24) ** 1.3), aco), new T.Mesh(cabo(us(0.76, 1), (u) => 9.5 + 21 * ((1 - u) / 0.24) ** 1.3), aco));
  for (let i = 1; i < 30; i++) { const u = i / 30, y = u < 0.24 ? 9.5 + 21 * (u / 0.24) ** 1.3 : u > 0.76 ? 9.5 + 21 * ((1 - u) / 0.24) ** 1.3 : cat(u), o = no(u, 0); if (y > 10.5) por(new T.BoxGeometry(0.24, y - 9, 0.24), aco, o.x, (y + 9) / 2, o.z); }
  let s = 11; const q = () => (s = (s * 16807) % 2147483647) / 2147483647, janelas = pintar(128, 256, (c) => { c.fillStyle = '#b3a096'; c.fillRect(0, 0, 128, 256); for (let y = 4; y < 252; y += 8) for (let x = 4; x < 124; x += 9) { c.fillStyle = q() < 0.2 ? '#ffe0a0' : '#8d8288'; c.fillRect(x, y, 5, 4); } }), predio = semCurva(new T.MeshBasicMaterial({ map: janelas, color: new T.Color(0x9a7f7a).lerp(ceu, 0.42), fog: false, toneMapped: false }));
  for (let i = 0; i < 30; i++) { const a = -0.24 + (i / 30) * 0.5, r = 150 + q() * 14, h = 7 + q() ** 2 * 17; por(new T.BoxGeometry(2.6 + q() * 3.4, h, 4), predio, Math.sin(a) * r, h / 2 - 3, -Math.cos(a) * r, -a); }
  const morro = (x: number, z: number, r: number, h: number, cor: number, m: number) => { const n = new T.ConeGeometry(r, h, 40, 8), v = n.attributes.position; for (let i = 0; i < v.count; i++) { const t = v.getY(i) / h + 0.5, a = Math.atan2(v.getZ(i), v.getX(i)), e = Math.sqrt(Math.max(0, 1 - t * t)) / Math.max(0.04, 1 - t), w = 1 + 0.1 * Math.sin(a * 7 + x) + 0.05 * Math.sin(a * 17); if (t < 0.99) { v.setX(i, v.getX(i) * e * w * 0.9); v.setZ(i, v.getZ(i) * e * w * 0.9); } } por(n, silhueta(cor, m), x, h / 2 - 5, z); };
  morro(-14, -186, 46, 30, 0x5d6a52, 0.55); morro(30, -178, 44, 42, 0x56654a, 0.45); morro(40, -150, 34, 40, 0x4d5c3c, 0.26);
  const pal2 = silhueta(0xd9b98c, 0.2), cup = silhueta(0x8d7a5e, 0.2); por(new T.BoxGeometry(13, 8, 9), pal2, 40, 38, -150); por(new T.CylinderGeometry(3.6, 3.9, 5, 16), pal2, 41, 44, -150); por(new T.SphereGeometry(3.8, 18, 10, 0, 6.3, 0, 1.57), cup, 41, 46.4, -150); por(new T.CylinderGeometry(0.3, 0.5, 4, 6), cup, 41, 51.6, -150); for (const x of [34.4, 38]) { por(new T.BoxGeometry(2.4, 14, 2.4), pal2, x, 41, -145.6); por(new T.ConeGeometry(1.9, 3.4, 4).rotateY(0.785), cup, x, 49.7, -145.6); }
  const nome = pintar(512, 128, (c) => { c.fillStyle = '#e9ecef'; c.fillRect(0, 0, 512, 128); for (const x of [128, 384]) { c.fillStyle = '#14285a'; c.font = `italic 900 40px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText("FRANC D'NIS", x, 66, 210); } }), balao = new T.Mesh(new T.SphereGeometry(4, 24, 14).scale(2.4, 0.86, 0.86), semCurva(new T.MeshBasicMaterial({ map: nome, color: 0xe8d6c6, fog: false, toneMapped: false }))); balao.position.set(-34, 47, -120); balao.rotation.y = -0.35; longe.add(balao); for (const r of [0, 1.57]) { const o = new T.Mesh(new T.BoxGeometry(2.6, 4.6, 0.2), silhueta(0x7d8794, 0.2)); o.position.set(-25.5, 47, -117); o.rotation.set(r, -0.35, 0); longe.add(o); }
  juntarParadas(longe);

  // Túnel de concreto com fitas de luz, coberto pelo morro.
  const C = 42, tunel = new T.Group(), arco = (w: number, h: number) => (u: number): [number, number] => { const a = Math.PI * u; return [Math.cos(a) * w, Math.sin(a) ** 0.62 * h]; }, casca = (f: (u: number) => [number, number], m: T.Material) => { const nu = 24, nz = 20, P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nu; i++) { const [x, y] = f(i / nu); P.push(x, y, (j / nz) * C); U.push((i / nu) * 6, (j / nz) * 12); if (i < nu && j < nz) { const o = j * (nu + 1) + i; I.push(o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1); } } const n = new T.BufferGeometry(); n.setAttribute('position', new T.Float32BufferAttribute(P, 3)); n.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); n.setIndex(I); n.computeVertexNormals(); const o = new T.Mesh(n, m); tunel.add(o); return o; };
  const w = M + 3, conc = pintar(128, 128, (c) => { c.fillStyle = '#8f8a84'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${i % 2 ? '30,28,26' : '230,225,215'},${rnd() * 0.12})`; c.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 5, 1 + rnd() * 5); } c.fillStyle = 'rgba(20,18,16,.5)'; c.fillRect(0, 0, 128, 3); c.fillRect(0, 0, 3, 128); }); conc.wrapS = conc.wrapT = T.RepeatWrapping;
  casca(arco(w, 6.3), new T.MeshStandardMaterial({ map: conc, roughness: 0.85, side: T.DoubleSide, emissive: 0xff9a3c, emissiveMap: conc, emissiveIntensity: 0.5 })); casca(arco(w + 11, 14), new T.MeshStandardMaterial({ map: tex(gramaImg, 1, 1), color: 0x9aa06a, roughness: 1, side: T.DoubleSide }));
  for (const [i, u] of [0.16, 0.34, 0.66, 0.84].entries()) { const [x, y] = arco(w - 0.12, 6.2)(u); for (let j = 0; j < 12; j++) { const o = new T.Mesh(new T.BoxGeometry(0.16, 0.12, 2.3), new T.MeshBasicMaterial({ color: [0xff3f86, 0xffc873, 0xffc873, 0x35d6ff][i], toneMapped: false })); o.position.set(x, y - 0.05, 1.8 + j * 3.5); tunel.add(o); } }
  // Boca do túnel, dos dois lados: chapa de concreto com o vão recortado.
  const boca = new T.Shape([new T.Vector2(-w - 5, 0), new T.Vector2(w + 5, 0), new T.Vector2(w + 4, 9.4), new T.Vector2(-w - 4, 9.4)]), vao = new T.Path(); for (let i = 0; i <= 24; i++) { const [x, y] = arco(w, 6.3)(i / 24); if (i) vao.lineTo(x, y); else vao.moveTo(x, y); } boca.holes.push(vao);
  const face = new T.ExtrudeGeometry(boca, { depth: 0.9, bevelEnabled: false }), mf = new T.MeshStandardMaterial({ color: 0xa79c90, roughness: 0.9 }); for (const z of [0, C - 0.9]) { const o = new T.Mesh(face, mf); o.position.z = z; tunel.add(o); }
  const placa = pintar(1024, 128, (c) => { c.fillStyle = '#0b6b3f'; c.fillRect(0, 0, 1024, 128); c.fillStyle = '#fff'; c.font = `italic 900 84px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TÚNEL DA SERRA', 512, 68, 960); }), pl = new T.Mesh(new T.PlaneGeometry(9.6, 1.2), new T.MeshBasicMaterial({ map: placa, toneMapped: false })); pl.position.set(0, 7.9, C + 0.02); tunel.add(pl);
  juntarParadas(tunel); return { mar, longe, tunel };
}

/** Costa: areia e mar de um lado, encosta e arquibancada pequena do outro. Devolve a textura da água, que anda sozinha. */
export function litoral(k: Canteiro) {
  const L = k.trecho, b = k.bloco, x0 = -(k.meia + 2.6);
  zebras(k); muro(k, x0 - 0.6, 0.62, false); muro(k, k.meia + 3.7, 1.05);
  const areia = repete(pintar(256, 256, (c) => { c.fillStyle = '#d6bd8c'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 4200; i++) { const v = rnd(); c.fillStyle = v > 0.5 ? `rgba(255,246,220,${v * 0.25})` : `rgba(120,92,52,${v * 0.4})`; c.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2); } }), 4, L / 4);
  const a = new T.Mesh(deita(10, L, 60), new T.MeshStandardMaterial({ map: areia, roughness: 1, color: k.escuro || k.chuva ? 0xa8a49a : 0xffffff })); a.position.set(x0 - 5.6, 0.004, -L / 2); a.receiveShadow = true; b.add(a);
  // Mar em faixas de azul, com brilho de sol e a espuma chegando na areia.
  const mar = repete(pintar(512, 512, (c) => { c.fillStyle = '#7fa9b4'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { const y = rnd() * 512, x = rnd() * 512, w = 20 + rnd() * 80; c.strokeStyle = rnd() > 0.45 ? `rgba(225,245,250,${rnd() * 0.32})` : `rgba(10,52,78,${rnd() * 0.4})`; c.lineWidth = 1 + rnd() * 2.4; for (const d of [-512, 0, 512]) { c.beginPath(); c.moveTo(x + d, y); c.quadraticCurveTo(x + d + w / 2, y - 4 - rnd() * 5, x + d + w, y); c.stroke(); } } }), 9, L / 11);
  const agua = new T.Mesh(deita(130, L, 60), new T.MeshStandardMaterial({ map: mar, color: k.chuva ? 0x5d7c88 : 0x2f9cc0, roughness: 0.14, metalness: 0.2 })); agua.position.set(x0 - 75, 0.012, -L / 2); b.add(agua);
  const esp = pintar(128, 512, (c) => { for (let y = 0; y < 512; y += 2) { const m = 64 + Math.sin((y / 512) * Math.PI * 4) * 22 + Math.sin((y / 512) * Math.PI * 14) * 7; const g = c.createLinearGradient(m - 36, 0, m + 16, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, `rgba(255,255,255,${0.55 + rnd() * 0.35})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, y, 128, 2); } }); repete(esp, 1, L / 30);
  const e = new T.Mesh(deita(6, L, 60), new T.MeshBasicMaterial({ map: esp, transparent: true, depthWrite: false, opacity: 0.9 })); e.position.set(x0 - 10, 0.03, -L / 2); b.add(e);
  // Palmeiras na areia e barracas de praia.
  const pal = new T.MeshLambertMaterial({ map: tex(palmeiraImg), alphaTest: 0.45, side: T.DoubleSide, color: new T.Color(1, 0.95, 0.75).multiplyScalar(k.chuva ? 1.8 : 3) }), alto = 8; k.espalha(new T.PlaneGeometry(alto * 0.55, alto), pal, Array.from({ length: 16 }, () => ({ x: x0 - 2.4 - rnd() * 5, z: -rnd() * L, e: 0.7 + rnd() * 0.5, r: rnd() * 3 })).flatMap((p): Item[] => [0, 1.57].map((q) => [p.x, (alto * p.e) / 2 - 0.1, p.z, p.r + q, p.e])));
  [0xc8202a, 0xf2c81e, 0x1f6fc4].forEach((cor, i) => { const m = new T.MeshStandardMaterial({ color: cor, roughness: 0.7, side: T.DoubleSide }), z = [-18, -61, -97][i]; k.espalha(new T.ConeGeometry(1.5, 0.7, 10, 1, true), m, [[x0 - 4.5, 2.3, z], [x0 - 7, 2.3, z - 4]]); k.espalha(new T.CylinderGeometry(0.03, 0.03, 2.3, 6), k.branco, [[x0 - 4.5, 1.15, z], [x0 - 7, 1.15, z - 4]]); });
  if (!LEVE) for (const [x, z, w] of [[-62, -35, 5], [-88, -90, 8]]) { const casco = new T.Mesh(new T.BoxGeometry(w * 0.4, 1.3, w), k.branco), vela = new T.Mesh(new T.ConeGeometry(w * 0.4, w * 1.5, 3), new T.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.8 })); casco.position.set(x, 0.6, z); vela.position.set(x, w * 0.85 + 1, z); vela.scale.z = 0.12; b.add(casco, vela); }
  // Degraus com torcida, do lado do morro.
  const xa = k.meia + 5.2, deg = new T.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.9 }), pts: [number, number, number, number][] = []; for (let f = 0; f < 4; f++) { const h = 0.7 + f * 0.5, o = new T.Mesh(new T.BoxGeometry(0.95, h, 34, 1, 1, 14), deg); o.position.set(xa + f * 0.95, h / 2, -78); b.add(o); for (let i = 0; i < 48; i++) if (rnd() > 0.15) pts.push([xa + f * 0.95, h, -95 + i * 0.7, 1 - f * 0.04]); } for (let i = 0; i < 40; i++) pts.push([xa + rnd() * 1.6, 0.02, -4 - rnd() * 44, 1]); b.add(plateia(pts, k.escuro));
  portal(k, -104, k.prova, '#14285a'); return mar;
}

/** Grade de contenção com faixa, e a torcida atrás dela. */
export function torcida(k: Canteiro) {
  const L = k.trecho, b = k.bloco;
  const faixa = repete(banner(1), 2.5, 1), mf = new T.MeshStandardMaterial({ map: faixa, roughness: 0.7, side: T.DoubleSide }); for (const s of [-1, 1]) { const x = s * (k.meia + 2.7), p = new T.Mesh(new T.PlaneGeometry(L, 0.86, 60, 1), mf); p.rotation.y = (-s * Math.PI) / 2; p.position.set(x, 0.56, -L / 2); b.add(p); k.espalha(new T.CylinderGeometry(0.03, 0.03, 1.15, 6), k.metal, Array.from({ length: 40 }, (_, i) => [x + s * 0.03, 0.57, -(i + 0.5) * 3])); const t = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, L, 6, 40).rotateX(Math.PI / 2), k.metal); t.position.set(x + s * 0.03, 1.12, -L / 2); b.add(t); }
  const pts: [number, number, number, number][] = []; for (const s of [-1, 1]) for (let i = 0; i < (LEVE ? 90 : 170); i++) pts.push([s * (k.meia + 3.3 + rnd() ** 1.5 * 2.4), 0.02, -rnd() * L, 1]); b.add(plateia(pts, k.escuro));
}

/** Rua de cidade pequena fechada para a prova: casas de cor viva, palmeiras, grades e gente na calçada. */
export function rua(k: Canteiro) {
  const L = k.trecho, b = k.bloco, img = tex(casasImg); k.brasil = true; zebras(k);
  const cores = [0xf2c14e, 0xe8765a, 0x6fb7d8, 0x86c28b, 0xf0e4cf, 0xd98fb0, 0x5f9fc9, 0xf39b4a], mats = cores.map((c) => new T.MeshStandardMaterial({ map: img, bumpMap: img, bumpScale: 2, color: new T.Color(c).lerp(new T.Color(0xffffff), 0.12), roughness: 0.92, emissive: k.escuro ? 0xffffff : 0, emissiveMap: k.escuro ? img : null, emissiveIntensity: k.escuro ? 0.16 : 0 })), telha = new T.MeshStandardMaterial({ color: 0xa8512f, roughness: 0.9 }), laje = new T.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.9 });
  for (const s of [-1, 1]) for (let z = -1, n = s > 0 ? 0 : 3; z > -L + 6; n++) {
    const w = 7 + rnd() * 3, h = rnd() < 0.3 ? 5.8 : 3.4, d = 7, g = new T.BoxGeometry(d, h, w), uv = g.attributes.uv, qx = rnd() < 0.5 ? 0 : 0.5, qy = rnd() < 0.5 ? 0 : 0.5; for (let i = 0; i < uv.count; i++) uv.setXY(i, qx + 0.004 + uv.getX(i) * 0.492, qy + 0.006 + uv.getY(i) * 0.488);
    const x = s * (k.meia + 6.4 + d / 2), o = new T.Mesh(g, mats[n % mats.length]); o.position.set(x, h / 2, z - w / 2); o.castShadow = o.receiveShadow = true; b.add(o);
    if (h > 4) { const t = new T.Mesh(new T.BoxGeometry(d + 0.5, 0.5, w + 0.2), laje); t.position.set(x, h + 0.25, z - w / 2); b.add(t); } else { const f = new T.Shape([new T.Vector2(-d / 2 - 0.6, 0), new T.Vector2(d / 2 + 0.6, 0), new T.Vector2(0, 1.7)]), t = new T.Mesh(new T.ExtrudeGeometry(f, { depth: w + 0.5, bevelEnabled: false }), telha); t.position.set(x, h, z - w - 0.25); t.castShadow = true; b.add(t); }
    z -= w + 0.7 + rnd() * 1.2;
  }
  torcida(k);
  // Palmeiras em fila e bandeirinhas atravessando a rua.
  const alto = 9, pal = new T.MeshLambertMaterial({ map: tex(palmeiraImg), alphaTest: 0.45, side: T.DoubleSide, color: new T.Color(1, 0.95, 0.72).multiplyScalar(3.2) }); k.espalha(new T.PlaneGeometry(alto * 0.55, alto), pal, Array.from({ length: 16 }, (_, i) => i).flatMap((i): Item[] => [0, 1.57].map((q) => [(i % 2 ? 1 : -1) * (k.meia + 5.6), alto / 2 - 0.1, -4 - i * 7.4, i + q, 0.8 + (i % 3) * 0.12])));
  const tri = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.4, 0], 3)); tri.setIndex([0, 1, 2]); tri.computeVertexNormals(); [0x1f8a45, 0xf2c81e, 0x1d4f9c, 0xf4f4f1].forEach((cor, q) => k.espalha(tri, new T.MeshBasicMaterial({ color: cor, side: T.DoubleSide }), [-16, -40, -64, -88].flatMap((z) => Array.from({ length: 44 }, (_, i) => i).filter((i) => i % 4 === q).map((i): Item => { const u = i / 43; return [(u - 0.5) * 24, 6.6 - Math.sin(u * Math.PI) * 1.2, z]; }))));
  portal(k, -108, k.prova, '#0b6b3f');
}

/** Avenida à noite: prédios com letreiros, fitas de luz e o reflexo delas no asfalto. */
export function neon(k: Canteiro, corrida: boolean) {
  const L = k.trecho, b = k.bloco, img = tex(fachadaImg), luzes = [0xff2f8e, 0x24d6ff, 0xffb52e, 0x9a5bff, 0x35e08a], CSS = luzes.map((c) => `#${c.toString(16).padStart(6, '0')}`);
  const mats = [0x5f79c4, 0x8a5fc0, 0x4f86a8].map((color) => new T.MeshStandardMaterial({ map: img, color, roughness: 0.8, emissiveMap: img, emissive: new T.Color(color).lerp(new T.Color(0xffffff), 0.35), emissiveIntensity: 0.4 })), fita = luzes.map((color) => new T.MeshBasicMaterial({ color, toneMapped: false }));
  const loja = pintar(512, 128, (c) => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(1, '#8a8a94'); c.fillStyle = g; c.fillRect(0, 0, 512, 128); c.fillStyle = 'rgba(12,10,24,.55)'; for (let i = 0; i < 26; i++) { const h = 14 + rnd() * 46; c.fillRect(rnd() * 500, 128 - h, 8 + rnd() * 26, h); } c.fillStyle = 'rgba(12,10,24,.9)'; for (let i = 0; i <= 6; i++) c.fillRect(i * 84, 0, 6, 128); c.fillRect(0, 0, 512, 8); });
  const nomes = ['24 HORAS', 'PLANTÃO', 'CAFÉ', 'RONDA', 'HOTEL', 'OFICINA', 'LANCHES', 'CINEMA'];
  const letreiro = (t: string, cor: string) => pintar(128, 512, (c) => { c.fillStyle = '#080a12'; c.fillRect(0, 0, 128, 512); c.strokeStyle = cor; c.shadowColor = cor; c.shadowBlur = 16; c.lineWidth = 7; c.strokeRect(12, 12, 104, 488); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const p = Math.min(80, 460 / t.length); c.font = `900 ${p}px ${FONTE}`; [...t].forEach((l, i) => c.fillText(l, 64, 256 + (i - (t.length - 1) / 2) * p)); });
  const brilho = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  let n = 0; for (const s of [-1, 1]) for (let z = -1; z > -L + 6;) {
    const w = 10 + rnd() * 6, h = 12 + rnd() * 20, d = 10, g = new T.BoxGeometry(d, h, w), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(w / 9)), uv.getY(i) * Math.max(1, Math.round(h / 8)));
    const x = s * (k.meia + 6 + d / 2), o = new T.Mesh(g, mats[n % 3]); o.position.set(x, h / 2, z - w / 2); b.add(o); const q = n % 5, f = s * (k.meia + 5.95);
    for (const y of [3.6, h - 0.3]) { const t = new T.Mesh(new T.BoxGeometry(0.12, 0.13, w), fita[(q + (y > 4 ? 2 : 0)) % 5]); t.position.set(f, y, z - w / 2); b.add(t); }
    const vitrine = new T.Mesh(new T.PlaneGeometry(w - 1.6, 2.5), new T.MeshBasicMaterial({ map: loja, color: new T.Color(luzes[q]).lerp(new T.Color(0xfff0d8), 0.35) })); vitrine.rotation.y = (-s * Math.PI) / 2; vitrine.position.set(f, 1.6, z - w / 2); b.add(vitrine);
    const l = new T.Mesh(new T.BoxGeometry(1.5, 6, 0.24), [fita[q], fita[q], fita[q], fita[q], new T.MeshBasicMaterial({ map: letreiro(nomes[n % nomes.length], CSS[q]), toneMapped: false }), fita[q]]); l.position.set(f - s * 0.9, 7.6, z - 1); b.add(l);
    // Reflexo comprido no chão, mais forte com chuva.
    const r = new T.Mesh(deita(11, w * 0.9, 8), new T.MeshBasicMaterial({ color: luzes[q], transparent: true, opacity: k.chuva ? 0.55 : 0.3, blending: T.AdditiveBlending, depthWrite: false, map: brilho })); r.position.set(s * (k.meia - 1.6), 0.02, z - w / 2); b.add(r);
    n++; z -= w + 0.8 + rnd() * 2;
  }
  if (corrida) { zebras(k); muro(k, -(k.meia + 2.9), 1, false); muro(k, k.meia + 2.9, 1, false); portal(k, -100, k.prova, '#7a1fd1'); const pts: [number, number, number, number][] = []; for (const s of [-1, 1]) for (let i = 0; i < 80; i++) pts.push([s * (k.meia + 3.6 + rnd() * 1.6), 0.02, -rnd() * L, 1]); b.add(plateia(pts, true)); }
  // Arcos de luz sobre a pista.
  for (const [i, z] of [-28, -72].entries()) { const w = k.meia + 4.6, t = new T.Mesh(new T.TorusGeometry(w, 0.09, 8, 48, Math.PI), fita[i ? 1 : 0]); t.scale.y = 0.62; t.position.set(0, 0.1, z); b.add(t); }
}

/** Trilha: barro com sulcos e poças, mata fechada, cerca de madeira e fita de prova. */
export function trilha(k: Canteiro) {
  const L = k.trecho, b = k.bloco;
  const sulco = repete(pintar(512, 512, (c) => { for (let i = 0; i < 9; i++) { const x = 60 + rnd() * 392; c.strokeStyle = `rgba(52,30,16,${0.22 + rnd() * 0.2})`; c.lineWidth = 9 + rnd() * 12; c.beginPath(); for (let y = -10; y <= 522; y += 16) c.lineTo(x + Math.sin((y / 512) * Math.PI * 2 + i) * 20, y); c.stroke(); } for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(${i % 2 ? '40,24,12' : '210,170,120'},${rnd() * 0.3})`; c.beginPath(); c.ellipse(rnd() * 512, rnd() * 512, 2 + rnd() * 4, 1 + rnd() * 3, rnd() * 3, 0, 7); c.fill(); } }), 1, L / 14);
  const poca = pintar(128, 128, (c) => { for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, x = 64 + Math.cos(a) * (18 + rnd() * 14), y = 64 + Math.sin(a) * (18 + rnd() * 14), q = 16 + rnd() * 14, g = c.createRadialGradient(x, y, q * 0.4, x, y, q); g.addColorStop(0, 'rgba(66,46,32,.75)'); g.addColorStop(1, 'rgba(66,46,32,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); } });
  const s0 = new T.Mesh(deita(k.meia * 1.9, L, 60), new T.MeshStandardMaterial({ map: sulco, transparent: true, depthWrite: false, roughness: 0.8 })); s0.position.set(0, 0.012, -L / 2); s0.receiveShadow = true; b.add(s0);
  k.espalha(new T.PlaneGeometry(2, 3.8).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: poca, roughness: 0.05, metalness: 0.35, transparent: true, opacity: 0.9, depthWrite: false }), Array.from({ length: 15 }, () => [(rnd() - 0.5) * k.meia * 1.7, 0.02, -rnd() * L, 0, 0.35 + rnd() * 0.8]));
  const pau = new T.MeshStandardMaterial({ color: 0x7a5a3c, roughness: 0.95 }), casca = new T.MeshStandardMaterial({ color: 0x4f3d2c, roughness: 1 }), n = 30;
  for (const s of [-1, 1]) { k.espalha(new T.CylinderGeometry(0.07, 0.085, 1.25, 7), pau, Array.from({ length: n }, (_, i) => [s * (k.meia + 1), 0.6, -(i + 0.5) * (L / n)]), true); for (const y of [0.55, 1]) k.espalha(new T.BoxGeometry(0.05, 0.11, L / n + 0.05), pau, Array.from({ length: n }, (_, i) => [s * (k.meia + 0.93), y, -(i + 0.5) * (L / n)])); }
  k.espalha(new T.CylinderGeometry(0.2, 0.34, 8, 9), casca, Array.from({ length: LEVE ? 26 : 48 }, (_, i) => [(i % 2 ? 1 : -1) * (k.meia + 2.6 + rnd() * 9), 3.9, -rnd() * L, rnd() * 3, 0.8 + rnd() * 0.4]), true);
  const tora = new T.CylinderGeometry(0.28, 0.32, 3.6, 10).rotateZ(Math.PI / 2); k.espalha(tora, casca, [[-(k.meia + 3), 0.3, -26, 0.5], [k.meia + 3.2, 0.3, -58, -0.4], [-(k.meia + 2.8), 0.3, -91, 0.2]], true);
  // Copas fechando o céu e samambaias na beira.
  const copa = new T.MeshLambertMaterial({ map: tex(arvoreImg), alphaTest: 0.45, side: T.DoubleSide, color: new T.Color(0.8, 1, 0.62).multiplyScalar(k.escuro ? 1.6 : 2.3) }), moita = new T.MeshLambertMaterial({ map: tex(moitaImg), alphaTest: 0.45, side: T.DoubleSide, color: new T.Color(0.85, 1, 0.6).multiplyScalar(2.1) });
  k.espalha(new T.PlaneGeometry(9, 11), copa, Array.from({ length: LEVE ? 34 : 60 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (k.meia + 3.6 + rnd() ** 1.4 * 11), z: -rnd() * L, r: rnd() * 3, e: 0.75 + rnd() * 0.5 })).flatMap((p): Item[] => [0, 1.57].map((q) => [p.x, 5.6 * p.e, p.z, p.r + q, p.e])));
  k.espalha(new T.PlaneGeometry(2, 1.5), moita, Array.from({ length: 80 }, (_, i) => [(i % 2 ? 1 : -1) * (k.meia + 1.6 + rnd() * 4), 0.6, -rnd() * L, rnd() * 3, 0.7 + rnd() * 0.6]));
  // Setas de curva e faixa da prova.
  const seta = pintar(256, 160, (c) => { c.fillStyle = '#ffc22e'; c.fillRect(0, 0, 256, 160); c.fillStyle = '#10131a'; for (const x of [40, 120]) { c.beginPath(); c.moveTo(x, 24); c.lineTo(x + 38, 24); c.lineTo(x + 92, 80); c.lineTo(x + 38, 136); c.lineTo(x, 136); c.lineTo(x + 52, 80); c.fill(); } }), ms = new T.MeshStandardMaterial({ map: seta, roughness: 0.6 });
  for (const [s, z] of [[1, -36], [-1, -70]]) { const p = new T.Mesh(new T.PlaneGeometry(1.7, 1.05), ms); p.position.set(s * (k.meia + 1.2), 1.7, z); if (s > 0) p.rotation.z = Math.PI; b.add(p); }
  portal(k, -110, k.prova, '#c2571a');
}
