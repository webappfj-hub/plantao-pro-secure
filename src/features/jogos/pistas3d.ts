import publicoImg from '@/assets/jogos2/publico.webp';
import casasImg from '@/assets/jogos3d/casas.webp';
import fachadaImg from '@/assets/jogos3d/fachada.webp';
import palmeiraImg from '@/assets/jogos2/palmeira.webp';
import arvoreImg from '@/assets/jogos2/arvore.webp';
import moitaImg from '@/assets/jogos2/moita.webp';
import { LEVE, T, pintar, tex } from './tres';

/** Lugares de corrida: autódromo, costa, rua fechada, avenida de neon e trilha de barro. */
export type Tema = 'gp' | 'litoral' | 'rua' | 'neon' | 'trilha';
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
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex(publicoImg), vertexColors: true, alphaTest: 0.45, side: T.DoubleSide, color: escuro ? 0x9aa6bc : 0xffffff })); m.frustumCulled = false; return m;
}

const ANUNCIO = ['PLANTÃOPRO', 'CAMPEONATO DE VELOCIDADE', 'DESENVOLVIDO POR FRANC DENIS', 'GRANDE PRÊMIO', 'ESCALA NA PALMA DA MÃO', 'ACPLANTAO.ONLINE'], TOM = ['#ffc22e', '#14285a', '#c8202a', '#f1f0ec', '#0b6b3f', '#10131a'];
/** Faixa de propaganda: uma textura comprida com os seis anúncios da casa. */
const banner = (h: number) => pintar(2048, 80, (c) => { ANUNCIO.forEach((t, i) => { const w = 2048 / 6; c.fillStyle = TOM[i]; c.fillRect(i * w, 0, w, 80); c.fillStyle = i === 0 || i === 3 ? '#10131a' : '#fff'; c.font = `900 ${Math.min(46, 34 + h * 8)}px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, i * w + w / 2, 42, w - 26); }); });

/** Zebra dos dois lados, com a área de escape pintada logo atrás. */
export function zebras(k: Canteiro) {
  const [A, B] = k.brasil ? ['#1f8a45', '#f2c81e'] : ['#c8202a', '#f1f0ec'];
  const z = repete(pintar(64, 256, (c) => { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? B : A; c.fillRect(0, i * 64, 64, 64); } for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(20,20,22,${rnd() * 0.16})`; c.fillRect(rnd() * 64, rnd() * 256, 1 + rnd() * 2, 6 + rnd() * 22); } }), 1, k.trecho / 6);
  const tinta = repete(pintar(128, 256, (c) => { c.fillStyle = k.brasil ? '#1d4f9c' : '#2c7a48'; c.fillRect(0, 0, 128, 256); for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(${i % 2 ? '10,14,12' : '235,240,235'},${rnd() * 0.13})`; c.fillRect(rnd() * 128, rnd() * 256, 1 + rnd() * 3, 2 + rnd() * 9); } }), 1, k.trecho / 5);
  for (const s of [-1, 1]) {
    const g = new T.PlaneGeometry(1.05, k.trecho, 6, 60).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.cos((p.getX(i) / 1.05) * Math.PI) * 0.055 + 0.012); g.computeVertexNormals();
    const o = new T.Mesh(g, new T.MeshStandardMaterial({ map: z, roughness: k.chuva ? 0.3 : 0.6 })); o.position.set(s * (k.meia + 0.45), 0, -k.trecho / 2); o.receiveShadow = true; k.bloco.add(o);
    const t = new T.Mesh(deita(1.5, k.trecho, 60), new T.MeshStandardMaterial({ map: tinta, roughness: k.chuva ? 0.3 : 0.8 })); t.position.set(s * (k.meia + 1.7), 0.011, -k.trecho / 2); t.receiveShadow = true; k.bloco.add(t);
    k.espalha(deita(0.13, 5.02), k.branco, Array.from({ length: 24 }, (_, i) => [s * (k.meia - 0.16), 0.013, -(i + 0.5) * (k.trecho / 24)]));
  }
}

/** Muro baixo com propaganda e alambrado, a `x` metros do meio. */
function muro(k: Canteiro, x: number, h: number, grade = true) {
  const s = Math.sign(x), L = k.trecho, faixa = repete(banner(h), 2, 1), conc = new T.Mesh(new T.BoxGeometry(0.3, h, L, 1, 1, 60), new T.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.9 })); conc.position.set(x, h / 2, -L / 2); conc.castShadow = true;
  const m = new T.MeshStandardMaterial({ map: faixa, roughness: 0.6 }); if (k.escuro) { m.emissive.set(0xffffff); m.emissiveMap = faixa; m.emissiveIntensity = 0.4; }
  const p = new T.Mesh(new T.PlaneGeometry(L, h - 0.14, 60, 1), m); p.rotation.y = (-s * Math.PI) / 2; p.position.set(x - s * 0.16, h / 2, -L / 2); k.bloco.add(conc, p);
  if (!grade) return;
  const tela = repete(pintar(64, 64, (c) => { c.strokeStyle = 'rgba(205,212,222,.85)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(64, 64); c.moveTo(64, 0); c.lineTo(0, 64); c.stroke(); }), L / 0.7, 4);
  const f = new T.Mesh(new T.PlaneGeometry(L, 2.6, 60, 1), new T.MeshLambertMaterial({ map: tela, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false })); f.rotation.y = Math.PI / 2; f.position.set(x, h + 1.3, -L / 2); k.bloco.add(f);
  k.espalha(new T.CylinderGeometry(0.045, 0.045, 2.7, 7), k.metal, Array.from({ length: 24 }, (_, i) => [x, h + 1.3, -(i + 0.5) * (L / 24)]));
}

/** Pórtico de treliça sobre a pista, com o nome da prova. */
function portal(k: Canteiro, z: number, texto: string, fundo = '#c8202a') {
  const w = k.meia * 2 + 7, m = new T.MeshStandardMaterial({ roughness: 0.55, map: pintar(1536, 128, (c) => { c.fillStyle = fundo; c.fillRect(0, 0, 1536, 128); c.fillStyle = '#10131a'; c.fillRect(0, 0, 150, 128); c.fillRect(1386, 0, 150, 128); for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) { c.fillStyle = '#f4f4f1'; c.fillRect(x * 30, y * 32, 30, 32); c.fillRect(1386 + x * 30, y * 32, 30, 32); } c.fillStyle = '#fff'; c.font = `italic 900 78px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, 768, 68, 1160); }) });
  if (k.escuro) { m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.7; }
  const p = new T.Mesh(new T.BoxGeometry(w, 1.35, 0.5), [k.metal, k.metal, k.metal, k.metal, m, k.metal]); p.position.set(0, 7.1, z); p.castShadow = true; k.bloco.add(p);
  k.espalha(new T.CylinderGeometry(0.2, 0.24, 7.9, 12), k.metal, [-1, 1].map((s) => [s * (w / 2 - 0.3), 3.95, z]), true);
}

/** Autódromo: torre de controle, telão e portal. As arquibancadas ficam em `mundo3d`. */
export function autodromoExtra(k: Canteiro) {
  const b = k.bloco, xt = k.meia + 14, zt = -63, vidro = new T.MeshStandardMaterial({ color: 0x24394a, roughness: 0.12, metalness: 0.7, emissive: k.escuro ? 0xffd9a0 : 0, emissiveIntensity: 0.45 }), casca = new T.MeshStandardMaterial({ color: 0xe9ecf0, roughness: 0.6 }), por = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; b.add(o); return o; };
  // Torre: base com boxes, haste e cabine envidraçada com beiral.
  por(new T.BoxGeometry(9, 4.6, 15), casca, xt, 2.3, zt); por(new T.BoxGeometry(9.1, 1.3, 14.2), vidro, xt, 3.3, zt); por(new T.CylinderGeometry(1.7, 2.1, 11, 20), casca, xt, 9.6, zt); por(new T.CylinderGeometry(3.7, 2.7, 1.2, 20), casca, xt, 15.4, zt); por(new T.CylinderGeometry(4, 3.6, 2.5, 20), vidro, xt, 17.2, zt); por(new T.CylinderGeometry(4.6, 4.4, 0.5, 20), casca, xt, 18.7, zt); por(new T.CylinderGeometry(0.06, 0.1, 5, 8), k.metal, xt, 21.3, zt);
  const nome = por(new T.PlaneGeometry(7.5, 1.6), new T.MeshBasicMaterial({ toneMapped: false, map: pintar(600, 128, (c) => { c.fillStyle = '#14285a'; c.fillRect(0, 0, 600, 128); c.fillStyle = '#fff'; c.font = `italic 900 74px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CONTROLE', 300, 68, 560); }) }), xt - 4.56, 1.4, zt); nome.rotation.y = -Math.PI / 2; nome.castShadow = false;
  // Telão com a classificação e o desenho da pista.
  const tela = pintar(768, 432, (c) => { const g = c.createLinearGradient(0, 0, 768, 432); g.addColorStop(0, '#0d1b3a'); g.addColorStop(1, '#0a0f1c'); c.fillStyle = g; c.fillRect(0, 0, 768, 432); c.fillStyle = '#c8202a'; c.fillRect(0, 0, 768, 74); c.fillStyle = '#fff'; c.font = `italic 900 46px ${FONTE}`; c.textBaseline = 'middle'; c.fillText(k.prova, 24, 40, 720); c.strokeStyle = '#fff'; c.lineWidth = 12; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, r = 92 + 26 * Math.sin(a * 3) + 16 * Math.sin(a * 5 + 1); c.lineTo(590 + Math.cos(a) * r * 1.2, 258 + Math.sin(a) * r); } c.closePath(); c.stroke(); ['Aquiri', 'Juruá', 'Purus', 'Feijó', 'Brasiléia'].forEach((n, i) => { c.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.12)'; c.fillRect(20, 96 + i * 62, 380, 54); c.fillStyle = '#ffc93c'; c.font = `900 34px ${FONTE}`; c.fillText(String(i + 1), 40, 125 + i * 62); c.fillStyle = '#fff'; c.fillText(n, 92, 125 + i * 62); }); });
  const lado = -(k.meia + 12.5), t = por(new T.BoxGeometry(9.4, 5.4, 0.5), [k.metal, k.metal, k.metal, k.metal, new T.MeshBasicMaterial({ map: tela, toneMapped: false }), k.metal] as unknown as T.Material, lado, 7.2, -46); t.rotation.y = 0.5; k.espalha(new T.CylinderGeometry(0.2, 0.24, 5, 10), k.metal, [[lado - 2.6, 2.5, -44.6], [lado + 2.6, 2.5, -47.4]]);
  portal(k, -112, k.prova);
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
  // Grade de contenção com faixa, e a torcida atrás dela.
  const faixa = repete(banner(1), 2.5, 1), mf = new T.MeshStandardMaterial({ map: faixa, roughness: 0.7, side: T.DoubleSide }); for (const s of [-1, 1]) { const x = s * (k.meia + 2.7), p = new T.Mesh(new T.PlaneGeometry(L, 0.86, 60, 1), mf); p.rotation.y = (-s * Math.PI) / 2; p.position.set(x, 0.56, -L / 2); b.add(p); k.espalha(new T.CylinderGeometry(0.03, 0.03, 1.15, 6), k.metal, Array.from({ length: 40 }, (_, i) => [x + s * 0.03, 0.57, -(i + 0.5) * 3])); const t = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, L, 6, 40).rotateX(Math.PI / 2), k.metal); t.position.set(x + s * 0.03, 1.12, -L / 2); b.add(t); }
  const pts: [number, number, number, number][] = []; for (const s of [-1, 1]) for (let i = 0; i < (LEVE ? 90 : 170); i++) pts.push([s * (k.meia + 3.3 + rnd() ** 1.5 * 2.4), 0.02, -rnd() * L, 1]); b.add(plateia(pts, k.escuro));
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
