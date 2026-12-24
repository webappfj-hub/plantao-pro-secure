import { T, pintar } from './tres';
import type { Mundo } from './mundo3d';
import type { Obra, Veic } from './transito';
import { FAIXA } from './transito';

/** O que a cabine precisa saber do carro a cada quadro. */
export interface Painel {
  volta: number; vx: number; vel: number; topo: number; nitro: number; vida: number; sirene: boolean; bate: number; turbo: boolean; freia: boolean;
  x: number; alvo: { x: number; d: number }; carros: Veic[]; obras: Obra[]; cerco: number; salto: number; rolagem: number; tremor: number; aspecto: number; fov: number;
}
const CAPO = { caminhonete: 0x15264c, van: 0xdfe3e8, suv: 0x101216 } as const;
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

/**
 * Interior da viatura na visão de quem dirige: painel, volante com as mãos, retrovisor, tela e para-brisa.
 * É desenhado por cima da pista, em cena própria, com o olho do motorista na origem.
 */
export function criarCabine(modelo: keyof typeof CAPO, escuro: boolean, chuva: boolean, unidade: string) {
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(62, 1, 0.03, 12), corpo = new T.Group(); cena.add(corpo);
  const mat = (cor: number, r = 0.7, m = 0) => new T.MeshStandardMaterial({ color: cor, roughness: r, metalness: m });
  const grao = pintar(128, 128, (c) => { const d = c.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = 118 + Math.random() * 60; d.data.set([v, v, v, 255], i); } c.putImageData(d, 0, 0); }); grao.wrapS = grao.wrapT = T.RepeatWrapping; grao.repeat.set(7, 7);
  const couro = (cor: number, r = 0.78) => { const k = mat(cor, r); k.bumpMap = grao; k.bumpScale = 0.7; return k; };
  const cinza = couro(0x23272d), preto = couro(0x14171b), liso = mat(0x0c0e11, 0.32), metal = mat(0x8c949c, 0.3, 0.7), forro = couro(0x6a6e73, 0.95);
  const por = (g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, pai: T.Object3D = corpo) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); pai.add(o); return o; };
  const bloco = (w: number, h: number, d: number, r = 0.012) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); const e = Math.min(0.006, d / 4); return new T.ExtrudeGeometry(s, { depth: d - e * 2, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -d / 2 + e); };

  /* Luz: céu, frente e o giroflex batendo no capô e no painel */
  cena.add(new T.HemisphereLight(escuro ? 0x6f86b8 : 0xdfeaf6, 0x15130f, escuro ? 0.55 : 1.5)); const sol = new T.DirectionalLight(escuro ? 0x8fa8e6 : 0xfff2dc, escuro ? 0.5 : 2.2); sol.position.set(-1.4, 2.2, -1.6); cena.add(sol);
  const luzes = [0xff2b22, 0x2a6bff].map((cor, i) => { const l = new T.PointLight(cor, 0, 7, 1.3); l.position.set(i ? 1.2 : -0.5, 0.75, -1.9); cena.add(l); return l; }), brilhoPainel = new T.PointLight(0x9fd0ff, escuro ? 0.12 : 0.03, 1.1, 1.6); brilhoPainel.position.set(0, -0.16, -0.5); cena.add(brilhoPainel);

  /* Painel: perfil curvo, extrudado de porta a porta */
  const perfil = new T.Shape(); perfil.moveTo(0.52, -0.8); perfil.lineTo(0.5, -0.43); perfil.quadraticCurveTo(0.5, -0.305, 0.62, -0.29); perfil.quadraticCurveTo(0.86, -0.262, 1.2, -0.262); perfil.lineTo(1.2, -0.8);
  por(new T.ExtrudeGeometry(perfil, { depth: 2.15, bevelEnabled: false, curveSegments: 18 }).rotateY(Math.PI / 2), cinza, -0.68, 0, 0);
  por(new T.BoxGeometry(2.1, 0.012, 0.012), metal, 0.38, -0.352, -0.492); por(bloco(2.12, 0.075, 0.03, 0.02), preto, 0.38, -0.395, -0.49);
  for (const x of [-0.47, 0.17, 0.62, 1.2]) { const g = new T.Group(); g.position.set(x, -0.33, -0.525); g.rotation.x = -0.5; corpo.add(g); por(bloco(0.13, 0.058, 0.02, 0.014), liso, 0, 0, 0, 0, 0, 0, g); for (let i = -1; i < 2; i++) por(new T.BoxGeometry(0.112, 0.004, 0.018), metal, 0, i * 0.014, 0.008, 0.5, 0, 0, g); }

  /* Quadro de instrumentos, redesenhado algumas vezes por segundo */
  const cq = document.createElement('canvas'); cq.width = 768; cq.height = 264; const xq = cq.getContext('2d')!, tq = new T.CanvasTexture(cq); tq.colorSpace = T.SRGBColorSpace; tq.anisotropy = 8;
  const quadro = new T.Group(); quadro.position.set(0, -0.2, -0.655); quadro.rotation.x = -0.24; corpo.add(quadro); por(new T.PlaneGeometry(0.3, 0.103), new T.MeshBasicMaterial({ map: tq, toneMapped: false }), 0, 0, 0, 0, 0, 0, quadro);
  { const s = new T.Shape(); s.moveTo(-0.185, -0.08); s.quadraticCurveTo(-0.185, 0.082, -0.1, 0.082); s.lineTo(0.1, 0.082); s.quadraticCurveTo(0.185, 0.082, 0.185, -0.08); const f = new T.Path(); f.moveTo(-0.157, -0.08); f.quadraticCurveTo(-0.157, 0.059, -0.09, 0.059); f.lineTo(0.09, 0.059); f.quadraticCurveTo(0.157, 0.059, 0.157, -0.08); s.holes.push(f); por(new T.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 18 }), preto, 0, 0, -0.06, 0, 0, 0, quadro); por(new T.PlaneGeometry(0.34, 0.16), liso, 0, -0.005, -0.01, 0, 0, 0, quadro); }
  const mostrador = (cx: number, v: number, cor: string, marcas: number, texto: string, baixo: string) => {
    const R = 108, a0 = Math.PI * 0.78, a1 = Math.PI * 2.22; xq.lineCap = 'butt'; xq.lineWidth = 13; xq.strokeStyle = '#1c242d'; xq.beginPath(); xq.arc(cx, 138, R, a0, a1); xq.stroke(); xq.strokeStyle = cor; xq.beginPath(); xq.arc(cx, 138, R, a0, a0 + (a1 - a0) * Math.min(1, v)); xq.stroke();
    xq.strokeStyle = '#aeb9c4'; for (let i = 0; i <= marcas; i++) { const a = a0 + ((a1 - a0) * i) / marcas, g = i % 2 === 0; xq.lineWidth = g ? 4 : 2; xq.beginPath(); xq.moveTo(cx + Math.cos(a) * 95, 138 + Math.sin(a) * 95); xq.lineTo(cx + Math.cos(a) * (g ? 79 : 86), 138 + Math.sin(a) * (g ? 79 : 86)); xq.stroke(); }
    const a = a0 + (a1 - a0) * Math.min(1, v); xq.strokeStyle = '#ff5b45'; xq.lineWidth = 6; xq.lineCap = 'round'; xq.beginPath(); xq.moveTo(cx + Math.cos(a) * 52, 138 + Math.sin(a) * 52); xq.lineTo(cx + Math.cos(a) * 98, 138 + Math.sin(a) * 98); xq.stroke();
    xq.fillStyle = '#fff'; xq.textAlign = 'center'; xq.textBaseline = 'middle'; xq.font = '800 66px Archivo, Arial, sans-serif'; xq.fillText(texto, cx, 138); xq.fillStyle = '#9fabb7'; xq.font = '600 23px Archivo, Arial, sans-serif'; xq.fillText(baixo, cx, 186);
  };
  const barra = (y: number, v: number, cor: string, nome: string) => { xq.fillStyle = '#9fabb7'; xq.font = '600 22px Archivo, Arial, sans-serif'; xq.textAlign = 'left'; xq.fillText(nome, 296, y - 17); xq.fillStyle = '#1c242d'; xq.fillRect(296, y, 176, 13); xq.fillStyle = cor; xq.fillRect(296, y, 176 * Math.max(0, Math.min(1, v)), 13); };

  /* Tela central: radar da pista, com o trânsito e o carro em fuga */
  const ct = document.createElement('canvas'); ct.width = 400; ct.height = 272; const xt = ct.getContext('2d')!, tt = new T.CanvasTexture(ct); tt.colorSpace = T.SRGBColorSpace; tt.anisotropy = 8;
  const tela = new T.Group(); tela.position.set(0.37, -0.2, -0.7); tela.rotation.set(-0.16, -0.36, 0); corpo.add(tela); por(bloco(0.232, 0.165, 0.022, 0.014), liso, 0, 0, -0.013, 0, 0, 0, tela); por(new T.PlaneGeometry(0.212, 0.144), new T.MeshBasicMaterial({ map: tt, toneMapped: false }), 0, 0, 0.0005, 0, 0, 0, tela);
  // Rádio ao lado da tela
  por(bloco(0.05, 0.075, 0.03, 0.012), preto, 0.55, -0.27, -0.66, -0.4, -0.3); por(new T.TubeGeometry(new T.CatmullRomCurve3([V(0.55, -0.305, -0.65), V(0.57, -0.4, -0.55), V(0.62, -0.47, -0.5), V(0.66, -0.4, -0.52)]), 30, 0.005, 8), liso);

  /* Volante */
  const eixo = new T.Group(); eixo.position.set(0, -0.385, -0.45); eixo.rotation.x = -0.42; corpo.add(eixo); const volante = new T.Group(); eixo.add(volante); const R = 0.184;
  por(new T.TorusGeometry(R, 0.0155, 18, 72), couro(0x111317, 0.55), 0, 0, 0, 0, 0, 0, volante);
  { const s = new T.Shape(); s.moveTo(-0.066, 0.036); s.quadraticCurveTo(0, 0.058, 0.066, 0.036); s.quadraticCurveTo(0.074, -0.02, 0.036, -0.06); s.quadraticCurveTo(0, -0.076, -0.036, -0.06); s.quadraticCurveTo(-0.074, -0.02, -0.066, 0.036); por(new T.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 5, curveSegments: 14 }), preto, 0, 0, -0.012, 0, 0, 0, volante); }
  for (const [a, w] of [[0.06, 0.036], [Math.PI - 0.06, 0.036], [-Math.PI / 2, 0.03]] as const) { const b = por(bloco(0.125, w, 0.016, 0.008), a < 0 ? metal : preto, Math.cos(a) * 0.118, Math.sin(a) * 0.118, -0.004, 0, 0, a, volante); b.scale.x = 0.98; }
  { const e = pintar(128, 128, (c) => { c.beginPath(); c.moveTo(64, 10); c.quadraticCurveTo(92, 26, 112, 26); c.quadraticCurveTo(112, 92, 64, 120); c.quadraticCurveTo(16, 92, 16, 26); c.quadraticCurveTo(36, 26, 64, 10); c.fillStyle = '#d9b24a'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#17263f'; c.stroke(); c.fillStyle = '#17263f'; c.textAlign = 'center'; c.font = '800 40px Archivo, Arial, sans-serif'; c.fillText('SOC', 64, 78); }); por(new T.PlaneGeometry(0.046, 0.046), new T.MeshStandardMaterial({ map: e, transparent: true, roughness: 0.4 }), 0, -0.004, 0.022, 0, 0, 0, volante); }

  /* Mãos com luva no aro e antebraços que seguem do cotovelo */
  const luva = couro(0x1a1d22, 0.7), pele = mat(0x15181c, 0.85), manga = couro(0x1f3157, 0.92), juntas = mat(0x2a2f36, 0.5), bracos = new T.Group(); eixo.add(bracos);
  const maos = [-1, 1].map((q) => {
    const a = Math.PI / 2 - q * 1.02, g = new T.Group(); g.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); g.rotation.z = a - Math.PI / 2 + (q > 0 ? 0 : Math.PI) * 0; bracos.add(g);
    // Dorso apoiado por fora do aro, dedos fechando por trás, polegar por dentro
    por(new T.SphereGeometry(0.05, 26, 18).scale(0.86, 0.6, 0.62), luva, 0, 0.018, 0.022, 0.5, 0, 0, g);
    for (let i = 0; i < 4; i++) { const x = -0.033 + i * 0.022, r = i === 0 || i === 3 ? 0.0112 : 0.0122; const c = new T.CatmullRomCurve3([V(x, 0.03, 0.03), V(x * 1.05, 0.045, 0.004), V(x * 1.05, 0.03, -0.024), V(x, 0.002, -0.03), V(x, -0.018, -0.016)]); por(new T.TubeGeometry(c, 20, r, 12), luva, 0, 0, 0, 0, 0, 0, g); por(new T.SphereGeometry(r * 1.12, 12, 10), juntas, x * 1.04, 0.046, 0.006, 0, 0, 0, g); por(new T.SphereGeometry(r, 12, 10), luva, x, -0.018, -0.016, 0, 0, 0, g); }
    por(new T.TubeGeometry(new T.CatmullRomCurve3([V(-q * 0.03, 0.012, 0.034), V(-q * 0.044, -0.004, 0.036), V(-q * 0.05, -0.02, 0.022), V(-q * 0.044, -0.03, 0.006)]), 16, 0.0132, 12), luva, 0, 0, 0, 0, 0, 0, g); por(new T.SphereGeometry(0.0132, 12, 10), luva, -q * 0.044, -0.03, 0.006, 0, 0, 0, g);
    const br = new T.Group(); corpo.add(br); const tubo = (r1: number, r2: number, de: number, ate: number, m: T.Material) => { const o = new T.Mesh(new T.CylinderGeometry(r1, r2, ate - de, 26, 1).translate(0, -(de + ate) / 2, 0), m); br.add(o); }; tubo(0.031, 0.036, 0.0, 0.1, luva); tubo(0.039, 0.039, 0.078, 0.098, pele); tubo(0.042, 0.062, 0.09, 0.56, manga); por(new T.TorusGeometry(0.042, 0.006, 10, 26), manga, 0, -0.092, 0, Math.PI / 2, 0, 0, br);
    return { g, br, q, cotovelo: V(q * 0.36, -0.8, 0.02) };
  });

  /* Colunas, teto, porta e quebra-sol */
  const coluna = (p: T.Vector3[], r: number) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(p), 30, r, 14); const o = por(g, forro); return o; };
  coluna([V(-0.74, -0.34, -1.16), V(-0.68, 0.02, -0.86), V(-0.6, 0.4, -0.46)], 0.05); coluna([V(1.5, -0.34, -1.16), V(1.44, 0.02, -0.86), V(1.36, 0.4, -0.46)], 0.05);
  por(new T.BoxGeometry(2.2, 0.09, 0.4), forro, 0.38, 0.475, -0.4, 0.12); por(bloco(0.42, 0.13, 0.018, 0.02), forro, -0.05, 0.42, -0.4, 1.15); por(new T.BoxGeometry(0.06, 0.5, 1.4), cinza, -0.76, -0.56, -0.3);
  const faixa = por(new T.PlaneGeometry(1.95, 0.12), new T.MeshBasicMaterial({ color: 0x0a1622, transparent: true, opacity: 0.55, depthWrite: false }), 0.38, 0.36, -0.55, 0.75);

  /* Capô: chapa curva com vinco, na cor da viatura */
  { const g = new T.PlaneGeometry(1.66, 1.35, 40, 24).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.83, w = (0.675 - p.getZ(i)) / 1.35; p.setY(i, -0.085 * u ** 4 - 0.13 * w ** 3 + 0.016 * T.MathUtils.smoothstep(0.075 - Math.abs(Math.abs(u) - 0.52), 0, 0.06)); } g.computeVertexNormals(); const van = modelo === 'van'; por(g, new T.MeshPhysicalMaterial({ color: CAPO[modelo], roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, side: T.DoubleSide }), 0.38, van ? -0.5 : -0.292, -1.92); }

  /* Retrovisor com a imagem de verdade de quem vem atrás */
  const alvo = new T.WebGLRenderTarget(384, 112, { samples: 0 }), atras = new T.PerspectiveCamera(24, 384 / 112, 0.3, 95), retro = new T.Group(); corpo.add(retro);
  por(bloco(0.262, 0.084, 0.03, 0.03), liso, 0, 0, -0.018, 0, 0, 0, retro); { const g = new T.PlaneGeometry(0.244, 0.067), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); por(g, new T.MeshBasicMaterial({ map: alvo.texture, color: 0xe4ecf2 }), 0, 0, 0.0005, 0, 0, 0, retro); } por(new T.CylinderGeometry(0.009, 0.012, 0.13, 12), liso, 0, 0.1, -0.03, 0.2, 0, 0, retro);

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
  const cg = document.createElement('canvas'); cg.width = 768; cg.height = 354; const xg = cg.getContext('2d')!, tg = new T.CanvasTexture(cg), gotas = Array.from({ length: chuva ? 170 : 0 }, () => ({ x: Math.random() * 768, y: Math.random() * 354, r: 1.5 + Math.random() * 3.6, vida: Math.random() }));
  if (chuva) por(new T.PlaneGeometry(1.95, 0.9), new T.MeshBasicMaterial({ map: tg, transparent: true, depthWrite: false, opacity: 0.8 }), 0, 0.45, 0.002, 0, 0, 0, vidro).renderOrder = 2;
  const palhetas = [-0.62, 0.12].map((x) => { const g = new T.Group(); g.position.set(x, 0.005, 0.016); por(new T.BoxGeometry(0.008, 0.36, 0.008), liso, 0, 0.18, 0, 0, 0, 0, g); por(new T.BoxGeometry(0.009, 0.52, 0.006), liso, 0.004, 0.36, -0.006, 0, 0, 0, g); vidro.add(g); return g; });
  // Clarão do giroflex no vidro
  const clarao = por(new T.PlaneGeometry(2.1, 0.95), new T.MeshBasicMaterial({ color: 0xff2b22, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }), 0, 0.47, 0.006, 0, 0, 0, vidro).material as T.MeshBasicMaterial;

  let giro = 0, giroMaos = 0, pinta = 0, limpa = 0, vezEspelho = 0, bal = 0; const mundoMao = V(0, 0, 0), dir = V(0, 0, 0), baixo = V(0, -1, 0);
  return {
    cena, camera,
    mover(p: Painel, dt: number, t: number) {
      const retrato = p.aspecto < 1; camera.aspect = p.aspecto; camera.fov = p.fov; camera.updateProjectionMatrix(); camera.rotation.x = -0.105; retro.scale.setScalar(retrato ? 0.8 : 1); retro.position.set(retrato ? 0.085 : 0.31, retrato ? 0.17 : 0.15, -0.56); retro.rotation.set(0.12, retrato ? -0.16 : -0.42, 0);
      // O corpo do motorista sente a curva, a freada e o buraco; a cabine se mexe em volta dele.
      bal += ((p.freia ? 0.012 : p.turbo ? -0.012 : 0) - bal) * Math.min(1, dt * 6); const viva = Math.min(1, p.vel / 30), tr = p.tremor * 0.02; corpo.position.set(p.rolagem * 0.007 + (Math.random() - 0.5) * tr, p.salto * -0.0012 + Math.sin(t / 47) * 0.0009 * viva + (Math.random() - 0.5) * tr, bal); corpo.rotation.set(0, -p.vx * 0.0035, p.rolagem * 0.006);
      giro += (-(p.volta * 0.5 + p.vx * 0.035) - giro) * Math.min(1, dt * 8); giroMaos += (giro * 0.7 - giroMaos) * Math.min(1, dt * 12); volante.rotation.z = giro + Math.sin(t / 60) * 0.004 * viva; bracos.rotation.z = giroMaos; corpo.updateMatrixWorld(true);
      for (const m of maos) { m.g.getWorldPosition(mundoMao); corpo.worldToLocal(mundoMao); mundoMao.x += m.q * 0.012; mundoMao.y -= 0.004; mundoMao.z += 0.036; dir.copy(m.cotovelo).sub(mundoMao).normalize(); m.br.position.copy(mundoMao); m.br.quaternion.setFromUnitVectors(baixo, dir); }
      const v = p.sirene && p.bate % 2 === 1, a = p.sirene && p.bate % 2 === 0, forca = escuro ? 5 : 2.2; luzes[0].intensity = v ? forca : 0; luzes[1].intensity = a ? forca * 1.4 : 0; clarao.color.set(v ? 0xff2b22 : 0x2a6bff); clarao.opacity = p.sirene ? (escuro ? 0.035 : 0.016) : 0;
      trincas.forEach((m, i) => { m.opacity += ((p.vida < [72, 46, 22][i] ? 0.85 : 0) - m.opacity) * Math.min(1, dt * 18); });
      // Limpador e gotas
      limpa = chuva ? (limpa + dt * 0.95) % 1 : 0; const ida = chuva ? Math.sin(limpa * Math.PI) ** 1.4 : 0; palhetas.forEach((g) => { g.rotation.z = 1.5 - ida * 1.62; });
      pinta += dt; if (pinta < 0.05) return; const passo = pinta; pinta = 0;
      if (chuva) {
        for (let i = 0; i < 3; i++) { const g = gotas[Math.floor(Math.random() * gotas.length)]; if (g.vida <= 0) Object.assign(g, { x: Math.random() * 768, y: Math.random() * 354, r: 1.5 + Math.random() * 3.6, vida: 1 }); }
        const ang = 1.5 - ida * 1.62; for (const g of gotas) { if (g.vida <= 0) { if (Math.random() < passo * 1.4) Object.assign(g, { x: Math.random() * 768, y: Math.random() * 354, vida: 1 }); continue; } g.y -= passo * p.vel * 0.7 * (g.r / 4); if (g.y < 0) g.vida = 0; const gx = (g.x / 768 - 0.5) * 1.95, gy = (1 - g.y / 354) * 0.9; for (const q of palhetas) { const dx = gx - q.position.x, d = Math.hypot(dx, gy); if (d < 0.63 && Math.abs(Math.atan2(-dx, gy) - ang) < 0.2) g.vida = 0; } }
        xg.clearRect(0, 0, 768, 354); for (const g of gotas) { if (g.vida <= 0) continue; xg.fillStyle = 'rgba(12,20,32,.45)'; xg.beginPath(); xg.ellipse(g.x, g.y, g.r, g.r * 1.25, 0, 0, 7); xg.fill(); xg.fillStyle = 'rgba(214,230,250,.75)'; xg.beginPath(); xg.arc(g.x - g.r * 0.2, g.y + g.r * 0.45, g.r * 0.42, 0, 7); xg.fill(); } tg.needsUpdate = true;
      }
      const kmh = Math.round(p.vel * 3.6), marcha = p.vel < 0.5 ? 'N' : String(Math.min(6, 1 + Math.floor(kmh / 32))), giroMotor = p.vel < 0.5 ? 0.14 : 0.34 + ((kmh % 32) / 32) * 0.5 + (p.turbo ? 0.12 : 0);
      xq.fillStyle = '#070a0e'; xq.fillRect(0, 0, 768, 264); mostrador(142, giroMotor, giroMotor > 0.86 ? '#ff5b45' : '#6fb7ff', 16, marcha, 'marcha'); mostrador(626, kmh / 220, '#f2b632', 22, String(kmh), 'km/h');
      xq.textAlign = 'center'; xq.fillStyle = p.alvo.d < 15 ? '#ff5b45' : '#fff'; xq.font = '800 50px Archivo, Arial, sans-serif'; xq.fillText(`${Math.max(0, Math.round(p.alvo.d))} m`, 384, 62); xq.fillStyle = '#9fabb7'; xq.font = '600 22px Archivo, Arial, sans-serif'; xq.fillText('até o alvo', 384, 98); barra(154, p.nitro, p.turbo ? '#c9e5ff' : '#4ea8ff', 'Turbo'); barra(208, p.vida / 100, p.vida < 35 ? '#ff5b45' : '#35d07f', 'Viatura'); tq.needsUpdate = true;
      // Radar: a viatura embaixo, a pista subindo
      const X = (x: number) => 200 + (x / FAIXA) * 44, Y = (z: number) => 232 - Math.min(190, z) * 1.05; xt.fillStyle = '#0a1119'; xt.fillRect(0, 0, 400, 272); xt.fillStyle = '#17212c'; xt.fillRect(X(-FAIXA * 1.5), 0, FAIXA * 3 * (44 / FAIXA), 272); xt.strokeStyle = '#5c6b7a'; xt.lineWidth = 2; xt.setLineDash([12, 12]); xt.lineDashOffset = -((t / 1000) * p.vel * 2) % 24; for (const x of [-0.5, 0.5]) { xt.beginPath(); xt.moveTo(X(x * FAIXA), 0); xt.lineTo(X(x * FAIXA), 272); xt.stroke(); } xt.setLineDash([]); xt.strokeStyle = '#e8edf2'; for (const x of [-1.5, 1.5]) { xt.beginPath(); xt.moveTo(X(x * FAIXA), 0); xt.lineTo(X(x * FAIXA), 272); xt.stroke(); }
      for (const o of p.obras) { xt.fillStyle = '#ff8a2b'; xt.fillRect(X(o.x) - 16, Y(o.z) - 6, 32, 12); } for (const o of p.carros) { if (o.z < -30) continue; xt.fillStyle = o.batido ? '#6b7682' : '#c5d0da'; xt.beginPath(); xt.roundRect(X(o.x) - 9, Y(o.z) - 14, 18, 28, 5); xt.fill(); }
      const pulsa = 0.5 + 0.5 * Math.sin(t / 140); xt.fillStyle = `rgba(255,75,60,${0.18 + pulsa * 0.25})`; xt.beginPath(); xt.arc(X(p.alvo.x), Y(p.alvo.d), 24 + pulsa * 7, 0, 7); xt.fill(); xt.fillStyle = '#ff4b3c'; xt.beginPath(); xt.roundRect(X(p.alvo.x) - 10, Y(p.alvo.d) - 15, 20, 30, 5); xt.fill();
      xt.fillStyle = '#4ea8ff'; xt.beginPath(); xt.moveTo(X(p.x), 212); xt.lineTo(X(p.x) + 14, 250); xt.lineTo(X(p.x), 241); xt.lineTo(X(p.x) - 14, 250); xt.fill(); xt.textAlign = 'left'; xt.textBaseline = 'top'; xt.fillStyle = '#fff'; xt.font = '700 21px Archivo, Arial, sans-serif'; xt.fillText('ALVO', 14, 14); xt.font = '800 30px Archivo, Arial, sans-serif'; xt.fillText(`${Math.max(0, Math.round(p.alvo.d))} m`, 14, 38); xt.textAlign = 'right'; xt.fillStyle = p.sirene ? '#ff6a58' : '#8a97a4'; xt.font = '700 19px Archivo, Arial, sans-serif'; xt.fillText(p.sirene ? 'SIRENE' : 'SILÊNCIO', 388, 14); xt.fillStyle = '#9fabb7'; xt.font = '600 17px Archivo, Arial, sans-serif'; xt.fillText(unidade.replace('CS ', ''), 388, 246, 110); tt.needsUpdate = true;
    },
    /** Imagem do retrovisor, um quadro a cada três para não pesar. */
    espelho(r: T.WebGLRenderer, pista: T.Scene, mundo: Mundo, x: number) {
      vezEspelho = (vezEspelho + 1) % 3; if (vezEspelho !== 1) return; atras.position.set(x + 0.1, 1.55, 1.6); atras.lookAt(x + 0.1, 1.25, 30); mundo.olharAtras(true); const sombra = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(alvo); r.clear(); r.render(pista, atras); r.setRenderTarget(null); r.shadowMap.autoUpdate = sombra; mundo.olharAtras(false);
    },
    fechar() { alvo.dispose(); faixa.geometry.dispose(); cena.environment = null; cena.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const k of ([] as T.Material[]).concat(m.material ?? [])) { (k as T.MeshStandardMaterial).map?.dispose(); k.dispose(); } }); grao.dispose(); },
  };
}
/** Sorteio repetível, para o risco escuro e o claro da trinca caírem no mesmo lugar. */
const rndFixo = (a: number, b: number, c: number) => { const v = Math.sin(a * 12.9 + b * 78.2 + c * 37.7) * 43758.5; return v - Math.floor(v); };
