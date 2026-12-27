import palmeiraImg from '@/assets/jogos2/palmeira.webp';
import arvoreImg from '@/assets/jogos2/arvore.webp';
import moitaImg from '@/assets/jogos2/moita.webp';
import fachadasImg from '@/assets/jogos3d/feijo.webp';
import { juntarParadas } from './malhas';
import { torcida, type Canteiro } from './pistas3d';
import { T, pintar, tex } from './tres';

/** Ruas de Feijó. Cada setor é um quarteirão de 120 m, e cada circuito passa pelos seus em ordem. */
export type Setor = 'centro' | 'igreja' | 'prefeitura' | 'posto' | 'rio' | 'escola' | 'bairro' | 'galpoes';
export const NOME_SETOR: Record<Setor, string> = { centro: 'Centro Comercial', igreja: 'Igreja Central', prefeitura: 'Prefeitura e Praça', posto: 'Posto da Esquina', rio: 'Beira do Rio', escola: 'Rua da Escola', bairro: 'Bairro', galpoes: 'Avenida dos Galpões' };

/** Folha de fachadas: x, y, largura e altura em pixels, e a altura de verdade em metros. */
const LW = 2048, LH = 2350;
const FACHADA = {
  igreja: [248, 2, 716, 506, 9.4], pref: [2, 728, 716, 396, 10], lojaazul: [728, 728, 604, 396, 7.4], casa1: [1342, 728, 604, 380, 4.6], gal8: [2, 1134, 556, 364, 7.4], casas7: [568, 1134, 556, 364, 5.8], penelope: [1134, 1134, 716, 324, 5.2], gas: [2, 1508, 404, 316, 5.6], portao: [424, 1508, 236, 316, 3.1],
  casa2: [670, 1508, 436, 305, 3.2], muro: [1124, 1508, 492, 305, 3.3], esq4: [1220, 2, 556, 412, 8], ads: [808, 1838, 796, 232, 3.2], natal: [2, 2112, 476, 236, 4.4], cerca: [488, 2112, 288, 172, 2.4], casa1b: [790, 2112, 532, 160, 4.4], rio: [2, 1834, 796, 268, 19], mural2: [974, 2, 236, 452, 5], mural3: [2, 2, 232, 716, 5],
  liso: [800, 1560, 220, 130, 3],
} as const;
type Fachada = keyof typeof FACHADA;
/** Cor da parede lateral e quanto ela sobe em relação à frente. Sem isso é só um muro. */
const CORPO: Partial<Record<Fachada, [number, number]>> = { igreja: [0x9cc6ea, 0.93], pref: [0xf4f4f6, 0.84], lojaazul: [0x8fcbe0, 0.86], casa1: [0xd8c9b2, 0.62], gal8: [0xcbb698, 0.6], casas7: [0xb9a58c, 0.5], penelope: [0xd98fae, 0.68], gas: [0x5b93cf, 0.94], esq4: [0xc7c2c0, 0.6], natal: [0xa81c26, 0.8], casa1b: [0xe2cfa4, 0.95] };

const rnd = Math.random, FONTE = 'Archivo, Arial, sans-serif';
/** Leva a textura da peça para o recorte dela na folha e pinta tudo de uma cor. */
function recorte(g: T.BufferGeometry, f: Fachada, cor = 0xffffff) {
  const [x, y, w, h] = FACHADA[f], uv = g.attributes.uv, c = new T.Color(cor), cs = new Float32Array(uv.count * 3);
  for (let i = 0; i < uv.count; i++) { uv.setXY(i, (x + uv.getX(i) * w) / LW, 1 - (y + (1 - uv.getY(i)) * h) / LH); c.toArray(cs, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(cs, 3)); return g;
}
const materialFolha = (color = 0xaeada9) => new T.MeshStandardMaterial({ map: tex(fachadasImg), vertexColors: true, alphaTest: 0.5, roughness: 0.95, color });

/** O que é igual em todos os quarteirões: guias, terra na beira, faixas, postes com fiação, grades e torcida. */
export function ruaDeFeijo(k: Canteiro, tijolo: boolean) {
  const L = k.trecho, b = k.bloco, m = k.meia, faixaDe = (w: number, x: number, y: number, mt: T.Material) => { const o = new T.Mesh(new T.PlaneGeometry(w, L, 1, 60).rotateX(-Math.PI / 2), mt); o.position.set(x, y, -L / 2); o.receiveShadow = true; b.add(o); };
  const gasta = (cor: string) => { const t = pintar(32, 512, (c) => { c.fillStyle = cor; c.fillRect(0, 0, 32, 512); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(0,0,0,${0.2 + rnd() * 0.6})`; c.fillRect(rnd() * 32, rnd() * 512, 1 + rnd() * 7, 1 + rnd() * 10); } }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, L / 8); return new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.8 }); };
  const terra = pintar(128, 512, (c) => { for (let i = 0; i < 420; i++) { const x = 128 - rnd() ** 1.7 * 120, y = rnd() * 512, q = 6 + rnd() * 20; for (const oy of [-512, 0, 512]) { const d = c.createRadialGradient(x, y + oy, 0, x, y + oy, q); d.addColorStop(0, 'rgba(122,88,58,.3)'); d.addColorStop(1, 'rgba(122,88,58,0)'); c.fillStyle = d; c.fillRect(x - q, y + oy - q, q * 2, q * 2); } } }); terra.wrapT = T.RepeatWrapping; terra.repeat.set(1, L / 12);
  const barro = new T.MeshLambertMaterial({ map: terra, transparent: true, depthWrite: false, side: T.DoubleSide });
  for (const s of [-1, 1]) { const g = new T.PlaneGeometry(2.6, L, 1, 60).rotateX(-Math.PI / 2); if (s < 0) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); } const o = new T.Mesh(g, barro); o.position.set(s * (m - 1.2), 0.009, -L / 2); b.add(o); }
  if (!tijolo) { const amarela = gasta('#c99a2c'), branca = gasta('#d8d5cc'); for (const x of [-0.17, 0.17]) faixaDe(0.13, x, 0.013, amarela); for (const s of [-1, 1]) faixaDe(0.13, s * (m - 1.1), 0.013, branca); const zebra = new T.PlaneGeometry(0.55, 3.4).rotateX(-Math.PI / 2); k.espalha(zebra, new T.MeshStandardMaterial({ color: 0xcac7bf, roughness: 0.85 }), Array.from({ length: 12 }, (_, i): [number, number, number] => [(i - 5.5) * 1.18, 0.014, -58])); }
  const guia = new T.MeshStandardMaterial({ color: tijolo ? 0xa99c8a : 0xb7b2a6, roughness: 0.95 }), verde = new T.MeshStandardMaterial({ color: 0x3f6b4a, roughness: 0.9 });
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const o = new T.Mesh(new T.BoxGeometry(0.24, 0.17, 9.98, 1, 1, 4), s > 0 && i % 4 === 1 ? verde : guia); o.position.set(s * (m + 0.12), 0.085, -(i + 0.5) * 10); o.receiveShadow = true; b.add(o); }
  // Poças que ficaram da última chuva.
  k.espalha(new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2).scale(0.8, 1, 2), new T.MeshStandardMaterial({ color: 0x5d646b, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.6, depthWrite: false }), Array.from({ length: 9 }, (_, i) => [(i % 2 ? 1 : -1) * (m - 0.6 - rnd() * 1.6), 0.016, -rnd() * L, 0, 0.35 + rnd() * 0.6]));
  torcida(k);
  // Postes de concreto com transformador, luminária e muitos fios.
  const conc = new T.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.95 }), ferro = new T.MeshStandardMaterial({ color: 0x5d6670, roughness: 0.7 }), px = m + 1.75, zs = [-14, -44, -74, -104], fios: number[] = [];
  k.espalha(new T.CylinderGeometry(0.11, 0.18, 9.4, 8), conc, zs.map((z) => [px, 4.7, z]), true); k.espalha(new T.BoxGeometry(2.1, 0.12, 0.12), conc, zs.flatMap((z): [number, number, number][] => [[px, 8.7, z], [px, 7.7, z]]));
  k.espalha(new T.CylinderGeometry(0.3, 0.3, 0.9, 12), ferro, [[px + 0.42, 6.7, zs[1]], [px + 0.42, 6.7, zs[3]]]);
  const braco = new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, 6.6, 0), new T.Vector3(-1, 7.4, 0), new T.Vector3(-2.3, 7.7, 0)]), 8, 0.045, 6); k.espalha(braco, k.metal, zs.map((z) => [px, 0, z])); k.espalha(new T.BoxGeometry(0.75, 0.12, 0.26), k.metal, zs.map((z) => [px - 2.5, 7.68, z]));
  for (const z of zs) { for (const [dx, y, cai] of [[-0.95, 8.8, 0.7], [-0.4, 8.8, 0.6], [0.4, 8.8, 0.75], [0.95, 8.8, 0.65], [-0.8, 7.8, 0.9], [0, 7.8, 1.1], [0.8, 7.8, 0.8], [0.1, 6.2, 0.7]]) for (let i = 0; i < 9; i++) for (const q of [i, i + 1]) { const u = q / 9; fios.push(px + dx, y - Math.sin(u * Math.PI) * cai, z - u * 30); }
    // Ramais que atravessam a rua.
    for (const dz of [-1.5, 7]) for (let i = 0; i < 9; i++) for (const q of [i, i + 1]) { const u = q / 9; fios.push(px - u * (m * 2 + 7), 7.7 - Math.sin(u * Math.PI) * 0.5 - u * 0.9, z + u * dz); } }
  b.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(fios, 3)), new T.LineBasicMaterial({ color: 0x22252a })));
}

/** Monta um grupo para cada setor pedido. Os repetidos na ordem do circuito reaproveitam o mesmo grupo. */
export function montarSetores(k: Canteiro, ordem: readonly Setor[], em: (g: T.Group) => Canteiro['espalha'], tardinha = false) {
  const L = k.trecho, frente = k.meia + 6.4, folha = materialFolha(tardinha ? 0xc08c64 : undefined), copa = (src: string, v: number) => new T.MeshLambertMaterial({ map: tex(src), alphaTest: 0.45, side: T.DoubleSide, color: new T.Color(1, 0.96, 0.74).multiplyScalar(v) }), arv = copa(arvoreImg, 3), pal = copa(palmeiraImg, 3.2), moi = copa(moitaImg, 2.6), prontos = new Map<Setor, T.Group>();
  const chapa = pintar(1024, 96, (c) => { c.fillStyle = '#ecebe6'; c.fillRect(0, 0, 1024, 96); c.fillStyle = '#b8202a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(430, 0); c.quadraticCurveTo(330, 8, 270, 60); c.lineTo(250, 70); c.lineTo(0, 70); c.fill(); c.fillStyle = '#eeb32c'; c.fillRect(0, 72, 250, 9); c.fillStyle = '#b8202a'; c.font = `italic 900 58px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POSTO FEIJÓ', 700, 50); }), letreiro = new T.MeshStandardMaterial({ map: chapa, roughness: 0.6 });
  const faz = (qual: Setor) => {
    const g = new T.Group(), espalha = em(g);
    const poe = (geo: T.BufferGeometry, x: number, y: number, z: number, cor: number, ry = 0, sombra = false, mt: T.Material = folha) => { const o = new T.Mesh(mt === folha ? recorte(geo, 'liso', cor) : geo, mt); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = sombra; o.receiveShadow = true; g.add(o); return o; };
    /** Frente de um prédio virada para a rua. Devolve a largura. */
    const casa = (s: number, f: Fachada, z: number, x = frente, espelha = false) => {
      const [, , w, h, alto] = FACHADA[f], larg = (alto * w) / h, p = new T.PlaneGeometry(larg, alto, 6, 1), no = p.attributes.normal; if (espelha) { const uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
      // A foto já traz a própria luz: as duas calçadas recebem o mesmo sol, senão um lado ficaria apagado.
      for (let i = 0; i < no.count; i++) no.setXYZ(i, s * 0.5, 0.75, 0.42);
      const o = new T.Mesh(recorte(p, f), folha); o.position.set(s * x, alto / 2, z - larg / 2); o.rotation.y = (-s * Math.PI) / 2; g.add(o);
      const c = CORPO[f]; if (c) { const hb = alto * c[1], d = 6.5; poe(new T.BoxGeometry(d, hb, larg - 0.06), s * (x + d / 2 + 0.06), hb / 2, z - larg / 2, c[0], 0, true); poe(new T.BoxGeometry(d + 0.5, 0.16, larg + 0.3), s * (x + d / 2 + 0.45), hb + 0.02, z - larg / 2, 0x9d9890); }
      else if (alto < 6) poe(new T.BoxGeometry(0.24, alto - 0.08, larg), s * (x + 0.14), alto / 2 - 0.04, z - larg / 2, 0xc9bfa8);
      return larg;
    };
    const fila = (s: number, nomes: Fachada[], z0 = -1, z1 = -L + 1, vao = 0.5) => { let z = z0; for (let i = 0; z > z1 && i < 40; i++) { const f = nomes[i % nomes.length], [, , w, h, a] = FACHADA[f]; if (z - (a * w) / h < z1 - 1.5) break; z -= casa(s, f, z) + vao; } };
    const planta = (mt: T.Material, alto: number, prop: number, pts: [number, number, number?][]) => espalha(new T.PlaneGeometry(alto * prop, alto), mt, pts.flatMap(([x, z, e = 1], i) => [0, 1.57].map((q): [number, number, number, number, number] => [x, (alto * e) / 2 - 0.1, z, i + q, e])));
    const fundo = (s: number, n = 9) => planta(arv, 9.5, 0.95, Array.from({ length: n }, (_, i) => [s * (frente + 10 + (i % 3) * 3), -6 - i * (108 / n) - rnd() * 5, 0.9 + rnd() * 0.5]));
    /** Mureta de concreto vermelha e branca nas curvas do centro. */
    const mureta = (s: number, z0: number, n: number) => { for (let i = 0; i < n; i++) poe(new T.BoxGeometry(0.42, 0.72, 2.3), s * (k.meia + 1.35), 0.36, z0 - i * 2.4, i % 2 ? 0xf2efe8 : 0xb8242c, 0, true); };
    if (qual === 'centro') { fila(-1, ['esq4', 'penelope', 'lojaazul', 'gas']); fila(1, ['lojaazul', 'esq4', 'penelope', 'gal8']); mureta(-1, -22, 9); mureta(1, -80, 9); }
    if (qual === 'igreja') { fila(-1, ['lojaazul', 'casa1b', 'gal8', 'penelope']); casa(1, 'casa1b', -2); casa(1, 'igreja', -34, frente + 1.2); casa(1, 'esq4', -64); fila(1, ['casa1', 'penelope', 'casas7'], -78); planta(pal, 9, 0.55, [[frente + 1.5, -20], [frente + 1.5, -28, 0.85], [frente + 1.5, -52, 1.1], [frente + 2, -59, 0.9]]); fundo(1); }
    if (qual === 'prefeitura') {
      fila(-1, ['esq4', 'lojaazul', 'casa1b', 'penelope']); casa(1, 'pref', -8, frente + 1.6); casa(1, 'natal', -98, frente + 3);
      // Praça com coreto, palmeiras imperiais e canteiros.
      const cx = frente + 8, cz = -62; poe(new T.CylinderGeometry(3.4, 3.6, 0.5, 8), cx, 0.25, cz, 0xe6e2d8); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; poe(new T.CylinderGeometry(0.14, 0.14, 3, 6), cx + Math.cos(a) * 3, 2, cz + Math.sin(a) * 3, 0x2f7fc4, 0, true); poe(new T.BoxGeometry(2.1, 0.7, 0.1), cx + Math.cos(a + 0.39) * 2.8, 0.85, cz + Math.sin(a + 0.39) * 2.8, 0x6db4de, -a - 0.39 + Math.PI / 2); }
      poe(new T.ConeGeometry(4.5, 1.9, 8), cx, 4.4, cz, 0xc0653c, 0.39, true); poe(new T.ConeGeometry(1.7, 1.1, 8), cx, 5.9, cz, 0xb35a34, 0.39);
      planta(arv, 11, 0.9, [[frente + 3.5, -36], [frente + 5, -47, 1.15], [frente + 12, -52, 1.2], [frente + 4, -75, 1.05], [frente + 13, -72, 1.25], [frente + 5, -88, 1.1], [frente + 13, -92]]); planta(pal, 12, 0.5, [[frente + 1.4, -41], [frente + 1.4, -54, 1.1], [frente + 1.4, -68], [frente + 1.6, -82, 1.15], [frente + 1.4, -94]]);
      planta(moi, 1.3, 1.25, Array.from({ length: 16 }, (_, i) => [frente + 0.6 + (i % 3) * 0.8, -34 - i * 3.8, 0.8 + rnd() * 0.5])); fundo(1, 6);
    }
    if (qual === 'posto') {
      const x = -(frente + 7.5), z = -46; poe(new T.BoxGeometry(12, 0.95, 24), x, 5.6, z, 0xe9e6de, 0, true);
      for (const [w, px, pz, ry] of [[24, x + 6.03, z, Math.PI / 2], [12, x, z + 12.03, 0]]) { const o = new T.Mesh(new T.PlaneGeometry(w, 0.95), letreiro); o.position.set(px, 5.6, pz); o.rotation.y = ry; g.add(o); }
      for (const dz of [-8, 0, 8]) for (const dx of [-3, 3]) { poe(new T.BoxGeometry(0.4, 5.2, 0.4), x + dx, 2.6, z + dz, 0xdedbd2, 0, true); poe(new T.BoxGeometry(0.9, 1.75, 0.6), x + dx, 0.88, z + dz + 1, 0xb8242c, 0, true); poe(new T.BoxGeometry(0.92, 0.5, 0.62), x + dx, 1.35, z + dz + 1, 0x2a2d33); poe(new T.BoxGeometry(1.5, 0.16, 3), x + dx, 0.08, z + dz + 0.5, 0xe3b63a); }
      poe(new T.BoxGeometry(5, 3.6, 20), x - 9, 1.8, z, 0xe6e2d8); poe(new T.BoxGeometry(0.1, 2.2, 15), x - 6.44, 1.3, z, 0x3a4149); poe(new T.BoxGeometry(5.3, 0.6, 20.4), x - 9, 3.7, z, 0xb8242c); poe(new T.PlaneGeometry(18, 30).rotateX(-Math.PI / 2), x, 0.03, z, 0xb5b0a4);
      poe(new T.BoxGeometry(1.6, 6, 0.5), -(frente + 0.4), 3, -30, 0xb8242c, 0, true); const t = new T.Mesh(new T.PlaneGeometry(1.5, 0.5), letreiro); t.position.set(-(frente + 0.4), 4.9, -29.73); g.add(t);
      espalha(new T.ConeGeometry(0.2, 0.62, 10), new T.MeshStandardMaterial({ color: 0xe0562a, roughness: 0.7 }), [-34, -40, -46, -52, -58].map((q) => [-(k.meia + 1.5), 0.31, q]));
      casa(-1, 'casa1b', -4); fila(-1, ['gas', 'lojaazul', 'esq4', 'penelope'], -64); fila(1, ['casa1b', 'esq4', 'gal8', 'penelope']); fundo(-1, 7);
    }
    if (qual === 'rio') {
      casa(-1, 'rio', -1, frente + 14); casa(-1, 'rio', -58, frente + 14, true); planta(moi, 1.5, 1.25, Array.from({ length: 34 }, (_, i) => [-(frente + rnd() * 9), -2 - i * 3.4, 0.6 + rnd() * 0.7])); planta(pal, 9, 0.55, [[-(frente + 5), -24], [-(frente + 8), -70, 1.15], [-(frente + 4), -104, 0.9]]);
      // Guarda-corpo zebrado da rampa do porto.
      for (let i = 0; i < 20; i++) poe(new T.BoxGeometry(0.14, 0.34, 1.5), -frente, 0.85, -24 - i * 1.5, i % 2 ? 0x24262a : 0xe3b63a); fila(1, ['penelope', 'esq4', 'penelope', 'gal8']);
    }
    if (qual === 'escola') { fila(-1, ['muro'], -1, -L + 1, 0); poe(new T.BoxGeometry(7, 6, 70), -(frente + 13), 3, -56, 0xf0f1f3, 0, true); poe(new T.BoxGeometry(8, 0.3, 71), -(frente + 13), 6.1, -56, 0xa8a49c); poe(new T.BoxGeometry(7.1, 1, 70.1), -(frente + 13), 0.9, -56, 0x2f6fb4); fila(1, ['casas7', 'cerca', 'casa1', 'cerca', 'casas7', 'portao']); fundo(-1, 7); fundo(1, 10); }
    if (qual === 'bairro') { fila(-1, ['casa1', 'portao', 'casa2', 'casas7', 'cerca', 'casa1b']); fila(1, ['casas7', 'casa2', 'portao', 'casa1', 'cerca']); fundo(-1); fundo(1); }
    if (qual === 'galpoes') { fila(-1, ['ads', 'casa2', 'portao', 'ads'], -1, -L + 1, 0.1); poe(new T.BoxGeometry(14, 6.4, 60), -(frente + 12), 3.2, -54, 0xc4cad0, 0, true); poe(new T.CylinderGeometry(7.4, 7.4, 60, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.4, 1), -(frente + 12), 6.3, -54, 0xb3bac2); fila(1, ['gal8', 'penelope', 'gas', 'gal8', 'casa1b']); fundo(-1, 5); }
    juntarParadas(g); g.visible = false; return g;
  };
  return ordem.map((q) => { let g = prontos.get(q); if (!g) prontos.set(q, g = faz(q)); return g; });
}

/** Arco roxo do açaí, com os pilares pintados. Marca a linha de chegada. */
export function arcoDoAcai(meia: number) {
  const g = new T.Group(), folha = materialFolha(), W = meia + 1.7, roxo = new T.MeshStandardMaterial({ color: 0x2a1c58, roughness: 0.7 }), topo = 10.4, sobe = 2.1, R = (W * W + sobe * sobe) / (2 * sobe), cy = topo - R, arcoEm = (x: number, r: number) => cy + Math.sqrt(r * r - x * x), Wi = W - 2.4;
  const f = new T.Shape(); f.moveTo(-W, 5); for (let i = 0; i <= 24; i++) { const x = -W + (i / 24) * 2 * W; f.lineTo(x, arcoEm(x, R)); } f.lineTo(W, 5); f.lineTo(W - 1.3, 5); for (let i = 0; i <= 24; i++) { const x = Wi - (i / 24) * 2 * Wi; f.lineTo(x, arcoEm(x, R - 1.65)); } f.lineTo(-W + 1.3, 5);
  const corpo = new T.Mesh(new T.ExtrudeGeometry(f, { depth: 0.9, bevelEnabled: false }), roxo); corpo.position.z = -0.45; corpo.castShadow = true; g.add(corpo);
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(1.45, 5, 1.2), roxo); p.position.set(s * (W - 0.65), 2.5, 0); p.castShadow = true; g.add(p); for (const v of [0, Math.PI]) { const q = new T.Mesh(recorte(new T.PlaneGeometry(1.5, 5), s < 0 ? 'mural3' : 'mural2'), folha); q.position.set(s * (W - 0.65), 2.5, v ? -0.66 : 0.66); q.rotation.y = v; g.add(q); } }
  const texto = 'FEIJÓ, A CAPITAL NACIONAL DO AÇAÍ', larg = 2 * W, alto = 3.4, e = 1536 / larg, letras = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.6, map: pintar(1536, Math.round(alto * e), (c) => { c.fillStyle = '#f4f2ee'; c.font = `800 ${0.82 * e}px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const r = R - 0.85, w = [...texto].map((l) => c.measureText(l).width / e + 0.05), t = w.reduce((a, q) => a + q, 0), aperta = Math.min(1, (2 * W - 3) / t); let a = (-t * aperta) / 2 / r; [...texto].forEach((l, i) => { const d = (w[i] * aperta) / 2 / r; a += d; c.save(); c.translate((Math.sin(a) * r + W) * e, (topo - (cy + Math.cos(a) * r)) * e); c.rotate(a); c.scale(aperta, 1); c.fillText(l, 0, 0); c.restore(); a += d; }); }) });
  for (const v of [0, Math.PI]) { const p = new T.Mesh(new T.PlaneGeometry(larg, alto), letras); p.position.set(0, topo - alto / 2, v ? -0.47 : 0.47); p.rotation.y = v; g.add(p); }
  return g;
}
