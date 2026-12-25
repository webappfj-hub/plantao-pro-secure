// Arte do jogo: materiais de desenho animado, os dois personagens, a vassoura e os três cenários.
import * as T from './three.module.min.js';
export { T };
export const LX = 10, LZ = 6.5; // metade do tamanho do mapa

const degraus = new T.DataTexture(new Uint8Array([110, 165, 215, 255]), 4, 1, T.RedFormat); degraus.needsUpdate = true;
export const cor = (c, o = {}) => new T.MeshToonMaterial({ color: c, gradientMap: degraus, ...o });
export const tela = (w, h, f, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
const traco = new T.MeshBasicMaterial({ color: 0x1a1426, side: T.BackSide });
traco.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.016;'); };
/** Malha com sombra e, se pedido, o contorno preto de desenho. */
export function malha(g, m, pai, x = 0, y = 0, z = 0, linha = false) {
  const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o);
  if (linha) o.add(new T.Mesh(g, traco)); return o;
}
/** Caixa de cantos arredondados, com a base em y = 0. */
export function caixa(w, h, d, r = 0.06) {
  const s = new T.Shape(), a = w / 2 - r, b = d / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const e = Math.min(r * 0.7, h / 3); return new T.ExtrudeGeometry(s, { depth: h - e * 2, bevelEnabled: true, bevelSize: e * 0.6, bevelThickness: e, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, e).rotateX(-Math.PI / 2);
}

/* ---------- Personagens ---------- */
const membro = (r1, r2, c) => { const p = []; for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push(new T.Vector2(Math.cos(a) * r2 + 1e-4, -c - Math.sin(a) * r2)); } p.reverse(); for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push(new T.Vector2(Math.cos(a) * r1 + 1e-4, Math.sin(a) * r1)); } return new T.LatheGeometry(p, 14); };
const giro = (pts, n = 28) => pts[0][1] > pts[pts.length - 1][1] ? giro([...pts].reverse(), n) : new T.LatheGeometry(new T.SplineCurve(pts.map(([x, y]) => new T.Vector2(x, y))).getPoints(24), n);
export function personagem(quem) {
  const S = quem === 0, no = new T.Group(), corpo = new T.Group(); no.add(corpo);
  const pele = cor(S ? 0xdca37c : 0xa9714a), cabelo = cor(S ? 0x2a1f22 : 0x231b1d), preto = cor(0x292a33), azul = cor(0x2450b8), branco = new T.MeshBasicMaterial({ color: 0xffffff }), olho = new T.MeshBasicMaterial({ color: 0x23161a }), boca = new T.MeshBasicMaterial({ color: 0x8c2f3b }), unha = cor(S ? 0xf0c3a6 : 0xd09a78);
  const quadril = new T.Group(); quadril.position.y = 0.685; corpo.add(quadril); const tronco = new T.Group(); quadril.add(tronco); let saia = null;
  if (S) { // Vestido preto de poá, franzido na cintura e com babado
    const poa = tela(256, 128, (c) => { c.fillStyle = '#292a33'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#585a6c'; for (let y = 0; y < 5; y++) for (let x = 0; x < 12; x++) { c.beginPath(); c.arc(x * 21.3 + (y % 2) * 10.6 + 5, y * 25.6 + 12, 2.6, 0, 7); c.fill(); } }), mv = cor(0xffffff, { map: poa, side: T.DoubleSide });
    malha(giro([[0.142, 0], [0.138, 0.07], [0.16, 0.2], [0.17, 0.32], [0.13, 0.41], [0.06, 0.44]]), mv, tronco, 0, 0.02, 0, true);
    malha(new T.TorusGeometry(0.14, 0.017, 8, 28).rotateX(Math.PI / 2), cor(0x1d1e26), tronco, 0, 0.05, 0); malha(new T.TorusGeometry(0.143, 0.015, 8, 28).rotateX(Math.PI / 2), cor(0x1d1e26), tronco, 0, 0.02, 0); malha(new T.TorusGeometry(0.138, 0.017, 8, 28).rotateX(Math.PI / 2), cor(0x1d1e26), tronco, 0, 0.08, 0);
    malha(new T.SphereGeometry(0.135, 20, 14).scale(1, 0.75, 0.95), preto, quadril, 0, -0.01, 0);
    saia = new T.Group(); saia.position.y = 0.02; tronco.add(saia); const g = giro([[0.14, 0], [0.185, -0.1], [0.215, -0.25], [0.225, -0.33], [0.232, -0.345], [0.268, -0.43]], 48), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = -p.getY(i) / 0.43, a = Math.atan2(p.getZ(i), p.getX(i)), w = 1 + Math.sin(a * 13) * 0.06 * k * k; p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } g.computeVertexNormals(); malha(g, mv, saia, 0, 0, 0, true);
  } else { // Camiseta preta e bermuda azul
    malha(giro([[0.001, -0.075], [0.205, -0.07], [0.212, 0.05], [0.222, 0.22], [0.205, 0.35], [0.1, 0.425], [0.08, 0.43]]), preto, tronco, 0, 0.02, 0, true).scale.z = 0.88;
    malha(new T.TorusGeometry(0.088, 0.016, 8, 24).rotateX(Math.PI / 2), cor(0x1d1e26), tronco, 0, 0.445, 0); malha(giro([[0.001, 0.05], [0.185, 0.05], [0.205, -0.03], [0.195, -0.1], [0.001, -0.12]]), azul, quadril, 0, 0, 0, true).scale.z = 0.9;
  }
  malha(new T.CylinderGeometry(S ? 0.047 : 0.062, S ? 0.056 : 0.074, 0.16, 14), pele, tronco, 0, 0.485, 0);
  // Pernas
  const pernas = [-1, 1].map((q) => {
    const c = new T.Group(); c.position.set(q * (S ? 0.07 : 0.098), -0.04, 0); quadril.add(c); malha(membro(S ? 0.06 : 0.074, S ? 0.047 : 0.058, 0.29), pele, c, 0, 0, 0, true); if (S) malha(membro(0.066, 0.056, 0.13), preto, c, 0, 0, 0); else malha(giro([[0.1, 0.03], [0.11, -0.08], [0.122, -0.255], [0.113, -0.26]], 20), azul, c, 0, 0, 0, true).material.side = T.DoubleSide;
    const j = new T.Group(); j.position.y = -0.3; c.add(j); malha(membro(S ? 0.047 : 0.058, S ? 0.034 : 0.042, 0.26), pele, j, 0, 0, 0, true); const pe = new T.Group(); pe.position.y = -0.31; j.add(pe); malha(new T.SphereGeometry(0.056, 16, 12).scale(0.9, 0.62, 1.75), pele, pe, 0, 0, 0.045, true); for (let d = 0; d < 5; d++) { const x = q * (-0.034 + d * 0.0175); malha(new T.SphereGeometry(d ? 0.0125 : 0.018, 8, 8).scale(1, 0.8, 1.3), pele, pe, x, -0.016, 0.136 - d * d * 0.0028); malha(new T.SphereGeometry(d ? 0.006 : 0.009, 6, 6), unha, pe, x, -0.008, 0.146 - d * d * 0.0028); }
    return { c, j, pe };
  });
  // Braços
  const bracos = [-1, 1].map((q) => {
    const o = new T.Group(); o.position.set(q * (S ? 0.165 : 0.222), 0.365, 0); tronco.add(o); malha(membro(S ? 0.044 : 0.055, S ? 0.036 : 0.045, 0.2), pele, o, 0, 0, 0, true);
    if (S) malha(giro([[0.001, 0.066], [0.066, 0.036], [0.086, -0.05], [0.094, -0.1]], 20), cor(0x292a33, { side: T.DoubleSide }), o, 0, 0, 0, true);
    else { malha(giro([[0.001, 0.078], [0.074, 0.044], [0.084, -0.08], [0.087, -0.13]], 20), cor(0x292a33, { side: T.DoubleSide }), o, 0, 0, 0, true); [0xffc933, 0xffffff, 0x9aa0ad].forEach((k, i) => malha(new T.CylinderGeometry(0.091, 0.091, 0.018, 20, 1, true), cor(k, { side: T.DoubleSide }), o, 0, -0.112 - i * 0.018, 0)); }
    const e = new T.Group(); e.position.y = -0.21; o.add(e); malha(membro(S ? 0.036 : 0.045, S ? 0.027 : 0.034, 0.18), pele, e, 0, 0, 0, true); const mao = new T.Group(); mao.position.y = -0.22; e.add(mao); malha(new T.SphereGeometry(S ? 0.042 : 0.049, 14, 12).scale(0.8, 1.15, 0.95), pele, mao, 0, 0, 0, true); malha(new T.SphereGeometry(0.02, 8, 8).scale(1, 1.4, 1), pele, mao, -q * 0.036, 0.012, 0.025);
    return { o, e, mao };
  });
  // Cabeça grande, de desenho
  const cab = new T.Group(); cab.position.y = 0.53; tronco.add(cab); const cr = new T.Group(); cr.position.y = S ? 0.186 : 0.178; cr.scale.set(S ? 0.71 : 0.76, 0.86, 0.79); cab.add(cr);
  const gc = new T.SphereGeometry(0.265, 32, 24), pc = gc.attributes.position; for (let i = 0; i < pc.count; i++) { const y = pc.getY(i) / 0.265, k = y < 0 ? 1 - y * y * (S ? 0.3 : 0.2) : 1; pc.setXYZ(i, pc.getX(i) * k * (y < 0 ? 1 - y * y * 0.06 : 1), pc.getY(i) * 0.98, pc.getZ(i) * k * 0.95); } gc.computeVertexNormals(); malha(gc, pele, cr, 0, 0, 0, true);
  for (const q of [-1, 1]) { malha(new T.SphereGeometry(0.064, 14, 12).scale(0.55, 1.05, 0.85), pele, cr, q * 0.268, -0.01, 0.01, true); }
  // Nariz: fino nela, mais largo nele
  malha(new T.SphereGeometry(0.03, 14, 12).scale(S ? 0.95 : 1.15, 0.85, 1), pele, cr, 0, -0.045, 0.258); malha(new T.CapsuleGeometry(S ? 0.014 : 0.018, 0.07, 4, 8), pele, cr, 0, 0.0, 0.246).rotation.x = -0.12; for (const q of [-1, 1]) malha(new T.SphereGeometry(0.019, 10, 8), pele, cr, q * (S ? 0.024 : 0.034), -0.05, 0.246);
  // Olhos castanhos com íris que se mexe, pálpebra e, na Sophia, cílios
  const iris = new T.MeshBasicMaterial({ color: S ? 0x6b3f26 : 0x4a2c1c }), palp = cor(S ? 0xc98f69 : 0x95613e);
  const olhos = [-1, 1].map((q) => {
    const g = new T.Group(); g.position.set(q * 0.105, 0.02, 0.214); g.rotation.set(-0.02, q * 0.38, q * (S ? 0.1 : 0.04)); cr.add(g); const w = S ? 1.08 : 1.0, h = S ? 0.8 : 0.66;
    const b = new T.Mesh(new T.SphereGeometry(0.06, 22, 16).scale(w, h, 0.34), branco), c = new T.Mesh(new T.SphereGeometry(0.0625, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.32).scale(w, h, 0.42), olho), m = new T.Group(); m.position.z = 0.0222;
    const disco = (r, k, x, y, z) => { const d = new T.Mesh(new T.CircleGeometry(r, 24), k); d.position.set(x, y, z); m.add(d); }; disco(0.037, olho, 0, 0, 0); disco(0.033, iris, 0, 0, 0.001); disco(0.019, olho, 0, 0, 0.002); disco(0.0105, branco, -0.012, 0.014, 0.003); disco(0.005, branco, 0.011, -0.012, 0.003);
    const p = new T.Mesh(new T.SphereGeometry(0.065, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(w, h, 0.5), palp); p.rotation.x = -1.5; g.add(b, c, m, p);
    if (S) for (const k of [0, 1]) { const y = new T.Mesh(new T.CapsuleGeometry(0.0055, 0.024, 3, 6), olho); y.position.set(q * (0.055 + k * 0.007), 0.03 - k * 0.015, 0.008); y.rotation.z = -q * (0.85 + k * 0.35); g.add(y); } m.scale.setScalar(S ? 1.12 : 1.02); return { g, m, p };
  });
  const sobr = [-1, 1].map((q) => { const b = new T.Mesh(new T.CapsuleGeometry(S ? 0.0105 : 0.0155, 0.098, 4, 8).rotateZ(Math.PI / 2), cabelo); b.position.set(q * 0.1, 0.108, 0.234); b.rotation.y = q * 0.38; cr.add(b); return b; });
  // Boca: sorriso de traço e boca aberta com dentes e língua, coladas na curva do rosto
  const labio = new T.MeshBasicMaterial({ color: S ? 0xb9606a : 0x9a5650 }), dentro = new T.MeshBasicMaterial({ color: 0x6b1f2b }), lingua = new T.MeshBasicMaterial({ color: 0xe8737c });
  const sorriso = new T.Mesh(new T.TorusGeometry(0.055, S ? 0.0105 : 0.0135, 8, 20, Math.PI * 0.8).rotateZ(Math.PI * 1.1), labio); sorriso.position.set(0, -0.09, 0.232); sorriso.rotation.x = 0.28; cr.add(sorriso);
  const aberta = new T.Group(); aberta.position.set(0, -0.092, 0.2445); aberta.rotation.x = 0.34; cr.add(aberta);
  { const f = (w, h, z, m) => { const q = new T.Shape(); q.moveTo(-w, 0); q.quadraticCurveTo(0, -0.012, w, 0); q.bezierCurveTo(w * 0.92, -h * 1.25, -w * 0.92, -h * 1.25, -w, 0); const o = new T.Mesh(new T.ShapeGeometry(q, 14), m); o.position.z = z; aberta.add(o); return o; }; f(0.071, 0.083, -0.001, labio).position.y = 0.006; f(0.062, 0.07, 0.001, dentro); const d = new T.Mesh(new T.PlaneGeometry(0.094, 0.014), branco); d.position.set(0, -0.0125, 0.002); aberta.add(d); const l = new T.Mesh(new T.CircleGeometry(0.026, 18).scale(1.2, 0.55, 1), lingua); l.position.set(0, -0.052, 0.002); aberta.add(l); }
  if (!S) { const pinta = new T.Mesh(new T.CircleGeometry(0.006, 10), olho); pinta.position.set(0.118, -0.1, 0.2); pinta.rotation.set(0.35, 0.6, 0); cr.add(pinta); }
  for (const q of [-1, 1]) { const b = new T.Mesh(new T.CircleGeometry(0.036, 16), new T.MeshBasicMaterial({ color: 0xf0707a, transparent: true, opacity: S ? 0.24 : 0.14, depthWrite: false })); b.position.set(q * 0.165, -0.062, 0.208); b.rotation.y = q * 0.66; cr.add(b); }
  const mechas = [];
  if (S) { // Cabelo liso, repartido, abaixo do ombro
    malha(new T.SphereGeometry(0.288, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.44).scale(1, 1, 0.98).rotateX(-0.6), cabelo, cr, 0, 0.012, -0.006, true); malha(new T.SphereGeometry(0.284, 28, 20, Math.PI, Math.PI, 0.2, Math.PI * 0.62), cabelo, cr, 0, 0.008, -0.012, true).material = cor(0x2a1f22, { side: T.DoubleSide });
    for (const q of [-1, 1]) { const f = new T.Mesh(new T.SphereGeometry(0.15, 18, 14).scale(0.86, 0.34, 0.4), cabelo); f.position.set(q * 0.196, 0.1, 0.132); f.rotation.set(-0.12, q * 0.9, -q * 1.12); cr.add(f); f.add(new T.Mesh(f.geometry, traco)); }
    for (const [x, z, c, r] of [[-0.25, 0.075, 0.6, 0.066], [0.25, 0.075, 0.6, 0.066], [-0.215, -0.09, 0.64, 0.09], [0.215, -0.09, 0.64, 0.09], [-0.08, -0.19, 0.66, 0.105], [0.08, -0.19, 0.66, 0.105]]) { const g = new T.Group(); g.position.set(x, 0.1, z); cr.add(g); malha(giro([[0.001, 0.05], [r * 0.9, 0], [r * 1.02, -c * 0.45], [r * 0.8, -c * 0.85], [0.001, -c]], 14).scale(1, 1, 0.72), cabelo, g, 0, 0, 0, true); g.rotation.z = x * 0.16; mechas.push(g); }
  } else { // Cachos
    malha(new T.SphereGeometry(0.276, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.97, 1, 0.98).rotateX(-0.78), cabelo, cr, 0, 0.012, -0.01, true); let s = 11; const a = () => ((s = (s * 16807) % 2147483647) / 2147483647), gb = new T.IcosahedronGeometry(0.052, 2);
    for (let i = 0; i < 96; i++) { const f = i * 2.39996, y = 1 - (i / 96) * 0.78, r = Math.sqrt(Math.max(0, 1 - y * y)), v = new T.Vector3(Math.cos(f) * r, y, Math.sin(f) * r); if (v.z > 0.2 && v.y < 0.6 + Math.sin(v.x * 17) * 0.07) continue; if (Math.abs(v.x) > 0.6 && v.y < 0.42) continue; v.multiplyScalar(0.285 + v.y * 0.035 + a() * 0.035); const b = malha(gb, cabelo, cr, v.x, v.y + 0.014, v.z - 0.012, true); b.scale.setScalar(0.85 + a() * 0.5); }
  }
  // Tapete de almofada (escudo) e estrelinhas de tontura
  const almofada = malha(caixa(0.34, 0.09, 0.34, 0.1), cor(0x7a48e0), tronco, 0, 0.18, 0.25, true); almofada.rotation.x = Math.PI / 2; almofada.visible = false;
  const estrelas = new T.Group(); estrelas.position.y = 0.62; cab.add(estrelas); estrelas.scale.setScalar(0.85); const ge = estrela(0.055); for (let i = 0; i < 4; i++) { const e = new T.Mesh(ge, new T.MeshBasicMaterial({ color: 0xffd84a })); e.position.set(Math.cos(i * 1.57) * 0.3, 0, Math.sin(i * 1.57) * 0.3); estrelas.add(e); } estrelas.visible = false;
  let fase = 0, pisca = 2, tomb = 0, mira = 0, fala = 0;
  return { no, mao: bracos[1].mao, cabeca: cab, almofada, estrelas,
    /** e: {v, vassoura, golpe 0..1, tonto, escorrega, corre, festa, triste} */
    pose(dt, t, e) {
      const v = Math.min(1.25, e.v / 4.4), k = Math.min(1, v * 1.6); fase += dt * (4 + e.v * 2.5) * (v > 0.05 ? 1 : 0); const s = Math.sin(fase), c = Math.cos(fase);
      tomb += ((e.escorrega ? 1 : 0) - tomb) * Math.min(1, dt * 12); corpo.rotation.x = -1.25 * tomb; corpo.position.y = tomb * 0.12 + (e.festa ? Math.abs(Math.sin(t * 6)) * 0.22 : 0);
      quadril.position.y = 0.685 + Math.abs(c) * 0.05 * k + (k < 0.1 ? Math.sin(t * 2.4) * 0.006 : 0); quadril.rotation.y = s * 0.14 * k; tronco.rotation.set(0.2 * k + (e.tonto ? 0.12 : 0) + (e.triste ? 0.2 : 0), -s * 0.24 * k, e.tonto ? Math.sin(t * 9) * 0.16 : 0);
      pernas.forEach((p, i) => { const q = i ? -1 : 1, w = s * q; p.c.rotation.x = -w * (S ? 0.62 : 0.95) * k - tomb * 0.5; p.j.rotation.x = Math.max(0, (i ? c : -c)) * 1.35 * k + 0.05; p.pe.rotation.x = Math.max(0, w) * -0.25 * k; });
      bracos.forEach((b, i) => { const q = i ? 1 : -1, w = i ? s : -s; let rx = -w * 0.95 * k, rz = q * (0.16 + 0.1 * k), ex = -0.35 - 0.85 * k; if (e.escorrega || e.festa) { rx = -2.7 + Math.sin(t * 14 + i * 2) * 0.35; rz = q * 0.5; ex = -0.2; } else if (e.fuga) { rx = -2.45 + Math.sin(t * 17 + i * 3) * 0.3; rz = q * 0.42; ex = -0.25; }
        if (e.vassoura && i) { const g = e.golpe; if (g > 0) { const u = g < 0.3 ? g / 0.3 : 1, f = g < 0.3 ? 0 : Math.min(1, (g - 0.3) / 0.28); rx = -2.35 - u * 0.75 + f * 2.35; ex = -0.5 + f * 0.4; tronco.rotation.x += f * 0.35 - u * 0.12; } else { rx = -2.25 + s * 0.12 * k; ex = -0.45; } rz = 0.12; }
        if (e.tonto) { rx = -0.2; ex = -0.2; } b.o.rotation.set(rx, 0, rz); b.e.rotation.x = ex; });
      cab.rotation.set(-0.16 * k + (e.triste ? 0.12 : 0), s * 0.08 * k + (e.olha || 0), e.tonto ? Math.sin(t * 7) * 0.22 : 0);
      mechas.forEach((g, i) => { g.rotation.x = 0.1 + 0.5 * k + Math.sin(fase * 2 + i) * 0.1 * k + Math.sin(t * 2 + i) * 0.015; }); if (saia) saia.scale.set(1 + 0.08 * k, 1 - 0.05 * k, 1 + (0.2 + Math.abs(s) * 0.3) * k);
      // Rosto: olha para o outro, pisca, franze, sorri, se assusta e mexe a boca quando fala
      pisca -= dt; if (pisca < -0.13) pisca = 1.4 + Math.random() * 2.8; mira += (Math.max(-1, Math.min(1, e.mira || 0)) - mira) * Math.min(1, dt * 9); fala += ((e.fala ? 1 : 0) - fala) * Math.min(1, dt * 14);
      const bravo = e.vassoura && !e.festa, ri = e.v > 0.4 || e.festa || e.escorrega || fala > 0.3, fecha = e.tonto ? 0.45 : pisca < 0 ? 1 : e.triste ? 0.4 : bravo ? 0.2 : e.fuga ? 0 : 0.1;
      olhos.forEach((o) => { o.p.rotation.x = -1.5 + fecha * 2.25; o.m.position.x = mira * 0.02 + (e.tonto ? Math.cos(t * 11) * 0.014 : 0); o.m.position.y = e.tonto ? Math.sin(t * 11) * 0.012 : e.triste ? -0.012 : 0; o.m.scale.setScalar(e.fuga ? 0.9 : S ? 1.08 : 1); o.g.scale.setScalar(e.fuga ? 1.13 : 1); });
      sobr.forEach((b, i) => { const q = i ? 1 : -1; b.rotation.z = q * (bravo ? 0.24 : e.fuga || e.triste ? -0.34 : -0.06) + (bravo && !i ? 0.12 : 0); b.position.y = 0.106 + (e.fuga ? 0.024 : bravo ? (i ? 0.014 : -0.006) : 0) + fala * Math.sin(t * 8) * 0.008; });
      aberta.visible = ri && !e.triste && !e.tonto; sorriso.visible = !aberta.visible; const abre = fala > 0.3 ? 0.55 + Math.abs(Math.sin(t * 13)) * 0.6 : e.fuga ? 1.12 : 0.82 + Math.sin(fase) * 0.08; aberta.scale.set(e.fuga && fala < 0.3 ? 0.78 : 1, abre, 1);
      const virado = e.triste || e.tonto; sorriso.rotation.z = virado ? Math.PI : 0; sorriso.position.y = virado ? -0.135 : -0.075;
      estrelas.visible = !!e.tonto; estrelas.rotation.y = t * 5;
    } };
}
export function estrela(r) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r : r * 0.45; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } return new T.ExtrudeGeometry(s, { depth: r * 0.4, bevelEnabled: false }); }
/** Vassoura com o cabo na origem, crescendo para baixo (-y). */
export function vassoura() {
  const g = new T.Group(); malha(new T.CylinderGeometry(0.019, 0.019, 0.92, 10), cor(0xd98a3d), g, 0, -0.32, 0, true); malha(new T.CylinderGeometry(0.05, 0.03, 0.09, 14), cor(0xe0344a), g, 0, -0.79, 0, true);
  const palha = tela(128, 64, (c) => { c.fillStyle = '#f2c14e'; c.fillRect(0, 0, 128, 64); for (let i = 0; i < 70; i++) { c.fillStyle = i % 2 ? '#d79a2b' : '#ffdc7d'; c.fillRect(i * 1.9, 0, 1, 64); } });
  malha(giro([[0.05, 0], [0.085, -0.07], [0.135, -0.2], [0.165, -0.33], [0.001, -0.33]], 20).scale(1.25, 1, 0.55), cor(0xffffff, { map: palha }), g, 0, -0.83, 0, true); malha(new T.TorusGeometry(0.088, 0.012, 6, 24).rotateX(Math.PI / 2).scale(1.25, 1, 0.58), cor(0xe0344a), g, 0, -0.905, 0); return g;
}

/* ---------- Cenários ---------- */
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const PISO = {
  azulejo: () => tela(512, 512, (c) => { const a = rnd(5); for (let i = 0; i < 4; i++) { const x = (i % 2) * 256, y = (i >> 1) * 256; c.fillStyle = ['#7f9fc6', '#88a8cd', '#8aa9cb', '#7c9cc4'][i]; c.fillRect(x, y, 256, 256); c.save(); c.beginPath(); c.rect(x, y, 256, 256); c.clip(); for (let k = 0; k < 9; k++) { c.strokeStyle = k % 3 ? 'rgba(200,218,238,.3)' : 'rgba(84,112,158,.22)'; c.lineWidth = 3 + a() * 9; c.lineCap = c.lineJoin = 'round'; c.beginPath(); let px = x + a() * 256, py = y + a() * 256; c.moveTo(px, py); for (let n = 0; n < 2; n++) { const ax = px + a() * 90, ay = py + (a() - 0.5) * 90; px = ax + a() * 80; py = ay + (a() - 0.5) * 80; c.quadraticCurveTo(ax, ay, px, py); } c.stroke(); } c.strokeStyle = 'rgba(66,94,142,.4)'; c.lineWidth = 5; c.beginPath(); c.arc(x + (i % 2 ? 0 : 256), y + (i > 1 ? 0 : 256), 78, 0, 7); c.stroke(); c.beginPath(); c.arc(x + (i % 2 ? 0 : 256), y + (i > 1 ? 0 : 256), 98, 0, 7); c.lineWidth = 2; c.stroke(); c.restore(); } c.strokeStyle = '#d9ceb4'; c.lineWidth = 7; for (const k of [0, 256, 512]) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, 512); c.moveTo(0, k); c.lineTo(512, k); c.stroke(); } }, 7, 4.6),
  grama: () => tela(512, 512, (c) => { const a = rnd(9); c.fillStyle = '#7fc04e'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? 'rgba(98,170,62,.35)' : 'rgba(160,214,100,.35)'; c.beginPath(); c.ellipse(a() * 512, a() * 512, 30 + a() * 60, 20 + a() * 40, a() * 3, 0, 7); c.fill(); } for (let i = 0; i < 900; i++) { const x = a() * 512, y = a() * 512; c.strokeStyle = i % 2 ? '#5fa23a' : '#a4d966'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (a() - 0.5) * 6, y - 6 - a() * 7); c.stroke(); } }, 4, 2.6),
  terra: () => tela(512, 512, (c) => { const a = rnd(3); c.fillStyle = '#b9744a'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 70; i++) { c.fillStyle = i % 2 ? 'rgba(150,86,52,.3)' : 'rgba(214,146,98,.3)'; c.beginPath(); c.ellipse(a() * 512, a() * 512, 20 + a() * 60, 12 + a() * 30, a() * 3, 0, 7); c.fill(); } for (let i = 0; i < 260; i++) { c.fillStyle = ['#e23d57', '#ffc933', '#2f7be8', '#3fae5a'][i % 4]; c.save(); c.translate(a() * 512, a() * 512); c.rotate(a() * 6); c.globalAlpha = 0.75; c.fillRect(0, 0, 7, 4); c.restore(); } }, 4, 2.6),
};
/** Monta o cenário. Devolve o grupo, as caixas que barram o caminho e as luzes do lugar. */
export function cenario(qual) {
  const g = new T.Group(), B = [], bate = (x, z, w, d) => B.push({ x, z, w: w / 2, d: d / 2 }), anima = [];
  const chao = new T.Mesh(new T.PlaneGeometry(LX * 2 + (qual ? 40 : 0), LZ * 2 + (qual ? 26 : 0)).rotateX(-Math.PI / 2), cor(0xffffff, { map: [PISO.azulejo, PISO.grama, PISO.terra][qual]() })); if (qual) chao.material.map.repeat.set(12, 7.8); chao.receiveShadow = true; g.add(chao);
  const madeira = cor(0xb5713a), escura = cor(0x7d4a28), creme = cor(0xf3e2bf), roxo = cor(0x7a48e0);
  const vaso = (x, z, e = 1) => { const v = new T.Group(); v.position.set(x, 0, z); v.scale.setScalar(e); g.add(v); malha(giro([[0.18, 0], [0.24, 0.2], [0.29, 0.42], [0.24, 0.44], [0.001, 0.4]], 18), cor(0xd9653b), v); for (let i = 0; i < 9; i++) { const f = malha(new T.SphereGeometry(0.2, 10, 8).scale(0.42, 1.55, 0.13).translate(0, 0.32, 0), cor(i % 2 ? 0x3f9c4a : 0x58b859), v, 0, 0.42, 0); f.rotation.set(0.35 + (i % 3) * 0.24, i * 0.7, 0, 'YXZ'); } bate(x, z, 0.55 * e, 0.55 * e); };
  const banquinho = (x, z, r = 0) => { const v = new T.Group(); v.position.set(x, 0, z); v.rotation.y = r; g.add(v); malha(caixa(0.56, 0.07, 0.46, 0.07), roxo, v, 0, 0.46, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = malha(caixa(0.075, 0.48, 0.075, 0.02), roxo, v, a * 0.21, 0, b * 0.16); p.rotation.set(-b * 0.1, 0, a * 0.1); } bate(x, z, 0.6, 0.55); };
  if (qual === 0) {
    const reboco = tela(256, 256, (c) => { const a = rnd(4); c.fillStyle = '#f1e0bd'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { c.strokeStyle = i % 2 ? 'rgba(255,248,226,.5)' : 'rgba(205,180,134,.28)'; c.lineWidth = 3; const x = a() * 256, y = a() * 256; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y + 12, x + (a() - 0.5) * 16, y + 26); c.stroke(); } }, 6, 1), mp = cor(0xffffff, { map: reboco });
    malha(new T.BoxGeometry(LX * 2 + 0.6, 2.9, 0.3), mp, g, 0, 1.45, -LZ - 0.15); for (const q of [-1, 1]) malha(new T.BoxGeometry(0.3, 2.9, LZ * 2), mp, g, q * (LX + 0.15), 1.45, 0); malha(new T.BoxGeometry(LX * 2, 0.34, 0.06), cor(0x6e90bd), g, 0, 0.17, -LZ + 0.03); for (const q of [-1, 1]) malha(new T.BoxGeometry(0.06, 0.34, LZ * 2), cor(0x6e90bd), g, q * (LX - 0.03), 0.17, 0);
    // Varanda de tábuas na frente, só de enfeite
    for (let i = 0; i < 9; i++) malha(new T.BoxGeometry(LX * 2 + 0.6, 0.06, 0.86), cor(i % 2 ? 0xb87a48 : 0xc4854f), g, 0, -0.05, LZ + 0.5 + i * 0.9).castShadow = false;
    // Janela, porta e quadros
    const ceu = tela(256, 192, (c) => { const k = c.createLinearGradient(0, 0, 0, 192); k.addColorStop(0, '#65b9f2'); k.addColorStop(1, '#d9f1ff'); c.fillStyle = k; c.fillRect(0, 0, 256, 192); c.fillStyle = '#fff'; for (const [x, y, r] of [[60, 60, 22], [84, 52, 28], [110, 62, 20], [190, 90, 18], [210, 84, 24]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = '#5daa48'; c.beginPath(); c.ellipse(70, 200, 120, 50, 0, 0, 7); c.ellipse(220, 200, 90, 40, 0, 0, 7); c.fill(); });
    for (const x of [-5.6, 1.2]) { malha(new T.BoxGeometry(2.3, 1.5, 0.1), madeira, g, x, 1.85, -LZ + 0.02); const j = new T.Mesh(new T.PlaneGeometry(2.05, 1.25), new T.MeshBasicMaterial({ map: ceu })); j.position.set(x, 1.85, -LZ + 0.08); g.add(j); malha(new T.BoxGeometry(0.07, 1.25, 0.05), madeira, g, x, 1.85, -LZ + 0.1); for (const q of [-1, 1]) malha(giro([[0.12, 0], [0.17, 0.5], [0.14, 1.1], [0.2, 1.62]], 10).scale(1, 1, 0.4), cor(0xe8467c), g, x + q * 1.22, 1.0, -LZ + 0.16); }
    malha(caixa(1.25, 2.3, 0.1, 0.04), cor(0x8c2f3b), g, 5.4, 0, -LZ + 0.04); malha(new T.SphereGeometry(0.06, 12, 10), cor(0xffc933), g, 5.85, 1.1, -LZ + 0.16);
    // Sofá, tapete, televisão
    const tap = malha(new T.CircleGeometry(1.9, 40).rotateX(-Math.PI / 2).scale(1.25, 1, 0.8), cor(0xf2b84b), g, -5.6, 0.012, -1.4); tap.castShadow = false; const tap2 = malha(new T.RingGeometry(1.35, 1.6, 40).rotateX(-Math.PI / 2).scale(1.25, 1, 0.8), cor(0xe0573d), g, -5.6, 0.018, -1.4); tap2.castShadow = false;
    const sofa = cor(0x2f9e94); malha(caixa(2.9, 0.42, 1, 0.14), sofa, g, -5.6, 0.05, -4.7); malha(caixa(2.9, 0.95, 0.32, 0.12), sofa, g, -5.6, 0.05, -5.15); for (const q of [-1, 1]) malha(caixa(0.32, 0.68, 1.05, 0.13), sofa, g, -5.6 + q * 1.42, 0.05, -4.7); for (const [x, c] of [[-6.4, 0xffc933], [-4.8, 0xe8467c]]) { const a = malha(caixa(0.5, 0.14, 0.46, 0.1), cor(c), g, x, 0.62, -4.75); a.rotation.x = 1.1; } bate(-5.6, -4.75, 3.2, 1.25);
    malha(caixa(1.1, 0.4, 0.62, 0.05), madeira, g, -5.6, 0, -1.4); malha(giro([[0.001, 0], [0.12, 0.01], [0.2, 0.1], [0.19, 0.11], [0.001, 0.04]], 18), cor(0xffffff), g, -5.6, 0.4, -1.4); for (let i = 0; i < 3; i++) malha(new T.SphereGeometry(0.075, 12, 10), cor([0xe0344a, 0xff9d2e, 0x7bc043][i]), g, -5.66 + i * 0.09, 0.52, -1.42 + (i % 2) * 0.08); bate(-5.6, -1.4, 1.15, 0.7);
    // Mesa de jantar com cadeiras
    malha(caixa(2.5, 0.09, 1.3, 0.12), madeira, g, 1.6, 0.68, 0.3); malha(caixa(2.2, 0.012, 0.5, 0.05), cor(0xffffff), g, 1.6, 0.775, 0.3); for (const a of [-1, 1]) for (const b of [-1, 1]) malha(new T.CylinderGeometry(0.055, 0.04, 0.7, 10), escura, g, 1.6 + a * 1.05, 0.35, 0.3 + b * 0.5); malha(giro([[0.1, 0], [0.13, 0.12], [0.07, 0.26], [0.09, 0.32]], 16), cor(0x2f7be8), g, 1.6, 0.78, 0.3); for (let i = 0; i < 5; i++) malha(new T.SphereGeometry(0.075, 10, 8), cor([0xe8467c, 0xffc933][i % 2]), g, 1.6 + Math.cos(i * 1.26) * 0.1, 1.2 + (i % 2) * 0.07, 0.3 + Math.sin(i * 1.26) * 0.1); bate(1.6, 0.3, 2.6, 1.4);
    for (const [x, z, r] of [[0.95, 1.42, Math.PI], [2.25, 1.42, Math.PI], [1.6, -0.86, 0]]) { const v = new T.Group(); v.position.set(x, 0, z); v.rotation.y = r; g.add(v); malha(caixa(0.46, 0.06, 0.44, 0.05), madeira, v, 0, 0.42, 0); malha(caixa(0.44, 0.5, 0.06, 0.05), madeira, v, 0, 0.46, -0.2); for (const a of [-1, 1]) for (const b of [-1, 1]) malha(new T.CylinderGeometry(0.026, 0.022, 0.42, 8), escura, v, a * 0.18, 0.21, b * 0.17); bate(x, z, 0.46, 0.44); }
    // Cozinha à direita
    const armario = cor(0xf7f1e4); malha(caixa(0.95, 0.85, 3.7, 0.05), armario, g, 9.4, 0, -2.2); malha(caixa(1.02, 0.07, 3.8, 0.04), cor(0x5d6680), g, 9.38, 0.85, -2.2); for (let i = 0; i < 4; i++) malha(caixa(0.04, 0.6, 0.78, 0.03), cor(0xffc933), g, 8.9, 0.13, -3.6 + i * 0.93); bate(9.4, -2.2, 1.05, 3.8); malha(giro([[0.18, 0], [0.22, 0.05], [0.2, 0.24], [0.001, 0.26]], 18), cor(0xe0344a), g, 9.35, 0.92, -1.2); malha(caixa(0.9, 1.75, 0.85, 0.1), cor(0xbfe3ea), g, 9.4, 0, -5.0); malha(caixa(0.03, 0.02, 0.8, 0.005), cor(0x7ba6b0), g, 8.93, 1.12, -5.0); bate(9.4, -5.0, 1.0, 0.95);
    // Estante, vassouras de canto e brinquedos
    malha(caixa(1.9, 1.5, 0.5, 0.04), madeira, g, -1.6, 0, -6.1); for (let i = 0; i < 3; i++) { malha(caixa(1.72, 0.36, 0.1, 0.02), escura, g, -1.6, 0.12 + i * 0.46, -5.87); for (let k = 0; k < 9; k++) malha(caixa(0.12, 0.24 + (k % 3) * 0.04, 0.16, 0.01), cor([0xe0344a, 0x2f7be8, 0xffc933, 0x3fae5a, 0x7a48e0][(k + i) % 5]), g, -2.3 + k * 0.17, 0.14 + i * 0.46, -5.82); } bate(-1.6, -6.1, 1.95, 0.6);
    malha(caixa(1.6, 0.42, 0.55, 0.05), escura, g, -5.6, 0, 4.4); malha(caixa(1.45, 0.86, 0.09, 0.04), cor(0x20202c), g, -5.6, 0.48, 4.45); bate(-5.6, 4.4, 1.7, 0.65); vaso(-9.3, -5.8, 1.25); vaso(9.2, 5.6, 1.2); vaso(-9.3, 5.6); banquinho(5.6, 3.6, 0.4); banquinho(-1.6, 3.4, -0.3); banquinho(5.4, -2.9, 0.9);
    malha(caixa(0.8, 0.5, 0.6, 0.06), cor(0xe0344a), g, 2.2, 0, 4.8); malha(new T.SphereGeometry(0.17, 16, 12), cor(0xffc933), g, 2.05, 0.6, 4.8); malha(caixa(0.2, 0.2, 0.2, 0.03), cor(0x2f7be8), g, 2.42, 0.5, 4.85); bate(2.2, 4.8, 0.85, 0.65);
  } else {
    const morro = (x, z, r, c, e) => { const m = new T.Mesh(new T.SphereGeometry(r, 24, 12).scale(1.6, 0.5, 0.6), new T.MeshBasicMaterial({ color: c })); m.position.set(x, -0.6 * e, z); g.add(m); };
    const arvore = (x, z, e = 1, fruta = 0xffa52e, solida = true) => { const v = new T.Group(); v.position.set(x, 0, z); v.scale.setScalar(e); g.add(v); malha(giro([[0.34, 0], [0.22, 0.3], [0.18, 1], [0.24, 1.7]], 14), escura, v); const f = [cor(0x3f9c4a), cor(0x58b859), cor(0x76cc62)]; [[0, 2.2, 0, 1.0], [0.75, 1.95, 0.2, 0.72], [-0.75, 2.0, 0.1, 0.74], [0.1, 2.0, 0.72, 0.68], [0, 2.85, 0, 0.72], [-0.2, 2.05, -0.7, 0.7]].forEach(([a, b, c, r], i) => malha(new T.IcosahedronGeometry(r, 3), f[i % 3], v, a, b, c)); for (let i = 0; i < 8; i++) malha(new T.SphereGeometry(0.1, 10, 8), cor(fruta), v, Math.cos(i * 2.1) * 1.02, 1.65 + (i % 3) * 0.3, Math.sin(i * 2.1) * 0.95 + 0.2); if (solida) bate(x, z, 0.7 * e, 0.7 * e); };
    const cerca = (c) => { for (let i = 0; i <= 44; i++) { const x = -LX - 0.2 + i * 0.464; malha(caixa(0.36, 1.05 + (i % 2) * 0.07, 0.07, 0.03), cor(c[i % c.length]), g, x, 0, -LZ - 0.2); } for (const q of [-1, 1]) for (let i = 0; i <= 28; i++) malha(caixa(0.07, 1.05 + (i % 2) * 0.07, 0.36, 0.03), cor(c[i % c.length]), g, q * (LX + 0.2), 0, -LZ + i * 0.464); };
    if (qual === 1) {
      cerca([0xffffff, 0xf6ead0]); morro(-14, -18, 8, 0x8fcf83, 1); morro(4, -20, 9, 0x7cc47a, 1); morro(18, -18, 8, 0x9ad58c, 1); arvore(-13, -9.5, 1.2, 0xe0344a, false); arvore(12.5, -9, 1.3, 0xffc933, false); arvore(3, -10, 1.1, 0xe0344a, false); arvore(-5.4, -2.6, 1.15); arvore(6.6, 3.2, 1);
      // Varal com lençóis
      for (const x of [-1.6, 4]) { malha(new T.CylinderGeometry(0.05, 0.06, 1.9, 10), escura, g, x, 0.95, -2.9); bate(x, -2.9, 0.3, 0.3); } malha(new T.CylinderGeometry(0.012, 0.012, 5.6, 6).rotateZ(Math.PI / 2), cor(0xffffff), g, 1.2, 1.84, -2.9); [[-0.7, 0xffffff, 1.3], [0.7, 0xe8467c, 0.9], [1.75, 0x2f7be8, 0.8], [2.95, 0xffc933, 1.25]].forEach(([x, c, w], i) => { const p = new T.PlaneGeometry(w, 1.05, 10, 6), m = malha(p, cor(c, { side: T.DoubleSide }), g, x, 1.32, -2.9), b = p.attributes.position; anima.push((t) => { for (let k = 0; k < b.count; k++) b.setZ(k, Math.sin(t * 2.2 + b.getX(k) * 4 + i) * 0.1 * (0.53 - b.getY(k))); b.needsUpdate = true; }); });
      // Caixa d'água, tanque, casinha do cachorro, piscininha, horta
      malha(giro([[0.8, 0], [0.92, 0.9], [0.95, 1.02], [0.5, 1.2], [0.001, 1.24]], 24), cor(0x2f7be8), g, 8.4, 0, -4.9); bate(8.4, -4.9, 1.9, 1.9); malha(caixa(1.3, 0.75, 0.7, 0.06), cor(0xc9ced8), g, 5.2, 0, -5.7); bate(5.2, -5.7, 1.35, 0.8);
      malha(caixa(1.1, 0.75, 1, 0.04), cor(0xe0573d), g, -8.4, 0, -5.2); { const t = malha(new T.ConeGeometry(0.95, 0.55, 4).rotateY(Math.PI / 4), escura, g, -8.4, 1.02, -5.2); t.scale.set(1, 1, 0.95); } malha(new T.CircleGeometry(0.26, 20), new T.MeshBasicMaterial({ color: 0x2a1a18 }), g, -8.4, 0.34, -4.67); bate(-8.4, -5.2, 1.25, 1.15);
      const agua = malha(new T.CircleGeometry(1.15, 36).rotateX(-Math.PI / 2), cor(0x5cc8f2), g, 0.6, 0.2, 2.2); agua.castShadow = false; malha(new T.TorusGeometry(1.2, 0.17, 12, 36).rotateX(Math.PI / 2), cor(0xe8467c), g, 0.6, 0.16, 2.2); malha(new T.TorusGeometry(1.2, 0.14, 12, 36).rotateX(Math.PI / 2), cor(0xffc933), g, 0.6, 0.38, 2.2); bate(0.6, 2.2, 2.4, 2.3); malha(new T.SphereGeometry(0.2, 14, 12), cor(0xffc933), g, 0.3, 0.3, 2.1); malha(new T.SphereGeometry(0.12, 14, 12), cor(0xffc933), g, 0.42, 0.5, 2.18);
      for (let i = 0; i < 3; i++) { malha(caixa(2.4, 0.18, 0.5, 0.06), cor(0x8b5a35), g, -6.6, 0, 3 + i * 0.85); for (let k = 0; k < 6; k++) malha(new T.IcosahedronGeometry(0.17, 1), cor(i % 2 ? 0x6bc04b : 0x3f9c4a), g, -7.6 + k * 0.4, 0.28, 3 + i * 0.85); } bate(-6.6, 3.85, 2.5, 2.3); vaso(9.2, 5.6, 1.1); vaso(-2.2, 5.4); banquinho(3.9, 5.1, 0.5); banquinho(-2.4, 0.4, 0.2);
    } else {
      cerca([0x8a5530, 0x9c6438]); morro(-14, -19, 9, 0x4a3a7a, 1); morro(5, -21, 10, 0x413270, 1); morro(19, -19, 9, 0x53418a, 1); arvore(-13, -9.5, 1.3, 0xffc933, false); arvore(13, -9.5, 1.3, 0xffc933, false);
      // Barracas
      [[-6.6, -4.7, 0xe0344a, 'Milho'], [0, -5.1, 0x2f7be8, 'Canjica'], [6.6, -4.7, 0x3fae5a, 'Pescaria']].forEach(([x, z, c, n]) => { malha(caixa(2.5, 0.85, 0.75, 0.04), madeira, g, x, 0, z); for (const q of [-1, 1]) malha(new T.CylinderGeometry(0.05, 0.05, 2, 8), escura, g, x + q * 1.15, 1, z - 0.3); for (let i = 0; i < 7; i++) { const p = malha(caixa(0.37, 0.05, 1.35, 0.02), cor(i % 2 ? 0xffffff : c), g, x - 1.11 + i * 0.37, 1.95, z); p.rotation.x = 0.26; } const t = tela(256, 72, (k) => { k.fillStyle = '#fff4dd'; k.fillRect(0, 0, 256, 72); k.fillStyle = '#1f1a38'; k.font = '900 46px "Lilita One",Nunito,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(n, 128, 39); }), p = new T.Mesh(new T.PlaneGeometry(1.6, 0.45), new T.MeshBasicMaterial({ map: t })); p.position.set(x, 0.46, z + 0.45); g.add(p); for (let i = 0; i < 5; i++) malha(new T.SphereGeometry(0.1, 10, 8).scale(0.7, 1.5, 0.7), cor(0xffc933), g, x - 0.8 + i * 0.4, 0.98, z + 0.05); bate(x, z, 2.6, 1.05); });
      // Fogueira
      for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const t = malha(new T.CylinderGeometry(0.1, 0.1, 1.35, 10).rotateZ(Math.PI / 2), i % 2 ? escura : madeira, g, 0, 0.1 + i * 0.18, 0); if (i % 2) { t.rotation.y = Math.PI / 2; t.position.x = q * 0.42; } else t.position.z = q * 0.42; } const chamas = [[0, 0.75, 0xff7a1f, 0.42], [0.12, 0.7, 0xffa52e, 0.32], [-0.1, 0.66, 0xffe070, 0.22]].map(([x, y, c, r]) => { const m = new T.Mesh(giro([[0.001, -r], [r * 0.95, -r * 0.4], [r * 0.6, r * 0.7], [0.001, r * 2.2]], 16), new T.MeshBasicMaterial({ color: c })); m.position.set(x, y + 0.15, 0.02); g.add(m); return m; }), lf = new T.PointLight(0xffa040, 9, 9, 1.5); lf.position.set(0, 1.5, 0.3); g.add(lf); anima.push((t) => { chamas.forEach((m, i) => { m.scale.set(1 + Math.sin(t * 9 + i) * 0.08, 1 + Math.sin(t * 13 + i * 2) * 0.14, 1); m.rotation.y = t * (i + 1); }); lf.intensity = 9 + Math.sin(t * 17) * 1.5; }); bate(0, 0, 1.7, 1.6);
      for (const [x, z] of [[-6.4, 2.6], [6.2, 2.8], [-3.4, -1.6], [3.7, -1.4], [-1.9, 4.4]]) { malha(new T.CylinderGeometry(0.46, 0.46, 0.8, 24).rotateX(Math.PI / 2).translate(0, 0.46, 0), cor(0xe5b84a), g, x, 0, z).rotation.y = x; const o = malha(new T.TorusGeometry(0.47, 0.03, 6, 24), cor(0xb98a2a), g, x, 0.46, z); o.rotation.y = x; bate(x, z, 1.05, 1.0); }
      for (const [x, z] of [[-9, 0], [9, 0], [-9, 5.6], [9, 5.6]]) { malha(new T.CylinderGeometry(0.07, 0.09, 3.1, 10), escura, g, x, 1.55, z); bate(x, z, 0.4, 0.4); }
      // Bandeirinhas e lampadinhas
      const cs = [0xe0344a, 0xffc933, 0x3fae5a, 0x2f7be8, 0xe8467c].map((c) => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })), fs = new T.Shape(); fs.moveTo(-0.13, 0); fs.lineTo(0.13, 0); fs.lineTo(0.13, -0.34); fs.lineTo(0, -0.22); fs.lineTo(-0.13, -0.34); const gf = new T.ShapeGeometry(fs);
      for (const [a, b] of [[[-9, 0], [9, 0]], [[-9.9, -6.3], [9.9, -6.3]]]) for (let i = 0; i < 40; i++) { const k = i / 39, m = new T.Mesh(gf, cs[i % 5]); m.position.set(a[0] + (b[0] - a[0]) * k, 3.05 - Math.sin(k * Math.PI) * 0.55, a[1] + (b[1] - a[1]) * k); g.add(m); anima.push((t) => { m.rotation.x = Math.sin(t * 2 + i * 0.6) * 0.3; }); }
      banquinho(5.2, 5.4, 0.4); banquinho(-5.4, 5.3, -0.5); vaso(2.4, 5.5, 0.9);
    }
  }
  const L = [{ fundo: 0xe9dcc0, ceu: 0xffffff, chaoL: 0xc9b89a, h: 1.75, sol: 0xfff0d4, s: 2.1, p: [-5, 11, 6] }, { fundo: 0x9fdcf7, ceu: 0xf2fbff, chaoL: 0x9ec27a, h: 1.7, sol: 0xfff3cf, s: 2.4, p: [6, 12, 5] }, { fundo: 0x2f2560, ceu: 0xc3b8ff, chaoL: 0x9a6a5a, h: 1.9, sol: 0xb9a8ff, s: 1.25, p: [-6, 11, 5] }][qual];
  return { g, B, luz: L, anima: (t) => anima.forEach((f) => f(t)) };
}
