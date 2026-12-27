import capaEvasao from '@/assets/jogos2/capa-fuga.webp';
import capaPerseguicao from '@/assets/jogos2/capa.webp';
import central from '@/assets/hero-command.webp';
import corredor from '@/assets/institutional-banner-bg.webp';
import equipes from '@/assets/home-background.webp';
import francBracos from '@/assets/jogos2/franc-bracos.webp';
import francPose from '@/assets/jogos2/franc-pose.webp';
import logoSrc from '@/assets/logo-plantao-pro.webp';
import qrSvg from '@/assets/qr-assinatura.svg?raw';
import { T, pintar, tex } from './tres';

/** Propagandas da casa, com fotos do próprio site. Servem de cartaz na parede e de outdoor na estrada. */
interface Anuncio { foto?: string; titulo: string[]; texto: string; cor: string; tinta?: string }
const ANUNCIOS: Anuncio[] = [
  { foto: equipes, titulo: ['Alfa, Bravo,', 'Charlie e Delta'], texto: 'Sua escala na palma da mão', cor: '#ffc22e' },
  { foto: corredor, titulo: ['Gestor', 'de Rondas'], texto: 'A noite inteira dividida entre a equipe', cor: '#5fb4ff' },
  { foto: capaPerseguicao, titulo: ['Perseguição'], texto: 'Assuma o volante da viatura', cor: '#ff5a4a' },
  { foto: central, titulo: ['Plantão', 'conectado'], texto: 'Escala, avisos e rondas em um só lugar', cor: '#ffc22e' },
  { foto: capaEvasao, titulo: ['Evasão'], texto: 'Corra, pule e alcance', cor: '#ff9a3d' },
  { titulo: ['Franc Denis'], texto: 'Desenvolvedor do PlantãoPro', cor: '#ffc22e' },
];
export const QUANTOS = ANUNCIOS.length, DO_AUTOR = ANUNCIOS.length - 1;
const FONTE = 'Archivo, Arial, sans-serif', fotos = new Map<string, Promise<HTMLImageElement>>();
const foto = (src: string) => { let p = fotos.get(src); if (!p) fotos.set(src, p = new Promise((ok, nao) => { const i = new Image(); i.onload = () => ok(i); i.onerror = nao; i.src = src; })); return p; };
const quadros = [...qrSvg.matchAll(/M(\d+) (\d+)h1v1/g)].map((m) => [+m[1], +m[2]]);

/** Textura do anúncio `n`. Em pé vira cartaz; deitada, outdoor. A foto entra assim que carrega. */
export function anuncio(n: number, w: number, h: number) {
  const a = ANUNCIOS[n % QUANTOS], deitado = w > h, u = Math.min(w, h) / 512;
  const desenha = (c: CanvasRenderingContext2D, img?: HTMLImageElement, logo?: HTMLImageElement) => {
    c.fillStyle = '#0c1420'; c.fillRect(0, 0, w, h);
    if (img) { const fh = deitado ? h : h * 0.72, e = Math.max(w / img.width, fh / img.height); c.save(); c.beginPath(); c.rect(0, 0, w, fh); c.clip(); c.drawImage(img, (w - img.width * e) / 2, (fh - img.height * e) / 2, img.width * e, img.height * e); c.restore(); }
    const sombra = deitado ? c.createLinearGradient(0, 0, w * 0.75, 0) : c.createLinearGradient(0, h * 0.4, 0, h * 0.72);
    if (deitado) { sombra.addColorStop(0, 'rgba(8,14,24,.95)'); sombra.addColorStop(0.55, 'rgba(8,14,24,.72)'); sombra.addColorStop(1, 'rgba(8,14,24,0)'); } else { sombra.addColorStop(0, 'rgba(12,20,32,0)'); sombra.addColorStop(1, 'rgba(12,20,32,1)'); }
    c.fillStyle = sombra; c.fillRect(0, 0, w, h); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    const x = 36 * u, larg = deitado ? w * 0.62 : w - x * 2;
    if (!a.foto) { // Assinatura: código para apontar a câmera
      const lado = deitado ? h * 0.66 : w * 0.62, qx = deitado ? w - lado - x * 1.4 : (w - lado) / 2, qy = deitado ? (h - lado) / 2 : h * 0.08, m = lado / 37; c.fillStyle = '#fff'; c.fillRect(qx, qy, lado, lado); c.fillStyle = '#0b0d11'; for (const [i, j] of quadros) c.fillRect(qx + i * m, qy + j * m, m + 0.4, m + 0.4);
    }
    const corpo = (deitado ? 92 : 72) * u, base = deitado ? h * (a.titulo.length > 1 ? 0.46 : 0.56) : h * (a.titulo.length > 1 ? 0.7 : 0.74); c.fillStyle = '#fff'; c.font = `900 ${corpo}px ${FONTE}`; a.titulo.forEach((t, i) => c.fillText(t, x, base + i * corpo * 0.98, larg));
    const y = base + (a.titulo.length - 1) * corpo * 0.98; c.fillStyle = a.cor; c.font = `700 ${(deitado ? 38 : 30) * u}px ${FONTE}`; c.fillText(a.texto, x, y + (deitado ? 58 : 48) * u, larg);
    if (logo) { const l = (deitado ? 130 : 128) * u; c.drawImage(logo, deitado ? x - 10 * u : w - l - 22 * u, deitado ? 22 * u : 18 * u, l, l); }
    c.fillStyle = 'rgba(255,255,255,.82)'; c.font = `600 ${22 * u}px ${FONTE}`; c.fillText('acplantao.online  |  por Franc Denis', x, h - 26 * u, w - x * 2);
    c.strokeStyle = a.cor; c.lineWidth = 7 * u; c.strokeRect(3.5 * u, 3.5 * u, w - 7 * u, h - 7 * u);
  };
  const t = pintar(w, h, (c) => desenha(c));
  void Promise.all([a.foto ? foto(a.foto) : undefined, foto(logoSrc)]).then(([i, l]) => { desenha((t.image as HTMLCanvasElement).getContext('2d')!, i, l); t.needsUpdate = true; }).catch(() => {});
  return t;
}

/** Outdoor do patrocinador, com a pessoa recortada saindo do canto direito. Deitado, na proporção 2:1. */
export function patrocinio(n: number, w: number, h: number) {
  const claro = n % 2 === 1, desenha = (c: CanvasRenderingContext2D, img?: HTMLImageElement) => {
    c.fillStyle = claro ? '#f1b51c' : '#121a28'; c.fillRect(0, 0, w, h); c.fillStyle = claro ? '#14285a' : '#b3202a'; c.beginPath(); c.moveTo(w * 0.7, 0); c.lineTo(w, 0); c.lineTo(w, h); c.lineTo(w * 0.52, h); c.fill();
    // Na versão clara a foto fica presa à faixa azul, e o braço aberto sai de trás do amarelo.
    if (img) { const corte = claro ? 0.62 : 1, ih = h * 0.94, iw = (img.width * ih) / (img.height * corte); c.save(); if (claro) c.clip(); c.drawImage(img, 0, 0, img.width, img.height * corte, claro ? w * 0.79 - iw * 0.52 : w * 0.985 - iw, h - ih, iw, ih); c.restore(); }
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = claro ? '#14285a' : '#ffc22e'; c.font = `800 ${h * 0.1}px ${FONTE}`; c.fillText('Patrocínio', w * 0.05, h * 0.23); c.fillStyle = claro ? '#10131a' : '#fff'; c.font = `italic 900 ${h * 0.32}px ${FONTE}`; c.fillText('Franc', w * 0.045, h * 0.54, w * 0.42); c.fillText("D'nis", w * 0.045, h * 0.85, w * 0.42);
  };
  const t = pintar(w, h, (c) => desenha(c)); t.anisotropy = 8;
  void foto(claro ? francBracos : francPose).then((i) => { desenha((t.image as HTMLCanvasElement).getContext('2d')!, i); t.needsUpdate = true; }).catch(() => {});
  return t;
}

/** Figura recortada em tamanho natural, em pé na beira da pista. */
export function totem(escuro: boolean) {
  const alto = 1.8, map = tex(francBracos), m = new T.MeshStandardMaterial({ map, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: escuro ? 0.4 : 0.15 }), g = new T.Group();
  const p = new T.Mesh(new T.PlaneGeometry((alto * 728) / 758, alto), m); p.position.y = alto / 2; p.castShadow = true; g.add(p); return g;
}

/** Assinatura pintada com estêncil na alvenaria. */
export const estencil = () => pintar(768, 300, (c) => {
  c.fillStyle = '#12294f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 44px ${FONTE}`; c.fillText('Desenvolvido por', 384, 66); c.font = `900 122px ${FONTE}`; c.fillText('Franc Denis', 384, 158, 740); c.fillStyle = '#d98a00'; c.fillRect(90, 236, 588, 10);
  // Falhas da tinta
  c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 600; i++) { c.globalAlpha = Math.random() * 0.8; c.fillRect(Math.random() * 768, Math.random() * 300, 1 + Math.random() * 5, 1 + Math.random() * 3); }
});

/** Outdoor com estrutura, para a beira da estrada. */
export function outdoor(n: number, larg: number, alto: number, topo: number, escuro: boolean, arte = anuncio) {
  const g = new T.Group(), ferro = new T.MeshStandardMaterial({ color: 0x4c535c, roughness: 0.6, metalness: 0.5 }), map = arte(n, 1024, Math.round((1024 * alto) / larg));
  const face = new T.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: escuro ? 0.55 : 0.12, roughness: 0.7 });
  const p = new T.Mesh(new T.BoxGeometry(larg, alto, 0.16), [ferro, ferro, ferro, ferro, face, ferro]); p.position.y = topo - alto / 2; g.add(p);
  if (topo > alto + 0.5) for (const q of [-1, 1]) { const m = new T.Mesh(new T.CylinderGeometry(0.11, 0.14, topo - alto * 0.5, 9), ferro); m.position.set(q * larg * 0.3, (topo - alto * 0.5) / 2, -0.2); g.add(m); }
  if (topo > alto + 0.5) for (const q of [-0.3, 0.3]) { const b = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 0.8), ferro), l = new T.Mesh(new T.BoxGeometry(0.42, 0.09, 0.16), escuro ? new T.MeshBasicMaterial({ color: 0xfff0c8 }) : ferro); b.position.set(q * larg, topo + 0.12, 0.4); l.position.set(q * larg, topo + 0.1, 0.8); g.add(b, l); }
  return g;
}

/** Placa verde de boas-vindas na entrada da cidade, sobre dois postes. */
export function placaCidade(cidade: string, escuro: boolean) {
  const g = new T.Group(), map = pintar(1024, 512, (c) => {
    c.fillStyle = '#0b6b3f'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#f2c81e'; c.fillRect(0, 424, 1024, 88); c.strokeStyle = '#fff'; c.lineWidth = 12; c.strokeRect(16, 16, 992, 392); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fff'; c.font = `700 88px ${FONTE}`; c.fillText('Bem-vindo a', 512, 112); let n = 190; do { c.font = `900 ${n}px ${FONTE}`; n -= 6; } while (c.measureText(cidade).width > 920); c.fillText(cidade, 512, 268);
    c.fillStyle = '#10261a'; c.font = `800 54px ${FONTE}`; c.fillText('Estado do Acre', 512, 470);
  }); map.anisotropy = 8;
  const m = new T.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: escuro ? 0.6 : 0.1 }), aco = new T.MeshStandardMaterial({ color: 0x8d949c, metalness: 0.5, roughness: 0.5 });
  const p = new T.Mesh(new T.BoxGeometry(4.8, 2.4, 0.1), [aco, aco, aco, aco, m, aco]); p.position.y = 3.4; p.castShadow = true; g.add(p);
  for (const x of [-1.7, 1.7]) { const q = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 4.6, 12), aco); q.position.set(x, 2.3, -0.13); q.castShadow = true; g.add(q); }
  return g;
}
