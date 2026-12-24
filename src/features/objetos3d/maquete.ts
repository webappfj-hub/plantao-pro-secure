import agenteUrl from '@/assets/jogos3d/agente.glb?url';
import paredeUrl from '@/assets/jogos3d/parede.webp';
import asfaltoUrl from '@/assets/jogos3d/asfalto.webp';
import gramaUrl from '@/assets/jogos3d/grama.webp';
import pisoUrl from '@/assets/jogos3d/piso.webp';
import portaUrl from '@/assets/jogos3d/porta.webp';
import palmeiraUrl from '@/assets/jogos2/palmeira.webp';
import arvoreUrl from '@/assets/jogos2/arvore.webp';
import { andantes, PASSADA as PASSO_MODELO, type Andante } from './caminhada';
import { T, pintar, tex } from '@/features/jogos/tres';
import { carregarCarro } from '@/features/jogos/carros3d';
import { type Alvo, alvo, bloco, calmo, chega, corDoTema, criarMesa, limpar, malha, metal, plastico, sol, type Toque } from './palco';

const DIA = 1440, PASSO = 15;
const TOPO = 0.42; // altura da pista das horas
const R0 = 4.25, R1 = 5.35, RM = (R0 + R1) / 2;
/** Rua de contorno: quem espera fica por fora, quem chegou fica por dentro. */
/** Velocidade de caminhada (não de corrida) e comprimento da volta, em medidas da maquete. */
const TAMANHO = 0.9, PASSADA = PASSO_MODELO * TAMANHO, ANDAR = 1, VOLTA = Math.PI * 2 * 3.73;
const FORA = 3.84, DENTRO = 3.62, RUA = 0.31;
/** Ponto da rua no ângulo dado (0 no fundo, sentido horário, π no portão). */
const naRua = (a: number, raio: number, y = RUA) => new T.Vector3(Math.sin(a) * raio, y, -Math.cos(a) * raio);
const volta = (m: number) => ((m % DIA) + DIA) % DIA;
/** Posição no mostrador: 0h no fundo, 6h à direita, 12h na frente. */
const em = (min: number, raio: number, y = TOPO) => { const a = (min / DIA) * Math.PI * 2; return new T.Vector3(Math.sin(a) * raio, y, -Math.cos(a) * raio); };
export const hm = (m: number) => { const v = Math.floor(volta(m)); return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; };

export interface EstadoMaquete {
  inicio: number; duracao: number; nomes: string[];
  /** Agente destacado na lista. */
  ativo: number;
  /** Hora real, em minutos do dia. */
  agora: number;
  unidade: string;
  /** Ronda em andamento: o agente anda na hora real e nada pode ser mudado. */
  vivo?: boolean;
}
export interface AvisosMaquete {
  aoHorario?: (inicio: number, fim: number) => void;
  aoTrocar?: (de: number, para: number) => void;
  aoPassar?: (i: number) => void;
  /** Hora mostrada na maquete e quem está na ronda nela. */
  aoHora?: (min: number, i: number, tocando: boolean) => void;
}

const anel = (a: number, b: number, r0: number, r1: number, h: number) => {
  const t = (m: number) => Math.PI / 2 - (m / DIA) * Math.PI * 2, s = new T.Shape();
  s.absarc(0, 0, r1, t(a), t(b), true); s.absarc(0, 0, r0, t(b), t(a), false);
  const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: Math.max(4, Math.ceil(((b - a) / DIA) * 120)) });
  g.rotateX(-Math.PI / 2); return g;
};

/** Maquete da unidade dentro de um relógio de 24 horas: puxe os marcos, o agente e os turnos. */
export async function montarMaquete(cv: HTMLCanvasElement, avisos: () => AvisosMaquete, primeiro: EstadoMaquete) {
  const [figuras, viatura] = await Promise.all([andantes(agenteUrl), carregarCarro('caminhonete')]);
  const mesa = criarMesa(cv, { fov: 30, dist: 22, centro: [0, 0.2, 0], el: 0.86, elLim: [0.28, 1.35], aspecto: 1.16, reflexo: 0.35, exposicao: 1.12 });
  const { cena } = mesa, parado = calmo();
  const ambar = corDoTema(cv.parentElement!, '--ac', '#f7c843');
  let e = primeiro, hora = primeiro.vivo ? primeiro.agora : primeiro.inicio, tocando = false, dia = 0;

  /* ---------- Base torneada, pista das horas ---------- */
  const perfil = [[0, 0], [5.95, 0], [6.05, 0.08], [6.05, 0.2], [5.92, 0.34], [5.78, 0.38], [5.62, 0.4], [5.6, 0.34], [4.1, 0.34], [4.08, 0.4], [3.98, 0.4], [3.96, 0.3], [0, 0.3]].map(([x, y]) => new T.Vector2(x, y));
  cena.add(malha(new T.LatheGeometry(perfil, 128), new T.MeshStandardMaterial({ color: 0x2b333b, roughness: 0.42, metalness: 0.75 })));
  const chao = malha(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.35 })); chao.userData.fantasma = true; cena.add(chao);
  const mostrador = pintar(2048, 2048, (c) => {
    c.translate(1024, 1024); c.fillStyle = '#12191f'; c.beginPath(); c.arc(0, 0, 1024, 0, 7); c.fill();
    const k = 1024 / 5.6;
    for (let i = 0; i < 96; i++) { c.save(); c.rotate((i / 96) * Math.PI * 2); const g = i % 4 === 0; c.fillStyle = g ? '#f1ede2' : '#8c979f'; c.fillRect(g ? -3 : -1.5, -5.55 * k, g ? 6 : 3, (g ? 0.2 : 0.1) * k); c.restore(); }
    c.fillStyle = '#f1ede2'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, f = i % 3 === 0; c.font = `${f ? 800 : 600} ${f ? 104 : 62}px Archivo, sans-serif`; c.globalAlpha = f ? 1 : 0.62; c.save(); c.translate(Math.sin(a) * 4.82 * k, -Math.cos(a) * 4.82 * k); c.fillText(String(i), 0, 0); c.restore(); }
  });
  const face = malha(new T.RingGeometry(4.1, 5.6, 128).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: mostrador, roughness: 0.55, metalness: 0.2 }), 0, 0.345, 0);
  { const uv = face.geometry.attributes.uv, p = face.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 11.2, 0.5 - p.getZ(i) / 11.2); }
  cena.add(face);

  /* ---------- Terreno e prédios ---------- */
  const unidade = new T.Group(); unidade.position.y = 0.3; cena.add(unidade);
  const disco = (r: number, src: string, rep: number, y: number, cor = 0xffffff) => { const m = malha(new T.CircleGeometry(r, 72).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: tex(src, rep, rep), roughness: 0.95, color: cor }), 0, y, 0); m.castShadow = false; unidade.add(m); };
  disco(3.95, asfaltoUrl, 5, 0.005, 0xb9bec4); disco(3.12, gramaUrl, 5, 0.012, 0x9fb08a);
  const patio = malha(new T.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: tex(pisoUrl, 6, 6), roughness: 0.9 }), 0, 0.02, 0); patio.castShadow = false; unidade.add(patio);
  for (let i = 0; i < 26; i++) { const f = malha(new T.PlaneGeometry(0.035, 0.3).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0xe8e2cc, roughness: 0.9 }), 0, 0.014, 0); f.castShadow = false; const a = (i / 26) * Math.PI * 2; f.position.set(Math.sin(a) * 3.55, 0.014, Math.cos(a) * 3.55); f.rotation.y = a + Math.PI / 2; unidade.add(f); }

  const luzes: { m: T.MeshStandardMaterial; forca: number }[] = [];
  const janela = () => { const m = new T.MeshStandardMaterial({ color: 0x24303a, emissive: 0xffc46b, emissiveIntensity: 0, roughness: 0.25, metalness: 0.3 }); luzes.push({ m, forca: 1.5 + Math.random() }); return m; };
  const paredeMat = (rx: number) => new T.MeshStandardMaterial({ map: tex(paredeUrl, rx, 1), roughness: 0.85 });
  const telha = () => { const t = pintar(128, 32, (c) => { const g = c.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, '#5d2f22'); g.addColorStop(0.45, '#b0603f'); g.addColorStop(1, '#5d2f22'); for (let x = 0; x < 4; x++) { c.save(); c.translate(x * 32, 0); c.fillStyle = g; c.fillRect(0, 0, 32, 32); c.restore(); } c.fillStyle = 'rgba(30,10,6,.35)'; c.fillRect(0, 0, 128, 4); }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  /** Prédio de verdade: paredes texturizadas, telhado de duas águas, porta e janelas que acendem. */
  const predio = (w: number, h: number, d: number, x: number, z: number, gira = 0) => {
    const g = new T.Group(); g.position.set(x, 0.02, z); g.rotation.y = gira;
    const lado = paredeMat(d / h), frente = paredeMat(w / h), topo = plastico(0x59606a);
    g.add(malha(new T.BoxGeometry(w, h, d), [lado, lado, topo, topo, frente, frente], 0, h / 2, 0));
    const s = new T.Shape(); s.moveTo(-d / 2 - 0.09, 0); s.lineTo(0, 0.26); s.lineTo(d / 2 + 0.09, 0); s.lineTo(d / 2 + 0.09, -0.03); s.lineTo(0, 0.22); s.lineTo(-d / 2 - 0.09, -0.03);
    const t = telha(); t.repeat.set(3, 3); const teto = malha(new T.ExtrudeGeometry(s, { depth: w + 0.16, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-w / 2 - 0.08, h, 0), new T.MeshStandardMaterial({ map: t, roughness: 0.8 })); g.add(teto);
    const emp = new T.Shape(); emp.moveTo(-d / 2, 0); emp.lineTo(0, 0.22); emp.lineTo(d / 2, 0); for (const q of [-1, 1]) g.add(malha(new T.ShapeGeometry(emp).rotateY((q * Math.PI) / 2).translate((q * w) / 2, h, 0), plastico(0xd9d6cd, 0.9)));
    const n = Math.floor(w / 0.42), acesas: T.MeshStandardMaterial[] = [];
    for (let i = 0; i < n; i++) for (const q of [1, -1]) {
      const px = -w / 2 + (w / n) * (i + 0.5);
      if (q === 1 && i === Math.floor(n / 2)) { const pt = malha(new T.PlaneGeometry(0.2, 0.36), new T.MeshStandardMaterial({ map: tex(portaUrl), roughness: 0.6, metalness: 0.3 }), px, 0.18, d / 2 + 0.006); g.add(pt); continue; }
      const jm = janela(); acesas.push(jm);
      const j = new T.Group(); j.position.set(px, h * 0.68, q * (d / 2 + 0.006)); if (q < 0) j.rotation.y = Math.PI;
      j.add(malha(new T.BoxGeometry(0.2, 0.17, 0.02), plastico(0xf0ede4)), malha(new T.PlaneGeometry(0.165, 0.135), jm, 0, 0, 0.012));
      for (let b = -2; b <= 2; b++) j.add(malha(new T.CylinderGeometry(0.004, 0.004, 0.14, 5), metal(0x30363c), b * 0.034, 0, 0.02));
      g.add(j);
    }
    let ligado = true; alvo(g, { toque: () => { ligado = !ligado; for (const m of acesas) m.userData.apagada = !ligado; } });
    unidade.add(g); return g;
  };
  predio(1.9, 0.72, 0.8, 0, 0.35); predio(1.5, 0.6, 0.62, -0.95, -1.05); predio(1.5, 0.6, 0.62, 0.95, -1.05);

  /* Muralha com guarita, concertina e portão que abre */
  const L = 2.05, A = 0.44;
  const muro = (w: number, x: number, z: number, g: number) => { const m = malha(new T.BoxGeometry(w, A, 0.09), [plastico(0xcfcabd), plastico(0xcfcabd), plastico(0xb9b4a8), plastico(0xb9b4a8), paredeMat(w / A), paredeMat(w / A)], x, A / 2, z); m.rotation.y = g; unidade.add(m);
    const esp = new T.Mesh(new T.TorusGeometry(0.05, 0.004, 5, 12), metal(0xaab3ba)); const n = Math.floor(w / 0.05), ins = new T.InstancedMesh(esp.geometry, esp.material as T.Material, n), q = new T.Object3D(); for (let i = 0; i < n; i++) { q.position.set(-w / 2 + (i + 0.5) * 0.05, A / 2 + 0.05, 0); q.rotation.y = Math.PI / 2 + (i % 2 ? 0.35 : -0.35); q.updateMatrix(); ins.setMatrixAt(i, q.matrix); } m.add(ins); };
  muro(L * 2, 0, -L, 0); muro(L * 2, -L, 0, Math.PI / 2); muro(L * 2, L, 0, Math.PI / 2); muro(1.4, -1.35, L, 0); muro(1.4, 1.35, L, 0);
  const letreiro = malha(bloco(1.5, 0.3, 0.1, 0.03, 0.012), plastico(0x17324f, 0.45), 0, 0.86, L); unidade.add(letreiro);
  const letra = malha(new T.PlaneGeometry(1.44, 0.24), new T.MeshStandardMaterial({ transparent: true, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.25 }), 0, 0.86, L + 0.056); letra.castShadow = false; unidade.add(letra);
  for (const q of [-1, 1]) unidade.add(malha(new T.BoxGeometry(0.14, 1.02, 0.16), paredeMat(0.3), q * 0.7, 0.51, L));
  const portao = new T.Group(); portao.position.set(0, 0, L); for (let i = 0; i < 12; i++) portao.add(malha(new T.CylinderGeometry(0.012, 0.012, 0.5, 6), metal(0x39434c), -0.58 + i * 0.105, 0.27, 0)); for (const y of [0.05, 0.27, 0.5]) portao.add(malha(new T.BoxGeometry(1.22, 0.03, 0.03), metal(0x39434c), 0, y, 0));
  let abre = 0, aberto = false; alvo(portao, { toque: () => { aberto = !aberto; } }); unidade.add(portao);

  /* Torres com holofote que segue o ponteiro */
  const torres = [[-L, -L], [L, L]].map(([x, z]) => {
    const g = new T.Group(); g.position.set(x, 0, z);
    g.add(malha(new T.CylinderGeometry(0.17, 0.22, 1.1, 8), plastico(0xd2cdbf, 0.9), 0, 0.55, 0), malha(new T.CylinderGeometry(0.34, 0.27, 0.1, 8), plastico(0x8d9298), 0, 1.13, 0), malha(new T.CylinderGeometry(0.26, 0.26, 0.26, 8), janela(), 0, 1.31, 0), malha(new T.ConeGeometry(0.42, 0.24, 8), plastico(0x23466b, 0.6), 0, 1.56, 0));
    const farol = new T.SpotLight(0xfff0cf, 0, 9, 0.17, 0.5, 1.2); farol.position.set(0, 1.45, 0); g.add(farol); unidade.add(g, farol.target);
    const cone = new T.Mesh(new T.ConeGeometry(0.62, 1, 28, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffeec4, transparent: true, opacity: 0.1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); cone.position.copy(farol.position); cone.userData.fantasma = true; g.add(cone);
    let ligado = true; const o = { g, farol, cone, foco: new T.Vector3(x * 0.2, 0, z * 0.2), get ligado() { return ligado; } };
    alvo(g, { toque: () => { ligado = !ligado; } }); return o;
  });
  const facho = pintar(8, 128, (c) => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#777'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 8, 128); });
  torres.forEach((x) => { const m = x.cone.material as T.MeshBasicMaterial; m.alphaMap = facho; m.needsUpdate = true; });
  let foco: T.Vector3 | null = null; const plano = new T.Plane(new T.Vector3(0, 1, 0), -0.35), P = new T.Vector3();
  mesa.aoMover.push((r) => { foco = r.ray.intersectPlane(plano, P) && Math.hypot(P.x, P.z) < 6 ? P.clone() : null; });

  /* Postes e árvores */
  const postes: T.PointLight[] = [];
  for (const [x, z] of [[-1.5, 1.25], [1.5, 1.25], [0, -0.45]]) {
    const b = new T.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xffd48a, emissiveIntensity: 0 }); luzes.push({ m: b, forca: 5 });
    unidade.add(malha(new T.CylinderGeometry(0.015, 0.025, 0.95, 8), metal(0x434d55), x, 0.47, z), malha(new T.SphereGeometry(0.055, 14, 10), b, x, 0.97, z));
    const l = new T.PointLight(0xffce85, 0, 3.4, 1.6); l.position.set(x, 0.95, z); unidade.add(l); postes.push(l);
  }
  const verde = (src: string, x: number, z: number, h: number) => { const m = new T.MeshStandardMaterial({ map: tex(src), alphaTest: 0.45, side: T.DoubleSide, roughness: 1, color: 0xffffff }); for (let i = 0; i < 2; i++) { const p = malha(new T.PlaneGeometry(h * 0.62, h).translate(0, h / 2, 0), m, x, 0, z); p.rotation.y = (i * Math.PI) / 2 + 0.4; unidade.add(p); } };
  for (const [x, z, h] of [[-2.55, 0.9, 1.35], [2.6, -0.8, 1.5], [-0.9, -2.55, 1.2], [1.1, -2.6, 1.4], [-2.5, -1.1, 1.1]]) verde(palmeiraUrl, x, z, h);
  for (const [x, z, h] of [[2.55, 0.75, 1], [-1.2, 2.62, 0.8], [1.75, 0.35, 0.7]]) verde(arvoreUrl, x, z, h);

  /* Viatura na rua de contorno: toque para ligar o giroflex */
  const vtr = viatura.novo(), esc = 0.2; vtr.no.scale.setScalar(esc); unidade.add(vtr.no); vtr.lanternas.forEach((l) => { l.visible = false; });
  const giroflex = [0xff2d22, 0x2b6bff].map((cor, i) => { const l = new T.PointLight(cor, 0, 3, 1.4), s = new T.Sprite(new T.SpriteMaterial({ map: vtr.brilho, color: cor, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); s.scale.setScalar(2.4); const x = i ? 0.4 : -0.4, y = vtr.h.A + 0.15; l.position.set(x, y, 0); s.position.set(x, y, 0); vtr.no.add(l, s); return { l, s }; });
  let sirene = false, arco = 0.6, vel = 0.12; alvo(vtr.no, { toque: () => { sirene = !sirene; } });

  /* ---------- Turnos, marcos e agentes ---------- */
  const turnos = new T.Group(), pecas = new T.Group(); cena.add(turnos, pecas);
  const fatias: { m: T.Mesh; mat: T.MeshStandardMaterial }[] = [];
  const angulo = (r: T.Raycaster) => { const p = r.ray.intersectPlane(plano, P); return p ? volta((Math.atan2(p.x, -p.z) / (Math.PI * 2)) * DIA) : null; };
  const quem = (m: number) => { const n = e.nomes.length, d = volta(m - e.inicio); return d < e.duracao || e.duracao >= DIA ? Math.min(Math.max(1, n) - 1, Math.floor(d / (e.duracao / Math.max(1, n)))) : -1; };

  const aro = metal(0xdfe3e6, 0.22);
  const marco = (qual: 'inicio' | 'fim') => {
    const g = new T.Group();
    const corpo = malha(new T.CylinderGeometry(0.4, 0.44, 0.34, 40), aro, 0, 0.17, 0); g.add(corpo);
    const ser = new T.InstancedMesh(new T.BoxGeometry(0.03, 0.26, 0.05), metal(0x8f989f, 0.3), 36), q = new T.Object3D(); for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; q.position.set(Math.sin(a) * 0.425, 0.17, Math.cos(a) * 0.425); q.rotation.y = a; q.updateMatrix(); ser.setMatrixAt(i, q.matrix); } g.add(ser);
    const t = pintar(256, 256, (c) => { c.fillStyle = qual === 'inicio' ? '#1f7a4d' : '#a5302b'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fff'; c.beginPath(); if (qual === 'inicio') { c.moveTo(92, 66); c.lineTo(192, 128); c.lineTo(92, 190); } else c.rect(78, 78, 100, 100); c.fill(); });
    const tampa = malha(new T.CircleGeometry(0.33, 40).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ map: t, roughness: 0.3, clearcoat: 1 }), 0, 0.345, 0); g.add(tampa);
    let sobe = 0;
    alvo(g, { cursor: 'grab', passa: (d) => { sobe = d ? 1 : 0; }, arrasta: (x: Toque) => {
      if (e.vivo) return; const a = angulo(x.raio); if (a === null) return;
      const m = volta(Math.round(a / PASSO) * PASSO), fim = volta(e.inicio + e.duracao);
      if (qual === 'inicio' ? m !== e.inicio && m !== fim : m !== fim && m !== e.inicio) { tocando = false; avisos().aoHorario?.(qual === 'inicio' ? m : e.inicio, qual === 'inicio' ? fim : m); }
    } });
    pecas.add(g); return { g, passo: (dt: number) => { g.scale.setScalar(chega(g.scale.x, 1 + sobe * 0.14, 14, dt)); return Math.abs(g.scale.x - 1 - sobe * 0.14) > 0.002; } };
  };
  const mIni = marco('inicio'), mFim = marco('fim');

  // Ponteiro vermelho da hora real, preso na borda
  const pont = new T.Group(); { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(-0.16, -0.42); s.lineTo(0.16, -0.42); const f = malha(new T.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }).rotateX(-Math.PI / 2), plastico(0xd8362e, 0.35, { clearcoat: 1 })); f.rotation.y = Math.PI; pont.add(f); } pecas.add(pont);

  const placa = (texto: string, n: string) => {
    const w = 680, h = 116, t = pintar(w, h, (c) => { c.font = '700 54px Archivo, sans-serif'; let s = texto; while (c.measureText(s).width > w - 150 && s.length > 3) s = `${s.slice(0, -2).trimEnd()}…`; const lw = Math.min(w, c.measureText(s).width + 138), x = (w - lw) / 2; c.fillStyle = 'rgba(12,18,24,.92)'; c.beginPath(); c.roundRect(x, 6, lw, h - 12, 22); c.fill(); c.fillStyle = `#${ambar.getHexString()}`; c.beginPath(); c.roundRect(x + 12, 18, 80, h - 36, 14); c.fill(); c.fillStyle = '#10171d'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x + 52, h / 2 + 3); c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText(s, x + 108, h / 2 + 3); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(2.9, 0.495, 1); s.position.y = 1.95; s.renderOrder = 5; return s;
  };
  const pedestal = () => malha(new T.CylinderGeometry(0.2, 0.23, 0.06, 32), plastico(0x1b242c, 0.4, { clearcoat: 0.6 }), 0, 0.03, 0);
  interface Boneco { g: T.Group; p: Andante; nome: T.Sprite; i: number; ang: number; raio: number; queda: number; solto: boolean; saida: number; giro: number; tinta: T.MeshStandardMaterial[] }
  let bonecos: Boneco[] = [];
  const corpo = () => { const p = figuras.novo(); p.no.scale.setScalar(TAMANHO); p.no.position.y = 0.06; return p; };
  const caminhante = { g: new T.Group(), p: corpo(), nome: null as T.Sprite | null, texto: '', ciclo: 0, anda: 0, giro: 0, pos: -1, vel: 0, alvo: 0, olha: 0, vai: false, vez: -1 };
  caminhante.g.add(caminhante.p.no, pedestal()); pecas.add(caminhante.g);
  const lanterna = new T.SpotLight(0xfff4d8, 0, 5, 0.42, 0.6, 1.2); lanterna.position.set(0.12, 1.25, -0.1); lanterna.target.position.set(0.1, 0, -2.2); caminhante.g.add(lanterna, lanterna.target);

  // Postos ao redor da unidade: um por agente, a partir do portão. Cada um anda do seu posto até o do próximo.
  const total = () => Math.max(1, e.nomes.length), posto = (k: number) => Math.PI + (k / total()) * Math.PI * 2;
  const naVolta = (r: T.Raycaster) => { const a = angulo(r); return a === null ? null : volta(a - DIA / 2) / DIA; }; // 0 a 1, a partir do portão
  const trilho = (cor: T.Color, op: number, y: number) => { const m = new T.Mesh(new T.RingGeometry(3.88, 3.95, 240, 1, -Math.PI / 2, -Math.PI * 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false })); m.position.y = y; m.userData.fantasma = true; pecas.add(m); return m; };
  trilho(new T.Color(0xffffff), 0.22, 0.318); const feito = trilho(ambar, 1, 0.322);
  const postos = new T.Group(); pecas.add(postos);
  const VERDE = new T.Color(0x2f9e63), feitoTex = pintar(128, 128, (c) => { c.fillStyle = '#2f9e63'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#fff'; c.lineWidth = 15; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(36, 67); c.lineTo(56, 87); c.lineTo(94, 45); c.stroke(); });
  const vira = (de: number, para: number, vel: number, dt: number) => de + Math.atan2(Math.sin(para - de), Math.cos(para - de)) * (1 - Math.exp(-vel * dt));
  /** Roupa própria de quem termina: fica verde e some sem mudar a dos colegas. */
  const tingir = (b: Boneco, verde: number, opaco: number) => {
    if (!b.tinta.length) { if (!verde && opaco === 1) return; b.p.no.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; const k = (m.material as T.MeshStandardMaterial).clone(); k.emissive.copy(VERDE); m.material = k; b.tinta.push(k); }); }
    for (const k of b.tinta) { k.emissiveIntensity = verde * 0.75; k.transparent = opaco < 1; k.opacity = opaco; }
    b.nome.material.color.setRGB(1, 1, 1).lerp(new T.Color(0x7df0ae), verde); b.nome.material.opacity = opaco;
  };
  let ritmo = 0, fecha = 0; // velocidade da simulação e tempo para o último sair
  let pausa = 0; // passagem de serviço: quem chega para, quem recebe sai

  alvo(caminhante.g, { cursor: 'grab', arrasta: (x) => {
    if (e.vivo) return; const v = naVolta(x.raio); if (v === null) return; tocando = false;
    hora = volta(e.inicio + Math.min(v * e.duracao, e.duracao - 0.01)); diz();
  } });
  // Ponteiro da hora mostrada, sobre os turnos
  const mao = new T.Group(); mao.add(malha(new T.BoxGeometry(0.07, 0.07, 1.25), plastico(0xffffff, 0.3, { clearcoat: 1 }), 0, 0, 0), malha(new T.CylinderGeometry(0.13, 0.13, 0.1, 24), plastico(0xffffff, 0.3, { clearcoat: 1 }), 0, 0.02, -0.62)); pecas.add(mao);
  alvo(mao, { cursor: 'grab', arrasta: (x) => {
    if (e.vivo) return; const a = angulo(x.raio); if (a === null) return; tocando = false;
    const d = volta(a - e.inicio); hora = volta(e.inicio + (d <= e.duracao ? Math.min(d, e.duracao - 0.01) : d - e.duracao < DIA - d ? e.duracao - 0.01 : 0)); diz();
  } });

  let dito = '';
  const diz = () => { const i = fecha > 0 && tocando ? -1 : quem(hora), k = `${Math.floor(hora / (tocando ? Math.min(5, e.duracao / 400) : 5))}-${i}-${tocando}`; if (k !== dito) { dito = k; avisos().aoHora?.(hora, i, tocando); } };
  const agora = () => { const i = quem(hora), texto = e.nomes[i] ?? ''; if (texto === caminhante.texto) return; caminhante.texto = texto; if (caminhante.nome) { caminhante.g.remove(caminhante.nome); limpar(caminhante.nome); caminhante.nome = null; } if (texto) { caminhante.nome = placa(texto, String(i + 1)); caminhante.nome.position.y = 2.05; caminhante.g.add(caminhante.nome); } };

  let chave = '', chaveNomes = '', nomeUnidade = '';
  const montar = () => {
    const n = Math.max(1, e.nomes.length), parte = e.duracao / n, vazio = !e.nomes.length;
    const k = `${e.inicio}|${e.duracao}|${n}|${vazio}`;
    if (k !== chave) {
      chave = k; turnos.children.slice().forEach((c) => { turnos.remove(c); limpar(c); }); fatias.length = 0;
      const vao = Math.min(3, parte * 0.1);
      for (let i = 0; i < n; i++) {
        const mat = new T.MeshPhysicalMaterial({ color: vazio ? new T.Color(0x9aa5ad) : ambar.clone().multiplyScalar(i % 2 ? 0.62 : 1), roughness: 0.32, metalness: 0.15, clearcoat: 0.8, clearcoatRoughness: 0.2, transparent: true, opacity: 0.93 });
        const m = malha(anel(i * parte + vao, (i + 1) * parte - vao, R0 + 0.62, R1 + 0.1, 0.09), mat, 0, 0.36, 0); turnos.add(m); fatias.push({ m, mat });
        const idx = i, noTurno = (t: Toque) => { const a = angulo(t.raio); if (a === null) return idx; const d = volta(a - e.inicio); return d < e.duracao ? Math.min(n - 1, Math.floor(d / parte)) : d - e.duracao < DIA - d ? n - 1 : 0; };
        // Puxar a fatia leva o agente dela para outro posto
        alvo(m, { cursor: 'grab', pega: () => { const b = bonecos[idx]; if (b && !e.vivo) { b.solto = true; tocando = false; } }, arrasta: (t) => { const b = bonecos[idx]; if (b?.solto) b.ang = posto(noTurno(t)); }, solta: (t) => { const b = bonecos[idx]; if (!b?.solto) return; b.solto = false; if (t.andou < 7) return; const para = noTurno(t); if (para !== idx) avisos().aoTrocar?.(idx, para); }, toque: (t) => { if (e.vivo) return; const a = angulo(t.raio); if (a !== null) { hora = a; tocando = false; diz(); } }, passa: (d) => { if (!vazio) avisos().aoPassar?.(d ? idx : -1); } });
      }
      postos.children.slice().forEach((c) => { postos.remove(c); limpar(c); });
      for (let i = 0; i < n; i++) { const d = malha(new T.CylinderGeometry(0.3, 0.3, 0.012, 40), new T.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.6 })); d.position.copy(naRua(posto(i), (FORA + DENTRO) / 2, 0.312)); d.castShadow = false; postos.add(d);
        const ok = malha(new T.CircleGeometry(0.29, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: feitoTex, roughness: 0.6 }), 0, 0.008, 0); ok.castShadow = false; ok.visible = false; d.add(ok); }
      const ini = em(e.inicio, 5.42, 0.36), fim = em(e.inicio + e.duracao, 5.42, 0.36); mIni.g.position.copy(ini); mFim.g.position.copy(fim);
    }
    turnos.rotation.y = -(e.inicio / DIA) * Math.PI * 2;
    mIni.g.visible = mFim.g.visible = !e.vivo;
    const kn = e.nomes.join('\u0001');
    if (kn !== chaveNomes) {
      const antigos = chaveNomes ? chaveNomes.split('\u0001') : []; chaveNomes = kn;
      bonecos.forEach((b) => { pecas.remove(b.g); limpar(b.nome); }); 
      const livres = bonecos.map((b) => b.p);
      bonecos = e.nomes.slice(0, 12).map((nome, i) => {
        const p = livres.pop() ?? corpo(), g = new T.Group(), s = placa(nome, String(i + 1)); if (e.nomes.length > 6) s.scale.multiplyScalar(0.76); g.add(p.no, pedestal(), s); pecas.add(g);
        const de = antigos.indexOf(nome);
        const b: Boneco = { g, p, nome: s, i, ang: posto(de >= 0 ? de : i), raio: FORA, queda: de >= 0 || parado ? 0 : 1.6, solto: false, saida: -1, giro: Math.PI - posto(i), tinta: p.no.userData.tinta ??= [] }; tingir(b, 0, 1);
        alvo(g, { cursor: 'grab', passa: (d) => avisos().aoPassar?.(d ? i : -1), pega: () => { if (e.vivo) return; b.solto = true; tocando = false; },
          arrasta: (x) => { if (!b.solto) return; const v = naVolta(x.raio); if (v !== null) b.ang = Math.PI + v * Math.PI * 2; },
          solta: (x) => { if (!b.solto) return; b.solto = false; if (x.andou < 7) return; const para = Math.round(((b.ang - Math.PI) / (Math.PI * 2)) * n) % n; if (para !== i) avisos().aoTrocar?.(i, para); } });
        return b;
      });
      caminhante.texto = '\u0000'; // redesenha a placa
    }
    if (e.unidade !== nomeUnidade) { nomeUnidade = e.unidade; const m = letra.material as T.MeshStandardMaterial; m.map?.dispose(); m.map = pintar(768, 128, (c) => { let f = 92; do { c.font = `800 ${f}px Archivo, sans-serif`; f -= 4; } while (c.measureText(e.unidade).width > 720 && f > 30); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.unidade, 384, 70); }); m.emissiveMap = m.map; m.needsUpdate = true; }
  };

  /* ---------- Luz do dia conforme a hora ---------- */
  const luz = sol(mesa, 0, 10, 0, 2, 7.5), ceu = new T.HemisphereLight(0xbfd8ff, 0x3a3f36, 0.5); cena.add(ceu);
  // Luz de frente, para os rostos e o fardamento não virarem silhueta à noite
  const frente = new T.DirectionalLight(0xdfe9ff, 0.9); frente.position.set(0, 6, 14); cena.add(frente);
  const CLARO = new T.Color(0xfff1d6), POENTE = new T.Color(0xff9a55), LUA = new T.Color(0x8fb2ff);
  const clima = (dt: number) => {
    const h = hora / 60, alt = Math.sin(((h - 6) / 12) * Math.PI), quer = T.MathUtils.smoothstep(alt, -0.18, 0.3);
    dia = dt ? chega(dia, quer, 5, dt) : quer;
    const a = ((h - 6) / 12) * Math.PI, noite = alt < 0;
    luz.position.set(Math.cos(a) * 9 * (noite ? -1 : 1), 3 + Math.abs(alt) * 9, 5);
    luz.color.copy(noite ? LUA : POENTE.clone().lerp(CLARO, T.MathUtils.smoothstep(alt, 0, 0.5))); luz.intensity = noite ? 0.75 : 0.8 + 1.9 * dia;
    ceu.intensity = 0.55 + dia * 0.55; frente.intensity = 1.5 - dia * 1.2; cena.environmentIntensity = 0.2 + dia * 0.35;
    for (const { m, forca } of luzes) m.emissiveIntensity = m.userData.apagada ? 0 : forca * (1 - dia);
    postes.forEach((l) => { l.intensity = 2.6 * (1 - dia); });
    lanterna.intensity = 14 * (1 - dia);
    cv.parentElement?.style.setProperty('--dia', dia.toFixed(2));
    return Math.abs(dia - quer) > 0.004;
  };

  const SAIDA = 3.6; let naAntes = -1;
  mesa.passos.push((dt, t) => {
    let vivo = clima(dt);
    if (e.vivo) hora = Math.abs(hora - e.agora) > 1 ? e.agora : chega(hora, e.agora, 3, dt);
    else if (fecha > 0 && tocando) { fecha -= dt; vivo = true; if (fecha <= 0) { tocando = false; hora = e.inicio; } diz(); }
    else if (pausa > 0 && tocando) { pausa -= dt; ritmo = 0; vivo = true; }
    else if (tocando) {
      // Velocidade de caminhada constante; arranca e freia perto de cada posto.
      const n = total(), d = volta(hora - e.inicio), t = (d / e.duracao) * n, vez = Math.floor(t + 1e-6), falta = (1 - (t - vez)) * (VOLTA / n);
      ritmo = chega(ritmo, Math.min(ANDAR, 0.18 + falta * 2.2), 5, dt);
      const f = d + ((ritmo * dt) / VOLTA) * e.duracao;
      if (f >= e.duracao) { hora = volta(e.inicio + e.duracao - 1e-4); fecha = SAIDA + 0.6; }
      else if (Math.floor((f / e.duracao) * n) > vez) { hora = volta(e.inicio + ((vez + 1) / n) * e.duracao + 1e-4); pausa = 1.5; } // rendeu: o próximo assume
      else hora = volta(e.inicio + f);
      diz(); vivo = true;
    }
    agora();
    // Quem está andando
    const c = caminhante, n = total(), depois = e.vivo && volta(e.agora - e.inicio) >= e.duracao && e.duracao < DIA, acabou = (fecha > 0 && tocando) || depois, na = acabou ? -1 : quem(hora);
    const feitoAte = acabou ? 1 : Math.min(1, volta(hora - e.inicio) / e.duracao), trecho = na < 0 ? 0 : feitoAte * n - na;
    // Na hora real o avanço é de milímetros por segundo. O agente patrulha o trecho em volta do ponto certo:
    // caminha, para, observa e volta. No fim do turno chega ao posto do próximo.
    let pos = feitoAte, andou = 0;
    if (e.vivo && na >= 0 && !parado) {
      const largo = Math.min(2.2, (VOLTA / n) * 0.32) / VOLTA, de = na / n, ate = (na + 1) / n, resta = (1 - trecho) * (e.duracao / n) * 60;
      if (c.vez !== na || Math.abs(c.pos - feitoAte) > largo * 2.5) { c.pos = c.alvo = feitoAte; c.vez = na; c.vel = 0; c.olha = 1.5; c.vai = false; }
      if (resta < ((ate - c.pos) * VOLTA) / ANDAR + 4) { c.alvo = ate; c.olha = 0; } // hora de render o próximo
      if (c.olha > 0) { c.olha -= dt; if (c.olha <= 0) { c.vai = !c.vai; c.alvo = Math.max(de, Math.min(ate, feitoAte + (c.vai ? largo : -largo))); } }
      const falta = (c.alvo - c.pos) * VOLTA, frente = Math.sign(falta);
      c.vel = chega(c.vel, Math.abs(falta) < 0.02 || c.olha > 0 ? 0 : Math.min(ANDAR, 0.15 + Math.abs(falta) * 2), 5, dt);
      andou = c.olha > 0 ? 0 : Math.min(Math.abs(falta), c.vel * dt); c.pos += (andou * frente) / VOLTA;
      if (c.olha <= 0 && Math.abs(falta) < 0.02 && c.alvo !== ate) c.olha = 1.1 + Math.random() * 0.9;
      pos = c.pos;
    } else { andou = Math.abs(feitoAte - c.pos) * VOLTA; c.pos = feitoAte; c.vez = na; if (andou > 0.4) andou = 0; }
    const ang = Math.PI + pos * Math.PI * 2, sentido = e.vivo && na >= 0 && c.alvo < c.pos ? 1 : -1, passo = Math.max(0, Math.min(1, pos * n - Math.max(0, na)));
    c.g.position.copy(naRua(ang, FORA + (DENTRO - FORA) * passo));
    if (naAntes !== na) { // rendição: quem chega fica com a direção em que vinha; quem sai começa de frente para fora
      const b = bonecos[naAntes]; if (b && (acabou || na === naAntes + 1)) { b.saida = parado ? SAIDA : 0; b.giro = c.giro; }
      c.giro = bonecos[na]?.giro ?? -ang - Math.PI / 2; naAntes = na;
    }
    // A perna só mexe com o que foi andado, e o corpo vira antes de sair.
    const anda = dt > 0 && andou / dt > 0.05;
    c.anda = chega(c.anda, anda ? 1 : 0, 6, dt); c.ciclo += andou / PASSADA; if (pausa <= 0.8) c.giro = vira(c.giro, -ang + (sentido * Math.PI) / 2, 5, dt);
    c.g.rotation.y = c.giro; c.p.pose(c.ciclo, c.anda, parado ? 0 : t);
    feito.visible = na >= 0 || acabou; feito.geometry.setDrawRange(0, Math.round(feitoAte * 240) * 6);
    mao.visible = !e.vivo; mao.position.copy(em(hora, RM + 0.05, 0.56)); mao.rotation.y = -(hora / DIA) * Math.PI * 2;
    c.g.visible = !acabou && (!e.vivo || na >= 0);
    // Quem espera a vez
    bonecos.forEach((b) => {
      // Antes da vez espera no seu posto; depois de render o colega fica verde, caminha para a unidade e some.
      const foi = acabou || (na >= 0 && b.i < na);
      if (!foi && b.saida >= 0) { b.saida = -1; tingir(b, 0, 1); b.p.no.rotation.y = 0; }
      if (foi) {
        if (b.saida < 0) b.saida = SAIDA; // já tinha terminado quando a tela abriu
        const s = b.saida = Math.min(SAIDA, b.saida + dt), indo = Math.max(0, Math.min(1, (s - 1.4) / 0.4)), dist = Math.max(0, s - 1.6) * 0.62;
        if (s < SAIDA) { vivo = true; tingir(b, Math.min(1, s / 0.6), 1 - T.MathUtils.smoothstep(s, SAIDA - 0.9, SAIDA)); }
        b.ang = posto(b.i + 1); b.raio = DENTRO; b.g.position.copy(naRua(b.ang, DENTRO - dist)); if (s > 0.9) b.giro = vira(b.giro, -b.ang + Math.PI, 5, dt);
        b.g.rotation.y = b.giro; b.g.visible = s < SAIDA; b.nome.visible = b.g.visible; b.p.pose(dist / PASSADA, indo, t); return;
      }
      const q = posto(b.i), rq = FORA;
      if (b.i === na) { b.ang = ang; b.raio = FORA + (DENTRO - FORA) * passo; }
      else if (!b.solto && (Math.abs(b.ang - q) > 0.002 || Math.abs(b.raio - rq) > 0.002)) { b.ang = chega(b.ang, q, 7, dt); b.raio = chega(b.raio, rq, 7, dt); vivo = true; }
      b.nome.visible = true;
      if (b.queda > 0.002) { b.queda = chega(b.queda, 0, 9, dt); vivo = true; }
      const alto = b.solto ? 0.35 : b.i === e.ativo ? 0.14 : 0; b.g.userData.y = chega(b.g.userData.y ?? 0, alto, 12, dt); if (Math.abs(b.g.userData.y - alto) > 0.003) vivo = true;
      b.g.position.copy(naRua(b.ang, b.raio, RUA + b.g.userData.y + b.queda)); if (b.i !== na) b.giro = vira(b.giro, Math.PI - b.ang, 6, dt); b.g.rotation.y = b.giro;
      b.g.visible = b.solto || b.i !== na; b.p.pose(0, 0, parado ? 0 : t);
    });
    fatias.forEach((f, i) => { const on = e.nomes.length > 0 && (i === e.ativo || i === na), pronto = e.nomes.length > 0 && (acabou || (na >= 0 && i < na)); const sinal = postos.children[i]?.children[0]; if (sinal) sinal.visible = pronto; if (e.nomes.length) f.mat.color.copy(pronto ? VERDE : ambar).multiplyScalar(!pronto && i % 2 ? 0.62 : 1); f.mat.emissive.copy(pronto ? VERDE : ambar); f.mat.emissiveIntensity = chega(f.mat.emissiveIntensity, on ? 0.55 : 0.04, 9, dt); f.m.position.y = chega(f.m.position.y, i === e.ativo ? 0.42 : 0.36, 10, dt); });
    pont.position.copy(em(e.agora, 5.6, 0.4)); pont.rotation.y = -(e.agora / DIA) * Math.PI * 2;
    if (mIni.passo(dt)) vivo = true; if (mFim.passo(dt)) vivo = true;
    // Holofotes: seguem o ponteiro; sem ele, varrem o pátio
    torres.forEach((x, i) => {
      const w = foco ? P.set(foco.x, 0, foco.z) : P.set(Math.sin(t * 0.35 + i * 2.4) * 2.2, 0, Math.cos(t * 0.27 + i * 1.7) * 2.2);
      x.foco.lerp(w, 1 - Math.exp(-5 * dt)); x.farol.target.position.copy(x.foco); x.farol.intensity = x.ligado ? 46 * (1 - dia) : 0;
      const org = new T.Vector3(x.g.position.x, 1.45, x.g.position.z), d = org.distanceTo(x.foco); x.cone.lookAt(x.foco.clone().setY(0.3)); x.cone.scale.set(d * 0.34, d * 0.34, d); x.cone.visible = x.ligado && dia < 0.8; (x.cone.material as T.MeshBasicMaterial).opacity = 0.34 * (1 - dia);
    });
    // Viatura
    vel = chega(vel, sirene ? 0.5 : 0.12, 2, dt); if (!parado) arco += vel * dt; vtr.no.position.set(Math.sin(arco) * 3.33, 0.01, Math.cos(arco) * 3.33); vtr.no.rotation.y = arco - Math.PI / 2; vtr.rodas.forEach((r) => { r.w.rotation.x -= (vel * dt * 3.33) / (vtr.h.raio * esc); });
    giroflex.forEach((q, i) => { const on = sirene && Math.floor(t * 7) % 2 === i ? 1 : 0; q.l.intensity = on * 9; (q.s.material as T.SpriteMaterial).opacity = on; });
    abre = chega(abre, aberto ? 1 : 0, 4, dt); portao.position.x = abre * 1.15; portao.position.z = L - abre * 0.09;
    return vivo || !parado;
  });

  montar(); clima(0); diz(); mesa.acorda(600);
  // Compila antes de mostrar, para a primeira volta não engasgar.
  await mesa.r.compileAsync(cena, mesa.camera);
  return {
    atualizar(novo: EstadoMaquete) { const mudou = novo.inicio !== e.inicio || novo.duracao !== e.duracao; e = novo; if (mudou && !tocando) { hora = e.inicio; fecha = 0; } montar(); diz(); mesa.acorda(700); },
    simular(liga: boolean) { tocando = liga; pausa = liga ? 0.6 : 0; fecha = ritmo = 0; if (liga) hora = e.inicio; diz(); mesa.acorda(700); },
    vista(cima: boolean) { mesa.giro.vaz = 0; mesa.giro.vel = cima ? 1.35 : 0.86; mesa.acorda(900); },
    fechar: mesa.fechar,
  };
}
export type Maquete = Awaited<ReturnType<typeof montarMaquete>>;
