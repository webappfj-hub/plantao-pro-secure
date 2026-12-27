import type { Modelo } from './carros3d';
import { desenharLcd, LCD } from './lcd';

/** Interior de cada carro de corrida: o que muda de um para o outro na visão de quem dirige. */
export interface Interior {
  /** Cores: almofada do painel, base e portas, bancos e console, linha da costura, colunas e teto. */
  almofada: number; base: number; escuro: number; linha: number; teto: number; luz: number; manga: number;
  /** Silhueta do painel. */
  perfil: 'macio' | 'reto' | 'pista';
  friso: 'aco' | 'carbono' | 'madeira' | number;
  volante: 'pista' | 'cortado' | 'tres' | 'quatro' | 'simples';
  /** Onde os instrumentos ficam: lâmina única, capelinha tradicional ou mostrador de competição. */
  quadro: 'lamina' | 'capelinha' | 'pista';
  mostra: 'pista' | 'painel' | 'lcd' | 'duplo' | 'agulhas' | 'unico'; cor: string; fundo: string; /** Fim da escala do velocímetro. */ fim: number;
  tela: 'lamina' | 'solta' | 'radio' | 'console' | 'lado';
  ar: 'linha' | 'redondo' | 'sextavado' | 'alto' | 'nenhum';
  console: 'padrao' | 'pista' | 'tunel' | 'simples';
  /** Tubos da gaiola de proteção. */ gaiola: number;
}
export const INTERIORES: Partial<Record<Modelo, Interior>> = {
  // De pista: sem forro, gaiola à mostra, volante com botões e chaves no lugar do rádio
  gt3: { almofada: 0x24262a, base: 0x17191c, escuro: 0x0d0e10, linha: 0xd8b13a, teto: 0x1a1c1f, luz: 0xf2b21c, manga: 0x173a86, perfil: 'pista', friso: 'carbono', volante: 'pista', quadro: 'pista', mostra: 'pista', cor: '#ffc22e', fundo: '#050505', fim: 300, tela: 'lado', ar: 'nenhum', console: 'pista', gaiola: 0xd9dde1 },
  // Superesportivo: couro escuro com vinho, saídas sextavadas, túnel alto e volante de base reta
  superesportivo: { almofada: 0x2a1c20, base: 0x7a1f27, escuro: 0x141215, linha: 0xf0e2d0, teto: 0x17171a, luz: 0xff5a2a, manga: 0x26282c, perfil: 'macio', friso: 'carbono', volante: 'cortado', quadro: 'capelinha', mostra: 'lcd', cor: '#ff7a2a', fundo: '#070403', fim: 340, tela: 'console', ar: 'sextavado', console: 'tunel', gaiola: 0x7a1f27 },
  // Sedã esportivo: preto com caramelo, aço escovado e lâmina de vidro
  serie3: { almofada: 0x30343a, base: 0x9a5a2c, escuro: 0x14161a, linha: 0xd9d4c8, teto: 0xa3a19b, luz: 0x4f9cf0, manga: 0x8d1218, perfil: 'macio', friso: 'aco', volante: 'tres', quadro: 'lamina', mostra: 'duplo', cor: '#6fb7ff', fundo: '#070a0e', fim: 280, tela: 'lamina', ar: 'linha', console: 'padrao', gaiola: 0x2b2f35 },
  // SUV: areia claro, madeira, tela solta e saídas de ar em pé
  crossover: { almofada: 0x3b3630, base: 0xb9a68a, escuro: 0x2a2622, linha: 0xe9dcc4, teto: 0xc9c0b0, luz: 0xe9c98a, manga: 0x35506b, perfil: 'macio', friso: 'madeira', volante: 'quatro', quadro: 'capelinha', mostra: 'agulhas', cor: '#e8b15a', fundo: '#14110d', fim: 220, tela: 'solta', ar: 'alto', console: 'padrao', gaiola: 0xd8cdb8 },
  // Hatch preparado: camurça e carbono, painel digital com o giro em arco e saídas de ar largas
  popular: { almofada: 0x2a2d32, base: 0x25282c, escuro: 0x131518, linha: 0x8d949c, teto: 0x4b5057, luz: 0xf2b21c, manga: 0x1b2540, perfil: 'macio', friso: 'carbono', volante: 'pista', quadro: 'capelinha', mostra: 'painel', cor: '#ffc22e', fundo: '#06080a', fim: 220, tela: 'radio', ar: 'linha', console: 'simples', gaiola: 0x8b9096 },
  // Compacto: faixa do painel na cor do carro e um mostrador grande só
  compacto: { almofada: 0x26292d, base: 0x33383e, escuro: 0x181a1d, linha: 0xc9ccd0, teto: 0xd2d3d1, luz: 0xf4f4f2, manga: 0x2f6b4d, perfil: 'reto', friso: -1, volante: 'quatro', quadro: 'capelinha', mostra: 'unico', cor: '#5fe0a0', fundo: '#0b0f0e', fim: 200, tela: 'solta', ar: 'redondo', console: 'simples', gaiola: 0xe4e6e8 },
};

export interface Dados { kmh: number; giro: number; mil: number; marcha: number; nitro: number; metros: number; turbo: boolean; freia: boolean; pos: number; volta: number; voltas: number }
const F = (peso: number, px: number) => `${peso} ${px}px Archivo, Arial, sans-serif`, A0 = Math.PI * 0.75, A1 = Math.PI * 2.25;

/** Instrumentos do carro, numa folha de 768 por 264. */
export function desenharQuadro(c: CanvasRenderingContext2D, q: Interior, d: Dados) {
  c.fillStyle = q.fundo; c.fillRect(0, 0, 768, 264); c.textBaseline = 'middle'; c.lineCap = 'butt';
  const claro = q.fundo > '#a', tinta = claro ? '#15181b' : '#fff', fraco = claro ? '#555c63' : '#9aa5af', marcha = d.marcha ? String(d.marcha) : 'N', mil = d.mil || 8;
  const texto = (s: string, x: number, y: number, f: string, cor = tinta, lado: CanvasTextAlign = 'center') => { c.font = f; c.fillStyle = cor; c.textAlign = lado; c.fillText(s, x, y); };
  const placar = (x: number, nome: string, v: number, de: number) => { texto(nome, x, 78, F(700, 20), fraco); texto(String(v), x, 130, F(850, 62)); if (de) texto(`de ${de}`, x, 180, F(700, 21), fraco); };
  const arco = (x: number, y: number, r: number, a: number, b: number, w: number, cor: string) => { c.lineWidth = w; c.strokeStyle = cor; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  const escala = (x: number, y: number, R: number, v: number, fim: number, passo: number, cada: number, vermelho: number, ponteiro: boolean) => {
    const ang = (k: number) => A0 + (A1 - A0) * Math.max(0, Math.min(1, k)), n = Math.round(fim / passo); if (vermelho < 1) arco(x, y, R - 3, ang(vermelho), A1, 6, '#e23b30');
    for (let i = 0; i <= n * 2; i++) { const a = ang(i / (n * 2)), forte = i % 2 === 0, r = forte ? 13 : 7; c.strokeStyle = i / (n * 2) >= vermelho ? '#e23b30' : forte ? tinta : fraco; c.lineWidth = forte ? 3 : 1.6; c.beginPath(); c.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.lineTo(x + Math.cos(a) * (R - r), y + Math.sin(a) * (R - r)); c.stroke(); if (forte && (i / 2) % cada === 0) texto(String((i / 2) * passo), x + Math.cos(a) * (R - 29), y + Math.sin(a) * (R - 29), F(700, 18)); }
    if (!ponteiro) return; const a = ang(v / fim); c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = q.cor; c.beginPath(); c.moveTo(-18, -4.5); c.lineTo(R - 16, -1.4); c.lineTo(R - 16, 1.4); c.lineTo(-18, 4.5); c.fill(); c.restore(); c.fillStyle = claro ? '#23272b' : '#0a0b0c'; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); arco(x, y, 14, 0, 7, 2, fraco);
  };
  const tanque = (x: number, y: number, w: number) => { c.fillStyle = claro ? 'rgba(0,0,0,.15)' : 'rgba(255,255,255,.14)'; c.fillRect(x, y, w, 8); c.fillStyle = d.turbo ? '#ff8a1f' : q.cor; c.fillRect(x, y, w * Math.max(0, Math.min(1, d.nitro)), 8); };

  if (q.mostra === 'pista') {
    // Luzes de troca em cima, marcha enorme no meio
    const n = 15, cheio = Math.round(d.giro * n); for (let i = 0; i < n; i++) { c.fillStyle = i < 5 ? '#2fd06a' : i < 10 ? '#ffc22e' : '#ff3b30'; c.globalAlpha = i < cheio ? 1 : 0.14; c.beginPath(); c.arc(76 + i * 44, 32, 14, 0, 7); c.fill(); } c.globalAlpha = 1;
    c.strokeStyle = '#3a3d42'; c.lineWidth = 3; for (const x of [262, 506]) { c.beginPath(); c.moveTo(x, 66); c.lineTo(x, 250); c.stroke(); }
    c.fillStyle = q.cor; c.beginPath(); c.roundRect(282, 68, 204, 182, 14); c.fill(); texto(marcha, 384, 166, F(900, 178), '#0a0a0a');
    texto(String(d.kmh), 138, 118, F(850, 84)); texto('km/h', 138, 168, F(700, 22), fraco); tanque(40, 214, 196); texto('TURBO', 40, 198, F(700, 17), fraco, 'left');
    texto(`P${d.pos}`, 636, 112, F(850, 74)); texto(`VOLTA ${d.volta}${d.voltas ? `/${d.voltas}` : ''}`, 636, 166, F(800, 28), q.cor); texto(`${((d.giro * mil * 1000) / 50 | 0) * 50} rpm`, 636, 216, F(700, 26), fraco); return;
  }
  if (q.mostra === 'painel') {
    // Giro em arco aberto por cima, marcha grande no meio, velocidade e volta dos lados
    const a0 = Math.PI * 1.12, a1 = Math.PI * 1.88, X = 384, Y = 300, R = 252, ang = (k: number) => a0 + (a1 - a0) * Math.max(0, Math.min(1, k)); arco(X, Y, R - 14, a0, a1, 30, '#1a1f25'); arco(X, Y, R - 14, ang(0.84), a1, 30, '#5a1713'); arco(X, Y, R - 14, a0, ang(d.giro), 30, d.giro > 0.84 ? '#ff4a3a' : '#e8edf2');
    for (let i = 0; i <= mil; i++) { const a = ang(i / mil); c.strokeStyle = i / mil >= 0.84 ? '#ff5b45' : '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); c.lineTo(X + Math.cos(a) * (R - 34), Y + Math.sin(a) * (R - 34)); c.stroke(); texto(String(i), X + Math.cos(a) * (R - 52), Y + Math.sin(a) * (R - 52), F(750, 21), i / mil >= 0.84 ? '#ff5b45' : '#fff'); }
    texto(marcha, X, 176, F(900, 132)); texto(String(d.kmh), 682, 196, F(850, 68)); texto('km/h', 682, 240, F(700, 20), fraco); texto(`P${d.pos}`, 86, 196, F(850, 64), q.cor); texto(`Volta ${d.volta}${d.voltas ? `/${d.voltas}` : ''}`, 86, 240, F(700, 22)); tanque(304, 246, 160); return;
  }
  if (q.mostra === 'lcd') {
    const e = 264 / LCD[1]; c.save(); c.translate(96, 0); c.scale(e, e); desenharLcd(c, { mil: d.mil, vel: d.kmh, giro: d.giro, marcha: d.marcha, tanque: d.nitro, metros: d.metros, aviso: '', turbo: d.turbo, freio: d.freia }, q.cor); c.restore(); c.textBaseline = 'middle'; placar(54, 'POS', d.pos, 6); placar(714, 'VOLTA', d.volta, d.voltas); return;
  }
  if (q.mostra === 'duplo') {
    // Dois arcos digitais e o mapa de dados entre eles
    for (const [x, v, s, nome] of [[140, d.kmh / q.fim, String(d.kmh), 'km/h'], [628, d.giro, marcha, 'marcha']] as const) { const a = A0 + (A1 - A0) * Math.max(0.004, Math.min(1, v)), cor = x > 400 && d.giro > 0.86 ? '#ff5b45' : q.cor; arco(x, 136, 108, A0, A1, 14, '#1d2732'); arco(x, 136, 108, A0, a, 14, cor); for (let i = 0; i <= 14; i++) { const k = A0 + ((A1 - A0) * i) / 14; c.strokeStyle = '#6b7885'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + Math.cos(k) * 95, 136 + Math.sin(k) * 95); c.lineTo(x + Math.cos(k) * 86, 136 + Math.sin(k) * 86); c.stroke(); } texto(s, x, 130, F(700, 68)); texto(nome, x, 178, F(600, 21), fraco); }
    texto(`${d.pos}º lugar`, 384, 74, F(800, 42)); texto(`volta ${d.volta}${d.voltas ? ` de ${d.voltas}` : ''}`, 384, 116, F(600, 25), fraco); texto('Turbo', 296, 166, F(600, 20), fraco, 'left'); tanque(296, 184, 176); return;
  }
  if (q.mostra === 'agulhas') {
    // Ponteiros de verdade, com a tela pequena de bordo no meio
    escala(140, 142, 116, d.giro * mil, mil, 1, 1, 0.82, true); texto('x1000 rpm', 140, 206, F(600, 16), fraco); escala(628, 142, 116, d.kmh, q.fim, 20, 2, 1, true); texto('km/h', 628, 206, F(600, 16), fraco);
    c.fillStyle = claro ? '#1b2024' : '#231d15'; c.beginPath(); c.roundRect(286, 40, 196, 190, 10); c.fill(); const luz = claro ? '#ffb45a' : q.cor; texto(marcha, 336, 98, F(850, 74), luz); texto(String(d.kmh), 468, 98, F(700, 40), luz, 'right'); texto(`${d.pos}º de 6`, 384, 154, F(700, 26), luz); texto(`Volta ${d.volta}${d.voltas ? `/${d.voltas}` : ''}`, 384, 186, F(700, 23), luz); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(306, 208, 156, 7); c.fillStyle = d.turbo ? '#ff8a1f' : luz; c.fillRect(306, 208, 156 * Math.max(0, Math.min(1, d.nitro)), 7); return;
  }
  // Um relógio grande só: velocidade em volta, giro em arco por dentro
  escala(384, 138, 122, d.kmh, q.fim, 20, 2, 1, false); { const a = A0 + (A1 - A0) * Math.max(0, Math.min(1, d.kmh / q.fim)); arco(384, 138, 127, A0, a, 7, q.cor); arco(384, 138, 68, A0, A1, 9, '#1f2a27'); arco(384, 138, 68, A0, A0 + (A1 - A0) * Math.min(1, d.giro), 9, d.giro > 0.86 ? '#ff5b45' : '#dfe8e4'); }
  texto(String(d.kmh), 384, 132, F(800, 56)); texto('km/h', 384, 168, F(600, 17), fraco); placar(96, 'POSIÇÃO', d.pos, 6); placar(694, 'VOLTA', d.volta, d.voltas); texto(marcha, 204, 132, F(850, 74), q.cor); texto('marcha', 204, 180, F(600, 18), fraco); texto('Turbo', 572, 112, F(600, 18), fraco); tanque(532, 130, 80);
}
