import noite from '@/assets/jogos2/ceu.webp';
import cidade from '@/assets/jogos2/cena-cidade.webp';
import amanhecer from '@/assets/jogos2/cena-amanhecer.webp';
import rio from '@/assets/jogos2/cena-rio.webp';
import neblina from '@/assets/jogos2/cena-neblina.webp';
import temporal from '@/assets/jogos2/cena-temporal.webp';
import estrelas from '@/assets/jogos2/cena-estrelas.webp';
import ramal from '@/assets/jogos2/cena-ramal.webp';
import luar from '@/assets/jogos2/cena-luar.webp';
import dia from '@/assets/jogos2/cena-dia.webp';

export interface Cenario {
  fundo: string;
  /** Duas faixas do terreno ao lado da via. */
  mato: [string, string];
  asfalto: string;
  terra: string;
  /** Cor que o chão assume perto do horizonte, em "r,g,b". */
  nevoa: string;
  /** 1 = noite fechada, 0 = dia claro: controla faróis, giroflex e moldura. */
  noite: number;
  chuva: boolean;
  /** Quantas vezes clarear as árvores, desenhadas para a noite. */
  claro: number;
  /** Quantas vezes a foto do céu se repete em volta (as panorâmicas cobrem meia-volta). */
  volta?: number;
  /** Onde a neblina começa e onde fecha tudo, em metros. */
  vista?: [number, number];
}

/** Cenários usados pela Perseguição e pela Evasão. */
export const CENARIOS = {
  noite: { fundo: noite, mato: ['#0c1a11', '#0e1e14'], asfalto: '#262a32', terra: '#33291f', nevoa: '5,9,18', noite: 1, chuva: true, claro: 0 },
  cidade: { fundo: cidade, mato: ['#1d2419', '#212a1d'], asfalto: '#34343c', terra: '#4a3528', nevoa: '88,44,52', noite: 0.75, chuva: false, claro: 0 },
  amanhecer: { fundo: amanhecer, mato: ['#26351f', '#2c3d24'], asfalto: '#43454a', terra: '#5b4230', nevoa: '150,132,118', noite: 0.35, chuva: false, claro: 1 },
  rio: { fundo: rio, mato: ['#33371c', '#3a3f20'], asfalto: '#45403f', terra: '#6a4427', nevoa: '196,106,44', noite: 0.45, chuva: false, claro: 1 },
  dia: { fundo: dia, mato: ['#48692b', '#517431'], asfalto: '#5a5c60', terra: '#8a5a38', nevoa: '168,190,196', noite: 0, chuva: false, claro: 2 },
  // Fotos panorâmicas do Poly Haven, em domínio público (CC0).
  neblina: { fundo: neblina, mato: ['#4a5a45', '#53644d'], asfalto: '#55575b', terra: '#6b5648', nevoa: '158,160,172', noite: 0.3, chuva: false, claro: 1, volta: 2, vista: [10, 78] },
  temporal: { fundo: temporal, mato: ['#36502a', '#3e5a30'], asfalto: '#3f4247', terra: '#6a4a34', nevoa: '122,126,132', noite: 0.4, chuva: true, claro: 1, volta: 2, vista: [24, 100] },
  estrelas: { fundo: estrelas, mato: ['#101a16', '#13201a'], asfalto: '#26292f', terra: '#3a2b20', nevoa: '26,26,32', noite: 0.95, chuva: false, claro: 0, volta: 2 },
  ramal: { fundo: ramal, mato: ['#44602c', '#4c6a32'], asfalto: '#565453', terra: '#94532c', nevoa: '140,152,172', noite: 0.1, chuva: false, claro: 2, volta: 2 },
  /** Céu fechado sem chuva, como nas fotos de Feijó. */
  nublado: { fundo: temporal, mato: ['#4a6a30', '#547538'], asfalto: '#5a5650', terra: '#7d5a3a', nevoa: '184,189,194', noite: 0, chuva: false, claro: 2, volta: 2, vista: [46, 150] },
  luar: { fundo: luar, mato: ['#141c24', '#18222a'], asfalto: '#2a2d35', terra: '#3d3029', nevoa: '38,40,58', noite: 0.85, chuva: false, claro: 0, volta: 2 },
} satisfies Record<string, Cenario>;
export type CenarioId = keyof typeof CENARIOS;

/** Imagem para o canvas. `claro` soma luz ao desenho, sem depender de ctx.filter (o Safari não tem). */
export function arte(src: string, claro = 0) {
  const img = new Image();
  if (claro) img.onload = () => {
    img.onload = null;
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d');
    if (!x) return;
    x.drawImage(img, 0, 0); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < claro; i++) x.drawImage(img, 0, 0);
    img.src = c.toDataURL();
  };
  img.src = src;
  return img;
}

/** Textura de chão, desenhada uma vez e projetada linha a linha. */
export function textura(cor: string, trilhas: number[], pedras = 0) {
  const t = document.createElement('canvas'); t.width = t.height = 256;
  const a = t.getContext('2d')!;
  a.fillStyle = cor; a.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { const c = Math.random(); a.fillStyle = c > 0.5 ? `rgba(235,230,220,${(c - 0.5) * 0.24})` : `rgba(0,0,0,${c * 0.5})`; a.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 3); }
  for (let i = 0; i < pedras; i++) { a.fillStyle = i % 2 ? 'rgba(0,0,0,.28)' : 'rgba(255,240,215,.16)'; a.beginPath(); a.ellipse(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 5, 1 + Math.random() * 3, 0, 0, 7); a.fill(); }
  for (const px of trilhas) { a.fillStyle = 'rgba(0,0,0,.2)'; a.fillRect(px - 8, 0, 16, 256); }
  return t;
}
