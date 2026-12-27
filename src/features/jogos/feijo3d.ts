import palmeiraImg from '@/assets/jogos2/palmeira.webp';
import arvoreImg from '@/assets/jogos2/arvore.webp';
import moitaImg from '@/assets/jogos2/moita.webp';
import fachadasImg from '@/assets/jogos3d/feijo.webp';
import prediosImg from '@/assets/jogos3d/feijo-predios.webp';
import fotosImg from '@/assets/jogos3d/feijo-fotos.webp';
import asfaltoImg from '@/assets/jogos3d/asfalto.webp';
import gramaImg from '@/assets/jogos3d/grama.webp';
import terraImg from '@/assets/jogos3d/terra.webp';
import tijoloImg from '@/assets/jogos3d/rua-tijolo.webp';
import { fatiar, juntarParadas } from './malhas';
import { torcida, type Canteiro } from './pistas3d';
import { T, pintar, tex } from './tres';

/** Ruas de Feijó. Cada setor é um quarteirão de 120 m, e cada circuito passa pelos seus em ordem. */
export type Setor = 'centro' | 'mercado' | 'igreja' | 'prefeitura' | 'avenida' | 'posto' | 'rodoviaria' | 'estadio' | 'escola' | 'vila' | 'bairro' | 'galpoes' | 'rio' | 'palafitas' | 'ponte' | 'ramal' | 'saida';
export const NOME_SETOR: Record<Setor, string> = { centro: 'Centro da Cidade', mercado: 'Mercado Municipal', igreja: 'Igreja Central', prefeitura: 'Prefeitura e Praça', avenida: 'Avenida das Palmeiras', posto: 'Posto da Esquina', rodoviaria: 'Rodoviária', estadio: 'Estádio', escola: 'Rua da Escola', vila: 'Vila Nova', bairro: 'Bairro Antigo', galpoes: 'Rua dos Galpões', rio: 'Beira do Rio', palafitas: 'Casas do Porto', ponte: 'Ponte do Rio', ramal: 'Ramal de Terra', saida: 'Saída da Cidade' };
/** O chão e a beira de cada setor: é o que faz uma rua não parecer a outra. */
interface Jeito { piso?: 'tijolo' | 'terra' | 'novo' | 'ponte'; publico?: boolean; postes?: boolean; beira?: 'terra' | 'grama'; /** Sem morro nem mata por trás. */ aberto?: boolean }
const JEITO: Record<Setor, Jeito> = {
  centro: { publico: true, postes: true }, mercado: { postes: true }, igreja: { publico: true, postes: true }, prefeitura: { publico: true }, avenida: { piso: 'novo' }, posto: { postes: true }, rodoviaria: { piso: 'novo', postes: true }, estadio: { publico: true, piso: 'novo' }, escola: { postes: true, publico: true },
  vila: { piso: 'tijolo', postes: true }, bairro: { piso: 'tijolo', postes: true, beira: 'grama' }, galpoes: { postes: true, beira: 'terra' }, rio: { postes: true }, palafitas: { piso: 'terra', beira: 'terra' }, ponte: { piso: 'ponte', aberto: true }, ramal: { piso: 'terra', beira: 'grama' }, saida: { piso: 'novo', beira: 'grama' },
};
export const semMato = (q: Setor) => !!JEITO[q].aberto;

/** Folha de fachadas: x, y, largura e altura em pixels, e a altura de verdade em metros. */
const LW = 2048, LH = 2350;
const FACHADA = {
  igreja: [248, 2, 716, 506, 9.4], pref: [2, 728, 716, 396, 10], lojaazul: [728, 728, 604, 396, 7.4], casa1: [1342, 728, 604, 380, 4.6], gal8: [2, 1134, 556, 364, 7.4], casas7: [568, 1134, 556, 364, 5.8], penelope: [1134, 1134, 716, 324, 5.2], gas: [2, 1508, 404, 316, 5.6], portao: [424, 1508, 236, 316, 3.1],
  casa2: [670, 1508, 436, 305, 3.2], muro: [1124, 1508, 492, 305, 3.3], esq4: [1220, 2, 556, 412, 8], ads: [808, 1838, 796, 232, 3.2], natal: [2, 2112, 476, 236, 4.4], cerca: [488, 2112, 288, 172, 2.4], casa1b: [790, 2112, 532, 160, 4.4], rio: [2, 1834, 796, 268, 19], mural2: [974, 2, 236, 452, 5], mural3: [2, 2, 232, 716, 5],
  liso: [800, 1560, 220, 130, 3],
} as const;
/** Segunda folha: casas, mercado, rodoviária e o que as fotos não mostram inteiro. */
const LH2 = 1352, PREDIO = {
  mercado: [4, 4, 948, 388, 7], rodo: [884, 992, 1116, 354, 6.4], estadio: [684, 509, 1116, 197, 3.6], onibus: [4, 400, 668, 169, 3.1], escola: [884, 714, 1004, 270, 4.9], madv: [964, 187, 410, 298, 5.4], madaz: [460, 1020, 410, 298, 5.4], madcru: [460, 714, 410, 298, 5.4], casav: [1588, 4, 444, 236, 4.3], casar: [4, 577, 444, 236, 4.3], casaam: [4, 1065, 444, 236, 4.3], casaaz: [4, 821, 444, 236, 4.3], sitio: [1388, 248, 612, 253, 4.6], esq11: [964, 4, 612, 175, 3.2],
} as const;
/** Terceira folha: fachadas de Feijó tiradas das fotos da cidade, sem telefone nem marca. */
const LH3 = 2904, FOTO = {
  assembleia: [356, 4, 900, 470, 10.5], prefeitura: [636, 492, 980, 330, 8], saofran: [1268, 4, 520, 480, 11], facem: [4, 4, 340, 290, 3.4], monit: [876, 2152, 310, 290, 3.4], refri: [1196, 2152, 340, 290, 3.4], portaog: [1548, 2152, 390, 290, 3.4], modarosa: [532, 1994, 330, 430, 6.2], fileira: [4, 482, 620, 340, 5.5], azulao: [436, 830, 720, 440, 6.5], esquina: [4, 1994, 520, 330, 4.6], listras: [1156, 1546, 720, 330, 4.6], hotelf: [532, 1656, 480, 330, 7], moto: [4, 2450, 900, 230, 3.2], acougue: [1484, 2450, 480, 430, 5.4], garagem: [4, 1656, 520, 330, 4.4], grades: [1308, 840, 620, 360, 4.2], casinha: [316, 1278, 400, 370, 4.6], obra: [716, 2708, 620, 190, 3.6], murobranco: [916, 2450, 560, 250, 3.2], murovelho: [4, 2688, 700, 190, 2.9], pedra: [724, 1278, 420, 330, 4.6], vermelha: [1308, 1208, 720, 330, 4.8], ginasio: [1020, 1884, 1000, 260, 5.4], clinica: [4, 830, 420, 380, 4.4], amarelo: [1628, 492, 400, 340, 7.4], quiosque: [4, 1218, 300, 300, 2.9], folhas: [1164, 830, 130, 380, 4.6],
} as const;
type Fachada = keyof typeof FACHADA | keyof typeof PREDIO | keyof typeof FOTO;
const medida = (f: Fachada): readonly [number, number, number, number, number] => (f in FOTO ? FOTO[f as keyof typeof FOTO] : f in PREDIO ? PREDIO[f as keyof typeof PREDIO] : FACHADA[f as keyof typeof FACHADA]);
/** Cor da parede lateral e quanto ela sobe em relação à frente. Sem isso é só um muro. */
const CORPO: Partial<Record<Fachada, [number, number]>> = { igreja: [0x9cc6ea, 0.93], pref: [0xf4f4f6, 0.84], lojaazul: [0x8fcbe0, 0.86], casa1: [0xd8c9b2, 0.62], gal8: [0xcbb698, 0.6], casas7: [0xb9a58c, 0.5], penelope: [0xd98fae, 0.68], gas: [0x5b93cf, 0.94], esq4: [0xc7c2c0, 0.6], natal: [0xa81c26, 0.8], casa1b: [0xe2cfa4, 0.95],
  mercado: [0xd2b660, 0.74], rodo: [0xd8d5cb, 0.97], escola: [0xe0dccf, 0.76], casav: [0x74b094, 0.7], casar: [0xd0837b, 0.7], casaam: [0xd8ba5a, 0.7], casaaz: [0x6696be, 0.7], madv: [0x4d7a62, 0.78], madaz: [0x4c6f8c, 0.78], madcru: [0x7d6246, 0.78], esq11: [0xdad8d0, 0.72], sitio: [0x6b5a45, 0.55], estadio: [0xd9dad4, 0.97], onibus: [0xe8e8e4, 0.97],
  assembleia: [0x5fa8e6, 0.97], prefeitura: [0xeeeef0, 0.97], saofran: [0xd9c8ac, 0.42], modarosa: [0xb8898c, 0.98], fileira: [0xd9cdb4, 0.98], azulao: [0x8fb9c6, 0.98], esquina: [0xd8cda0, 0.98], listras: [0xd8cda0, 0.98], hotelf: [0xb8ab98, 0.98], moto: [0xc9b893, 0.97], acougue: [0xa08c88, 0.98], garagem: [0x9a9790, 0.98], grades: [0x9a978f, 0.98], casinha: [0x6f8796, 0.98], obra: [0x9a4f34, 0.95], murobranco: [0xc9ccd0, 0.97], pedra: [0xaeb0b2, 0.98], vermelha: [0x8e1c22, 0.98], ginasio: [0x2f5f86, 0.97], clinica: [0xc6c5ba, 0.98], amarelo: [0xc79a66, 0.98], quiosque: [0x8a3f5c, 0.97] };

const rnd = Math.random, FONTE = 'Archivo, Arial, sans-serif';
/** Leva a textura da peça para o recorte dela na folha e pinta tudo de uma cor. */
function recorte(g: T.BufferGeometry, f: Fachada, cor = 0xffffff) {
  const [x, y, w, h] = medida(f), alt = f in FOTO ? LH3 : f in PREDIO ? LH2 : LH, uv = g.attributes.uv, c = new T.Color(cor), cs = new Float32Array(uv.count * 3);
  for (let i = 0; i < uv.count; i++) { const u = f === 'liso' ? uv.getX(i) - Math.floor(uv.getX(i)) : uv.getX(i), v = f === 'liso' ? uv.getY(i) - Math.floor(uv.getY(i)) : uv.getY(i); uv.setXY(i, (x + u * w) / LW, 1 - (y + (1 - v) * h) / alt); c.toArray(cs, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(cs, 3)); return g;
}
const materialFolha = (color = 0xaeada9, src = fachadasImg, acesa = 0) => { const map = tex(src); return new T.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.5, roughness: 0.95, color, ...(acesa ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: acesa } : {}) }); };

/** Prepara os materiais uma vez e devolve quem calça a rua de cada setor: piso, guias, faixas, postes e torcida. */
function calceteiro(k: Canteiro, em: (g: T.Group) => Canteiro['espalha']) {
  const L = k.trecho, m = k.meia, base = L + 0.4;
  const porCima = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20 };
  const gasta = (cor: string) => { const t = pintar(32, 512, (c) => { c.fillStyle = cor; c.fillRect(0, 0, 32, 512); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(0,0,0,${0.2 + rnd() * 0.6})`; c.fillRect(rnd() * 32, rnd() * 512, 1 + rnd() * 7, 1 + rnd() * 10); } }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, L / 8); return new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.8, ...porCima }); };
  const terra = pintar(128, 512, (c) => { for (let i = 0; i < 420; i++) { const x = 128 - rnd() ** 1.7 * 120, y = rnd() * 512, q = 6 + rnd() * 20; for (const oy of [-512, 0, 512]) { const d = c.createRadialGradient(x, y + oy, 0, x, y + oy, q); d.addColorStop(0, 'rgba(122,88,58,.3)'); d.addColorStop(1, 'rgba(122,88,58,0)'); c.fillStyle = d; c.fillRect(x - q, y + oy - q, q * 2, q * 2); } } }); terra.wrapT = T.RepeatWrapping; terra.repeat.set(1, L / 12);
  const amarela = gasta('#c99a2c'), branca = gasta('#d8d5cc'), barro = new T.MeshLambertMaterial({ map: terra, transparent: true, depthWrite: false, side: T.DoubleSide, ...porCima });
  /** Piso por cima do asfalto. O deslocamento evita que as duas superfícies briguem ao longe. */
  const piso = (src: string, larg: number, lado: number, color: number, z = 1) => { const t = tex(src, larg / lado, base / lado); return new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2, roughness: k.chuva ? 0.45 : 0.94, color, polygonOffset: true, polygonOffsetFactor: -z, polygonOffsetUnits: -z * 4 }); };
  const laje = pintar(256, 256, (c) => { c.fillStyle = '#a9a7a1'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = 130 + rnd() * 70; c.fillStyle = `rgba(${v},${v},${v - 6},.4)`; c.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 3); } c.fillStyle = 'rgba(40,40,42,.8)'; c.fillRect(0, 0, 256, 5); c.fillStyle = 'rgba(40,40,42,.25)'; for (let i = 0; i < 9; i++) c.fillRect(rnd() * 256, 0, 2, 256); }); laje.wrapS = laje.wrapT = T.RepeatWrapping; laje.repeat.set(2, L / 10);
  const pisos = { tijolo: piso(tijoloImg, m * 2, 3, 0xa39590), terra: piso(terraImg, m * 2 + 1.6, 3.7, 0xc9ab92, 3), novo: piso(asfaltoImg, m * 2, 3.9, 0x8b8c92), ponte: new T.MeshStandardMaterial({ map: laje, color: 0x85847f, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }) }, beiras = { terra: piso(terraImg, 6.8, 3.7, 0xb09478, 2), grama: piso(gramaImg, 6.8, 3.2, 0xa7ad82, 2) };
  const guia = new T.MeshStandardMaterial({ color: 0xb7b2a6, roughness: 0.95 }), verde = new T.MeshStandardMaterial({ color: 0x3f6b4a, roughness: 0.9 }), faixaZebra = new T.MeshStandardMaterial({ color: 0xcac7bf, roughness: 0.85, ...porCima }), poca = new T.MeshStandardMaterial({ color: 0x5d646b, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.6, depthWrite: false, ...porCima });
  const conc = new T.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.95 }), ferro = new T.MeshStandardMaterial({ color: 0x5d6670, roughness: 0.7 }), fio = new T.LineBasicMaterial({ color: 0x22252a });
  const halo = pintar(64, 64, (c) => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,236,190,1)'); q.addColorStop(0.2, 'rgba(255,205,120,.6)'); q.addColorStop(1, 'rgba(255,180,80,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }), brilho = new T.SpriteMaterial({ map: halo, blending: T.AdditiveBlending, depthWrite: false }), claro = new T.MeshBasicMaterial({ map: halo, transparent: true, opacity: 0.34, blending: T.AdditiveBlending, depthWrite: false });
  /** Luz acesa na ponta de um poste, só nas corridas de noite. */
  const lampada = (g: T.Group, x: number, y: number, z: number) => { if (!k.escuro) return; const s = new T.Sprite(brilho); s.scale.setScalar(2.6); s.position.set(x, y, z); const c = new T.Mesh(new T.PlaneGeometry(9, 11).rotateX(-Math.PI / 2), claro); c.position.set(x, 0.03, z); g.add(s, c); };
  const calca = (b: T.Group, j: Jeito) => {
    const espalha = em(b), faixaDe = (w: number, x: number, y: number, mt: T.Material, l = L) => { const o = new T.Mesh(new T.PlaneGeometry(w, l, 1, 60).rotateX(-Math.PI / 2), mt); o.position.set(x, y, -L / 2); o.receiveShadow = true; b.add(o); return o; }, solto = j.piso === 'terra' || j.piso === 'ponte';
    if (j.piso) faixaDe(m * 2 + (j.piso === 'terra' ? 1.6 : 0), 0, 0.005, pisos[j.piso], base);
    if (j.beira) for (const s of [-1, 1]) faixaDe(6.8, s * (m + 3.4), 0.01, beiras[j.beira], base);
    if (j.piso !== 'novo' && j.piso !== 'ponte') for (const s of [-1, 1]) { const g = new T.PlaneGeometry(2.6, L, 1, 60).rotateX(-Math.PI / 2); if (s < 0) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); } const o = new T.Mesh(g, barro); o.position.set(s * (m - 1.2), 0.009, -L / 2); b.add(o); }
    if (!j.piso || j.piso === 'ponte') { for (const x of [-0.17, 0.17]) faixaDe(0.13, x, 0.013, amarela); for (const s of [-1, 1]) faixaDe(0.13, s * (m - 1.1), 0.013, branca); }
    if (j.piso === 'novo') { for (const s of [-1, 1]) faixaDe(0.14, s * (m - 0.7), 0.013, branca); espalha(new T.PlaneGeometry(0.16, 3).rotateX(-Math.PI / 2), faixaZebra, Array.from({ length: 15 }, (_, i): [number, number, number] => [0, 0.013, -4 - i * 8])); }
    if (!j.piso || (j.piso === 'novo' && !j.beira)) espalha(new T.PlaneGeometry(0.55, 3.4).rotateX(-Math.PI / 2), faixaZebra, Array.from({ length: 12 }, (_, i): [number, number, number] => [(i - 5.5) * 1.18, 0.014, -58]));
    if (!solto && j.beira !== 'grama') for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const o = new T.Mesh(new T.BoxGeometry(0.24, 0.17, 9.98, 1, 1, 4), s > 0 && i % 4 === 1 && !j.piso ? verde : guia); o.position.set(s * (m + 0.12), 0.085, -(i + 0.5) * 10); o.receiveShadow = true; b.add(o); }
    if (j.piso !== 'novo' && j.piso !== 'ponte') espalha(new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2).scale(0.8, 1, 2), poca, Array.from({ length: 9 }, (_, i) => [(i % 2 ? 1 : -1) * (m - 0.6 - rnd() * 1.6), 0.016, -rnd() * L, 0, 0.35 + rnd() * 0.6]));
    if (j.publico) torcida({ ...k, bloco: b, espalha });
    if (!j.postes) return;
    // Postes de concreto com transformador, luminária e muitos fios.
    const px = m + 1.75, zs = [-14, -44, -74, -104], fios: number[] = [];
    espalha(new T.CylinderGeometry(0.11, 0.18, 9.4, 8), conc, zs.map((z) => [px, 4.7, z]), true); espalha(new T.BoxGeometry(2.1, 0.12, 0.12), conc, zs.flatMap((z): [number, number, number][] => [[px, 8.7, z], [px, 7.7, z]]));
    espalha(new T.CylinderGeometry(0.3, 0.3, 0.9, 12), ferro, [[px + 0.42, 6.7, zs[1]], [px + 0.42, 6.7, zs[3]]]);
    const braco = new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, 6.6, 0), new T.Vector3(-1, 7.4, 0), new T.Vector3(-2.3, 7.7, 0)]), 8, 0.045, 6); espalha(braco, k.metal, zs.map((z) => [px, 0, z])); espalha(new T.BoxGeometry(0.75, 0.12, 0.26), k.metal, zs.map((z) => [px - 2.5, 7.68, z]));
    for (const z of zs) { lampada(b, px - 2.5, 7.55, z); for (const [dx, y, cai] of [[-0.95, 8.8, 0.7], [-0.4, 8.8, 0.6], [0.4, 8.8, 0.75], [0.95, 8.8, 0.65], [-0.8, 7.8, 0.9], [0, 7.8, 1.1], [0.8, 7.8, 0.8], [0.1, 6.2, 0.7]]) for (let i = 0; i < 9; i++) for (const q of [i, i + 1]) { const u = q / 9; fios.push(px + dx, y - Math.sin(u * Math.PI) * cai, z - u * 30); }
      // Ramais que atravessam a rua.
      for (const dz of [-1.5, 7]) for (let i = 0; i < 9; i++) for (const q of [i, i + 1]) { const u = q / 9; fios.push(px - u * (m * 2 + 7), 7.7 - Math.sin(u * Math.PI) * 0.5 - u * 0.9, z + u * dz); } }
    b.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(fios, 3)), fio));
  };
  return { calca, lampada, asfalto: new T.MeshStandardMaterial({ color: 0x5f5d5a, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 }) };
}

/** Monta um grupo para cada setor pedido. Os repetidos na ordem do circuito reaproveitam o mesmo grupo. */
export function montarSetores(k: Canteiro, ordem: readonly Setor[], em: (g: T.Group) => Canteiro['espalha'], tardinha = false) {
  const L = k.trecho, frente = k.meia + 6.4, cor0 = tardinha ? 0xc08c64 : undefined, acesa = k.escuro ? 0.42 : 0, folha = materialFolha(cor0, fachadasImg, acesa), folha2 = materialFolha(cor0, prediosImg, acesa), folha3 = materialFolha(cor0, fotosImg, acesa), /** Paredes e objetos: à noite só as frentes ficam acesas. */ lisa = acesa ? materialFolha() : folha, obra = calceteiro(k, em), onda = pintar(256, 256, (c) => { c.fillStyle = '#b9b7a6'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 420; i++) { const x = rnd() * 256, y = rnd() * 256, w = 14 + rnd() * 46, v = rnd() < 0.5 ? 120 : 235; c.fillStyle = `rgba(${v},${v},${v - 8},.16)`; for (const ox of [-256, 0, 256]) { c.beginPath(); c.ellipse(x + ox, y, w, 1 + rnd() * 2.2, 0, 0, 7); c.fill(); } } }), agua = new T.MeshStandardMaterial({ map: onda, color: tardinha ? 0xb0703f : k.escuro ? 0x26364a : 0x6f7358, roughness: 0.3, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 }), pano = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), copa = (src: string, v: number) => new T.MeshLambertMaterial({ map: tex(src), alphaTest: 0.45, side: T.DoubleSide, color: new T.Color(1, 0.94, 0.46).multiplyScalar(v) }), arv = copa(arvoreImg, 3), pal = copa(palmeiraImg, 3.2), moi = copa(moitaImg, 2.6), prontos = new Map<Setor, T.Group>(); onda.wrapS = onda.wrapT = T.RepeatWrapping; onda.repeat.set(7, 16);
  const chapa = pintar(1024, 96, (c) => { c.fillStyle = '#ecebe6'; c.fillRect(0, 0, 1024, 96); c.fillStyle = '#b8202a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(430, 0); c.quadraticCurveTo(330, 8, 270, 60); c.lineTo(250, 70); c.lineTo(0, 70); c.fill(); c.fillStyle = '#eeb32c'; c.fillRect(0, 72, 250, 9); c.fillStyle = '#b8202a'; c.font = `italic 900 58px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POSTO FEIJÓ', 700, 50); }), letreiro = new T.MeshStandardMaterial({ map: chapa, roughness: 0.6 });
  const faz = (qual: Setor) => {
    const g = new T.Group(), espalha = em(g); obra.calca(g, JEITO[qual]);
    const poe = (geo: T.BufferGeometry, x: number, y: number, z: number, cor: number, ry = 0, sombra = false, mt: T.Material = lisa) => { const o = new T.Mesh(mt === lisa ? recorte(geo, 'liso', cor) : geo, mt); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = sombra; o.receiveShadow = true; g.add(o); return o; };
    /** Frente de um prédio virada para a rua. Devolve a largura. */
    const casa = (s: number, f: Fachada, z: number, x = frente, espelha = false) => {
      const [, , w, h, alto] = medida(f), larg = (alto * w) / h, p = new T.PlaneGeometry(larg, alto, 6, 1), no = p.attributes.normal; if (espelha) { const uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
      // A foto já traz a própria luz: as duas calçadas recebem o mesmo sol, senão um lado ficaria apagado.
      for (let i = 0; i < no.count; i++) no.setXYZ(i, s * 0.5, 0.75, 0.42);
      const o = new T.Mesh(recorte(p, f), f in FOTO ? folha3 : f in PREDIO ? folha2 : folha); o.position.set(s * x, alto / 2, z - larg / 2); o.rotation.y = (-s * Math.PI) / 2; g.add(o);
      const c = CORPO[f]; if (c) { const hb = alto * c[1], d = 6.5; poe(new T.BoxGeometry(d, hb, larg - 0.06), s * (x + d / 2 + 0.06), hb / 2, z - larg / 2, c[0], 0, true); poe(new T.BoxGeometry(d + 0.5, 0.16, larg + 0.3), s * (x + d / 2 + 0.45), hb + 0.02, z - larg / 2, 0x9d9890); }
      else if (alto < 6) poe(new T.BoxGeometry(0.24, alto - 0.08, larg), s * (x + 0.14), alto / 2 - 0.04, z - larg / 2, 0xc9bfa8);
      return larg;
    };
    /** Prédios em sequência; 'rua' abre uma esquina e um número é um recuo vazio, em metros. */
    const fila = (s: number, nomes: (Fachada | 'rua' | number)[], z0 = -1, z1 = -L + 1, vao = 0.5, x = frente) => { let z = z0; for (let i = 0; z > z1 && i < 40; i++) { const f = nomes[i % nomes.length]; if (typeof f === 'number') { z -= f; continue; } if (f === 'rua') { travessa(s, z - 4.5); z -= 9.4; continue; } const [, , w, h, a] = medida(f); if (z - (a * w) / h < z1 - 1.5) break; z -= casa(s, f, z, x) + vao; } };
    /** Rua que sai para o lado, com faixa de pedestre e placa de pare. */
    const travessa = (s: number, z: number) => { const o = new T.Mesh(new T.PlaneGeometry(24, 7.6, 12, 1).rotateX(-Math.PI / 2), obra.asfalto); o.position.set(s * (k.meia + 12), 0.02, z); o.receiveShadow = true; g.add(o); for (let i = 0; i < 6; i++) poe(new T.BoxGeometry(2.4, 0.01, 0.5), s * (k.meia + 4.4), 0.035, z - 2.9 + i * 1.16, 0xcac7bf); poe(new T.BoxGeometry(0.07, 2.5, 0.07), s * (k.meia + 1.6), 1.25, z + 4.2, 0x9aa0a6); poe(new T.CylinderGeometry(0.38, 0.38, 0.05, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), s * (k.meia + 1.6), 2.5, z + 4.24, 0xc02a26); planta(arv, 9, 0.95, [[s * (k.meia + 26), z - 2], [s * (k.meia + 28), z + 3, 1.15]]); };
    /** Barraca de feira com guarda-sol, caixotes e frutas. */
    const barraca = (x: number, z: number, cor: number) => { poe(new T.BoxGeometry(1.5, 0.85, 2.4), x, 0.42, z, 0x8a6a48, 0, true); const f = [0xd8452e, 0xe9b32c, 0x5b9c3a, 0x5a2a72, 0xf08a24]; for (let i = 0; i < 6; i++) poe(new T.BoxGeometry(0.62, 0.2, 0.68), x - 0.36 + (i % 2) * 0.72, 0.95, z - 0.78 + Math.floor(i / 2) * 0.78, f[Math.floor(rnd() * 5)]); poe(new T.CylinderGeometry(0.04, 0.04, 2.5, 6), x, 1.6, z, 0xe6e2d8); poe(new T.ConeGeometry(1.75, 0.6, 8), x, 2.75, z, cor, rnd(), true); };
    /** Bandeirinhas de festa cruzando a rua. */
    const bandeirinhas = (zs: number[]) => { const p: number[] = [], c: number[] = [], cs = [0xd8342c, 0xf2c230, 0x2e8b4f, 0x2f6fb4, 0x6a3a86, 0xf3efe4].map((q) => new T.Color(q)), W = k.meia + 5; for (const z of zs) for (let i = 0; i < 38; i++) { const u = (i + 0.5) / 38, x = -W + u * W * 2, y = 6.9 - Math.sin(u * Math.PI) * 1.1, q = cs[i % 6], d = (u - 0.5) * 7; p.push(x - 0.2, y, z + d, x + 0.2, y, z + d, x, y - 0.52, z + d); for (let n = 0; n < 3; n++) c.push(q.r, q.g, q.b); } const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setAttribute('color', new T.Float32BufferAttribute(c, 3)); b.computeVertexNormals(); g.add(new T.Mesh(b, pano)); };
    const banco = (x: number, z: number) => { poe(new T.BoxGeometry(0.5, 0.09, 1.8), x, 0.46, z, 0x7a4a2c); poe(new T.BoxGeometry(0.08, 0.5, 1.8), x + Math.sign(x) * 0.24, 0.74, z, 0x7a4a2c); for (const d of [-0.7, 0.7]) poe(new T.BoxGeometry(0.42, 0.44, 0.1), x, 0.22, z + d, 0xb7b2a6); };
    const onibus = (x: number, z: number) => { poe(new T.BoxGeometry(2.45, 2.7, 11.9), x, 1.72, z, 0xe8e8e4, 0, true); for (const s of [-1, 1]) { const p = new T.PlaneGeometry(12, 3.1), no = p.attributes.normal; for (let i = 0; i < no.count; i++) no.setXYZ(i, s * 0.5, 0.75, 0.42); const o = new T.Mesh(recorte(p, 'onibus'), folha2); o.position.set(x + s * 1.25, 1.55, z); o.rotation.y = (s * Math.PI) / 2; g.add(o); } poe(new T.PlaneGeometry(2.1, 1.1), x, 2.3, z + 5.97, 0x23272b); poe(new T.PlaneGeometry(2.4, 0.7), x, 0.75, z + 5.97, 0x1f8a6a); };
    const barco = (x: number, z: number, cor: number, ry = 0) => { const f = new T.Shape(); f.moveTo(-0.8, -3); f.lineTo(0.8, -3); f.quadraticCurveTo(1.1, 1, 0, 3.8); f.quadraticCurveTo(-1.1, 1, -0.8, -3); poe(new T.ExtrudeGeometry(f, { depth: 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2), x, 0.02, z, cor, ry, true); poe(new T.BoxGeometry(1.35, 0.1, 3), x, 1.72, z + 0.6, 0xe6e2d8, ry); for (const dx of [-0.55, 0.55]) for (const dz of [-0.7, 1.9]) poe(new T.BoxGeometry(0.06, 1.1, 0.06), x + dx, 1.15, z + dz, 0xe6e2d8); };
    const cercaVara = (s: number, z0: number, z1: number, x = frente - 1.6) => { for (let z = z0; z > z1; z -= 2.6) poe(new T.BoxGeometry(0.14, 1.25, 0.14), s * x, 0.62, z, 0x7d6b55); for (const y of [0.45, 0.85, 1.15]) poe(new T.BoxGeometry(0.03, 0.03, z0 - z1), s * x, y, (z0 + z1) / 2, 0x9aa0a6); };
    const planta = (mt: T.Material, alto: number, prop: number, pts: [number, number, number?][]) => espalha(new T.PlaneGeometry(alto * prop, alto), mt, pts.flatMap(([x, z, e = 1], i) => [0, 1.57].map((q): [number, number, number, number, number] => [x, (alto * e) / 2 - 0.1, z, i + q, e])));
    const fundo = (s: number, n = 9) => planta(arv, 9.5, 0.95, Array.from({ length: n }, (_, i) => [s * (frente + 10 + (i % 3) * 3), -6 - i * (108 / n) - rnd() * 5, 0.9 + rnd() * 0.5]));
    /** Mureta de concreto vermelha e branca nas curvas do centro. */
    const mureta = (s: number, z0: number, n: number) => { for (let i = 0; i < n; i++) poe(new T.BoxGeometry(0.42, 0.72, 2.3), s * (k.meia + 1.35), 0.36, z0 - i * 2.4, i % 2 ? 0xf2efe8 : 0xb8242c, 0, true); };
    if (qual === 'centro') {
      fila(-1, ['modarosa', 'fileira', 'penelope', 'esq4', 'rua', 'amarelo', 'listras', 'esquina', 'acougue', 'gal8', 'casinha']); fila(1, ['azulao', 'hotelf', 'lojaazul', 'rua', 'vermelha', 'gas', 'casinha', 'fileira', 'hotelf', 'amarelo']); mureta(-1, -22, 6); bandeirinhas([-16, -34, -78, -98]);
      // Semáforo sobre a faixa de pedestre.
      poe(new T.CylinderGeometry(0.09, 0.12, 6, 8), k.meia + 0.9, 3, -61, 0x5d6670, 0, true); poe(new T.BoxGeometry(5.4, 0.11, 0.11), k.meia - 1.8, 5.9, -61, 0x5d6670); poe(new T.BoxGeometry(0.42, 1.15, 0.32), k.meia - 4.2, 5.4, -61, 0x1b1d20); [0x5a1614, 0x5a4412, 0x36d07a].forEach((c, i) => poe(new T.CircleGeometry(0.13, 12), k.meia - 4.2, 5.75 - i * 0.35, -60.83, c));
     
    }
    if (qual === 'mercado') {
      casa(-1, 'mercado', -6, frente + 4); fila(-1, ['vermelha', 'rua', 'acougue', 'casinha', 'amarelo', 'listras'], -46); fila(1, [2, 'amarelo', 'casinha', 'facem', 'monit', 'portaog', 'refri', 'rua', 'pedra', 'acougue', 'listras', 'garagem', 'esquina']);
      const cs = [0x2e8b4f, 0xf2efe6, 0xd8342c, 0xf2c230, 0x2f6fb4]; for (let i = 0; i < 8; i++) barraca(-(k.meia + 2.6 + (i % 2) * 3.1), -7 - i * 4.4, cs[i % 5]); for (let i = 0; i < 9; i++) if (i !== 2) barraca(k.meia + 3.7, -8 - i * 11.6, cs[(i + 2) % 5]);
     
    }
    if (qual === 'igreja') { fila(-1, ['garagem', 'pedra', 'moto', 'rua', 'grades', 'casa1', 'amarelo', 'murobranco', 'pedra']); casa(1, 'clinica', -2); casa(1, 'assembleia', -14, frente + 1.2); casa(1, 'saofran', -52, frente + 1.2); fila(1, ['rua', 'casa1', 'grades', 'garagem', 'esquina', 'murobranco'], -70); planta(pal, 9, 0.55, [[frente + 1.5, -10], [frente + 1.5, -38, 0.85], [frente + 1.5, -48, 1.1], [frente + 2, -67, 0.9]]); fundo(1); fundo(-1, 7); }
    if (qual === 'avenida') {
      // Prédios recuados, jardim, fileira de palmeiras e postes de duas luzes.
      fila(-1, ['hotelf', 3, 'clinica', 'rua', 'azulao', 3, 'amarelo', 4, 'fileira', 3, 'pedra', 3, 'clinica'], -2, -L + 1, 0.6, frente + 4); fila(1, ['lojaazul', 3, 'amarelo', 3, 'clinica', 'rua', 'hotelf', 4, 'vermelha', 3, 'listras', 3, 'modarosa'], -4, -L + 1, 0.6, frente + 4);
      for (const s of [-1, 1]) { planta(pal, 10.5, 0.52, Array.from({ length: 10 }, (_, i) => [s * (k.meia + 2.4), -5 - i * 12, 0.94 + (i % 3) * 0.08])); planta(moi, 1.1, 1.25, Array.from({ length: 24 }, (_, i) => [s * (frente + 0.6), -3 - i * 4.8, 0.8 + rnd() * 0.4])); for (let i = 0; i < 5; i++) { const x = s * (k.meia + 1.1), z = -11 - i * 24; poe(new T.CylinderGeometry(0.07, 0.11, 8, 8), x, 4, z, 0xdfe2e4, 0, true); poe(new T.BoxGeometry(3.4, 0.1, 0.14), x, 7.95, z, 0xdfe2e4); for (const d of [-1.5, 1.5]) poe(new T.BoxGeometry(0.8, 0.1, 0.3), x + d, 7.86, z, 0xf6efdc); obra.lampada(g, x - s * 1.5, 7.7, z); } banco(s * (k.meia + 3.6), -30); banco(s * (k.meia + 3.6), -78); }
     
    }
    if (qual === 'avenida') {
      // Arco branco do açaí, com os grafismos vermelhos e os pés pintados da foto.
      const R = k.meia + 2.9, f = new T.Shape(); f.absarc(0, 0, R, 0, Math.PI, false); f.absarc(0, 0, R - 1.7, Math.PI, 0, true); const o = new T.Mesh(new T.ExtrudeGeometry(f, { depth: 1.1, bevelEnabled: false, curveSegments: 40 }), new T.MeshStandardMaterial({ color: 0xc9cbcd, roughness: 0.7 })); o.position.set(0, -0.3, -66.1); o.castShadow = true; g.add(o);
      const vermelho = new T.MeshStandardMaterial({ roughness: 0.7, side: T.DoubleSide, color: 0xb02434 }), risco = (a: number, b: number, r0: number, r1: number) => { const p = new T.Shape(); p.absarc(0, 0, r1, a, b, false); p.absarc(0, 0, r0, b, a, true); const q = new T.Mesh(new T.ShapeGeometry(p, 8), vermelho); q.position.set(0, -0.3, -64.97); g.add(q); };
      for (const base of [0.52, Math.PI - 1.02]) { for (let i = 0; i < 5; i++) risco(base + i * 0.11, base + i * 0.11 + 0.05, R - 1.62, R - 0.08); risco(base, base + 0.49, R - 0.3, R - 0.08); risco(base, base + 0.49, R - 1.62, R - 1.4); }
      for (const s of [-1, 1]) { const p = new T.PlaneGeometry(1.66, 4.7, 1, 12), v = p.attributes.position; if (s < 0) { const uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); } for (let i = 0; i < v.count; i++) { const y = v.getY(i) + 2.35, rr = R - 0.85 + s * v.getX(i); v.setXY(i, s * Math.sqrt(rr * rr - y * y), y); } const q = new T.Mesh(recorte(p, 'folhas'), folha3); q.position.set(0, -0.2, -64.95); g.add(q); }
    }
    if (qual === 'rodoviaria') {
      casa(-1, 'rodo', -14, frente + 12); poe(new T.PlaneGeometry(13, 44).rotateX(-Math.PI / 2), -(k.meia + 11), 0.04, -30, 0x8d8a84); poe(new T.BoxGeometry(7, 0.35, 34), -(frente + 7.6), 5.1, -31, 0x2a5f8f, 0, true); for (let i = 0; i < 5; i++) poe(new T.CylinderGeometry(0.13, 0.13, 5, 8), -(frente + 4.6), 2.5, -16 - i * 7.6, 0xdfe2e4);
      onibus(-(k.meia + 4.6), -18); onibus(-(k.meia + 4.6), -33); onibus(-(k.meia + 8.4), -46);
      fila(-1, ['rua', 'vermelha', 'amarelo', 'listras', 'gal8', 'casinha'], -56); fila(1, ['esquina', 'gal8', 'amarelo', 'rua', 'hotelf', 'casinha', 'listras', 'acougue', 'esq11', 'gas']); fundo(-1, 5);
    }
    if (qual === 'estadio') {
      for (const [f, z] of [['estadio', -2], ['ginasio', -30], ['ginasio', -51], ['ginasio', -72], ['estadio', -94]] as const) casa(-1, f, z, frente + 0.4);
      for (let i = 0; i < 7; i++) poe(new T.BoxGeometry(1.2, 3.4 + i * 0.62, 84), -(frente + 9 + i * 1.2), (3.4 + i * 0.62) / 2, -60, i % 2 ? 0xd9d6cc : 0x2e8b4f); poe(new T.BoxGeometry(10, 0.25, 86), -(frente + 13), 11.2, -60, 0xe4e6e2, 0, true); for (let i = 0; i < 8; i++) poe(new T.BoxGeometry(0.24, 4, 0.24), -(frente + 17), 9.3, -20 - i * 11.4, 0x8d9296);
      for (const z of [-10, -110]) { const x = -(frente + 7.5); poe(new T.CylinderGeometry(0.2, 0.34, 17, 8), x, 8.5, z, 0xb7bbc0, 0, true); poe(new T.BoxGeometry(0.4, 2.4, 4.4), x, 17.6, z, 0x6a7076); for (let i = 0; i < 8; i++) poe(new T.CircleGeometry(0.4, 12).rotateY(Math.PI / 2), x + 0.22, 17 + (i % 2) * 1.1, z - 1.6 + Math.floor(i / 2) * 1.06, 0xfff6dc); obra.lampada(g, x + 0.6, 17.6, z); }
      fila(1, ['clinica', 'casa1', 'rua', 'amarelo', 'moto', 'grades', 'esq11', 'rua', 'garagem', 'casinha', 'listras']); bandeirinhas([-26, -52, -92]); fundo(1);
    }
    if (qual === 'vila') { fila(-1, ['moto', 1, 'grades', 'casaam', 'rua', 'murobranco', 'pedra', 1, 'casav', 'garagem', 1, 'casar', 'esq11']); fila(1, ['obra', 'garagem', 1, 'casaaz', 'rua', 'grades', 'pedra', 1, 'casar', 'murobranco', 'casaam', 'moto']); for (const s of [-1, 1]) planta(arv, 6.4, 0.95, Array.from({ length: 6 }, (_, i) => [s * (k.meia + 3.6), -10 - i * 20 - (s > 0 ? 8 : 0), 0.85 + rnd() * 0.35])); fundo(-1); fundo(1); }
    if (qual === 'palafitas') {
      // Casas de madeira sobre esteios, com o rio aparecendo entre elas.
      const o = new T.Mesh(new T.PlaneGeometry(26, L + 0.4, 6, 30).rotateX(-Math.PI / 2), agua); o.position.set(-(frente + 15), 0.02, -L / 2); g.add(o); casa(-1, 'rio', -1, frente + 27); casa(-1, 'rio', -58, frente + 27, true);
      fila(-1, ['madaz', 4, 'madcru', 5, 'madv', 4], -3); fila(1, ['madv', 3, 'sitio', 3, 'madcru', 4, 'madaz', 3]); barco(-(frente + 12), -20, 0x2f6fb4, 0.3); barco(-(frente + 11), -56, 0xb8342c, -0.2); barco(-(frente + 13), -92, 0x2e8b4f, 0.15); fundo(1, 11); planta(pal, 9, 0.55, [[frente - 1.4, -14], [-(frente - 1.2), -40, 1.1], [frente - 1.2, -72, 0.9], [-(frente - 1), -101]]); planta(moi, 1.3, 1.25, Array.from({ length: 20 }, (_, i) => [(i % 2 ? 1 : -1) * (k.meia + 2 + rnd() * 2), -4 - i * 5.8, 0.6 + rnd() * 0.6]));
    }
    if (qual === 'ponte') {
      for (const s of [-1, 1]) {
        const o = new T.Mesh(new T.PlaneGeometry(64, L + 0.4, 12, 40).rotateX(-Math.PI / 2), agua); o.position.set(s * (k.meia + 33), 0.02, -L / 2); g.add(o); casa(s, 'rio', -1, 58, s > 0); casa(s, 'rio', -58, 58, s < 0);
        const x = s * (k.meia + 0.7); poe(new T.BoxGeometry(0.36, 0.95, L, 1, 1, 40), x, 0.47, -L / 2, 0xc3c0b7, 0, true); poe(new T.BoxGeometry(0.3, 0.34, L, 1, 1, 40), x, 6.1, -L / 2, 0x3f6f8c, 0, true);
        for (let i = 0; i <= 12; i++) { poe(new T.BoxGeometry(0.28, 5.4, 0.3), x, 3.4, -i * 9.95 - 0.2, 0x3f6f8c); if (i < 12) for (const d of [-1, 1]) poe(new T.BoxGeometry(0.12, 11, 0.16).rotateX(d * 1.09), x, 3.5, -i * 9.95 - 5.1, 0x4c7f9c); if (i < 12) poe(new T.BoxGeometry(0.4, 0.3, 1.5), x - s * 0.02, 0.74, -i * 9.95 - 5, i % 2 ? 0xe3b63a : 0x24262a); }
      }
      for (let i = 0; i < 7; i++) poe(new T.BoxGeometry(k.meia * 2 + 1.6, 0.26, 0.3), 0, 6.1, -i * 19.9 - 0.2, 0x3f6f8c); for (const [x, z, c, a] of [[-18, -24, 0x2f6fb4, 0.5], [22, -48, 0xb8342c, -0.6], [-26, -78, 0xe3b63a, 1.1], [17, -100, 0x2e8b4f, 0.2]]) barco(x, z, c, a);
    }
    if (qual === 'ramal') { fila(-1, [8, 'madcru', 14, 'cerca', 'cerca', 6, 'madv', 16, 'sitio'], -2); fila(1, [18, 'sitio', 10, 'madaz', 20, 'madcru', 12], -2); for (const s of [-1, 1]) { cercaVara(s, -1, -L + 1, k.meia + 3.4); fundo(s, 14); planta(arv, 10, 0.95, Array.from({ length: 5 }, (_, i) => [s * (frente + 5), -9 - i * 25 - (s > 0 ? 11 : 0), 0.9 + rnd() * 0.4])); planta(pal, 8.6, 0.55, Array.from({ length: 4 }, (_, i) => [s * (k.meia + 5), -22 - i * 27 + s * 6, 0.85 + rnd() * 0.3])); planta(moi, 1.5, 1.25, Array.from({ length: 26 }, (_, i) => [s * (k.meia + 1.8 + rnd() * 1.4), -2 - i * 4.5, 0.5 + rnd() * 0.6])); } }
    if (qual === 'saida') {
      for (const s of [-1, 1]) { planta(arv, 11.5, 0.95, Array.from({ length: 19 }, (_, i) => [s * (k.meia + 6.2 + (i % 3) * 3.4), -3 - i * 6.2, 0.85 + rnd() * 0.5])); planta(pal, 10.5, 0.55, Array.from({ length: 7 }, (_, i) => [s * (k.meia + 5.4 + (i % 2) * 3), -10 - i * 17, 0.9 + rnd() * 0.3])); planta(moi, 1.7, 1.25, Array.from({ length: 34 }, (_, i) => [s * (k.meia + 2.6 + rnd() * 2.6), -1 - i * 3.5, 0.6 + rnd() * 0.7])); poe(new T.BoxGeometry(0.07, 0.32, L, 1, 1, 40), s * (k.meia + 0.8), 0.64, -L / 2, 0xb7bdc4); for (let i = 0; i < 30; i++) poe(new T.BoxGeometry(0.12, 0.75, 0.12), s * (k.meia + 0.88), 0.37, -2 - i * 4, 0x8d9296); }
      const verde = pintar(1024, 256, (c) => { c.fillStyle = '#0b6b3f'; c.fillRect(0, 0, 1024, 256); c.strokeStyle = '#fff'; c.lineWidth = 7; c.strokeRect(12, 12, 1000, 232); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `800 78px ${FONTE}`; c.fillText('BR-364  Rio Branco', 60, 84); c.fillText('Tarauacá', 60, 178); c.textAlign = 'right'; c.fillText('↑', 960, 84); c.fillText('→', 960, 178); }), p = new T.Mesh(new T.PlaneGeometry(9, 2.25), new T.MeshStandardMaterial({ map: verde, roughness: 0.6, emissive: 0xffffff, emissiveMap: verde, emissiveIntensity: k.escuro ? 0.5 : 0.08 })); p.position.set(0, 6.5, -63.8); g.add(p); for (const s of [-1, 1]) poe(new T.CylinderGeometry(0.17, 0.2, 7.8, 10), s * (k.meia + 1.5), 3.9, -64, 0xaab2bf, 0, true); for (const y of [6, 7.1]) poe(new T.BoxGeometry(k.meia * 2 + 3.2, 0.14, 0.14), 0, y, -64, 0xaab2bf);
    }
    if (qual === 'prefeitura') {
      fila(-1, ['fileira', 'azulao', 'rua', 'casa1b', 'modarosa', 'esquina', 'casinha', 'listras', 'amarelo', 'acougue']); casa(1, 'prefeitura', -5, frente + 1.6); casa(1, 'natal', -98, frente + 3);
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
      casa(-1, 'esq11', -8); fila(-1, ['gas', 'rua', 'amarelo', 'listras', 'esquina', 'casinha'], -64); fila(1, ['listras', 'esq11', 'amarelo', 'rua', 'vermelha', 'casinha', 'casa1', 'garagem', 'acougue']); fundo(-1, 7);
    }
    if (qual === 'rio') {
      casa(-1, 'rio', -1, frente + 14); casa(-1, 'rio', -58, frente + 14, true); planta(moi, 1.5, 1.25, Array.from({ length: 34 }, (_, i) => [-(frente + rnd() * 9), -2 - i * 3.4, 0.6 + rnd() * 0.7])); planta(pal, 9, 0.55, [[-(frente + 5), -24], [-(frente + 8), -70, 1.15], [-(frente + 4), -104, 0.9]]);
      // Guarda-corpo zebrado da rampa do porto.
      for (let i = 0; i < 20; i++) poe(new T.BoxGeometry(0.14, 0.34, 1.5), -frente, 0.85, -24 - i * 1.5, i % 2 ? 0x24262a : 0xe3b63a); fila(1, ['penelope', 'quiosque', 2, 'listras', 'rua', 'casinha', 'esq11', 'quiosque', 2, 'acougue', 'amarelo', 'penelope']); for (let i = 0; i < 5; i++) { const z = -14 - i * 21; poe(new T.CylinderGeometry(0.04, 0.04, 2.5, 6), k.meia + 3.4, 1.25, z, 0xe6e2d8); poe(new T.ConeGeometry(1.6, 0.55, 8), k.meia + 3.4, 2.6, z, [0x2e8b4f, 0xf2c230, 0xd8342c][i % 3], 0, true); poe(new T.CylinderGeometry(0.55, 0.55, 0.06, 12), k.meia + 3.4, 0.74, z, 0xf2efe6); } barco(-(frente + 7), -34, 0x2f6fb4, 0.4); barco(-(frente + 8), -80, 0xb8342c, -0.3);
    }
    if (qual === 'escola') { fila(-1, ['muro'], -1, -L + 1, 0); poe(new T.BoxGeometry(7, 6, 70), -(frente + 13), 3, -56, 0xf0f1f3, 0, true); poe(new T.BoxGeometry(8, 0.3, 71), -(frente + 13), 6.1, -56, 0xa8a49c); poe(new T.BoxGeometry(7.1, 1, 70.1), -(frente + 13), 0.9, -56, 0x2f6fb4); fila(1, ['escola', 'rua', 'casas7', 'cerca', 'pedra', 'portao', 'casa1', 'grades', 'cerca', 'moto'], -4); fundo(-1, 7); fundo(1, 10); }
    if (qual === 'bairro') { fila(-1, ['murovelho', 'casa1', 'portao', 'casa2', 'murovelho', 'casas7', 'cerca', 'sitio', 'murovelho']); fila(1, ['casas7', 'murobranco', 'cerca', 'obra', 'casa2', 'sitio', 'casa1', 'portao', 'garagem']); fundo(-1); fundo(1); }
    if (qual === 'galpoes') { fila(-1, ['ads', 'portaog', 'facem', 'monit', 'refri', 'portao', 'ads'], -1, -L + 1, 0.1); poe(new T.BoxGeometry(14, 6.4, 60), -(frente + 12), 3.2, -54, 0xc4cad0, 0, true); poe(new T.CylinderGeometry(7.4, 7.4, 60, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.4, 1), -(frente + 12), 6.3, -54, 0xb3bac2); fila(1, ['gal8', 'garagem', 'rua', 'esquina', 'casa1', 'obra', 'portao', 'vermelha', 'amarelo']); fundo(-1, 5); }
    juntarParadas(g); fatiar(g); g.visible = false; return g;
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
