import fugaUrl from '@/assets/jogos3d/fuga.glb?url';
import paredeUrl from '@/assets/jogos3d/parede.webp';
import { T, molde, pintar, tex } from '@/features/jogos/tres';
import { carregarCarro } from '@/features/jogos/carros3d';
import { play } from '@/features/jogos/sfx';
import { alvo, bloco, calmo, chega, corDoTema, criarMesa, malha, metal, plastico, sol } from './palco';

export type JogoId = 'perseguicao' | 'evasao' | 'patrulha' | 'damas' | 'paciencia' | 'caca' | 'onca' | 'pinball';
/** `passo` recebe o tempo, se a peça está na frente e quanto falta do truque (1 a 0). */
interface Peca { no: T.Object3D; passo?: (dt: number, t: number, frente: boolean) => boolean | void; toque?: () => void }

const letra = (txt: string, fundo: string, cor: string) => pintar(192, 192, (c) => { c.fillStyle = fundo; c.fillRect(0, 0, 192, 192); c.strokeStyle = 'rgba(70,38,14,.28)'; for (let i = 0; i < 26; i++) { c.lineWidth = 0.5 + Math.random() * 1.6; const y = Math.random() * 192; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(60, y + 7, 130, y - 7, 192, y + 3); c.stroke(); } c.strokeStyle = cor; c.lineWidth = 7; c.strokeRect(15, 15, 162, 162); c.fillStyle = cor; c.font = '800 138px Archivo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 96, 104); });
const estrela = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.42 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); c.fill(); };
const escudo = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.86, y - r * 0.66); c.quadraticCurveTo(x + r * 0.9, y + r * 0.5, x, y + r); c.quadraticCurveTo(x - r * 0.9, y + r * 0.5, x - r * 0.86, y - r * 0.66); c.closePath(); c.fill(); };
const brilhoRedondo = () => pintar(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
const luz = (cor: number, tam: number) => { const s = new T.Sprite(new T.SpriteMaterial({ map: brilhoRedondo(), color: cor, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); s.scale.setScalar(tam); return s; };
const opac = (s: T.Sprite, v: number) => { (s.material as T.SpriteMaterial).opacity = v; };

async function viatura(): Promise<Peca> {
  const c = (await carregarCarro('suv')).novo(), no = new T.Group(), esc = 2.75 / c.h.L; c.no.scale.setScalar(esc); c.no.rotation.y = 0.78; no.add(c.no);
  const giro = [0xff2418, 0x2a6bff].map((cor, i) => { const l = luz(cor, 1.5); l.position.set((i ? 1 : -1) * 0.42, c.h.A + 0.08, -0.1); c.casca.add(l); return l; });
  const farol = [-1, 1].map((s) => { const l = luz(0xfff0cc, 1.0); l.position.set(s * c.h.Lg * 0.36, c.h.A * 0.42, -c.h.L / 2 - 0.08); c.casca.add(l); return l; });
  let liga = 0;
  return { no, toque: () => { liga = 3.4; play('siren'); }, passo: (dt, t, frente) => { liga = Math.max(0, liga - dt); const on = liga > 0; giro.forEach((l, i) => opac(l, on && Math.sin(t * 19 + i * Math.PI) > 0 ? 1 : 0)); farol.forEach((l) => opac(l, frente ? 0.75 : 0)); c.casca.rotation.z = on ? Math.sin(t * 32) * 0.006 : 0; if (on) c.rodas.forEach((r) => { r.w.rotation.x -= dt * 14; }); return on; } };
}
async function fugitivo(): Promise<Peca> {
  const p = (await molde(fugaUrl)).novo(), no = new T.Group(); p.no.scale.setScalar(1.22); p.no.rotation.y = Math.PI - 0.75; no.add(p.no); let ciclo = 0.2, vel = 0, foge = 0; p.pose(ciclo, 1, 0, 0);
  return { no, toque: () => { foge = 1.8; play('move'); }, passo: (dt, _t, frente) => { foge = Math.max(0, foge - dt); const alvoV = calmo() ? 0 : foge ? 2.6 : frente ? 1.25 : 0; vel = chega(vel, alvoV, 4, dt); ciclo += vel * dt; p.pose(ciclo, 1, 0, dt); p.no.rotation.x = foge ? 0.12 : 0; return vel > 0.02; } };
}
function lanterna(): Peca {
  const no = new T.Group(), parede = tex(paredeUrl, 1, 1), muro = malha(bloco(2.1, 1.75, 0.16, 0.04, 0.03), new T.MeshStandardMaterial({ map: parede, color: 0x8b9298, roughness: 0.95 }), 0, 0.88, -0.72); no.add(muro);
  const g = new T.Group(); g.position.set(0.28, 0.5, 0.38); g.rotation.set(0.26, 0.42, 0); no.add(g);
  const preto = plastico(0x1a1e22, 0.45, { metalness: 0.6 }), cil = (r1: number, r2: number, h: number, z: number, m: T.Material = preto) => { const k = malha(new T.CylinderGeometry(r1, r2, h, 40).rotateX(-Math.PI / 2), m, 0, 0, z); g.add(k); return k; };
  cil(0.15, 0.15, 0.95, 0.28); cil(0.27, 0.16, 0.28, -0.32); cil(0.285, 0.285, 0.12, -0.5, metal(0x575f66, 0.3)); cil(0.165, 0.165, 0.09, 0.76, metal(0x575f66, 0.3));
  for (let i = 0; i < 14; i++) g.add(malha(new T.TorusGeometry(0.152, 0.009, 6, 32), preto, 0, 0, -0.02 + i * 0.045)); g.add(malha(new T.CylinderGeometry(0.05, 0.05, 0.05, 20), plastico(0xd8402c, 0.5), 0, 0.16, -0.12));
  const lente = malha(new T.CircleGeometry(0.24, 36).rotateY(Math.PI), new T.MeshBasicMaterial({ color: 0xfff5d8, toneMapped: false }), 0, 0, -0.565); g.add(lente);
  const mancha = malha(new T.PlaneGeometry(1.9, 1.9), new T.MeshBasicMaterial({ map: brilhoRedondo(), color: 0xffeebb, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), -0.1, 0.95, -0.62); mancha.castShadow = mancha.receiveShadow = false; no.add(mancha);
  const facho = malha(new T.CylinderGeometry(0.24, 0.62, 0.62, 40, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.88), new T.MeshBasicMaterial({ color: 0xffeebb, transparent: true, opacity: 0.13, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); facho.castShadow = facho.receiveShadow = false; g.add(facho);
  let on = 1, v = 1; return { no, toque: () => { on = 1 - on; play('flip'); }, passo: (dt) => { v = chega(v, on, 22, dt); (mancha.material as T.MeshBasicMaterial).opacity = v * 0.85; (facho.material as T.MeshBasicMaterial).opacity = v * 0.13; (lente.material as T.MeshBasicMaterial).color.setScalar(0.12 + v * 0.88); return Math.abs(v - on) > 0.01; } };
}
function damas(): Peca {
  const no = new T.Group(), tab = new T.Group(); tab.position.set(0, 0.42, 0); tab.rotation.set(0.42, Math.PI / 4 - 0.5, 0, 'XYZ'); no.add(tab);
  const face = pintar(512, 512, (c) => { for (let l = 0; l < 8; l++) for (let k = 0; k < 8; k++) { c.fillStyle = (l + k) % 2 ? '#3a2417' : '#d9b98a'; c.fillRect(k * 64, l * 64, 64, 64); c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 5; i++) c.fillRect(k * 64, l * 64 + Math.random() * 64, 64, 1.5); } });
  tab.add(malha(new T.BoxGeometry(2.14, 0.13, 2.14), plastico(0x4b2c18, 0.42, { clearcoat: 0.5 }), 0, -0.07, 0)); const t = malha(new T.PlaneGeometry(1.92, 1.92).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ map: face, roughness: 0.4, clearcoat: 0.4 }), 0, 0.002, 0); tab.add(t);
  const perfil = [[0, 0], [0.095, 0], [0.105, 0.012], [0.105, 0.05], [0.095, 0.062], [0.07, 0.062], [0.064, 0.052], [0, 0.052]].map(([x, y]) => new T.Vector2(x, y)), geo = new T.LatheGeometry(perfil, 32), cla = plastico(0xf0dfba, 0.32, { clearcoat: 0.7, side: T.DoubleSide }), esc = plastico(0x8e2018, 0.32, { clearcoat: 0.7, side: T.DoubleSide });
  const pos = (l: number, k: number) => [-0.84 + k * 0.24, 0.004, -0.84 + l * 0.24] as const, pecas: Record<string, T.Mesh> = {};
  for (const [l, ks] of [[0, [1, 3, 5, 7]], [1, [0, 2, 6]], [2, [1, 5, 7]], [3, [4]], [4, [3]], [5, [0, 2, 6]], [6, [1, 5, 7]], [7, [0, 2, 4, 6]]] as [number, number[]][]) for (const k of ks) { const m = malha(geo, l < 4 ? esc : cla, ...pos(l, k)); tab.add(m); pecas[`${l}${k}`] = m; }
  // Truque: a clara salta por cima da vermelha e volta
  const salta = pecas['43'], come = pecas['34'], [x0, , z0] = pos(4, 3), [x1, , z1] = pos(2, 5); pecas['25'].visible = false; let f = 0, indo = 0;
  return { no, toque: () => { indo = indo ? 0 : 1; play('take'); }, passo: (dt) => { if (f === indo) return; f = indo > f ? Math.min(1, f + dt * 1.7) : Math.max(0, f - dt * 1.7); const k = T.MathUtils.smoothstep(f, 0, 1); salta.position.set(x0 + (x1 - x0) * k, 0.004 + Math.sin(Math.PI * k) * 0.42, z0 + (z1 - z0) * k); come.position.y = 0.004 + (k > 0.5 ? (k - 0.5) * 0.9 : 0); come.scale.setScalar(k > 0.5 ? Math.max(0.001, 2 - k * 2) : 1); return true; } };
}
function cartas(): Peca {
  const no = new T.Group(), leque = new T.Group(); leque.position.set(0, 0.16, 0.12); leque.rotation.x = -0.16; no.add(leque);
  const frente = (n: string, cor: string, d: typeof estrela) => pintar(300, 420, (c) => { c.fillStyle = '#f8f5ec'; c.fillRect(0, 0, 300, 420); c.fillStyle = cor; c.font = '800 68px Archivo, sans-serif'; c.textAlign = 'center'; for (const g of [0, Math.PI]) { c.save(); c.translate(150, 210); c.rotate(g); c.fillText(n, -108, -140); d(c, -108, -98, 25); c.restore(); } d(c, 150, 210, 84); });
  const verso = pintar(300, 420, (c) => { c.fillStyle = '#17324f'; c.fillRect(0, 0, 300, 420); c.strokeStyle = '#d9b45a'; c.lineWidth = 8; c.strokeRect(18, 18, 264, 384); c.fillStyle = '#d9b45a'; escudo(c, 150, 210, 86); c.fillStyle = '#17324f'; estrela(c, 150, 206, 46); });
  const todas = ([['10', '#17252e', escudo], ['J', '#b3202a', estrela], ['Q', '#17252e', estrela], ['K', '#b3202a', escudo], ['A', '#17252e', estrela]] as const).map(([n, cor, d], i) => { const g = new T.Group(), k = malha(bloco(1.0, 1.4, 0.016, 0.08, 0.004), plastico(0xf8f5ec, 0.5), 0, 0.72, 0); g.add(k); for (const s of [1, -1]) { const f = malha(new T.PlaneGeometry(0.97, 1.37), new T.MeshPhysicalMaterial({ map: s > 0 ? frente(n, cor, d) : verso, roughness: 0.42, clearcoat: 0.3 }), 0, 0.72, s * 0.0095); if (s < 0) f.rotation.y = Math.PI; f.castShadow = false; g.add(f); } g.position.z = i * 0.03; leque.add(g); return g; });
  let ab = 1, v = 1, gira = 0; const por = () => { todas.forEach((g, i) => { g.rotation.z = -(i - 2) * 0.25 * v; g.position.x = (i - 2) * 0.09 * v; }); leque.rotation.y = gira; }; por();
  return { no, toque: () => { ab = 0; play('card'); }, passo: (dt) => { if (ab === v && gira === 0) return; if (ab === 0) { v = Math.max(0, v - dt * 3.4); if (v === 0) gira += dt * 9; if (gira >= Math.PI * 2) { gira = 0; ab = 1; } } else v = Math.min(1, v + dt * 3); por(); return true; } };
}
function letras(): Peca {
  const no = new T.Group(), cores = ['#a82a22', '#1d4d7a', '#1f6b45', '#8a5a12'], geo = new T.BoxGeometry(0.66, 0.66, 0.66), cubos: { m: T.Mesh; r: number; v: number }[] = [];
  const alf = 'AEIOSDNRTLMPCU', por = (ch: string, x: number, y: number, z: number, ry: number, n: number) => { const lado = (q: string, i: number) => new T.MeshPhysicalMaterial({ map: letra(q, '#d8b27c', cores[(n + i) % 4]), roughness: 0.55, clearcoat: 0.25 }); const m = malha(geo, [0, 1, 2, 3].map((i) => lado(alf[(n * 5 + i * 3) % 14], i)).concat(lado(ch, 0), lado(alf[(n * 3 + 7) % 14], 2)), x, y, z); m.rotation.y = ry; no.add(m); cubos.push({ m, r: 0, v: 0 }); };
  por('N', -0.74, 0.34, 0.1, 0.13, 0); por('D', 0, 0.34, 0.16, -0.05, 1); por('A', 0.74, 0.34, 0.1, -0.16, 2); por('R', -0.38, 1.0, 0.1, 0.09, 3); por('O', 0.36, 1.0, 0.12, -0.12, 4);
  return { no, toque: () => { cubos.forEach((c, i) => { c.r = Math.PI * 2; c.v = -i * 0.13; }); play('place'); }, passo: (dt) => { let vivo = false; for (const c of cubos) { if (!c.r) continue; vivo = true; c.v += dt * 1.25; const k = T.MathUtils.smootherstep(c.v, 0, 1); c.m.rotation.x = k * Math.PI * 2; if (c.v >= 1) { c.r = 0; c.m.rotation.x = 0; } } return vivo; } };
}
function onca(): Peca {
  const no = new T.Group(), tab = new T.Group(); tab.position.y = 0.1; tab.rotation.set(0.16, 0.38, 0); no.add(tab);
  const face = pintar(512, 512, (c) => { c.fillStyle = '#a8743f'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 240; i++) { c.strokeStyle = `rgba(60,30,10,${Math.random() * 0.18})`; const y = Math.random() * 512; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(160, y + 9, 340, y - 9, 512, y); c.stroke(); } c.strokeStyle = '#2c170a'; c.lineWidth = 6; const q = (i: number) => 56 + i * 100, li = (a: number, b: number, d: number, e: number) => { c.beginPath(); c.moveTo(q(a), q(b)); c.lineTo(q(d), q(e)); c.stroke(); }; for (let i = 0; i < 5; i++) { li(0, i, 4, i); li(i, 0, i, 4); } li(0, 0, 4, 4); li(4, 0, 0, 4); li(2, 0, 0, 2); li(0, 2, 2, 4); li(2, 4, 4, 2); li(4, 2, 2, 0); });
  tab.add(malha(new T.BoxGeometry(2.16, 0.14, 2.16), plastico(0x6a4020, 0.5, { clearcoat: 0.4 }), 0, 0, 0), malha(new T.PlaneGeometry(2.1, 2.1).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ map: face, roughness: 0.5, clearcoat: 0.3 }), 0, 0.072, 0));
  const q = (i: number) => -1.05 + ((56 + i * 100) / 512) * 2.1, peao = new T.LatheGeometry([[0, 0], [0.13, 0], [0.135, 0.03], [0.09, 0.07], [0.05, 0.16], [0.058, 0.19], [0.05, 0.2], [0.075, 0.25], [0.07, 0.3], [0.035, 0.335], [0, 0.34]].map(([x, y]) => new T.Vector2(x, y)), 28), azul = plastico(0x1d3f66, 0.32, { clearcoat: 0.8 }); for (const [x, z] of [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [1, 1], [3, 1], [4, 1], [0, 2], [4, 2], [1, 3]]) tab.add(malha(peao, azul, q(x), 0.072, q(z)));
  // Cabeça da onça, com as rosetas pintadas
  const pelo = pintar(512, 256, (c) => { c.fillStyle = '#e0952f'; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 95; i++) { const x = Math.random() * 512, y = Math.random() * 256, r = 7 + Math.random() * 8; c.strokeStyle = '#1c0f06'; c.lineWidth = 5; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x, y, r, k * 2.1 + Math.random(), k * 2.1 + 1.5); c.stroke(); } c.fillStyle = 'rgba(140,72,16,.6)'; c.beginPath(); c.arc(x, y, r * 0.5, 0, 7); c.fill(); } });
  const m = new T.MeshPhysicalMaterial({ map: pelo, roughness: 0.42, clearcoat: 0.55 }), creme = plastico(0xf3e2c0, 0.45, { clearcoat: 0.4 }), preto = plastico(0x140c07, 0.2, { clearcoat: 1 }), o = new T.Group(); o.position.set(q(2), 0.072, q(2)); tab.add(o); const cab = new T.Group();
  o.add(malha(new T.CylinderGeometry(0.25, 0.3, 0.1, 40), metal(0xd9a53a, 0.25), 0, 0.05, 0), malha(new T.CylinderGeometry(0.17, 0.24, 0.3, 32), m, 0, 0.24, 0), cab); cab.position.set(0, 0.6, 0.03); const cr = malha(new T.SphereGeometry(0.33, 40, 28), m); cr.scale.set(1.06, 0.92, 0.95); cab.add(cr);
  for (const s of [-1, 1]) { const e = malha(new T.SphereGeometry(0.115, 24, 16), m, s * 0.245, 0.255, -0.02); e.scale.z = 0.55; const d = malha(new T.SphereGeometry(0.07, 20, 14), preto, s * 0.245, 0.26, 0.045); d.scale.z = 0.35; const f = malha(new T.SphereGeometry(0.11, 24, 18), creme, s * 0.075, -0.115, 0.27); f.scale.set(1, 0.8, 0.8); const ol = malha(new T.SphereGeometry(0.052, 20, 14), plastico(0xffd23c, 0.1, { clearcoat: 1, emissive: 0x6a4a00 }), s * 0.135, 0.065, 0.272), pu = malha(new T.SphereGeometry(0.026, 14, 10), preto, s * 0.137, 0.065, 0.314); cab.add(e, d, f, ol, pu); }
  const nariz = malha(new T.SphereGeometry(0.052, 20, 14), preto, 0, -0.05, 0.36); nariz.scale.set(1.25, 0.8, 0.7); cab.add(nariz);
  let pulo = 0; return { no, toque: () => { pulo = 1; play('move'); }, passo: (dt, t, frente) => { pulo = Math.max(0, pulo - dt * 1.25); o.position.y = 0.072 + Math.sin(pulo * Math.PI) * 0.5; o.rotation.y = pulo ? (1 - pulo) * Math.PI * 2 : 0; cab.rotation.y = frente && !calmo() ? Math.sin(t * 0.9) * 0.34 : 0; return pulo > 0 || (frente && !calmo()); } };
}
function pinball(): Peca {
  const no = new T.Group(); no.rotation.y = -0.52; const cx = plastico(0x17324f, 0.35, { clearcoat: 0.7 }), cromo = metal(0xd5dade, 0.18), mesaP = new T.Group(); mesaP.position.set(0, 0.86, 0.12); mesaP.rotation.x = 0.17; no.add(mesaP);
  mesaP.add(malha(new T.BoxGeometry(0.98, 0.26, 1.72), cx, 0, -0.05, 0)); for (const [x, z, h] of [[-0.43, 0.82, 0.68], [0.43, 0.82, 0.68], [-0.43, -0.6, 0.86], [0.43, -0.6, 0.86]]) no.add(malha(new T.CylinderGeometry(0.03, 0.024, h, 14), cromo, x, h / 2, z + 0.1));
  const campo = pintar(384, 704, (c) => { const g = c.createLinearGradient(0, 0, 0, 704); g.addColorStop(0, '#0b2340'); g.addColorStop(1, '#0d3b52'); c.fillStyle = g; c.fillRect(0, 0, 384, 704); c.fillStyle = '#f7c843'; estrela(c, 192, 370, 78); c.font = '800 62px Archivo, sans-serif'; c.textAlign = 'center'; c.fillText('RONDA', 192, 530); c.strokeStyle = '#e8452e'; c.lineWidth = 9; c.beginPath(); c.arc(192, 175, 152, Math.PI, 0); c.stroke(); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#e8452e' : '#3f8cff'; c.beginPath(); c.arc(40 + i * 38, 590 - Math.abs(4 - i) * 14, 9, 0, 7); c.fill(); } });
  mesaP.add(malha(new T.PlaneGeometry(0.88, 1.6).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: campo, roughness: 0.4, emissive: 0xffffff, emissiveMap: campo, emissiveIntensity: 0.32 }), 0, 0.085, 0)); for (const s of [-1, 1]) mesaP.add(malha(new T.BoxGeometry(0.05, 0.09, 1.74), cromo, s * 0.475, 0.11, 0)); mesaP.add(malha(new T.BoxGeometry(0.98, 0.09, 0.05), cromo, 0, 0.11, 0.85));
  const bate = [[-0.2, -0.5], [0.2, -0.5], [0, -0.26]].map(([x, z]) => { const k = malha(new T.CylinderGeometry(0.085, 0.1, 0.1, 28), new T.MeshStandardMaterial({ color: 0xe8452e, emissive: 0xff5a30, emissiveIntensity: 0.3, roughness: 0.3 }), x, 0.14, z); mesaP.add(k); return k; });
  const pas = [-1, 1].map((s) => { const g = new T.Group(); g.position.set(s * 0.25, 0.13, 0.6); const k = malha(bloco(0.21, 0.06, 0.05, 0.03, 0.01), plastico(0xf7c843, 0.35), -s * 0.09, 0, 0); g.add(k); mesaP.add(g); return g; }), bola = malha(new T.SphereGeometry(0.047, 24, 18), metal(0xf2f5f7, 0.06), 0, 0.135, 0.3); mesaP.add(bola);
  const placa = pintar(512, 384, (c) => { const g = c.createRadialGradient(256, 170, 20, 256, 190, 330); g.addColorStop(0, '#2f7fd0'); g.addColorStop(1, '#0a1c33'); c.fillStyle = g; c.fillRect(0, 0, 512, 384); c.fillStyle = '#f7c843'; escudo(c, 256, 130, 96); c.fillStyle = '#0f2a48'; estrela(c, 256, 124, 54); c.fillStyle = '#fff'; c.font = '800 84px Archivo, sans-serif'; c.textAlign = 'center'; c.fillText('PLANTÃO', 256, 330); }), pm = new T.MeshStandardMaterial({ map: placa, emissive: 0xffffff, emissiveMap: placa, emissiveIntensity: 0.55, roughness: 0.3 }), caixa = malha(new T.BoxGeometry(1.08, 0.82, 0.26), cx, 0, 1.52, -0.72); no.add(caixa); const pl = malha(new T.PlaneGeometry(0.98, 0.73), pm, 0, 1.52, -0.586); no.add(pl);
  let joga = 0, f = 0; return { no, toque: () => { joga = 2.6; play('bumper'); }, passo: (dt, t, frente) => { joga = Math.max(0, joga - dt); const vivo = joga > 0 || (frente && !calmo()); f = chega(f, joga > 0 && Math.sin(t * 13) > 0.1 ? 1 : 0, 32, dt); pas.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.y = s * (0.5 - f * 0.95); }); if (vivo) { const k = t * (joga > 0 ? 3.4 : 1.1); bola.position.x = Math.sin(k * 1.7) * 0.3; bola.position.z = 0.02 + Math.cos(k) * 0.42; bate.forEach((b, i) => { (b.material as T.MeshStandardMaterial).emissiveIntensity = Math.sin(t * (joga > 0 ? 17 : 3) + i * 2.1) > 0.3 ? 2.2 : 0.25; }); } return vivo; } };
}

/** Roda com um objeto por jogo. Arraste para girar, toque no objeto da frente para vê-lo funcionar. */
export async function montarVitrine(cv: HTMLCanvasElement, avisos: () => { aoFocar: (i: number) => void }, primeiro: number) {
  await document.fonts?.ready;
  const montar: Record<JogoId, () => Peca | Promise<Peca>> = { perseguicao: viatura, evasao: fugitivo, patrulha: lanterna, damas, paciencia: cartas, caca: letras, onca, pinball };
  const pecas = await Promise.all(Object.values(montar).map((f) => f()));
  const N = pecas.length, PASSO = (Math.PI * 2) / N, R = 5.1;
  const mesa = criarMesa(cv, { fov: 30, dist: 15.4, centro: [0, -1.2, 0], az: primeiro * PASSO, el: 0.2, elLim: [0.1, 0.55], aspecto: 0.95, reflexo: 0.55 }), { cena, giro } = mesa, parado = calmo(), ambar = corDoTema(cv.parentElement!, '--ac', '#f7c843');
  const luzes = new T.Group(); cena.add(luzes); const s = sol(mesa, -4, 9, 10, 2.5, 8, 0xfff2dc); luzes.add(s, s.target); s.target.position.set(0, 0, 3); s.shadow.normalBias = 0.07; s.shadow.bias = -0.001; const contra = new T.DirectionalLight(0x6fa8ff, 2.1); contra.position.set(6, 5, -4); luzes.add(contra);
  const foco = new T.SpotLight(0xfff0d6, 48, 14, 0.36, 0.7, 1.6); foco.position.set(0, 7.5, R + 2.2); foco.target.position.set(0, 0.6, R); luzes.add(foco, foco.target);
  cena.add(malha(new T.CylinderGeometry(R + 1.75, R + 1.85, 0.16, 120), plastico(0x10181f, 0.62, { clearcoat: 0.35, clearcoatRoughness: 0.4 }), 0, -0.4, 0)); const aro = malha(new T.TorusGeometry(R + 1.8, 0.035, 10, 160).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: ambar }), 0, -0.33, 0); aro.castShadow = false; cena.add(aro);
  const lugares = pecas.map((p, i) => {
    const g = new T.Group(), a = i * PASSO; g.position.set(Math.sin(a) * R, -0.32, Math.cos(a) * R); g.rotation.y = a; cena.add(g);
    const base = malha(new T.CylinderGeometry(1.36, 1.42, 0.24, 72), plastico(0x202a32, 0.35, { clearcoat: 0.6 }), 0, 0.12, 0), anel = malha(new T.TorusGeometry(1.37, 0.026, 10, 90).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: ambar, transparent: true }), 0, 0.235, 0); anel.castShadow = false; p.no.position.y = 0.25; const toca = new T.Mesh(new T.CylinderGeometry(1.25, 1.25, 1.9, 16), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); toca.position.y = 1.1; g.add(base, anel, p.no, toca);
    alvo(g, { cursor: 'pointer', toque: () => { if (i === atual) p.toque?.(); else irPara(i); } }); return { g, anel: anel.material as T.MeshBasicMaterial, k: i === primeiro ? 1 : 0 };
  });
  let atual = primeiro, destino: number | null = null;
  const perto = (az: number) => ((Math.round(az / PASSO) % N) + N) % N;
  function irPara(i: number) { const q = perto(giro.vaz); let d = i - q; if (d > N / 2) d -= N; if (d < -N / 2) d += N; destino = (Math.round(giro.vaz / PASSO) + d) * PASSO; mesa.acorda(900); }
  mesa.passos.push((dt, t) => {
    let vivo = false;
    if (mesa.livre()) { const q = destino ?? Math.round(giro.vaz / PASSO) * PASSO; giro.vaz = chega(giro.vaz, q, destino === null ? 7 : 5, dt); if (Math.abs(giro.vaz - q) > 0.002) vivo = true; else { giro.vaz = q; destino = null; } } else destino = null;
    const f = perto(giro.az); if (f !== atual) { atual = f; if (destino === null || perto(destino) === f) avisos().aoFocar(f); }
    luzes.rotation.y = cena.environmentRotation.y = giro.az;
    lugares.forEach((l, i) => { const q = i === atual ? 1 : 0; l.k = chega(l.k, q, 7, dt); if (Math.abs(l.k - q) > 0.004) vivo = true; l.g.scale.setScalar(0.86 + l.k * 0.2); l.anel.opacity = 0.12 + l.k * 0.88; if (pecas[i].passo?.(dt, t, i === atual)) vivo = true; });
    return vivo;
  });
  // Dá meia volta na entrada, para mostrar que é uma roda
  if (!parado) { giro.az -= PASSO * 1.6; }
  mesa.acorda(1200); await mesa.r.compileAsync(cena, mesa.camera);
  return { irPara, fechar: mesa.fechar };
}
export type Vitrine = Awaited<ReturnType<typeof montarVitrine>>;
