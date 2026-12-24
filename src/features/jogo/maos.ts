import { T, pintar } from '@/features/jogos/tres';
import binoculoImg from '@/assets/jogos3d/mao-binoculo.webp';
import lanternaImg from '@/assets/jogos3d/mao-lanterna.webp';
import radioImg from '@/assets/jogos3d/mao-radio.webp';
import tonfaImg from '@/assets/jogos3d/mao-tonfa.webp';

export type NaMao = 'lanterna' | 'radio' | 'visao' | 'tonfa' | 'escudo' | 'extintor';
/** O que a mão está fazendo agora. */
export interface Pose { qual: NaMao; /** 0 guardada, 1 sacada. */ alto: number; /** Progresso do uso, 0 parado. */ p: number; passo: number; vira: number; aspecto: number; foco: number; combo: number; bloqueio: number; dt: number }
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
/** Golpes de tonfa em três tempos: armar, bater e passar do alvo. Giro na tela, tombo, e deslocamento em frações da tela. */
const GOLPES = [
  { arma: [-0.62, 0.1, 0.1, 0.05], bate: [0.3, -0.35, -0.2, 0.2], passa: [0.6, -0.5, -0.3, 0.2] },
  { arma: [0.62, -0.3, -0.34, 0.04], bate: [-0.18, 0.2, -0.06, 0.09], passa: [-0.6, 0.35, 0.1, 0.05] },
  { arma: [-0.5, 0, -0.02, 0.24], bate: [0.2, 0, -0.16, 0.12], passa: [0.42, 0, -0.2, 0.06] },
] as const;
interface Recorte { src: string; w: number; h: number; /** Para que lado a manga sai da tela. */ lado: 1 | -1; /** Retângulo da ponta da manga e o rumo em que ela continua. */ manga: [number, number, number, number]; rumo: [number, number]; so?: [number, number][] }
const LUVA: [number, number][] = [[284, 352], [292, 323], [352, 321], [366, 300], [352, 272], [362, 252], [402, 252], [476, 298], [512, 384], [632, 468], [632, 640], [430, 640], [404, 520], [380, 492], [290, 400]];
const FOTOS = {
  lanterna: { src: lanternaImg, w: 632, h: 640, lado: 1, manga: [410, 430, 222, 210], rumo: [0.72, 1] }, punho: { src: lanternaImg, w: 632, h: 640, lado: 1, manga: [410, 430, 222, 210], rumo: [0.72, 1], so: LUVA },
  radio: { src: radioImg, w: 537, h: 720, lado: -1, manga: [0, 480, 330, 240], rumo: [-1, 0.72] }, tonfa: { src: tonfaImg, w: 720, h: 688, lado: 1, manga: [480, 470, 240, 218], rumo: [1, 0.86] }, visao: { src: binoculoImg, w: 720, h: 565, lado: 1, manga: [0, 0, 0, 0], rumo: [0, 0] },
} satisfies Record<string, Recorte>;
/** Foto da mão num quadro 1,5 vez maior: a manga continua para fora, e o braço nunca aparece cortado no golpe. */
function recorte(f: Recorte) {
  const W = Math.round(f.w * 1.5), H = Math.round(f.h * 1.5), t = pintar(W, H, () => {}), img = new Image(); t.anisotropy = 8;
  img.onload = () => {
    const c = (t.image as HTMLCanvasElement).getContext('2d')!; c.translate(f.lado < 0 ? f.w * 0.5 : 0, 0); const [x, y, w, h] = f.manga; if (w) for (let s = 420; s > 0; s -= 3) c.drawImage(img, x, y, w, h, x + f.rumo[0] * s, y + f.rumo[1] * s, w, h);
    if (f.so) { c.beginPath(); f.so.forEach(([a, b]) => c.lineTo(a, b)); c.closePath(); c.clip(); } c.drawImage(img, 0, 0); t.needsUpdate = true;
  }; img.src = f.src; return t;
}
const suave = (k: number) => k * k * (3 - 2 * k);

/** As seis ferramentas na mão, em cena própria por cima do jogo: nunca entram na parede. */
export function criarMaos() {
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(52, 1, 0.03, 10);
  const ceu = new T.HemisphereLight(0xb9c8e6, 0x1a1512, 0.85), s = new T.DirectionalLight(0xfff0d8, 2.2), contra = new T.DirectionalLight(0x86a8e8, 1.1); s.position.set(-0.7, 1.3, 0.9); contra.position.set(1, 0.4, -1.2); cena.add(ceu, s, contra);
  const mat = (cor: number, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: cor, roughness: r, metalness: m });
  const preto = mat(0x101215, 0.42), cinza = mat(0x9aa2aa, 0.32, 0.6), peles: T.MeshBasicMaterial[] = [];
  const faz = (geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
  /** Cartão com a foto. `px`, `py` é o ponto da imagem que fica na origem; a largura da foto vale 1. */
  const cartao = (f: Recorte, px: number, py: number) => { const m = new T.MeshBasicMaterial({ map: recorte(f), transparent: true, depthWrite: false, toneMapped: false }), o = new T.Mesh(new T.PlaneGeometry(1.5, (1.5 * f.h) / f.w), m); peles.push(m); o.renderOrder = 5; o.position.set(((f.lado < 0 ? 0.25 : 0.75) * f.w - px) / f.w, (py - 0.75 * f.h) / f.w, 0); const g = new T.Group(); g.add(o); return g; };
  const lanterna = cartao(FOTOS.lanterna, 632, 640), radio = cartao(FOTOS.radio, 0, 720), visao = cartao(FOTOS.visao, 360, 200), tonfa = cartao(FOTOS.tonfa, 720, 688);
  // Rastro do bastão: faixa entre a ponta e o meio, nos últimos quadros.
  const RAS = 8, rp = new Float32Array(RAS * 6), rc = new Float32Array(RAS * 6), gr = new T.BufferGeometry(); gr.setAttribute('position', new T.BufferAttribute(rp, 3)); gr.setAttribute('color', new T.BufferAttribute(rc, 3)); gr.setIndex(Array.from({ length: RAS - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
  const rastro = new T.Mesh(gr, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false })); rastro.frustumCulled = false; const pontas: [T.Vector3, T.Vector3][] = [];

  /* Escudo */
  const escudo = new T.Group(); {
    const R = 0.95, A = 0.74, H = 0.86, plastico = new T.MeshPhysicalMaterial({ color: 0xbcd3e8, transparent: true, opacity: 0.15, roughness: 0.08, clearcoat: 1, side: T.DoubleSide, depthWrite: false }), arco = (alt: number, raio: number, m: T.Material, y: number) => faz(new T.CylinderGeometry(raio, raio, alt, 40, 1, true, Math.PI - A / 2, A), m, 0, y, R), borda = mat(0x14171c, 0.5); borda.side = T.DoubleSide; escudo.add(arco(H, R, plastico, 0), arco(0.03, R - 0.004, borda, H / 2), arco(0.03, R - 0.004, borda, -H / 2), arco(0.13, R + 0.004, borda, 0.2));
    for (const q of [-1, 1]) escudo.add(faz(new T.BoxGeometry(0.022, H, 0.022), borda, Math.sin((q * A) / 2) * R, 0, R - Math.cos(A / 2) * R));
    const t = pintar(512, 96, (c) => { c.fillStyle = '#14171c'; c.fillRect(0, 0, 512, 96); c.fillStyle = '#e9eef4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 54px Archivo, Arial, sans-serif'; c.fillText('SOCIOEDUCATIVO', 256, 50, 480); }); escudo.add(faz(new T.PlaneGeometry(0.52, 0.098), new T.MeshBasicMaterial({ map: t }), 0, 0.2, 0.062));
    escudo.add(faz(new T.CylinderGeometry(0.0165, 0.0165, 0.26, 18), preto, 0.03, -0.1, 0.12)); for (const y of [-0.22, 0.02]) escudo.add(faz(new T.BoxGeometry(0.035, 0.025, 0.12), preto, 0.03, y, 0.065)); { const p = cartao(FOTOS.punho, 372, 375); p.scale.setScalar(0.42); p.position.set(0.03, -0.1, 0.15); p.rotation.z = -0.24; escudo.add(p); }
  }
  /* Extintor */
  const extintor = new T.Group(); {
    const verm = new T.MeshPhysicalMaterial({ color: 0xc0181f, roughness: 0.25, clearcoat: 1 }), perfil = [[0, -0.42], [0.07, -0.42], [0.078, -0.4], [0.078, -0.09], [0.066, -0.045], [0.03, -0.02], [0.022, 0.01], [0, 0.01]].map(([x, y]) => new T.Vector2(x, y)), tubo = new T.Group(); tubo.position.set(0.25, -0.2, -0.72); tubo.rotation.set(0.12, 0, -0.1);
    tubo.add(new T.Mesh(new T.LatheGeometry(perfil, 40), verm), faz(new T.BoxGeometry(0.05, 0.035, 0.06), cinza, 0, 0.025, 0), faz(new T.BoxGeometry(0.028, 0.012, 0.17), preto, 0, 0.06, 0.05, 0.12), faz(new T.BoxGeometry(0.026, 0.01, 0.15), preto, 0, 0.022, 0.055, -0.05));
    const rot = pintar(256, 256, (c) => { c.fillStyle = '#f2efe6'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#b5161d'; c.fillRect(0, 0, 256, 70); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 44px Archivo, Arial, sans-serif'; c.fillText('PÓ ABC', 128, 52); c.fillStyle = '#1b1d21'; c.font = '800 88px Archivo, Arial, sans-serif'; c.fillText('6 kg', 128, 170); }); tubo.add(faz(new T.CylinderGeometry(0.0795, 0.0795, 0.16, 24, 1, true, -0.9, 1.8), new T.MeshStandardMaterial({ map: rot, roughness: 0.5 }), 0, -0.2, 0)); extintor.add(tubo);
    { const p = cartao(FOTOS.punho, 372, 375); p.scale.setScalar(0.36); p.position.set(0.262, -0.15, -0.6); p.children.forEach((o) => ((o as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>).material.depthTest = false)); extintor.add(p); }
    // Mão esquerda: a mesma foto espelhada, com o difusor na ponta
    extintor.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0.23, -0.17, -0.74), V(0.13, -0.17, -0.84), V(0.02, -0.33, -0.82), V(-0.09, -0.37, -0.72), V(-0.107, -0.28, -0.68)]), 40, 0.0125, 10), preto));
    const p = cartao(FOTOS.lanterna, 372, 375); p.scale.set(-0.36, 0.36, 1); p.position.set(-0.105, -0.235, -0.66); p.children.forEach((o) => ((o as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>).material.side = T.DoubleSide)); extintor.add(p);
    const fora = Object.assign(mat(0x17191d, 0.42), { side: T.DoubleSide, transparent: true }), bico = new T.Group(); bico.position.set(-0.07, -0.165, -0.655); bico.rotation.set(0.5, -0.28, 0); for (const o of [faz(new T.CylinderGeometry(0.052, 0.03, 0.17, 30, 1, true), fora, 0, 0, -0.08, -Math.PI / 2), faz(new T.CircleGeometry(0.03, 26), fora, 0, 0, 0.005), faz(new T.TorusGeometry(0.03, 0.004, 8, 28), fora, 0, 0, 0.004), faz(new T.CylinderGeometry(0.014, 0.017, 0.05, 18), fora, -0.004, -0.02, 0.01, 0.4)]) { o.renderOrder = 6; bico.add(o); } extintor.add(bico);
  }
  const tudo: Record<NaMao, T.Group> = { lanterna, radio, visao, tonfa, escudo, extintor }; Object.values(tudo).forEach((g) => { g.visible = false; cena.add(g); }); cena.add(rastro);
  let cx = 0, cy = 0, cr = 0, tempo = 0;
  return {
    cena, camera,
    /** Acompanha a luz do lugar, para a mão não brilhar no escuro. */
    clarear(k: number) { ceu.intensity = 0.3 + k * 0.6; s.intensity = 0.7 + k * 1.6; contra.intensity = 0.4 + k * 0.7; for (const q of peles) q.color.setScalar(0.5 + Math.min(1, k) * 0.42); },
    pose({ qual, alto, p, passo, vira, aspecto, foco, combo, bloqueio, dt }: Pose) {
      for (const [n, g] of Object.entries(tudo)) g.visible = n === qual; tempo += dt;
      camera.aspect = aspecto; camera.fov = aspecto < 1 ? 68 : 50; camera.updateProjectionMatrix();
      // A mão tem peso: atrasa em relação ao passo e à virada.
      const m = 1 - Math.exp(-dt * 10); cx += (passo * 0.009 - vira * 0.016 - cx) * m; cy += (-Math.abs(passo) * 0.011 + Math.sin(tempo * 1.5) * 0.0025 - cy) * m; cr += (-vira * 0.035 + passo * 0.012 - cr) * m;
      const e = 1 - (1 - alto) ** 3, cai = (1 - e) * 0.62, g = tudo[qual], pe = aspecto < 1, D = 0.5, H = 2 * D * Math.tan((camera.fov * Math.PI) / 360), W = H * aspecto, chao = -H * (pe ? 0.42 : 0.56);
      // Fotos medidas pela tela, com o braço saindo pelo canto
      if (qual === 'lanterna') { const c = p > 0 ? Math.sin(p * Math.PI) : 0, l = pe ? W * 0.62 : Math.min(W * 0.46, H * 0.66); g.scale.setScalar(l * (1 + foco * 0.05 - c * 0.03)); g.position.set(W * 0.51 + cx * 1.4 - foco * 0.012, chao + cy * 1.4 - cai + foco * 0.012, -D); g.rotation.set(0, 0, cr - (1 - e) * 0.5 + c * 0.03); }
      else if (qual === 'radio') { const v = p > 0 ? Math.min(1, p * 9, (1 - p) * 9) : 0, k = suave(v), l = pe ? W * 0.56 : Math.min(W * 0.36, H * 0.56); g.scale.setScalar(l * (1 + k * 0.1)); g.position.set(-W * (pe ? 0.5 : 0.45) + cx * 1.4 + k * W * 0.03, chao + cy * 1.4 - cai + k * H * 0.07, -D); g.rotation.set(0, 0, cr + (1 - e) * 0.5 - k * 0.07 + (v === 1 ? Math.sin(tempo * 17) * 0.004 : 0)); }
      else if (qual === 'visao') { const k = suave(Math.max(0, Math.min(1, (alto - 0.35) / 0.6))), l = pe ? W * 0.95 : Math.min(W * 0.8, H * 1.05); g.scale.setScalar(l * (0.8 + k * 1.1)); g.position.set(cx * (1 - k), -H * (0.62 - k * 0.62) + cy - (1 - Math.min(1, alto * 2.6)) * 0.4, -D); g.rotation.set(0, 0, cr * (1 - k)); g.visible = alto < 0.93; }
      else if (qual === 'tonfa') {
        const q = GOLPES[combo % 3], r = [0, 0, 0, 0], l = pe ? W * 0.74 : Math.min(W * 0.52, H * 0.78); let frente = 0;
        for (let i = 0; i < 4; i++) r[i] = p <= 0 ? 0 : p < 0.26 ? q.arma[i] * suave(p / 0.26) : p < 0.42 ? q.arma[i] + (q.bate[i] - q.arma[i]) * ((p - 0.26) / 0.16) ** 1.7 : p < 0.58 ? q.bate[i] + (q.passa[i] - q.bate[i]) * (1 - (1 - (p - 0.42) / 0.16) ** 2) : q.passa[i] * (1 - suave((p - 0.58) / 0.42));
        if (p > 0) frente = p < 0.26 ? -0.08 * suave(p / 0.26) : p < 0.42 ? -0.08 + 0.3 * ((p - 0.26) / 0.16) : 0.22 * (1 - suave(Math.min(1, (p - 0.42) / 0.5)));
        g.scale.setScalar(l * (1 + frente)); g.position.set(W * 0.51 + cx * 1.4 + r[2] * W * 0.8, chao + cy * 1.4 - cai + r[3] * H * 0.8, -D); g.rotation.set(0, r[1], r[0] + cr - (1 - e) * 0.6);
      }
      else if (qual === 'escudo') { const soco = p > 0 ? (p < 0.18 ? -0.35 * suave(p / 0.18) : p < 0.36 ? -0.35 + 1.35 * ((p - 0.18) / 0.18) : 1 - suave((p - 0.36) / 0.64)) : 0, b = bloqueio; g.position.set((aspecto < 1 ? -0.02 : -0.13) + cx + soco * 0.09 + Math.sin(tempo * 70) * b * 0.012, -0.13 + cy - cai * 1.25 + soco * 0.05, -0.92 - soco * 0.3 + b * 0.16); g.rotation.set(soco * -0.14 + (1 - e) * 0.5 + b * 0.16, 0.16 - soco * 0.16, 0.05 + cr + b * 0.05); }
      else { const j = p > 0 ? Math.min(1, p * 8, (1 - p) * 5) : 0; g.position.set((aspecto < 1 ? -0.06 : 0.1) + cx + j * Math.sin(tempo * 83) * 0.003, 0.02 + cy - cai * 1.25 + j * Math.sin(tempo * 67) * 0.002, 0.02 + j * 0.035); g.rotation.set((1 - e) * 0.4 + j * 0.02, -vira * 0.03, cr * 0.6); }
      // Rastro só enquanto o bastão corta o ar.
      const corta = qual === 'tonfa' && p > 0.24 && p < 0.66; if (corta) { g.updateMatrixWorld(true); pontas.unshift([V(-0.965, 0.92, 0).applyMatrix4(g.matrixWorld), V(-0.75, 0.75, 0).applyMatrix4(g.matrixWorld)]); if (pontas.length > RAS) pontas.pop(); } else if (pontas.length) pontas.pop();
      rastro.visible = pontas.length > 1; if (rastro.visible) { for (let i = 0; i < RAS; i++) { const [a, b] = pontas[Math.min(i, pontas.length - 1)], f = i < pontas.length ? (1 - i / RAS) ** 2 * 0.045 : 0; a.toArray(rp, i * 6); b.toArray(rp, i * 6 + 3); rc.set([f * 0.85, f * 0.93, f, 0, 0, 0], i * 6); } gr.attributes.position.needsUpdate = gr.attributes.color.needsUpdate = true; }
      return true;
    },
    fechar() { cena.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const k of ([] as T.Material[]).concat(m.material ?? [])) { (k as T.MeshStandardMaterial).map?.dispose(); k.dispose(); } }); },
  };
}
