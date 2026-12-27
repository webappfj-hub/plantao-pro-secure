import { LEVE, T, pintar, tex } from './tres';
import type { Mundo } from './mundo3d';
import type { Obra, Veic } from './transito';
import { FAIXA } from './transito';
import { desenharQuadro, INTERIORES } from './interiores';
import { juntarParadas } from './malhas';
import { abalo } from './passo';
import type { Modelo } from './carros3d';
import { carregarBracos, gesticular, type Bracos, type Pega } from './bracos';
import type { Gesto } from './festa';

/** O que a cabine precisa saber do carro a cada quadro. */
export interface Painel {
  volta: number; vx: number; vel: number; topo: number; nitro: number; vida: number; sirene: boolean; bate: number; turbo: boolean; freia: boolean;
  x: number; alvo: { x: number; d: number }; carros: Veic[]; obras: Obra[]; cerco: number; salto: number; rolagem: number; tremor: number; aspecto: number; fov: number; /** A mão que sai do volante para acenar. */ gesto?: Gesto;
  /** Na corrida, as telas mostram posição e volta em vez do alvo. */
  metros?: number; marcha: number; /** Giro do motor, de 0 a 1. */ giro: number; mil?: number; kmh?: number;
  corrida?: { pos: number; volta: number; /** 0 na corrida por tempo. */ voltas: number };
}
const CAPO = { caminhonete: 0x15264c, van: 0xdfe3e8, suv: 0x101216, corrida: 0x1f56c4 } as const;
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

/** Nitidez dos desenhos que mudam a toda hora: mandar menos pontos é o que mais alivia o celular. */
const NIT = LEVE ? 1 : 1.5, GOTA = LEVE ? 0.5 : 1;
/**
 * Interior da viatura na visão de quem dirige: painel, volante com as mãos, retrovisor, tela e para-brisa.
 * É desenhado por cima da pista, em cena própria, com o olho do motorista na origem.
 */
export function criarCabine(modelo: keyof typeof CAPO, escuro: boolean, chuva: boolean, unidade: string, corCapo?: number, carro: Modelo = 'serie3') {
  const prova = modelo === 'corrida', I = prova ? INTERIORES[carro] ?? INTERIORES.serie3! : null, pinta0 = corCapo ?? CAPO[modelo];
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(62, 1, 0.03, 12), corpo = new T.Group(); cena.add(corpo);
  const mat = (cor: number, r = 0.7, m = 0) => new T.MeshStandardMaterial({ color: cor, roughness: r, metalness: m });
  // Grão de couro: cada ponto mede a distância até a borda entre dois gominhos.
  const grao = pintar(192, 192, (c) => {
    const n = 16, cel = 192 / n, px = Float32Array.from({ length: n * n }, () => Math.random()), py = Float32Array.from({ length: n * n }, () => Math.random()), d = c.createImageData(192, 192);
    for (let y = 0; y < 192; y++) for (let x = 0; x < 192; x++) {
      const i = Math.floor(x / cel), j = Math.floor(y / cel); let a = 9, b = 9; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const k = ((i + u + n) % n) + ((j + v + n) % n) * n, q = Math.hypot(i + u + px[k] - x / cel, j + v + py[k] - y / cel); if (q < a) { b = a; a = q; } else if (q < b) b = q; }
      const v = 90 + Math.min(1, (b - a) * 3.2) * 130; d.data.set([v, v, v, 255], (x + y * 192) * 4);
    } c.putImageData(d, 0, 0);
  }); grao.wrapS = grao.wrapT = T.RepeatWrapping; grao.repeat.set(16, 16); grao.anisotropy = 4;
  const couro = (cor: number, r = 0.78) => { const k = mat(cor, r); k.bumpMap = grao; k.bumpScale = 0.55; return k; };
  const topo = couro(0x1b1e23, 0.8), claro = couro(I?.base ?? 0x33373c, 0.82), cinza = couro(I ? I.base : 0x23272c), preto = couro(I?.escuro ?? 0x121417, 0.6), liso = mat(0x090b0d, 0.18), metal = mat(0xa4abb2, 0.28, 0.85), forro = couro(I?.teto ?? 0x8b8f93, 0.95), linha = mat(I?.linha ?? 0xb9974a, 0.75), acetinado = mat(0x8b9299, 0.36, 0.9);
  const escova = pintar(256, 64, (c) => { c.fillStyle = '#8e959c'; c.fillRect(0, 0, 256, 64); for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(${Math.random() > 0.5 ? '255,255,255' : '20,24,28'},${Math.random() * 0.13})`; c.fillRect(Math.random() * 256 - 60, Math.random() * 64, 40 + Math.random() * 160, 1); } }); escova.wrapS = T.RepeatWrapping; escova.repeat.set(3, 1); const aco = new T.MeshStandardMaterial({ map: escova, roughness: 0.34, metalness: 0.75, color: 0x7d848b });
  // Friso do carro: aço escovado, fibra de carbono, madeira ou chapa pintada
  if (I && I.friso !== 'aco') {
    const f = I.friso, q = f === 'carbono' ? pintar(64, 64, (c) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const g = c.createLinearGradient(x * 8, y * 8, x * 8 + ((x + y) % 4 < 2 ? 8 : 0), y * 8 + ((x + y) % 4 < 2 ? 0 : 8)); g.addColorStop(0, '#15171a'); g.addColorStop(0.5, '#3a3e44'); g.addColorStop(1, '#15171a'); c.fillStyle = g; c.fillRect(x * 8, y * 8, 8, 8); } }) : f === 'madeira' ? pintar(256, 64, (c) => { c.fillStyle = '#6d4426'; c.fillRect(0, 0, 256, 64); for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(${i % 3 ? '40,20,8' : '176,118,66'},${0.12 + Math.random() * 0.25})`; c.lineWidth = 0.6 + Math.random() * 1.6; const y = Math.random() * 64, a = Math.random() * 6; c.beginPath(); for (let x = 0; x <= 256; x += 16) c.lineTo(x, y + Math.sin((x / 256) * Math.PI * 2 + a) * 3); c.stroke(); } }) : null;
    aco.map = q; aco.color.set(q ? 0xffffff : typeof f === 'number' && f >= 0 ? f : pinta0); aco.metalness = f === 'carbono' ? 0.3 : 0.05; aco.roughness = f === 'madeira' ? 0.42 : 0.3; if (q) { q.wrapS = q.wrapT = T.RepeatWrapping; q.repeat.set(f === 'carbono' ? 14 : 2, f === 'carbono' ? 14 : 1); q.anisotropy = 4; }
  }
  const por = (g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, pai: T.Object3D = corpo) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); pai.add(o); return o; };
  const bloco = (w: number, h: number, d: number, r = 0.012) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); const e = Math.min(0.006, d / 4); return new T.ExtrudeGeometry(s, { depth: d - e * 2, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -d / 2 + e); };

  /** Costura: um ponto de linha a cada `passo` metros ao longo da curva, deitado no couro. */
  const costura = (curva: T.Curve<T.Vector3>, pai: T.Object3D = corpo, passo = 0.0085, torto = 0) => { const n = Math.floor(curva.getLength() / passo), o = new T.InstancedMesh(new T.CapsuleGeometry(0.0009, passo * 0.55, 1, 4), linha, n), m = new T.Object3D(), cima = V(0, 1, 0); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; m.position.copy(curva.getPointAt(k)); m.quaternion.setFromUnitVectors(cima, curva.getTangentAt(k)); if (torto) m.rotateZ(torto); m.updateMatrix(); o.setMatrixAt(i, m.matrix); } o.frustumCulled = false; pai.add(o); return o; };

  /* Luz: céu, frente e o giroflex batendo no capô e no painel */
  cena.add(new T.HemisphereLight(escuro ? 0x8f9cb4 : 0xe6edf4, 0x15130f, escuro ? 1.05 : 1.4)); const sol = new T.DirectionalLight(escuro ? 0x8fa8e6 : 0xfff2dc, escuro ? 0.95 : 2.2); sol.position.set(-1.4, 2.2, -1.6); cena.add(sol);
  const luzes = [0xff2b22, 0x2a6bff].map((cor, i) => { const l = new T.PointLight(cor, 0, 7, 1.3); l.position.set(i ? 1.2 : -0.5, 0.75, -1.9); cena.add(l); return l; }), brilhoPainel = new T.PointLight(0x9fd0ff, escuro ? 0.3 : 0.03, 1.1, 1.6); brilhoPainel.position.set(0, -0.16, -0.5); cena.add(brilhoPainel);

  /* Painel em camadas: almofada de cima com costura, faixa de aço escovado, base clara e console */
  const camada = (p: [number, number][], m: T.Material) => por(new T.ExtrudeGeometry(new T.Shape(new T.SplineCurve(p.map(([z, y]) => new T.Vector2(z, y))).getPoints(p.length * 7).concat([new T.Vector2(1.25, p[p.length - 1][1]), new T.Vector2(1.25, p[0][1])])), { depth: 2.2, bevelEnabled: false }).rotateY(Math.PI / 2), m, -0.72, 0, 0);
  const almofada = camada(I?.perfil === 'pista' ? [[0.6, -0.33], [0.575, -0.32], [0.57, -0.302], [0.585, -0.29], [0.64, -0.284], [0.8, -0.28], [1, -0.278], [1.22, -0.28]] : I?.perfil === 'reto' ? [[0.6, -0.355], [0.556, -0.348], [0.548, -0.32], [0.55, -0.284], [0.572, -0.268], [0.72, -0.262], [0.95, -0.262], [1.22, -0.27]] : [[0.6, -0.355], [0.545, -0.345], [0.522, -0.318], [0.54, -0.29], [0.6, -0.274], [0.74, -0.264], [0.95, -0.262], [1.22, -0.27]], topo);
  { // Mais escura junto ao vidro e na dobra, com sombra de contato sob o quadro e a tela
    const p = almofada.geometry.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const z = -p.getZ(i), k = (0.52 + 0.9 * T.MathUtils.smoothstep(z, 0.52, 0.6)) * (1 - 0.62 * T.MathUtils.smoothstep(z, 0.66, 1.12)); c.set([k, k, k], i * 3); } almofada.geometry.setAttribute('color', new T.BufferAttribute(c, 3)); topo.vertexColors = true; topo.color.set(I?.almofada ?? 0x30343a);
    const borra = pintar(64, 64, (q) => { const g = q.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); }), ms = new T.MeshBasicMaterial({ map: borra, transparent: true, depthWrite: false }); por(new T.PlaneGeometry(0.6, 0.36), ms, 0, -0.262, -0.72, -Math.PI / 2 + 0.06); if (I?.tela !== 'radio' && I?.tela !== 'console') por(new T.PlaneGeometry(0.4, 0.26), ms, 0.39, -0.261, -0.76, -Math.PI / 2 + 0.03);
    if (!I || I.perfil === 'macio') for (const z of [-0.606, -0.618]) costura(new T.LineCurve3(V(-0.72, z < -0.61 ? -0.2712 : -0.2726, z), V(1.5, z < -0.61 ? -0.2712 : -0.2726, z)));
    const grade = pintar(256, 64, (q) => { q.fillStyle = '#0b0d0f'; q.fillRect(0, 0, 256, 64); q.fillStyle = '#000'; for (let y = 4; y < 64; y += 7) for (let x = 4 + ((y / 7) % 2) * 3; x < 256; x += 7) { q.beginPath(); q.arc(x, y, 2.2, 0, 7); q.fill(); } }); for (const x of [-0.5, 1.12]) por(new T.PlaneGeometry(0.3, 0.075), new T.MeshStandardMaterial({ map: grade, roughness: 0.6 }), x, -0.2588, -0.95, -Math.PI / 2);
  }
  camada([[0.62, -0.425], [0.6, -0.42], [0.592, -0.39], [0.6, -0.36], [0.64, -0.35]], aco); camada([[0.68, -0.82], [0.62, -0.66], [0.56, -0.54], [0.528, -0.47], [0.54, -0.435], [0.6, -0.42], [0.7, -0.418]], claro);
  // Fio de luz ambiente entre a almofada e o friso
  por(new T.BoxGeometry(2.2, 0.0022, 0.003), new T.MeshBasicMaterial({ color: I ? new T.Color(I.luz).multiplyScalar(escuro ? 0.9 : 0.55) : escuro ? 0x3f8fe0 : 0x5a7894, toneMapped: false }), 0.38, -0.3565, -0.5985); por(new T.BoxGeometry(2.2, 0.003, 0.004), acetinado, 0.38, -0.424, -0.594);
  // Saídas de ar: moldura cromada, aletas inclinadas e botão de direção
  const ar = I?.ar ?? 'linha';
  if (ar === 'redondo' || ar === 'sextavado') for (const x of [-0.5, 0.25, 0.51, 1.2]) {
    // Bocal redondo do carro popular ou sextavado do superesportivo, com anel na cor do friso
    const g = new T.Group(), n = ar === 'redondo' ? 30 : 6, e = ar === 'redondo' ? 0.034 : 0.038; g.position.set(x, -0.39, -0.588); g.rotation.x = -0.16; corpo.add(g); por(new T.CylinderGeometry(e, e, 0.022, n).rotateX(Math.PI / 2), liso, 0, 0, 0, 0, 0, 0, g); por(new T.TorusGeometry(e, 0.0042, 8, n).rotateZ(n === 6 ? Math.PI / 6 : 0), I!.friso === 'carbono' ? mat(I!.luz, 0.4, 0.3) : aco, 0, 0, 0.012, 0, 0, 0, g);
    for (let i = -2; i < 3; i++) por(bloco(2 * Math.sqrt(e * e - (i * 0.012) ** 2) * 0.86, 0.003, 0.012, 0.0013), preto, 0, i * 0.012, 0.012, 0.45, 0, 0, g); por(new T.CylinderGeometry(0.009, 0.009, 0.01, 16).rotateX(Math.PI / 2), acetinado, 0, 0, 0.018, 0, 0, 0, g);
  }
  if (ar === 'alto') for (const x of [-0.52, 0.2, 0.56, 1.22]) { const g = new T.Group(); g.position.set(x, -0.4, -0.58); g.rotation.x = -0.16; corpo.add(g); por(bloco(0.062, 0.112, 0.016, 0.014), acetinado, 0, 0, 0, 0, 0, 0, g); por(bloco(0.052, 0.102, 0.018, 0.01), liso, 0, 0, 0.002, 0, 0, 0, g); for (let i = -4; i < 5; i++) por(bloco(0.044, 0.003, 0.012, 0.0013), preto, 0, i * 0.0105, 0.011, 0.45, 0, 0, g); por(bloco(0.012, 0.02, 0.01, 0.003), acetinado, 0, 0, 0.018, 0, 0, 0, g); }
  if (ar === 'linha') for (const [x, w] of [[-0.5, 0.19], [0.37, 0.4], [1.2, 0.2]]) {
    const g = new T.Group(); g.position.set(x, -0.388, -0.588); g.rotation.x = -0.16; corpo.add(g); por(bloco(w + 0.008, 0.05, 0.012, 0.012), acetinado, 0, 0, 0, 0, 0, 0, g); por(bloco(w, 0.042, 0.016, 0.009), liso, 0, 0, 0.001, 0, 0, 0, g);
    for (let i = 0; i < 4; i++) por(bloco(w - 0.012, 0.0032, 0.016, 0.0014), preto, 0, -0.0135 + i * 0.009, 0.008, 0.5, 0, 0, g); const n = Math.round(w / 0.022); for (let i = 1; i < n; i++) por(new T.BoxGeometry(0.0016, 0.036, 0.003), preto, -w / 2 + (i * w) / n, 0, 0.003, 0, 0, 0, g);
    for (const q of w > 0.3 ? [-0.1, 0.1] : [0]) por(bloco(0.02, 0.0075, 0.012, 0.003), acetinado, q, 0, 0.017, 0, 0, 0, g);
  }
  // Console central: comandos do ar, botões da sirene, câmbio e porta-copos
  if (I?.console === 'pista') {
    // Chapa de chaves com proteção vermelha, botão de partida e alavanca sequencial
    const g = new T.Group(); g.position.set(0.4, -0.45, -0.53); g.rotation.x = -0.36; corpo.add(g); por(bloco(0.34, 0.2, 0.02, 0.012), aco, 0, 0, 0, 0, 0, 0, g); const verm = mat(0xc3202a, 0.45), nomes = ['IGNIÇÃO', 'BOMBA', 'FAROL', 'CHUVA', 'RÁDIO', 'BOX'];
    nomes.forEach((n, i) => { const x = -0.125 + i * 0.05, t = pintar(96, 28, (c) => { c.fillStyle = '#0d0e10'; c.fillRect(0, 0, 96, 28); c.fillStyle = '#fff'; c.font = '700 19px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.fillText(n, 48, 21, 92); }); por(new T.PlaneGeometry(0.044, 0.0128), new T.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: escuro ? 0.5 : 0.25 }), x, 0.078, 0.0115, 0, 0, 0, g); por(new T.CylinderGeometry(0.0085, 0.0085, 0.008, 6).rotateX(Math.PI / 2), metal, x, 0.04, 0.013, 0, 0, 0, g); por(new T.CylinderGeometry(0.0028, 0.0045, 0.03, 10).rotateX(Math.PI / 2 - (i % 2 ? 0.45 : -0.45)), metal, x, 0.04, 0.028, 0, 0, 0, g); if (i < 2) por(bloco(0.022, 0.036, 0.02, 0.005), verm, x, 0.052, 0.03, 0.5, 0, 0, g); });
    [0x2fae5a, 0xe0b322, 0x2f6fd8, 0xe8eaec].forEach((c, i) => { por(new T.CylinderGeometry(0.015, 0.015, 0.012, 22).rotateX(Math.PI / 2), mat(c, 0.4), -0.12 + i * 0.045, -0.035, 0.014, 0, 0, 0, g); }); por(new T.CylinderGeometry(0.028, 0.03, 0.014, 28).rotateX(Math.PI / 2), verm, 0.115, -0.035, 0.015, 0, 0, 0, g); por(new T.TorusGeometry(0.031, 0.003, 8, 30), metal, 0.115, -0.035, 0.014, 0, 0, 0, g);
    por(bloco(0.16, 0.5, 0.16, 0.02), aco, 0.38, -0.74, -0.24, Math.PI / 2); por(new T.CylinderGeometry(0.011, 0.013, 0.24, 16), metal, 0.3, -0.54, -0.34, 0.12); por(new T.CylinderGeometry(0.021, 0.018, 0.07, 22), mat(0xe8eaec, 0.35), 0.3, -0.4, -0.323, 0.12);
  } else { const g = new T.Group(); if (I?.console === 'tunel') por(bloco(0.27, 0.6, 0.3, 0.06), claro, 0.38, -0.68, -0.24, Math.PI / 2 - 0.16); g.position.set(0.38, -0.5, -0.525); g.rotation.x = -0.42; corpo.add(g); por(bloco(0.26, 0.13, 0.03, 0.018), liso, 0, 0, 0, 0, 0, 0, g); for (const q of [-1, 1]) { por(new T.CylinderGeometry(0.024, 0.026, 0.022, 30).rotateX(Math.PI / 2), preto, q * 0.09, 0.024, 0.024, 0, 0, 0, g); por(new T.TorusGeometry(0.0245, 0.0022, 8, 32), metal, q * 0.09, 0.024, 0.034, 0, 0, 0, g); por(new T.BoxGeometry(0.003, 0.014, 0.002), linha, q * 0.09, 0.034, 0.036, 0, 0, 0, g); }
    const nomes = I?.console === 'simples' || carro === 'crossover' ? ['FAROL', 'AR', 'USB', 'TRAVA'] : prova ? ['FAROL', 'PISTA', 'ABS', 'RÁDIO'] : ['SIRENE', 'GIRO', 'ALTO', 'RÁDIO'], cores = ['#ff6a58', '#6fb7ff', '#e9eef4', '#e9eef4']; nomes.forEach((n, i) => { const t = pintar(96, 64, (c) => { c.fillStyle = '#171b20'; c.fillRect(0, 0, 96, 64); c.fillStyle = cores[i]; c.fillRect(30, 12, 36, 5); c.font = '700 19px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.fillText(n, 48, 45); }); por(bloco(0.044, 0.026, 0.012, 0.004), preto, -0.072 + i * 0.048, -0.04, 0.018, 0, 0, 0, g); por(new T.PlaneGeometry(0.04, 0.0225), new T.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: escuro ? 0.55 : 0.2, roughness: 0.5 }), -0.072 + i * 0.048, -0.04, 0.0245, 0, 0, 0, g); });
    por(bloco(0.05, 0.02, 0.012, 0.004), mat(0xb3202a, 0.4), 0, 0.024, 0.018, 0, 0, 0, g);
    por(bloco(0.3, 0.52, 0.2, 0.04), claro, 0.38, -0.73, -0.24, Math.PI / 2); por(bloco(0.2, 0.42, 0.02, 0.03), liso, 0.38, -0.62, -0.26, Math.PI / 2); por(new T.ConeGeometry(0.05, 0.09, 24, 1, true), preto, 0.38, -0.575, -0.31); por(new T.CylinderGeometry(0.008, 0.009, 0.1, 14), metal, 0.38, -0.52, -0.315, 0.15); por(new T.SphereGeometry(0.029, 24, 18).scale(1, 1.25, 1.1), preto, 0.38, -0.455, -0.305); por(new T.TorusGeometry(0.021, 0.003, 8, 26), metal, 0.38, -0.482, -0.309, Math.PI / 2); }
  // Porta-luvas e friso do passageiro
  if (I?.perfil !== 'pista') { por(bloco(0.52, 0.13, 0.02, 0.03), cinza, 0.94, -0.52, -0.545, -0.28); por(bloco(0.09, 0.022, 0.012, 0.008), metal, 0.94, -0.478, -0.525, -0.28); }

  /* Quadro de instrumentos, redesenhado algumas vezes por segundo */
  const cq = document.createElement('canvas'); cq.width = 768 * NIT; cq.height = 264 * NIT; const xq = cq.getContext('2d')!, tq = new T.CanvasTexture(cq); xq.scale(NIT, NIT); tq.colorSpace = T.SRGBColorSpace; tq.anisotropy = 8;
  // Lâmina única de vidro, do motorista ao centro, dobrada na direção de quem dirige
  const DOBRA = 0.34, lamina = new T.CurvePath<T.Vector3>(), pD = V(0.155, 0, 0), fim = V(0.21 + Math.cos(DOBRA) * 0.262, 0, 0.012 + Math.sin(DOBRA) * 0.262), pE = V(0.21, 0, 0.012); lamina.add(new T.LineCurve3(V(-0.172, 0, 0), pD)); lamina.add(new T.QuadraticBezierCurve3(pD, V(0.186, 0, 0), pE)); lamina.add(new T.LineCurve3(pE, fim));
  const placa = (alto: number, sobra: number, fundo: number, raio: number, m: T.Material) => {
    const L = lamina.getLength(), n = 96, P: number[] = [], ix: number[] = [], pt = V(0, 0, 0), tg = V(0, 0, 0), k = 8;
    for (let i = 0; i <= n; i++) {
      const s0 = 0.5 - 0.5 * Math.cos((i / n) * Math.PI), s = s0 * (L + sobra * 2) - sobra, u = Math.max(0, Math.min(1, s / L)); lamina.getPointAt(u, pt); lamina.getTangentAt(u, tg); pt.addScaledVector(tg, s - u * L); const nx = -tg.z, nz = tg.x, borda = Math.min(s + sobra, L + sobra - s), h = alto / 2 - (borda < raio ? raio - Math.sqrt(Math.max(0, raio * raio - (raio - borda) ** 2)) : 0), c = Math.min(0.0025, h * 0.5);
      for (const [y, d] of [[h - c, 0], [h, -c], [h, -fundo + c], [h - c, -fundo], [-h + c, -fundo], [-h, -fundo + c], [-h, -c], [-h + c, 0]]) P.push(pt.x + nx * d, y, pt.z + nz * d);
      if (i) for (let j = 0; j < k; j++) { const a = (i - 1) * k + j, b = (i - 1) * k + ((j + 1) % k), e = i * k + j, f = i * k + ((j + 1) % k); ix.push(a, b, e, b, f, e); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); const plano = g.toNonIndexed(); plano.computeVertexNormals(); return por(plano, m, 0, 0, 0, 0, 0, 0, quadro);
  };
  const quadro = new T.Group(); quadro.position.set(0, -0.198, -0.668); quadro.rotation.x = -0.2; corpo.add(quadro); if (prova) { quadro.position.y = -0.222; quadro.scale.setScalar(0.88); }
  const vidroTela = new T.MeshPhysicalMaterial({ color: 0x050709, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.5, side: T.DoubleSide }), aro = acetinado.clone(); aro.side = T.DoubleSide; const lamina1 = !I || I.quadro === 'lamina'; if (lamina1) { placa(0.118, 0.0035, 0.009, 0.017, aro).position.z = -0.003; placa(0.112, 0, 0.012, 0.014, vidroTela); }
  else if (I!.quadro === 'capelinha') { // Capelinha com aba, que faz sombra nos mostradores
    const s = new T.Shape(); s.moveTo(-0.178, -0.066); s.lineTo(-0.178, 0.014); s.bezierCurveTo(-0.172, 0.074, -0.1, 0.082, 0, 0.082); s.bezierCurveTo(0.1, 0.082, 0.172, 0.074, 0.178, 0.014); s.lineTo(0.178, -0.066); s.closePath(); const o = new T.Path(); o.moveTo(-0.163, -0.056); o.lineTo(-0.163, 0.012); o.bezierCurveTo(-0.158, 0.058, -0.095, 0.066, 0, 0.066); o.bezierCurveTo(0.095, 0.066, 0.158, 0.058, 0.163, 0.012); o.lineTo(0.163, -0.056); o.closePath(); s.holes.push(o);
    por(new T.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 18 }), preto, -0.009, 0, -0.012, 0, 0, 0, quadro); por(bloco(0.35, 0.14, 0.012, 0.03), I!.fundo > '#a' ? new T.MeshBasicMaterial({ color: I!.fundo, toneMapped: false }) : vidroTela, -0.009, 0.002, -0.0095, 0, 0, 0, quadro); }
  else { por(bloco(0.33, 0.128, 0.03, 0.014), aco, -0.009, 0, -0.018, 0, 0, 0, quadro); por(bloco(0.312, 0.112, 0.012, 0.006), liso, -0.009, 0, -0.0055, 0, 0, 0, quadro); for (const x of [-0.166, 0.148]) for (const y of [-0.055, 0.055]) por(new T.CylinderGeometry(0.0045, 0.0045, 0.006, 6).rotateX(Math.PI / 2), metal, x, y, 0, 0, 0, 0, quadro); }
  por(new T.PlaneGeometry(0.3, 0.103), new T.MeshBasicMaterial({ map: tq, toneMapped: false }), -0.009, 0, 0.0009, 0, 0, 0, quadro);
  // Pé da lâmina, com a sombra que a prende no painel
  por(bloco(0.3, 0.05, 0.035, 0.012), preto, 0, -0.056, -0.03, 0.2, 0, 0, quadro);
  const mostrador = (cx: number, v: number, cor: string, marcas: number, texto: string, baixo: string) => {
    const R = 108, a0 = Math.PI * 0.78, a1 = Math.PI * 2.22, k = Math.max(0.004, Math.min(1, v)), a = a0 + (a1 - a0) * k, cy = 138;
    const f = xq.createRadialGradient(cx, cy, 20, cx, cy, R + 6); f.addColorStop(0, '#111a24'); f.addColorStop(0.82, '#0a1017'); f.addColorStop(1, 'rgba(7,10,14,0)'); xq.fillStyle = f; xq.beginPath(); xq.arc(cx, cy, R + 6, 0, 7); xq.fill();
    xq.lineCap = 'butt'; xq.lineWidth = 5; xq.strokeStyle = '#26303b'; xq.beginPath(); xq.arc(cx, cy, R, a0, a1); xq.stroke();
    const g = xq.createConicGradient(a0, cx, cy); g.addColorStop(0, `${cor}22`); g.addColorStop(Math.max(0.01, (k * (a1 - a0)) / (Math.PI * 2)), cor); g.addColorStop(1, cor); xq.strokeStyle = g; xq.lineWidth = 26; xq.globalAlpha = 0.28; xq.beginPath(); xq.arc(cx, cy, R - 13, a0, a); xq.stroke(); xq.globalAlpha = 1; xq.lineWidth = 6; xq.beginPath(); xq.arc(cx, cy, R, a0, a); xq.stroke();
    for (let i = 0; i <= marcas; i++) { const q = a0 + ((a1 - a0) * i) / marcas, forte = i % 2 === 0, d = forte ? 86 : 92; xq.strokeStyle = forte ? '#d5dde5' : '#5d6974'; xq.lineWidth = forte ? 2.4 : 1.6; xq.beginPath(); xq.moveTo(cx + Math.cos(q) * 99, cy + Math.sin(q) * 99); xq.lineTo(cx + Math.cos(q) * d, cy + Math.sin(q) * d); xq.stroke(); }
    xq.strokeStyle = '#fff'; xq.lineWidth = 3.5; xq.lineCap = 'round'; xq.beginPath(); xq.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); xq.lineTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110); xq.stroke();
    xq.fillStyle = '#fff'; xq.textAlign = 'center'; xq.textBaseline = 'middle'; xq.font = '700 62px Archivo, Arial, sans-serif'; xq.fillText(texto, cx, cy + 2); xq.fillStyle = '#93a0ad'; xq.font = '600 20px Archivo, Arial, sans-serif'; xq.fillText(baixo, cx, cy + 46);
  };
  const barra = (y: number, v: number, cor: string, nome: string) => { const k = Math.max(0, Math.min(1, v)); xq.fillStyle = '#93a0ad'; xq.font = '600 19px Archivo, Arial, sans-serif'; xq.textAlign = 'left'; xq.fillText(nome, 296, y - 14); xq.textAlign = 'right'; xq.fillStyle = '#e6ebf0'; xq.fillText(`${Math.round(k * 100)}%`, 472, y - 14); xq.fillStyle = '#26303b'; xq.beginPath(); xq.roundRect(296, y, 176, 7, 3.5); xq.fill(); if (k > 0.02) { xq.fillStyle = cor; xq.beginPath(); xq.roundRect(296, y, 176 * k, 7, 3.5); xq.fill(); } };

  /* Tela central: radar da pista, com o trânsito e o carro em fuga */
  const LT = 624, ct = document.createElement('canvas'); ct.width = LT * NIT; ct.height = 272 * NIT; const xt = ct.getContext('2d')!, tt = new T.CanvasTexture(ct); xt.scale(NIT, NIT); tt.colorSpace = T.SRGBColorSpace; tt.anisotropy = 8;
  if (!lamina1) {
    // Tela separada: solta no meio, rádio embutido, deitada no túnel ou presa ao lado do mostrador
    const g = new T.Group(), k = I!.tela, e = k === 'radio' ? 0.8 : k === 'lado' ? 0.66 : k === 'console' ? 0.92 : 1; g.scale.setScalar(e); corpo.add(g);
    if (k === 'radio') { g.position.set(0.38, -0.337, -0.522); g.rotation.x = -0.05; } else if (k === 'console') { g.position.set(0.385, -0.33, -0.472); g.rotation.set(-0.5, -0.06, 0); } else if (k === 'lado') { g.position.set(0.33, -0.215, -0.62); g.rotation.set(-0.16, -0.36, 0); } else { g.position.set(0.4, -0.2, -0.61); g.rotation.set(-0.14, -0.26, 0); }
    por(bloco(0.254, 0.121, 0.012, k === 'radio' ? 0.008 : 0.014), k === 'radio' ? preto : acetinado, 0, 0, -0.0095, 0, 0, 0, g); por(bloco(0.249, 0.116, 0.008, k === 'radio' ? 0.006 : 0.012), vidroTela, 0, 0, -0.0045, 0, 0, 0, g); por(new T.PlaneGeometry(0.2363, 0.103), new T.MeshBasicMaterial({ map: tt, toneMapped: false }), 0, 0, 0.0004, 0, 0, 0, g);
    if (k === 'radio') { por(bloco(0.36, 0.142, 0.02, 0.012), cinza, 0, 0, -0.02, 0, 0, 0, g); for (const q of [-1, 1]) { por(new T.CylinderGeometry(0.0165, 0.0185, 0.024, 26).rotateX(Math.PI / 2), preto, q * 0.152, -0.02, 0.002, 0, 0, 0, g); por(new T.TorusGeometry(0.0168, 0.0018, 6, 26), metal, q * 0.152, -0.02, 0.014, 0, 0, 0, g); por(bloco(0.03, 0.013, 0.01, 0.003), liso, q * 0.152, 0.032, -0.004, 0, 0, 0, g); } }
    else if (k !== 'console') por(bloco(0.09, 0.09, 0.02, 0.01), preto, 0, -0.075, -0.02, 0.2, 0, 0, g);
  } else { const m = pE.clone().add(fim).multiplyScalar(0.5); por(new T.PlaneGeometry(0.2363, 0.103), new T.MeshBasicMaterial({ map: tt, toneMapped: false }), m.x - Math.sin(DOBRA) * 0.0009, 0, m.z + Math.cos(DOBRA) * 0.0009, 0, -DOBRA, 0, quadro); }

  /* Volante de cada carro. As mãos seguram sempre no mesmo ponto do aro, então só o resto do contorno muda. */
  function montarVolante() {
    const k = tipo!, [baixo, alto] = k === 'pista' ? [-0.132, 0.178] : k === 'cortado' ? [-0.142, 0.176] : [-1, 1], P = (a: number, f = 1) => { const y = Math.sin(a) * R; return V(Math.cos(a) * R * f * (k === 'pista' && y < -0.11 ? 0.95 : 1), Math.max(baixo, Math.min(alto, y)) * f, 0); };
    const volta = (f: number, z = 0) => new T.CatmullRomCurve3(Array.from({ length: 72 }, (_, i) => P((i / 72) * Math.PI * 2, f).setZ(z)), true), arco = (a: number, b: number, r: number, m: T.Material) => por(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => P(a + ((b - a) * i) / 15))), 28, r, 14), m, 0, 0, 0, 0, 0, 0, volante), grosso = k === 'simples' ? 0.0128 : k === 'pista' ? 0.0162 : 0.0148;
    const aroM = k === 'quatro' && carro === 'crossover' ? couro(I!.escuro, 0.6) : k === 'simples' ? mat(0x1c1f23, 0.62) : couroVol; por(new T.TubeGeometry(volta(1), 110, grosso, 16, true), aroM, 0, 0, 0, 0, 0, 0, volante); if (k !== 'simples') for (const [a, b] of [[-0.4, 0.74], [Math.PI - 0.74, Math.PI + 0.4]]) arco(a, b, grosso + 0.0022, pegada); if (k !== 'simples' && k !== 'pista') costura(volta(0.93, 0.0068), volante, 0.0068, 0.62);
    // Marca do centro no alto do aro
    arco(Math.PI / 2 - 0.075, Math.PI / 2 + 0.075, grosso + 0.0012, mat(k === 'pista' ? 0xf2b21c : I!.luz, 0.6));
    const chapa = (pts: [number, number][], d: number, m: T.Material, z: number) => { const s = new T.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return por(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 3 }), m, 0, 0, z, 0, 0, 0, volante); };
    const raio = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, m: T.Material, z = -0.01) => { const n = Math.hypot(x1 - x0, y1 - y0), ux = -(y1 - y0) / n, uy = (x1 - x0) / n; chapa([[x0 + ux * w0, y0 + uy * w0], [x0 - ux * w0, y0 - uy * w0], [x1 - ux * w1, y1 - uy * w1], [x1 + ux * w1, y1 + uy * w1]], 0.007, m, z); };
    const tecla = (x: number, y: number, w = 0.036, h = 0.02) => { por(bloco(w, h, 0.007, 0.005), liso, x, y, 0.004, 0, 0, 0, volante); por(bloco(w * 0.42, 0.0022, 0.004, 0.001), linha, x, y, 0.0078, 0, 0, 0, volante); };
    if (k === 'pista') {
      por(bloco(0.232, 0.132, 0.012, 0.03), aco, 0, 0.004, -0.004, 0, 0, 0, volante); for (const q of [-1, 1]) { raio(q * 0.11, 0.045, q * 0.172, 0.055, 0.016, 0.012, aco); raio(q * 0.11, -0.045, q * 0.168, -0.06, 0.016, 0.012, aco); por(bloco(0.075, 0.1, 0.005, 0.02), metal, q * 0.12, 0.01, -0.034, 0, q * 0.2, 0, volante); }
      ([[-0.095, 0.05, 0xc3202a], [-0.095, 0.015, 0x2f6fd8], [-0.095, -0.02, 0xe0b322], [-0.06, 0.055, 0xe8eaec], [0.095, 0.05, 0x2fae5a], [0.095, 0.015, 0xe07a1c], [0.095, -0.02, 0xe8eaec], [0.06, 0.055, 0xc3202a]] as const).forEach(([x, y, c]) => { por(new T.CylinderGeometry(0.0095, 0.0095, 0.012, 20).rotateX(Math.PI / 2), mat(c, 0.42), x, y, 0.007, 0, 0, 0, volante); por(new T.TorusGeometry(0.0118, 0.0018, 6, 22), liso, x, y, 0.003, 0, 0, 0, volante); });
      for (const x of [-0.045, 0, 0.045]) { por(new T.CylinderGeometry(0.013, 0.0145, 0.016, 12).rotateX(Math.PI / 2), preto, x, -0.047, 0.01, 0, 0, 0, volante); por(new T.BoxGeometry(0.0025, 0.012, 0.002), mat(0xf2b21c, 0.5), x, -0.043, 0.0185, 0, 0, 0, volante); } por(new T.CylinderGeometry(0.036, 0.036, 0.012, 32).rotateX(Math.PI / 2), preto, 0, 0.008, 0.007, 0, 0, 0, volante); for (let i = 0; i < 6; i++) por(new T.CylinderGeometry(0.0032, 0.0032, 0.004, 6).rotateX(Math.PI / 2), metal, Math.cos(i * 1.047) * 0.027, 0.008 + Math.sin(i * 1.047) * 0.027, 0.014, 0, 0, 0, volante); return;
    }
    const pe = P(-Math.PI / 2).y;
    // Botões de corrida, dois de cada lado do cubo
    for (const [x, y, c] of [[-0.108, 0.044, 0xe07a1c], [-0.08, 0.05, 0x2fae5a], [0.08, 0.05, 0x2f6fd8], [0.108, 0.044, 0xc3202a]] as const) { por(new T.CylinderGeometry(0.0085, 0.0095, 0.014, 18).rotateX(Math.PI / 2), mat(c, 0.4), x, y, 0.004, 0, 0, 0, volante); por(new T.CylinderGeometry(0.0125, 0.0125, 0.008, 18).rotateX(Math.PI / 2), liso, x, y, 0, 0, 0, 0, volante); }
    if (k === 'cortado') { for (const q of [-1, 1]) { raio(q * 0.03, 0.004, q * 0.174, 0.012, 0.03, 0.014, aco); tecla(q * 0.088, 0.008, 0.044, 0.024); por(bloco(0.03, 0.13, 0.005, 0.012), aco, q * 0.142, 0.05, -0.034, 0, 0, q * -0.12, volante); } raio(-0.026, -0.03, -0.034, pe, 0.008, 0.008, aco); raio(0.026, -0.03, 0.034, pe, 0.008, 0.008, aco); por(new T.CylinderGeometry(0.044, 0.05, 0.024, 6).rotateX(Math.PI / 2), claro, 0, 0, 0.002, 0, 0, 0, volante); por(new T.TorusGeometry(0.043, 0.002, 6, 6).rotateZ(Math.PI / 6 + Math.PI / 3), mat(I!.luz, 0.4, 0.3), 0, 0, 0.0145, 0, 0, 0, volante); por(new T.CylinderGeometry(0.013, 0.013, 0.012, 24).rotateX(Math.PI / 2), mat(0xc3202a, 0.4), 0.05, -0.052, 0.006, 0, 0, 0, volante); return; }
    if (k === 'tres') { for (const q of [-1, 1]) { raio(q * 0.03, 0.002, q * 0.176, 0.004, 0.026, 0.012, preto); raio(q * 0.05, -0.024, q * 0.172, -0.01, 0.0035, 0.003, acetinado, -0.004); tecla(q * 0.092, 0.006, 0.046, 0.024); } raio(-0.013, -0.03, -0.015, pe, 0.005, 0.006, acetinado); raio(0.013, -0.03, 0.015, pe, 0.005, 0.006, acetinado); por(new T.SphereGeometry(0.056, 32, 18).scale(1, 1, 0.36), couroVol, 0, 0, 0, 0, 0, 0, volante); por(new T.TorusGeometry(0.0555, 0.0018, 6, 40), acetinado, 0, 0, 0.003, 0, 0, 0, volante); return; }
    if (k === 'quatro') { for (const q of [-1, 1]) { raio(q * 0.035, 0.012, q * 0.176, 0.014, 0.022, 0.014, preto); raio(q * 0.035, -0.024, q * 0.118, -0.136, 0.016, 0.011, carro === 'compacto' ? aco : acetinado); tecla(q * 0.096, 0.014, 0.05, 0.022); } por(bloco(0.128, 0.088, 0.026, 0.03), claro, 0, -0.002, 0.002, 0, 0, 0, volante); por(new T.TorusGeometry(0.015, 0.0022, 6, 28), acetinado, 0, 0.002, 0.0165, 0, 0, 0, volante); return; }
    // Simples: almofada grande de buzina e raios largos de plástico, sem teclas
    for (const q of [-1, 1]) raio(q * 0.04, -0.006, q * 0.178, 0.006, 0.026, 0.019, preto); raio(0, -0.03, 0, pe, 0.03, 0.022, preto); por(bloco(0.15, 0.09, 0.03, 0.036), aroM, 0, -0.004, 0.002, 0, 0, 0, volante); por(new T.TorusGeometry(0.017, 0.0024, 6, 28), acetinado, 0, 0.002, 0.0185, 0, 0, 0, volante);
  }
  /* Volante */
  const eixo = new T.Group(); eixo.position.set(0, prova ? -0.29 : -0.385, prova ? -0.46 : -0.45); eixo.rotation.x = prova ? -0.3 : -0.42; if (prova) eixo.scale.setScalar(1.18); corpo.add(eixo); const volante = new T.Group(); eixo.add(volante); const R = 0.184;
  const couroVol = couro(0x17191c, 0.62), pegada = couro(0x0e1012, 0.86);
  const tipo = I?.volante; if (tipo) montarVolante();
  else { // Aro mais cheio na altura das mãos, com a pegada em couro perfurado e a emenda costurada
    const g = new T.TorusGeometry(R, 0.0142, 20, 120), p = g.attributes.position, q = V(0, 0, 0), c = V(0, 0, 0); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const a = Math.atan2(q.y, q.x), k = 1 + 0.16 * Math.exp(-(((Math.abs(Math.abs(a) > Math.PI / 2 ? Math.PI - Math.abs(a) : a) - 0.42) / 0.3) ** 2)); c.set(Math.cos(a) * R, Math.sin(a) * R, 0); q.sub(c).multiplyScalar(k).add(c); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); por(g, couroVol, 0, 0, 0, 0, 0, 0, volante);
    for (const a0 of [-0.36, Math.PI - 0.84]) por(new T.TorusGeometry(R, 0.0166, 18, 40, 1.2).rotateZ(a0), pegada, 0, 0, 0, 0, 0, 0, volante); for (const a of [0.84, Math.PI - 0.84, -0.36, Math.PI + 0.36]) por(new T.TorusGeometry(0.0168, 0.0009, 6, 26).rotateY(Math.PI / 2), acetinado, Math.cos(a) * R, Math.sin(a) * R, 0, 0, 0, a + Math.PI / 2, volante);
    costura(new T.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => V(Math.cos((i / 60) * Math.PI * 2) * (R - 0.0128), Math.sin((i / 60) * Math.PI * 2) * (R - 0.0128), 0.0068)), true), volante, 0.0068, 0.62);
  }
  // Raios: asa preta com moldura acetinada e teclas iluminadas
  if (!tipo) { const asa = (f: number) => { const s = new T.Shape(); s.moveTo(-0.176, 0.017 * f); s.bezierCurveTo(-0.13, 0.02 * f, -0.1, 0.044 * f, -0.05, 0.047 * f); s.lineTo(0.05, 0.047 * f); s.bezierCurveTo(0.1, 0.044 * f, 0.13, 0.02 * f, 0.176, 0.017 * f); s.lineTo(0.176, -0.012 * f); s.bezierCurveTo(0.13, -0.016 * f, 0.09, -0.04 * f, 0.05, -0.052 * f); s.quadraticCurveTo(0, -0.07 * f, -0.05, -0.052 * f); s.bezierCurveTo(-0.09, -0.04 * f, -0.13, -0.016 * f, -0.176, -0.012 * f); return s; }, ex = (s: T.Shape, d: number, b: number) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 20 });
    por(ex(asa(1.06), 0.006, 0.0025), acetinado, 0, 0, -0.012, 0, 0, 0, volante); por(ex(asa(0.96), 0.008, 0.003), preto, 0, 0, -0.009, 0, 0, 0, volante);
    const h = new T.Shape(); h.moveTo(-0.048, 0.036); h.quadraticCurveTo(0, 0.05, 0.048, 0.036); h.quadraticCurveTo(0.06, 0.03, 0.055, 0.006); h.quadraticCurveTo(0.046, -0.04, 0.02, -0.05); h.quadraticCurveTo(0, -0.056, -0.02, -0.05); h.quadraticCurveTo(-0.046, -0.04, -0.055, 0.006); h.quadraticCurveTo(-0.06, 0.03, -0.048, 0.036); por(ex(h, 0.012, 0.008), couroVol, 0, 0, 0, 0, 0, 0, volante);
    for (const q of [-1, 1]) { const t2 = pintar(192, 96, (c) => { c.fillStyle = '#0b0e11'; c.fillRect(0, 0, 192, 96); c.fillStyle = '#d7dee5'; c.strokeStyle = '#d7dee5'; c.lineWidth = 5; c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 40px Archivo, Arial, sans-serif'; if (q < 0) { c.fillText('+', 48, 50); c.fillText('−', 144, 50); } else { c.beginPath(); c.moveTo(54, 34); c.lineTo(38, 48); c.lineTo(54, 62); c.moveTo(138, 34); c.lineTo(154, 48); c.lineTo(138, 62); c.stroke(); } c.fillStyle = '#2b333b'; c.fillRect(95, 16, 2, 64); }); por(bloco(0.052, 0.027, 0.006, 0.008), liso, q * 0.098, 0.004, 0.005, 0, 0, 0, volante); por(new T.PlaneGeometry(0.044, 0.02), new T.MeshStandardMaterial({ map: t2, emissive: 0xffffff, emissiveMap: t2, emissiveIntensity: escuro ? 0.5 : 0.12, roughness: 0.4 }), q * 0.098, 0.004, 0.0084, 0, 0, 0, volante); }
    por(bloco(0.03, 0.11, 0.01, 0.006), acetinado, 0, -0.118, -0.006, 0, 0, 0, volante);
  }
  if (!prova) { const e = pintar(192, 192, (c) => { c.scale(1.5, 1.5); const s = () => { c.beginPath(); c.moveTo(64, 8); c.quadraticCurveTo(90, 24, 114, 24); c.quadraticCurveTo(114, 92, 64, 121); c.quadraticCurveTo(14, 92, 14, 24); c.quadraticCurveTo(38, 24, 64, 8); }; const g = c.createLinearGradient(20, 0, 108, 120); g.addColorStop(0, '#f0d48a'); g.addColorStop(0.5, '#b98f35'); g.addColorStop(1, '#8a6622'); s(); c.fillStyle = g; c.fill(); c.save(); c.translate(64, 64); c.scale(0.82, 0.82); c.translate(-64, -64); s(); c.fillStyle = '#14223a'; c.fill(); c.restore(); c.fillStyle = g; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? 10 : 25; c.lineTo(64 + Math.cos(a) * d, 60 + Math.sin(a) * d); } c.fill(); }); e.anisotropy = 8; por(new T.PlaneGeometry(0.036, 0.036), new T.MeshStandardMaterial({ map: e, transparent: true, roughness: 0.35, metalness: 0.4 }), 0, -0.004, 0.0212, 0, 0, 0, volante); }

  /* Braços: mangas e luvas de verdade, presas ao aro. Entram assim que o arquivo chega. */
  let bracos: Bracos | null = null, fechada = false, marchaAntes = 1, toque = 0; eixo.updateMatrixWorld(true); const noEixo = eixo.matrixWorld.clone().invert(), ombros = [-1, 1].map((q) => prova ? V(q * 0.24, -0.42, 0.04) : V(q * 0.2, -0.3, 0.05)), pega = prova ? 0.14 : 0.42;
  const pronta = carregarBracos(I?.manga ?? 0x101f42).then((b) => { if (fechada) { b.fechar(); return; } bracos = b; eixo.add(b.no); b.material.envMapIntensity = escuro ? 0.35 : 0.8; }).catch(() => { /* sem os braços, o volante continua funcionando */ });
  /** As mãos acompanham o aro; o cotovelo do lado de fora da curva sobe e o outro desce. */
  const segura = (g: number, dt: number, marcha: number, balanco: number, gesto?: Gesto) => {
    if (!bracos) return; if (marcha !== marchaAntes) { marchaAntes = marcha; toque = 0.26; } toque = Math.max(0, toque - dt); const t = Math.sin(Math.min(1, toque / 0.26) * Math.PI);
    for (const lado of [0, 1] as const) {
      const q = lado ? 1 : -1, a = (lado ? pega : Math.PI - pega) + g, c = V(Math.cos(a) * R, Math.sin(a) * R, 0), tg = V(-Math.sin(a) * q, Math.cos(a) * q, 0), dentro = V(-Math.cos(a), -Math.sin(a), 0), sobe = Math.sin(a);
      const om = ombros[lado].clone(); om.y += balanco + sobe * 0.03; om.z -= Math.max(0, sobe) * 0.05; om.applyMatrix4(noEixo);
      const p: Pega = { em: c, polegar: tg, frente: V(0, 0, -1).addScaledVector(dentro, 0.12).addScaledVector(V(0, 1, 0), 0.25), ombro: om, cotovelo: V(q * (0.5 + sobe * 0.3), -0.95 + sobe * 0.2, 0.15), dedos: lado ? [1 - t * 0.75, 1 - t * 0.2, 1, 1] : undefined };
      if (!lado && gesto?.ergue) gesticular(bracos, p, { em: V(-R * 0.82, R + 0.09, 0.07), ombro: om, tomba: 0.5 }, gesto); else bracos.pegar(lado, p);
    }
  };

  /* Colunas, teto, porta e quebra-sol */
  const coluna = (q: number, x0: number, x1: number) => { const f = new T.Shape(); f.moveTo(-0.034, -0.05); f.quadraticCurveTo(0.03, -0.055, 0.032, 0); f.quadraticCurveTo(0.03, 0.05, -0.034, 0.045); f.closePath(); const g = new T.ExtrudeGeometry(f, { steps: 24, extrudePath: new T.CatmullRomCurve3([V(x0, -0.36, -1.18), V((x0 + x1) / 2, 0.02, -0.86), V(x1, 0.44, -0.44)]), curveSegments: 8 }); por(g, forro); por(new T.TubeGeometry(new T.CatmullRomCurve3([V(x0 - q * 0.036, -0.36, -1.2), V((x0 + x1) / 2 - q * 0.036, 0.02, -0.885), V(x1 - q * 0.036, 0.44, -0.465)]), 24, 0.011, 8), liso); };
  coluna(-1, -0.78, -0.64); coluna(1, 1.54, 1.4);
  // Porta do motorista: forro em dois tons, descansa-braço, puxador e friso
  { const g = new T.Group(); g.position.set(-0.75, -0.5, -0.32); g.rotation.y = Math.PI / 2; corpo.add(g); por(bloco(1.5, 0.3, 0.05, 0.05), topo, 0, 0.03, 0, 0, 0, 0, g); por(bloco(1.5, 0.4, 0.06, 0.05), claro, 0, -0.27, 0, 0, 0, 0, g); por(bloco(1.46, 0.012, 0.012, 0.005), aco, 0, -0.03, 0.03, 0, 0, 0, g); por(bloco(0.62, 0.06, 0.11, 0.025), preto, 0.05, -0.12, 0.055, 0, 0, 0, g); por(bloco(0.13, 0.03, 0.014, 0.012), metal, 0.3, 0.06, 0.035, 0, 0, 0, g); for (let i = 0; i < 4; i++) por(bloco(0.026, 0.014, 0.012, 0.004), liso, 0.2 + i * 0.036, -0.092, 0.09, -0.6, 0, 0, g); por(bloco(1.6, 0.02, 0.05, 0.008), liso, 0, 0.185, -0.02, 0, 0, 0, g); }
  por(new T.BoxGeometry(2.2, 0.09, 0.4), forro, 0.38, 0.475, -0.4, 0.12); por(bloco(0.42, 0.13, 0.018, 0.02), forro, -0.05, 0.42, -0.4, 1.15); por(bloco(0.1, 0.02, 0.012, 0.008), mat(0xe9e2cf, 0.4), 0.3, 0.418, -0.3, 1.45);
  const faixa = por(new T.PlaneGeometry(1.95, 0.12), new T.MeshBasicMaterial({ color: 0x0a1622, transparent: true, opacity: 0.55, depthWrite: false }), 0.38, 0.36, -0.55, 0.75);

  // Luzes de troca: uma fila sobre o quadro, que enche do verde ao azul conforme o giro sobe
  const NL = 11, leds = prova ? new T.InstancedMesh(new T.SphereGeometry(0.0052, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), NL) : null, corLed = new T.Color(); let acesos = -1;
  if (leds) { const o = new T.Object3D(); por(bloco(0.2, 0.017, 0.016, 0.007), liso, -0.008, 0.079, 0.052, 0, 0, 0, quadro); for (let i = 0; i < NL; i++) { o.position.set(-0.008 + (i - (NL - 1) / 2) * 0.0172, 0.079, 0.061); o.updateMatrix(); leds.setMatrixAt(i, o.matrix); } leds.frustumCulled = false; quadro.add(leds); }
  const acender = (k: number, t: number) => { if (!leds) return; const n = k > 0.93 && Math.floor(t / 70) % 2 ? 0 : Math.round(Math.max(0, (k - 0.35) / 0.55) * NL); if (n === acesos) return; acesos = n; for (let i = 0; i < NL; i++) leds.setColorAt(i, corLed.set(i < 4 ? 0x2fe06a : i < 7 ? 0xffc22e : i < 9 ? 0xff3b30 : 0x3f8cff).multiplyScalar(i < n ? 1 : 0.09)); leds.instanceColor!.needsUpdate = true; };

  if (I) { // Gaiola de proteção: arco no teto, colunas e travessa do lado do passageiro
    const m = mat(I.gaiola, 0.4, 0.1), tubo = (...p: T.Vector3[]) => por(new T.TubeGeometry(new T.CatmullRomCurve3(p), 20, 0.02, 12), m); tubo(V(-0.7, -0.6, -0.86), V(-0.69, -0.05, -0.76), V(-0.56, 0.35, -0.5), V(-0.52, 0.4, 0.1)); tubo(V(1.46, -0.6, -0.86), V(1.45, -0.05, -0.76), V(1.32, 0.35, -0.5), V(1.28, 0.4, 0.1)); tubo(V(-0.58, 0.33, -0.53), V(0.38, 0.35, -0.56), V(1.34, 0.33, -0.53)); tubo(V(0.72, -0.62, -0.5), V(1.05, -0.4, -0.62), V(1.45, -0.12, -0.78)); por(new T.CylinderGeometry(0.034, 0.034, 0.12, 14).rotateZ(1.2), mat(0x14161a, 0.9), 0.86, -0.5, -0.56);
  }
  /* Capô: chapa curva com vinco, na cor da viatura */
  { const g = new T.PlaneGeometry(1.66, 1.35, 40, 24).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.83, w = (0.675 - p.getZ(i)) / 1.35; p.setY(i, -0.085 * u ** 4 - 0.13 * w ** 3 + 0.016 * T.MathUtils.smoothstep(0.075 - Math.abs(Math.abs(u) - 0.52), 0, 0.06)); } g.computeVertexNormals(); const van = modelo === 'van'; por(g, new T.MeshPhysicalMaterial({ color: pinta0, roughness: 0.36, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06, side: T.DoubleSide }), 0.38, van ? -0.5 : -0.292, -1.92); }

  /* Retrovisor com a imagem de verdade de quem vem atrás */
  let alvo = new T.WebGLRenderTarget(384, 112, { samples: 0 }), esboco = alvo.clone(); const reflete = new T.MeshBasicMaterial({ map: alvo.texture, color: 0xe4ecf2 }), ZOOM = 0.2, atras = new T.PerspectiveCamera(2 * T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(12)) * ZOOM)), 384 / 112, 0.3, 95), retro = new T.Group(); corpo.add(retro);
  // Mesmo enquadramento de 24 graus; o zoom menor faz os carros usarem a versão leve no espelho, que é pequeno.
  atras.zoom = ZOOM; atras.updateProjectionMatrix();
  por(bloco(0.252, 0.075, 0.016, 0.014), liso, 0, 0, -0.0095, 0, 0, 0, retro); { const g = new T.PlaneGeometry(0.244, 0.067), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); por(g, reflete, 0, 0, 0.0005, 0, 0, 0, retro); } por(new T.CylinderGeometry(0.009, 0.012, 0.13, 12), liso, 0, 0.1, -0.03, 0.2, 0, 0, retro);

  /* Para-brisa: gotas, limpador e trincas conforme o dano */
  const vidro = new T.Group(); vidro.position.set(0.38, -0.262, -1.16); vidro.rotation.x = 0.76; corpo.add(vidro);
  const trincas = [[330, 170, 3], [760, 300, 11], [600, 110, 23]].map(([cx, cy, sem]) => {
    let s = sem * 97; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, t = pintar(1024, 480, (c) => {
      const raios: [number, number][][] = []; for (let i = 0; i < 17; i++) { let a = (i / 17) * 6.283 + rnd() * 0.25, x = cx, y = cy; const l: [number, number][] = [[x, y]], n = 5 + Math.floor(rnd() * 7); for (let k = 0; k < n; k++) { const d = 14 + rnd() * 34; a += (rnd() - 0.5) * 0.42; x += Math.cos(a) * d; y += Math.sin(a) * d; l.push([x, y]); } raios.push(l); }
      for (const [cor, dx, w] of [['rgba(10,16,22,.55)', 1.6, 2.2], ['rgba(240,248,255,.85)', 0, 1.3]] as const) { c.strokeStyle = cor; c.lineWidth = w; for (const l of raios) { c.beginPath(); l.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x + dx, y + dx)); c.stroke(); } for (let k = 1; k < 5; k++) for (let i = 0; i < raios.length; i++) { const p = raios[i][k], q = raios[(i + 1) % raios.length][k]; if (!p || !q || rndFixo(i, k, sem) > 0.72) continue; c.beginPath(); c.moveTo(p[0] + dx, p[1] + dx); c.lineTo(q[0] + dx, q[1] + dx); c.stroke(); } }
      const g = c.createRadialGradient(cx, cy, 2, cx, cy, 30); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.4, 'rgba(225,238,250,.45)'); g.addColorStop(1, 'rgba(225,238,250,0)'); c.fillStyle = g; c.fillRect(cx - 30, cy - 30, 60, 60);
    });
    const m = por(new T.PlaneGeometry(1.95, 0.9), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0, color: escuro ? 0x9fb0c6 : 0xffffff }), 0, 0.45, 0.004, 0, 0, 0, vidro); m.renderOrder = 3; return m.material as T.MeshBasicMaterial;
  });
  const cg = document.createElement('canvas'); cg.width = 768 * GOTA; cg.height = 354 * GOTA; const xg = cg.getContext('2d')!, tg = new T.CanvasTexture(cg), gotas = Array.from({ length: chuva ? 170 : 0 }, () => ({ x: Math.random() * 768, y: Math.random() * 354, r: 1.5 + Math.random() * 3.6, vida: Math.random() }));
  xg.scale(GOTA, GOTA); if (chuva) por(new T.PlaneGeometry(1.95, 0.9), new T.MeshBasicMaterial({ map: tg, transparent: true, depthWrite: false, opacity: 0.8 }), 0, 0.45, 0.002, 0, 0, 0, vidro).renderOrder = 2;
  const palhetas = [-0.62, 0.12].map((x) => { const g = new T.Group(); g.position.set(x, 0.005, 0.016); por(new T.BoxGeometry(0.008, 0.36, 0.008), liso, 0, 0.18, 0, 0, 0, 0, g); por(new T.BoxGeometry(0.009, 0.52, 0.006), liso, 0.004, 0.36, -0.006, 0, 0, 0, g); vidro.add(g); return g; });
  // Clarão do giroflex no vidro
  const clarao = por(new T.PlaneGeometry(2.1, 0.95), new T.MeshBasicMaterial({ color: 0xff2b22, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }), 0, 0.47, 0.006, 0, 0, 0, vidro).material as T.MeshBasicMaterial;

  // Tudo que não se mexe vira poucas malhas grandes: a cabine pesava tanto quanto a pista
  juntarParadas(volante); juntarParadas(corpo, [eixo, retro, vidro]);

  let giro = 0, pinta = 0, molha = 0, fase = 0, limpa = 0, vezEspelho = 0, bal = 0;
  return {
    cena, camera, pronta,
    mover(p: Painel, dt: number, t: number) {
      const retrato = p.aspecto < 1; camera.aspect = p.aspecto; camera.fov = p.fov; camera.updateProjectionMatrix(); camera.rotation.x = retrato ? -0.105 : -0.14; retro.scale.setScalar(retrato ? 0.8 : 1); retro.position.set(retrato ? 0.085 : 0.31, retrato ? 0.17 : 0.15, -0.56); retro.rotation.set(0.12, retrato ? -0.16 : -0.3, 0);
      // O corpo do motorista sente a curva, a freada e o buraco; a cabine se mexe em volta dele.
      bal += ((p.freia ? 0.012 : p.turbo ? -0.012 : 0) - bal) * Math.min(1, dt * 6); const viva = Math.min(1, p.vel / 30), tr = p.tremor * 0.02; corpo.position.set(p.rolagem * 0.007 + abalo(t, tr), p.salto * -0.0012 + Math.sin(t / 190) * 0.0009 * viva + abalo(t, tr, 1), bal); corpo.rotation.set(0, -p.vx * 0.0035, p.rolagem * 0.006);
      giro += (-(p.volta * 0.5 + p.vx * 0.035) - giro) * Math.min(1, dt * 8); acender(p.giro, t); volante.rotation.z = giro + Math.sin(t / 170) * 0.004 * viva; segura(volante.rotation.z, dt, p.marcha, p.salto * 0.0006 + Math.sin(t / 420) * 0.002 - (p.freia ? 0.012 : 0), p.gesto); corpo.updateMatrixWorld(true);
      const v = p.sirene && p.bate % 2 === 1, a = p.sirene && p.bate % 2 === 0, forca = escuro ? 2.6 : 1.6; luzes[0].intensity = v ? forca : 0; luzes[1].intensity = a ? forca * 1.4 : 0; clarao.color.set(v ? 0xff2b22 : 0x2a6bff); clarao.opacity = p.sirene ? (escuro ? 0.035 : 0.016) : 0;
      trincas.forEach((m, i) => { m.opacity += ((p.vida < [72, 46, 22][i] ? 0.85 : 0) - m.opacity) * Math.min(1, dt * 18); });
      // Limpador e gotas
      limpa = chuva ? (limpa + dt * 0.95) % 1 : 0; const ida = chuva ? Math.sin(limpa * Math.PI) ** 1.4 : 0; palhetas.forEach((g) => { g.rotation.z = 1.5 - ida * 1.62; });
      // Um desenho por vez vai para a placa de vídeo: gotas, instrumentos, gotas, radar.
      pinta += dt; molha += dt; if (pinta < (LEVE ? 0.045 : 0.025)) return; pinta = 0; fase = (fase + 1) % 4;
      if (fase % 2 === 0) { if (!chuva) return; const passo = molha; molha = 0;
        for (let i = 0; i < 3; i++) { const g = gotas[Math.floor(Math.random() * gotas.length)]; if (g.vida <= 0) Object.assign(g, { x: Math.random() * 768, y: Math.random() * 354, r: 1.5 + Math.random() * 3.6, vida: 1 }); }
        const ang = 1.5 - ida * 1.62; for (const g of gotas) { if (g.vida <= 0) { if (Math.random() < passo * 1.4) Object.assign(g, { x: Math.random() * 768, y: Math.random() * 354, vida: 1 }); continue; } g.y -= passo * p.vel * 0.7 * (g.r / 4); if (g.y < 0) g.vida = 0; const gx = (g.x / 768 - 0.5) * 1.95, gy = (1 - g.y / 354) * 0.9; for (const q of palhetas) { const dx = gx - q.position.x, d = Math.hypot(dx, gy); if (d < 0.63 && Math.abs(Math.atan2(-dx, gy) - ang) < 0.2) g.vida = 0; } }
        xg.clearRect(0, 0, 768, 354); for (const g of gotas) { if (g.vida <= 0) continue; xg.fillStyle = 'rgba(12,20,32,.45)'; xg.beginPath(); xg.ellipse(g.x, g.y, g.r, g.r * 1.25, 0, 0, 7); xg.fill(); xg.fillStyle = 'rgba(214,230,250,.75)'; xg.beginPath(); xg.arc(g.x - g.r * 0.2, g.y + g.r * 0.45, g.r * 0.42, 0, 7); xg.fill(); } tg.needsUpdate = true; return;
      }
      if (fase === 1) {
      const kmh = p.kmh ?? Math.round(p.vel * 3.6), marcha = p.vel < 0.5 ? 'N' : String(p.marcha), giroMotor = p.giro;
      if (p.corrida) {
        desenharQuadro(xq, I ?? INTERIORES.serie3!, { kmh, giro: giroMotor, mil: p.mil ?? 8, marcha: marcha === 'N' ? 0 : +marcha, nitro: p.nitro, metros: p.metros ?? 0, turbo: p.turbo, freia: p.freia, ...p.corrida });
        tq.needsUpdate = true; return;
      }
      xq.fillStyle = '#070a0e'; xq.fillRect(0, 0, 768, 264); mostrador(142, giroMotor, giroMotor > 0.86 ? '#ff5b45' : '#4ea8ff', 16, marcha, 'marcha'); mostrador(626, kmh / 330, '#f2b632', 22, String(kmh), 'km/h');
      xq.textAlign = 'center'; xq.fillStyle = p.alvo.d < 15 && !p.corrida ? '#ff5b45' : '#fff'; xq.font = '700 46px Archivo, Arial, sans-serif'; xq.fillText(p.corrida ? `${p.corrida.pos}º` : `${Math.max(0, Math.round(p.alvo.d))} m`, 384, 62); xq.fillStyle = '#9fabb7'; xq.font = '600 22px Archivo, Arial, sans-serif'; xq.fillText(p.corrida ? `volta ${p.corrida.volta} ${p.corrida.voltas ? `de ${p.corrida.voltas}` : ''}` : 'até o alvo', 384, 98); barra(154, p.nitro, p.turbo ? '#c9e5ff' : '#4ea8ff', 'Turbo'); barra(208, p.vida / 100, p.vida < 35 ? '#ff5b45' : '#35d07f', 'Viatura'); tq.needsUpdate = true;
      return; }
      // Radar: a viatura embaixo, a pista subindo
      const C = 212, X = (x: number, z = 0) => C + (x / FAIXA) * 62 * (1 - Math.min(190, Math.max(-20, z)) * 0.0031), Y = (z: number) => 226 - (1 - Math.exp(-Math.max(-24, Math.min(190, z)) / 95)) * 222, beira = (x: number) => { xt.beginPath(); for (let z = -24; z <= 190; z += 12) xt.lineTo(X(x, z), Y(z)); };
      const f = xt.createLinearGradient(0, 0, 0, 272); f.addColorStop(0, '#0b121a'); f.addColorStop(1, '#0f1822'); xt.fillStyle = f; xt.fillRect(0, 0, LT, 272); xt.strokeStyle = 'rgba(120,150,180,.09)'; xt.lineWidth = 1; for (let i = 1; i < 11; i++) { xt.beginPath(); xt.moveTo(i * 40, 0); xt.lineTo(i * 40, 272); xt.moveTo(0, i * 40); xt.lineTo(424, i * 40); xt.stroke(); }
      beira(-1.5 * FAIXA); for (let z = 190; z >= -24; z -= 12) xt.lineTo(X(1.5 * FAIXA, z), Y(z)); xt.fillStyle = '#212c38'; xt.fill(); xt.lineWidth = 2.5; xt.strokeStyle = '#8fa1b3'; for (const x of [-1.5, 1.5]) { beira(x * FAIXA); xt.stroke(); } xt.setLineDash([11, 13]); xt.lineDashOffset = ((t / 1000) * p.vel * 2) % 24; xt.lineWidth = 2; xt.strokeStyle = '#566575'; for (const x of [-0.5, 0.5]) { beira(x * FAIXA); xt.stroke(); } xt.setLineDash([]);
      const carro = (x: number, z: number, cor: string) => { const k = 1 - Math.min(190, Math.max(0, z)) * 0.0031; xt.fillStyle = cor; xt.beginPath(); xt.roundRect(X(x, z) - 9 * k, Y(z) - 16 * k, 18 * k, 32 * k, 6 * k); xt.fill(); xt.fillStyle = 'rgba(8,12,18,.55)'; xt.beginPath(); xt.roundRect(X(x, z) - 6.5 * k, Y(z) - 7 * k, 13 * k, 7 * k, 2 * k); xt.fill(); };
      for (const o of p.obras) { if (o.z < -20) continue; xt.fillStyle = '#ff8a2b'; xt.beginPath(); xt.roundRect(X(o.x, o.z) - 15, Y(o.z) - 5, 30, 10, 3); xt.fill(); } for (const o of p.carros) if (o.z > -22 && o.z < 185) carro(o.x, o.z, o.batido ? '#6b7682' : '#b9c5d1');
      const pulsa = 0.5 + 0.5 * Math.sin(t / 140), ax = X(p.alvo.x, p.alvo.d), ay = Math.max(20, Y(p.alvo.d)); xt.strokeStyle = `rgba(255,86,70,${0.75 - pulsa * 0.55})`; xt.lineWidth = 3; xt.beginPath(); xt.arc(ax, ay, 18 + pulsa * 13, 0, 7); xt.stroke(); carro(p.alvo.x, p.alvo.d, '#ff4b3c');
      xt.fillStyle = 'rgba(78,168,255,.2)'; xt.beginPath(); xt.arc(X(p.x), 226, 27, 0, 7); xt.fill(); xt.fillStyle = '#5cb2ff'; xt.strokeStyle = '#fff'; xt.lineWidth = 2.5; xt.lineJoin = 'round'; xt.beginPath(); xt.moveTo(X(p.x), 206); xt.lineTo(X(p.x) + 14, 242); xt.lineTo(X(p.x), 234); xt.lineTo(X(p.x) - 14, 242); xt.closePath(); xt.fill(); xt.stroke();
      // Coluna de informações, separada do mapa
      xt.fillStyle = '#0a0f15'; xt.fillRect(424, 0, LT - 424, 272); xt.fillStyle = '#26303b'; xt.fillRect(424, 0, 1.5, 272); xt.textAlign = 'left'; xt.textBaseline = 'alphabetic'; const rotulo = (s: string, y: number) => { xt.fillStyle = '#93a0ad'; xt.font = '600 19px Archivo, Arial, sans-serif'; xt.fillText(s, 446, y, 164); };
      rotulo(p.corrida ? 'Rival mais perto' : 'Distância do alvo', 40); xt.fillStyle = p.alvo.d < 15 && !p.corrida ? '#ff6a58' : '#fff'; xt.font = '700 50px Archivo, Arial, sans-serif'; xt.fillText(`${Math.max(0, Math.round(p.alvo.d))} m`, 444, 90, 168);
      rotulo(p.corrida ? 'Prova' : 'Sirene', 138); const liga = p.sirene && !p.corrida; xt.fillStyle = liga ? (p.bate % 2 ? '#ff4b3c' : '#4ea8ff') : '#3b4753'; xt.beginPath(); xt.arc(453, 159, 7, 0, 7); xt.fill(); xt.fillStyle = '#e6ebf0'; xt.font = '700 24px Archivo, Arial, sans-serif'; xt.fillText(p.corrida ? `Volta ${p.corrida.volta}` : p.sirene ? 'Ligada' : 'Desligada', 470, 167, 140);
      rotulo(p.corrida ? 'Pista' : 'Unidade', 214); xt.fillStyle = '#e6ebf0'; xt.font = '700 24px Archivo, Arial, sans-serif'; xt.fillText(unidade.replace('CS ', ''), 446, 244, 164); tt.needsUpdate = true;
    },
    /** Imagem do retrovisor em três etapas, uma por quadro (chão, prédios, carros): assim nenhum quadro pesa mais que o outro e a pista não engasga. A imagem só troca quando fica pronta. */
    espelho(r: T.WebGLRenderer, pista: T.Scene, mundo: Mundo, x: number, cada = LEVE ? 6 : 3, vez = 1) {
      vezEspelho = (vezEspelho + 1) % cada; const etapa = (vezEspelho - vez + cada) % cada; if (etapa > 2) return;
      atras.position.set(x + 0.1, 1.55, 1.6); atras.lookAt(x + 0.1, 1.25, 30); mundo.olharAtras(true);
      const sombra = r.shadowMap.autoUpdate, limpa = r.autoClear, ceu = pista.background, fora: T.Object3D[] = [], some = (o: T.Object3D) => { if (o.visible) { o.visible = false; fora.push(o); } };
      if (etapa < 2) { for (const o of pista.children) if (o !== mundo.no && !temLuz(o)) some(o); for (const o of mundo.no.children) if (!temLuz(o) && mundo.longe(o) !== (etapa === 1)) some(o); } else for (const o of mundo.no.children) if (!temLuz(o)) some(o);
      r.shadowMap.autoUpdate = false; r.setRenderTarget(esboco); if (etapa) { r.autoClear = false; pista.background = null; } else r.clear();
      r.render(pista, atras); r.setRenderTarget(null); r.shadowMap.autoUpdate = sombra; r.autoClear = limpa; pista.background = ceu; for (const o of fora) o.visible = true; mundo.olharAtras(false);
      if (etapa === 2) { [alvo, esboco] = [esboco, alvo]; reflete.map = alvo.texture; }
    },
    fechar() { fechada = true; bracos?.fechar(); alvo.dispose(); esboco.dispose(); faixa.geometry.dispose(); cena.environment = null; cena.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const k of ([] as T.Material[]).concat(m.material ?? [])) { (k as T.MeshStandardMaterial).map?.dispose(); k.dispose(); } }); grao.dispose(); escova.dispose(); },
  };
}
/** Luz escondida mudaria todos os materiais da cena: quem tem luz fica sempre à vista. */
const luzes = new WeakMap<T.Object3D, boolean>(), temLuz = (o: T.Object3D) => { let q = luzes.get(o); if (q === undefined) { q = false; o.traverse((k) => { if ((k as T.Light).isLight) q = true; }); luzes.set(o, q); } return q; };
/** Sorteio repetível, para o risco escuro e o claro da trinca caírem no mesmo lugar. */
const rndFixo = (a: number, b: number, c: number) => { const v = Math.sin(a * 12.9 + b * 78.2 + c * 37.7) * 43758.5; return v - Math.floor(v); };
