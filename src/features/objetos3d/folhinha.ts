import { T, pintar } from '@/features/jogos/tres';
import { TEAM_COLORS, TEAM_KEYS, type TeamKey } from '@/lib/teamColors';
import { TEAM_NAME, teamOn } from '@/components/landing/schedule';
import { alvo, bloco, calmo, chega, criarMesa, lerp, malha, metal, plastico, sol } from './palco';

export interface EstadoFolhinha {
  /** Mês na folha da frente, contado a partir do mês de hoje. */
  desloc: number;
  hoje: { y: number; m: number; d: number };
  equipe: TeamKey;
  /** Dia sob o marcador vermelho. */
  marcado: { y: number; m: number; d: number };
}
export interface AvisosFolhinha { aoMes: (desloc: number) => void; aoMarcar: (y: number, m: number, d: number) => void; aoEquipe: (t: TeamKey) => void }

const L = 6.4, A = 6.2, W = 1536, H = Math.round((W * A) / L), TOPO = 0.335; // parte da foto
const MARG = 0.045, GRADE = 0.436; // grade, em fração da folha
/** Altura da linha: o mês sempre ocupa a folha inteira. */
const linha = (y: number, m: number) => 0.545 / Math.ceil((new Date(Date.UTC(y, m, 1)).getUTCDay() + new Date(Date.UTC(y, m + 1, 0)).getUTCDate()) / 7);
const COLUNA = (1 - MARG * 2) / 7;
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const PASSO = 28; // tiras da folha

/** Folhinha de mesa: vire a folha com o dedo, corra o marcador vermelho até um dia e escolha a equipe pela braçadeira. */
export async function montarFolhinha(cv: HTMLCanvasElement, avisos: () => AvisosFolhinha, fotos: Record<TeamKey, string>, primeiro: EstadoFolhinha) {
  await document.fonts?.ready;
  const carrega = (s: string) => new Promise<HTMLImageElement | null>((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });
  const imgs = Object.fromEntries(await Promise.all(TEAM_KEYS.map(async (t) => [t, await carrega(fotos[t])]))) as Record<TeamKey, HTMLImageElement | null>;
  const mesa = criarMesa(cv, { fov: 27, dist: 19, centro: [0, 2.3, 0.9], el: 0.27, az: 0, azLim: 1.15, elLim: [0.06, 1.05], aspecto: 1.02, reflexo: 0.42 });
  const { cena } = mesa, parado = calmo(); let e = primeiro;

  /* Mesa de madeira e luz de janela */
  const madeira = pintar(1024, 512, (c) => { c.fillStyle = '#5b3b25'; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 900; i++) { const y = Math.random() * 512; c.strokeStyle = `rgba(${Math.random() > 0.5 ? '30,16,8' : '150,100,62'},${Math.random() * 0.16})`; c.lineWidth = 0.6 + Math.random() * 1.8; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(300, y + Math.random() * 16 - 8, 700, y + Math.random() * 16 - 8, 1024, y); c.stroke(); } });
  const tampo = malha(new T.CylinderGeometry(7.4, 7.5, 0.34, 96), new T.MeshPhysicalMaterial({ map: madeira, roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.3 }), 0, -0.17, 0.8); cena.add(tampo);
  sol(mesa, -6, 11, 8, 2.05, 9, 0xfff3df); const contra = new T.DirectionalLight(0x9fc4ff, 0.9); contra.position.set(7, 4, 3); cena.add(contra);

  /* Suporte de papelão e arame */
  const INCL = 0.24, bloco3 = new T.Group(); bloco3.position.set(0, 0.1, 1.75); bloco3.rotation.x = -INCL; cena.add(bloco3);
  const papelao = plastico(0x1d3a52, 0.75); bloco3.add(malha(bloco(L + 0.3, A + 0.5, 0.1, 0.12, 0.03), papelao, 0, (A + 0.5) / 2, -0.12));
  const tras = malha(bloco(L + 0.3, A + 0.5, 0.1, 0.12, 0.03), papelao, 0, 0, 0); { const g = new T.Group(), topoY = Math.cos(INCL) * (A + 0.5) + 0.1, topoZ = 1.75 - Math.sin(INCL) * (A + 0.5); g.position.set(0, topoY, topoZ - 0.12); g.rotation.x = INCL; tras.position.set(0, -(A + 0.5) / 2, -0.03); g.add(tras); cena.add(g); }
  const Y0 = A + 0.12; // linha do arame, no plano do suporte
  const n = 34, espira = new T.InstancedMesh(new T.TorusGeometry(0.17, 0.022, 8, 22), metal(0xd6dbdf, 0.25), n), q = new T.Object3D(); espira.castShadow = true; for (let i = 0; i < n; i++) { q.position.set(-L / 2 + 0.25 + (i * (L - 0.5)) / (n - 1), Y0 + 0.08, 0.02); q.rotation.set(0, Math.PI / 2 + 0.12, 0); q.updateMatrix(); espira.setMatrixAt(i, q.matrix); } bloco3.add(espira);

  /* Folhas pintadas */
  const pinta = (c: CanvasRenderingContext2D, desloc: number) => {
    const base = new Date(Date.UTC(e.hoje.y, e.hoje.m + desloc, 1)), y = base.getUTCFullYear(), m = base.getUTCMonth(), dias = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), ini = base.getUTCDay();
    const cor = TEAM_COLORS[e.equipe]; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#f7f3e9'; c.fillRect(0, 0, W, H);
    const im = imgs[e.equipe], fh = H * TOPO; if (im) { const k = Math.max(W / im.width, fh / im.height), w = im.width * k, h = im.height * k; c.save(); c.beginPath(); c.rect(0, 0, W, fh); c.clip(); c.drawImage(im, (W - w) / 2, (fh - h) * 0.22, w, h); const g = c.createLinearGradient(0, fh * 0.4, 0, fh); g.addColorStop(0, 'rgba(8,16,24,0)'); g.addColorStop(1, 'rgba(8,16,24,.82)'); c.fillStyle = g; c.fillRect(0, 0, W, fh); c.restore(); }
    c.fillStyle = cor.hex; c.fillRect(0, fh, W, 12);
    c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '780 132px Archivo, sans-serif'; c.fillText(MESES[m], W * MARG, fh - 44); c.textAlign = 'right'; c.font = '600 84px Archivo, sans-serif'; c.fillText(String(y), W * (1 - MARG), fh - 46);
    c.textAlign = 'center'; c.font = '680 46px Archivo, sans-serif'; ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].forEach((d, i) => { c.fillStyle = i ? '#4b5a63' : '#b3362e'; c.fillText(d, W * (MARG + COLUNA * (i + 0.5)), H * 0.418); });
    const cw = W * COLUNA, ch = H * linha(y, m);
    for (let d = 1; d <= dias; d++) {
      const k = ini + d - 1, x = W * MARG + (k % 7) * cw, yy = H * GRADE + Math.floor(k / 7) * ch, t = teamOn(y, m, d), minha = t === e.equipe, tc = TEAM_COLORS[t], ontem = desloc === 0 && d < e.hoje.d;
      c.globalAlpha = ontem ? 0.6 : 1; c.beginPath(); c.roundRect(x + 5, yy + 5, cw - 10, ch - 10, 14); c.fillStyle = minha ? tc.hex : '#ebe5d6'; c.fill();
      c.fillStyle = minha ? tc.onAccent : k % 7 ? '#17252e' : '#b3362e'; c.textAlign = 'left'; c.font = `${minha ? 800 : 660} 74px Archivo, sans-serif`; c.fillText(String(d), x + 20, yy + 76);
      c.textAlign = 'right'; c.font = '660 38px Archivo, sans-serif'; c.fillStyle = minha ? tc.onAccent : '#53626b'; c.fillText(TEAM_NAME[t], x + cw - 18, yy + ch - 22); if (!minha) { c.fillStyle = tc.hex; c.beginPath(); c.arc(x + cw - 32, yy + 32, 11, 0, 7); c.fill(); }
      if (desloc === 0 && d === e.hoje.d) { c.strokeStyle = '#17252e'; c.lineWidth = 7; c.beginPath(); c.roundRect(x + 8, yy + 8, cw - 16, ch - 16, 12); c.stroke(); }
      c.globalAlpha = 1;
    }
    c.fillStyle = '#cfc7b4'; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(W * (0.25 / L + (i * (1 - 0.5 / L)) / (n - 1)), 22, 9, 0, 7); c.fill(); }
  };
  interface Folha { m: T.Mesh; c: CanvasRenderingContext2D; t: T.CanvasTexture; g: T.PlaneGeometry; des: number; chave: string }
  const folha = (z: number): Folha => {
    const k = document.createElement('canvas'); k.width = W; k.height = H; const c = k.getContext('2d')!, t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const g = new T.PlaneGeometry(L, A, 1, PASSO), m = malha(g, new T.MeshStandardMaterial({ map: t, color: 0xe2e2e2, roughness: 0.92, envMapIntensity: 0.55, side: T.DoubleSide })); m.position.set(0, 0, z); m.frustumCulled = false; bloco3.add(m); return { m, c, t, g, des: 0, chave: '' };
  };
  const pilha = malha(new T.BoxGeometry(L - 0.02, A - 0.02, 0.07), plastico(0xe9e3d4, 0.9), 0, Y0 - A / 2, -0.03); bloco3.add(pilha);
  let atual = folha(0.03), solta = folha(0.045);
  const repinta = (f: Folha, des: number) => { const k = `${des}|${e.equipe}|${e.hoje.d}|${e.hoje.m}`; if (f.chave === k) return; f.chave = k; f.des = des; pinta(f.c, des); f.t.needsUpdate = true; };
  /** Curva a folha em volta do arame: 0 pousada, 1 virada para trás. A ponta puxa primeiro. */
  const curva = (f: Folha, p: number) => {
    const pos = f.g.attributes.position, ds = A / PASSO, FIM = Math.PI * 2 - INCL * 2 - 0.16; let y = Y0, z = 0;
    for (let i = 0; i <= PASSO; i++) {
      const s = i / PASSO, a = FIM * T.MathUtils.smootherstep(T.MathUtils.clamp(p * 1.55 - (1 - s) * 0.55 * Math.sin(Math.PI * Math.min(1, p * 1.02)) , 0, 1), 0, 1);
      if (i) { y -= Math.cos(a) * ds; z += Math.sin(a) * ds; }
      for (const l of [0, 1]) { pos.setY(i * 2 + l, y); pos.setZ(i * 2 + l, z + (p > 0.98 ? -0.06 : 0)); }
    }
    pos.needsUpdate = true; f.g.computeVertexNormals();
  };

  /* Marcador vermelho que corre pela folha */
  const marca = new T.Group(); { const w = L * COLUNA - 0.02, h = A * 0.109 + 0.02, s = new T.Shape(); const r = (x: number, y: number, p: T.Shape | T.Path) => { p.moveTo(-x, -y); p.lineTo(x, -y); p.lineTo(x, y); p.lineTo(-x, y); p.closePath(); }; r(w / 2 + 0.05, h / 2 + 0.05, s); const f = new T.Path(); r(w / 2 - 0.035, h / 2 - 0.035, f); s.holes.push(f);
    const pl = plastico(0xe02b20, 0.25, { clearcoat: 1, transparent: true, opacity: 0.93 }); marca.add(malha(new T.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 3 }), pl)); const pega = malha(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0.05); pega.castShadow = false; marca.add(pega); bloco3.add(marca); }
  const casa = (d: { y: number; m: number; d: number }) => { const k = new Date(Date.UTC(d.y, d.m, 1)).getUTCDay() + d.d - 1; return { x: L * (MARG + COLUNA * ((k % 7) + 0.5) - 0.5), y: Y0 - A * (GRADE + linha(d.y, d.m) * (Math.floor(k / 7) + 0.5)), k: linha(d.y, d.m) / 0.109 }; };
  const diaEm = (x: number, y: number) => { const base = new Date(Date.UTC(e.hoje.y, e.hoje.m + atual.des, 1)), c = Math.floor((x / L + 0.5 - MARG) / COLUNA), l = Math.floor(((Y0 - y) / A - GRADE) / linha(base.getUTCFullYear(), base.getUTCMonth())), d = l * 7 + c - base.getUTCDay() + 1; return c >= 0 && c < 7 && l >= 0 && d >= 1 && d <= new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate() ? { y: base.getUTCFullYear(), m: base.getUTCMonth(), d } : null; };
  const noPlano = (r: T.Raycaster) => { bloco3.updateMatrixWorld(); const inv = bloco3.matrixWorld.clone().invert(), o = r.ray.origin.clone().applyMatrix4(inv), d = r.ray.direction.clone().transformDirection(inv), t = (0.05 - o.z) / d.z; return o.addScaledVector(d, t); };
  let puxando = false; const mp = { x: 0, y: 0, k: 1 };
  alvo(marca, { cursor: 'grab', pega: () => { puxando = true; }, arrasta: (t) => { const p = noPlano(t.raio), d = diaEm(p.x, p.y); mp.x = T.MathUtils.clamp(p.x, -L / 2, L / 2); mp.y = T.MathUtils.clamp(p.y, 0.2, Y0); if (d && (d.d !== e.marcado.d || d.m !== e.marcado.m || d.y !== e.marcado.y)) avisos().aoMarcar(d.y, d.m, d.d); }, solta: () => { puxando = false; } });

  /* Virar a folha arrastando */
  let vira: { p: number; alvo: number; sentido: 1 | -1; mao: boolean } | null = null, puxo = 0;
  const comeca = (s: 1 | -1) => { if (vira || atual.des + s < 0 || atual.des + s > 12) return false; repinta(solta, s > 0 ? atual.des : atual.des - 1); if (s > 0) repinta(atual, atual.des + 1); solta.m.visible = true; vira = { p: s > 0 ? 0 : 1, alvo: s > 0 ? 1 : 0, sentido: s, mao: false }; curva(solta, vira.p); return true; };
  const arrasta = (dy: number) => { puxo -= dy; if (!vira && Math.abs(puxo) > 5) { if (comeca(puxo > 0 ? 1 : -1)) vira!.mao = true; } if (vira?.mao) vira.p = T.MathUtils.clamp(vira.sentido > 0 ? puxo / 330 : 1 + puxo / 330, 0, 1); };
  const larga = () => { puxo = 0; if (vira?.mao) { vira.mao = false; vira.alvo = vira.sentido > 0 ? (vira.p > 0.16 ? 1 : 0) : vira.p < 0.84 ? 0 : 1; } };
  const gesto = { cursor: 'grab', arrasta: (t: { dy: number }) => arrasta(t.dy), solta: larga };
  const ligar = (f: Folha) => alvo(f.m, { ...gesto, toque: (t) => { if (vira) return; const p = noPlano(t.raio), d = diaEm(p.x, p.y); if (d) avisos().aoMarcar(d.y, d.m, d.d); } });
  ligar(atual); ligar(solta);

  /* Braçadeiras das equipes sobre a mesa */
  const pan = pintar(128, 128, (c) => { c.fillStyle = '#808080'; c.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) { c.fillStyle = (x + y) % 8 ? '#a2a2a2' : '#5e5e5e'; c.fillRect(x, y, 4, 2); c.fillRect(x + 1, y + 2, 2, 2); } }); pan.wrapS = pan.wrapT = T.RepeatWrapping; pan.repeat.set(1.6, 1.6);
  const patches = TEAM_KEYS.map((t, i) => {
    const c = TEAM_COLORS[t], s = new T.Shape(); s.moveTo(-0.62, 0.68); s.lineTo(0.62, 0.68); s.lineTo(0.62, -0.32); s.lineTo(0, -0.78); s.lineTo(-0.62, -0.32); s.closePath();
    const g = new T.Group(); g.add(malha(new T.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.035, bevelSegments: 4 }), new T.MeshStandardMaterial({ color: c.hex, roughness: 0.92, bumpMap: pan, bumpScale: 2.4 })));
    const f = malha(new T.PlaneGeometry(1.3, 1.5), new T.MeshStandardMaterial({ transparent: true, roughness: 0.9, map: pintar(260, 300, (x) => { x.strokeStyle = c.onAccent; x.lineWidth = 6; x.setLineDash([15, 10]); x.beginPath(); x.moveTo(22, 28); x.lineTo(238, 28); x.lineTo(238, 206); x.lineTo(130, 286); x.lineTo(22, 206); x.closePath(); x.stroke(); x.fillStyle = c.onAccent; x.font = '800 142px Archivo, sans-serif'; x.textAlign = 'center'; x.fillText(TEAM_NAME[t][0], 130, 186); }) }), 0, -0.03, 0.142); f.castShadow = false; g.add(f);
    const k = new T.Group(); k.position.set(-2.85 + i * 1.9, 0.1, 4.3); k.rotation.x = -Math.PI / 2 + 0.5; k.add(g); cena.add(k); let passa = 0;
    alvo(k, { cursor: 'pointer', toque: () => avisos().aoEquipe(t), passa: (d) => { passa = d ? 1 : 0; } });
    return (dt: number) => { const alto = (t === e.equipe ? 0.62 : 0) + passa * 0.16; k.position.y = chega(k.position.y, 0.42 + alto * 0.4, 11, dt); const r = -Math.PI / 2 + 0.5 + alto * 0.95; k.rotation.x = chega(k.rotation.x, r, 11, dt); return Math.abs(k.rotation.x - r) > 0.003; };
  });

  /* Caneca de café quente */
  const caneca = new T.Group(); caneca.position.set(4.95, 0, 2.6); { const p = [[0, 0], [0.62, 0], [0.7, 0.06], [0.72, 0.2], [0.72, 1.42], [0.69, 1.46], [0.65, 1.42], [0.65, 0.2], [0, 0.16]].map(([x, y]) => new T.Vector2(x, y)), lou = plastico(0x17324f, 0.22, { clearcoat: 1 }); caneca.add(malha(new T.LatheGeometry(p, 56), lou)); const al = malha(new T.TorusGeometry(0.4, 0.085, 14, 30, Math.PI * 1.15), lou, 0.68, 0.76, 0); al.rotation.z = -Math.PI * 0.575; caneca.add(al); const caf = malha(new T.CircleGeometry(0.65, 48).rotateX(-Math.PI / 2), plastico(0x24120a, 0.12, { clearcoat: 1 }), 0, 1.24, 0); caneca.add(caf); caneca.rotation.y = 0.7; cena.add(caneca); }
  const fumT = pintar(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const vapor = Array.from({ length: 6 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: fumT, transparent: true, depthWrite: false, opacity: 0 })); caneca.add(s); return { s, f: i / 6 }; });
  let agita = 0; alvo(caneca, { cursor: 'pointer', toque: () => { agita = 1; } });
  const caneta = new T.Group(); caneta.position.set(-4.9, 0.12, 2.9); caneta.rotation.set(0, 0.5, 0); { const c1 = malha(new T.CylinderGeometry(0.1, 0.1, 2, 20).rotateX(Math.PI / 2), plastico(0x15191d, 0.3, { clearcoat: 1 })), p1 = malha(new T.ConeGeometry(0.1, 0.34, 20).rotateX(Math.PI / 2), metal(0xd9b45a, 0.25), 0, 0, 1.17), t1 = malha(new T.CylinderGeometry(0.115, 0.115, 0.9, 20).rotateX(Math.PI / 2), plastico(0x1f4d7a, 0.3, { clearcoat: 1 }), 0, 0, -0.75); caneta.add(c1, p1, t1, malha(new T.BoxGeometry(0.04, 0.03, 0.8), metal(0xd9b45a, 0.25), 0, 0.13, -0.72)); cena.add(caneta); }

  repinta(atual, e.desloc); solta.m.visible = false; curva(atual, 0); { const c = casa(e.marcado); marca.position.set(c.x, c.y, 0.1); }
  mesa.passos.push((dt, t) => {
    let vivo = false;
    if (vira) {
      if (!vira.mao) { const v = dt * (parado ? 9 : 1.35); vira.p = vira.alvo > vira.p ? Math.min(vira.alvo, vira.p + v) : Math.max(vira.alvo, vira.p - v); }
      curva(solta, vira.mao ? vira.p : lerp(vira.p, T.MathUtils.smoothstep(vira.p, 0, 1), 0.6)); vivo = true;
      if (!vira.mao && vira.p === vira.alvo) {
        const foi = vira.sentido > 0 ? vira.alvo === 1 : vira.alvo === 0, de = vira.sentido; vira = null;
        if (de > 0) { if (!foi) repinta(atual, atual.des - 1); solta.m.visible = false; }
        else if (foi) { [atual, solta] = [solta, atual]; atual.m.position.z = 0.03; solta.m.position.z = 0.045; curva(atual, 0); solta.m.visible = false; } else solta.m.visible = false;
        if (foi && atual.des !== e.desloc) avisos().aoMes(atual.des);
      }
    } else if (atual.des !== e.desloc) { comeca(e.desloc > atual.des ? 1 : -1); vivo = true; }
    const mes = (e.marcado.y - e.hoje.y) * 12 + e.marcado.m - e.hoje.m, c = puxando ? mp : casa(e.marcado); marca.visible = mes === atual.des && !vira;
    const alto = puxando ? 0.3 : 0.07; marca.scale.y = c.k; marca.position.x = chega(marca.position.x, c.x, 16, dt); marca.position.y = chega(marca.position.y, c.y, 16, dt); marca.position.z = chega(marca.position.z, alto, 14, dt); if (Math.abs(marca.position.x - c.x) + Math.abs(marca.position.y - c.y) + Math.abs(marca.position.z - alto) > 0.004) vivo = true;
    for (const p of patches) if (p(dt)) vivo = true;
    agita = chega(agita, 0, 1.4, dt); caneca.rotation.z = Math.sin(t * 16) * 0.05 * agita;
    if (!parado) { for (const v of vapor) { const f = (t * (0.13 + agita * 0.15) + v.f) % 1; v.s.position.set(Math.sin(f * 5 + v.f * 9) * 0.16, 1.4 + f * 1.9, 0); v.s.scale.setScalar(0.45 + f * 0.95); (v.s.material as T.SpriteMaterial).opacity = Math.sin(f * Math.PI) * (0.17 + agita * 0.2); } vivo = true; }
    return vivo;
  });
  mesa.acorda(600); await mesa.r.compileAsync(cena, mesa.camera);
  return {
    atualizar(novo: EstadoFolhinha) { e = novo; if (!vira) repinta(atual, atual.des); mesa.acorda(700); },
    fechar: mesa.fechar,
  };
}
export type Folhinha = Awaited<ReturnType<typeof montarFolhinha>>;
