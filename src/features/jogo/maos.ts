import { T, pintar } from '@/features/jogos/tres';
import { manga, maoFechada } from '@/features/jogos/luva';

export type NaMao = 'lanterna' | 'radio' | 'visao' | 'tonfa' | 'escudo' | 'extintor';
/** O que a mão está fazendo agora. */
export interface Pose { qual: NaMao; /** 0 guardada, 1 sacada. */ alto: number; /** Progresso do uso, 0 parado. */ p: number; passo: number; vira: number; aspecto: number; foco: number; combo: number; bloqueio: number; dt: number }
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
/** Golpes de tonfa: armar, bater e passar do alvo. Rotações do braço em torno do ombro. */
const GOLPES = [
  { arma: [0.42, -0.62, -0.62], bate: [-0.42, 0.62, 0.72], passa: [-0.62, 0.95, 0.95] },
  { arma: [0.16, 0.78, 0.86], bate: [-0.3, -0.18, -0.35], passa: [-0.36, -0.66, -0.72] },
  { arma: [0.98, -0.12, -0.2], bate: [-0.5, 0.16, 0.16], passa: [-0.86, 0.2, 0.22] },
] as const;
const suave = (k: number) => k * k * (3 - 2 * k);

/** As seis ferramentas na mão, em cena própria por cima do jogo: nunca entram na parede. */
export function criarMaos() {
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(52, 1, 0.03, 10);
  const ceu = new T.HemisphereLight(0xb9c8e6, 0x1a1512, 0.85), s = new T.DirectionalLight(0xfff0d8, 2.2), contra = new T.DirectionalLight(0x86a8e8, 1.1); s.position.set(-0.7, 1.3, 0.9); contra.position.set(1, 0.4, -1.2); cena.add(ceu, s, contra);
  const mat = (cor: number, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: cor, roughness: r, metalness: m });
  const trama = pintar(64, 64, (c) => { for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) { const v = 120 + ((x + y) % 4 ? 40 : 0) + Math.random() * 50; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, y, 2, 2); } }); trama.wrapS = trama.wrapT = T.RepeatWrapping; trama.repeat.set(9, 16);
  const luva = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, color: new T.Color(1.7, 1.7, 1.75) }), farda = new T.MeshStandardMaterial({ color: 0x223765, roughness: 0.92, bumpMap: trama, bumpScale: 1.2 }), preto = mat(0x101215, 0.42), fosco = mat(0x1b1e23, 0.7), cinza = mat(0x9aa2aa, 0.32, 0.6);
  const faz = (geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
  const geoMao = maoFechada();
  /** Mão fechada: para onde aponta o polegar, para onde vão os dedos, e o cotovelo de onde vem o braço. */
  const mao = (g: T.Object3D, lado: 'D' | 'E', em: T.Vector3, polegar: T.Vector3, dedos: T.Vector3, cotovelo: T.Vector3) => {
    const e = lado === 'D' ? -1 : 1, x = polegar.clone().normalize().multiplyScalar(e), y = dedos.clone().addScaledVector(x, -dedos.dot(x)).normalize(), z = x.clone().cross(y), m = new T.Mesh(geoMao, luva); m.position.copy(em); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); m.scale.x = e; g.add(m);
    const pulso = V(0, -0.054, 0.078).applyQuaternion(m.quaternion).add(em); g.add(manga(pulso, cotovelo, farda, 0.034));
  };

  /* Lanterna tática: corpo recartilhado, cabeça com aletas e lente */
  const lanterna = new T.Group(); {
    const t = new T.Group(); t.rotation.x = -Math.PI / 2; lanterna.add(t); const perfil = [[0, -0.1], [0.014, -0.1], [0.0165, -0.096], [0.0165, -0.07], [0.0145, -0.068], [0.0145, 0.055], [0.017, 0.058], [0.018, 0.075], [0.026, 0.092], [0.0275, 0.096], [0.0275, 0.128], [0.025, 0.131], [0.022, 0.128]].map(([x, y]) => new T.Vector2(x, y));
    t.add(new T.Mesh(new T.LatheGeometry(perfil, 32), fosco), faz(new T.CylinderGeometry(0.022, 0.022, 0.002, 28), new T.MeshBasicMaterial({ color: 0xfff4d8, toneMapped: false }), 0, 0.126)); for (let i = 0; i < 4; i++) t.add(faz(new T.TorusGeometry(0.0275, 0.0016, 6, 30), preto, 0, 0.1 + i * 0.008, 0, Math.PI / 2)); for (let i = 0; i < 9; i++) t.add(faz(new T.TorusGeometry(0.0147, 0.0009, 5, 24), preto, 0, -0.055 + i * 0.012, 0, Math.PI / 2)); t.add(faz(new T.CylinderGeometry(0.006, 0.006, 0.006, 14), mat(0xb5522a, 0.6), 0, 0.066, 0.018, Math.PI / 2));
    mao(lanterna, 'D', V(0, 0, 0.02), V(0, 0, -1), V(-0.82, 0.57, 0), V(0.3, -0.36, 0.3));
  }
  /* Rádio HT */
  const radio = new T.Group(), led = new T.MeshBasicMaterial({ color: 0x35e08a, toneMapped: false }); {
    const visor = pintar(128, 80, (c) => { c.fillStyle = '#b9d08a'; c.fillRect(0, 0, 128, 80); c.fillStyle = '#1d2a12'; c.font = '800 34px monospace'; c.fillText('CH 01', 12, 36); c.font = '700 20px monospace'; c.fillText('CENTRAL', 14, 64); });
    const caixa = (w: number, h: number, d: number) => { const q = new T.Shape(), a = w / 2 - 0.006, b = h / 2 - 0.006, r = 0.006; q.absarc(a, b, r, 0, 1.5708); q.absarc(-a, b, r, 1.5708, 3.1416); q.absarc(-a, -b, r, 3.1416, 4.7124); q.absarc(a, -b, r, 4.7124, 6.2832); return new T.ExtrudeGeometry(q, { depth: d - 0.006, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -d / 2 + 0.003); };
    radio.add(faz(caixa(0.058, 0.15, 0.034), fosco, 0, 0.028, 0), faz(new T.PlaneGeometry(0.038, 0.022), new T.MeshBasicMaterial({ map: visor }), 0, 0.078, 0.0176), faz(new T.CylinderGeometry(0.0055, 0.007, 0.15, 12), preto, -0.018, 0.178, 0), faz(new T.CylinderGeometry(0.008, 0.009, 0.016, 14), preto, 0.012, 0.112, 0), faz(new T.SphereGeometry(0.003, 8, 8), led, 0.024, 0.098, 0.016)); for (let i = 0; i < 6; i++) radio.add(faz(new T.BoxGeometry(0.036, 0.0022, 0.002), preto, 0, 0.056 - i * 0.0055, 0.0178));
    mao(radio, 'E', V(0, -0.012, -0.004), V(0, 1, 0), V(0.25, 0, -1), V(-0.2, -0.42, 0.34));
  }
  /* Binóculo de visão noturna */
  const visao = new T.Group(); {
    for (const q of [-1, 1]) visao.add(faz(new T.CylinderGeometry(0.024, 0.027, 0.14, 26), fosco, q * 0.036, 0, 0, Math.PI / 2), faz(new T.TorusGeometry(0.025, 0.004, 8, 26), preto, q * 0.036, 0, 0.072), faz(new T.CircleGeometry(0.021, 24), new T.MeshBasicMaterial({ color: 0x1d5a34 }), q * 0.036, 0, 0.0715), faz(new T.CylinderGeometry(0.03, 0.03, 0.03, 26), preto, q * 0.036, 0, -0.062, Math.PI / 2)); visao.add(faz(new T.BoxGeometry(0.05, 0.03, 0.06), fosco, 0, 0.012, 0));
    mao(visao, 'E', V(-0.062, -0.006, 0), V(0, 0, 1), V(0.3, 0.95, 0), V(-0.34, -0.36, 0.2)); mao(visao, 'D', V(0.062, -0.006, 0), V(0, 0, 1), V(-0.3, 0.95, 0), V(0.34, -0.36, 0.2));
  }
  /* Tonfa: o braço inteiro gira pelo ombro */
  const tonfa = new T.Group(), arma = new T.Group(); {
    const perfil = [[0, -0.13], [0.013, -0.13], [0.0165, -0.124], [0.0165, 0.44], [0.0145, 0.452], [0, 0.455]].map(([x, y]) => new T.Vector2(x, y)), borracha = mat(0x141619, 0.34); arma.add(new T.Mesh(new T.LatheGeometry(perfil, 26), borracha), faz(new T.CylinderGeometry(0.0145, 0.0145, 0.1, 18), borracha, 0.0, 0.085, -0.05, Math.PI / 2), faz(new T.SphereGeometry(0.02, 18, 14), borracha, 0, 0.085, -0.1)); for (const y of [-0.05, -0.035, 0.05, 0.4]) arma.add(faz(new T.TorusGeometry(0.0166, 0.0016, 6, 26), cinza, 0, y, 0, Math.PI / 2));
    arma.position.set(-0.08, 0.36, -0.46); arma.rotation.set(-0.42, 0.1, 0.24); tonfa.add(arma); const qa = new T.Quaternion().setFromEuler(arma.rotation); mao(tonfa, 'D', arma.position.clone(), V(0, 1, 0).applyQuaternion(qa), V(-0.45, 0.1, -1), V(0.12, 0.02, -0.06)); tonfa.position.set(0.26, -0.54, -0.1);
  }
  // Rastro do bastão: faixa entre a ponta e o meio, nos últimos quadros.
  const RAS = 8, rp = new Float32Array(RAS * 6), rc = new Float32Array(RAS * 6), gr = new T.BufferGeometry(); gr.setAttribute('position', new T.BufferAttribute(rp, 3)); gr.setAttribute('color', new T.BufferAttribute(rc, 3)); gr.setIndex(Array.from({ length: RAS - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
  const rastro = new T.Mesh(gr, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false })); rastro.frustumCulled = false; const pontas: [T.Vector3, T.Vector3][] = [];

  /* Escudo */
  const escudo = new T.Group(); {
    const R = 0.95, A = 0.74, H = 0.86, plastico = new T.MeshPhysicalMaterial({ color: 0xbcd3e8, transparent: true, opacity: 0.15, roughness: 0.08, clearcoat: 1, side: T.DoubleSide, depthWrite: false }), arco = (alt: number, raio: number, m: T.Material, y: number) => faz(new T.CylinderGeometry(raio, raio, alt, 40, 1, true, Math.PI - A / 2, A), m, 0, y, R), borda = mat(0x14171c, 0.5); borda.side = T.DoubleSide; escudo.add(arco(H, R, plastico, 0), arco(0.03, R - 0.004, borda, H / 2), arco(0.03, R - 0.004, borda, -H / 2), arco(0.13, R + 0.004, borda, 0.2));
    for (const q of [-1, 1]) escudo.add(faz(new T.BoxGeometry(0.022, H, 0.022), borda, Math.sin((q * A) / 2) * R, 0, R - Math.cos(A / 2) * R));
    // Do lado de dentro o letreiro aparece espelhado, como no escudo de verdade.
    const t = pintar(512, 96, (c) => { c.fillStyle = '#14171c'; c.fillRect(0, 0, 512, 96); c.fillStyle = '#e9eef4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 54px Archivo, Arial, sans-serif'; c.fillText('SOCIOEDUCATIVO', 256, 50, 480); }); escudo.add(faz(new T.PlaneGeometry(0.52, 0.098), new T.MeshBasicMaterial({ map: t }), 0, 0.2, 0.062));
    escudo.add(faz(new T.CylinderGeometry(0.0155, 0.0155, 0.2, 18), preto, 0.03, -0.1, 0.12, 0, 0, Math.PI / 2)); for (const x of [-0.07, 0.13]) escudo.add(faz(new T.BoxGeometry(0.025, 0.035, 0.12), preto, x, -0.1, 0.065)); mao(escudo, 'D', V(0.03, -0.1, 0.12), V(-1, 0, 0), V(0, 1, 0.1), V(0.24, -0.5, 0.46));
  }
  /* Extintor */
  const extintor = new T.Group(); {
    const verm = new T.MeshPhysicalMaterial({ color: 0xc0181f, roughness: 0.25, clearcoat: 1 }), perfil = [[0, -0.42], [0.07, -0.42], [0.078, -0.4], [0.078, -0.09], [0.066, -0.045], [0.03, -0.02], [0.022, 0.01], [0, 0.01]].map(([x, y]) => new T.Vector2(x, y)), tubo = new T.Group(); tubo.position.set(0.25, -0.2, -0.72); tubo.rotation.set(0.12, 0, -0.1);
    tubo.add(new T.Mesh(new T.LatheGeometry(perfil, 40), verm), faz(new T.BoxGeometry(0.05, 0.035, 0.06), cinza, 0, 0.025, 0), faz(new T.BoxGeometry(0.028, 0.012, 0.17), preto, 0, 0.06, 0.05, 0.12), faz(new T.BoxGeometry(0.026, 0.01, 0.15), preto, 0, 0.022, 0.055, -0.05));
    const rot = pintar(256, 256, (c) => { c.fillStyle = '#f2efe6'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#b5161d'; c.fillRect(0, 0, 256, 70); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 44px Archivo, Arial, sans-serif'; c.fillText('PÓ ABC', 128, 52); c.fillStyle = '#1b1d21'; c.font = '800 88px Archivo, Arial, sans-serif'; c.fillText('6 kg', 128, 170); }); tubo.add(faz(new T.CylinderGeometry(0.0795, 0.0795, 0.16, 24, 1, true, -0.9, 1.8), new T.MeshStandardMaterial({ map: rot, roughness: 0.5 }), 0, -0.2, 0)); extintor.add(tubo);
    mao(extintor, 'D', V(0.255, -0.155, -0.655), V(0, 0, 1), V(-0.8, 0.5, 0), V(0.52, -0.5, -0.3));
    extintor.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0.23, -0.17, -0.74), V(0.12, -0.2, -0.86), V(0, -0.33, -0.8), V(-0.04, -0.28, -0.66), V(-0.03, -0.21, -0.74)]), 40, 0.0125, 10), preto)); const bico = new T.Group(); bico.position.set(-0.03, -0.2, -0.76); bico.rotation.set(0.05, -0.05, 0); bico.add(faz(new T.CylinderGeometry(0.0165, 0.0165, 0.16, 16), preto, 0, 0, 0, Math.PI / 2), faz(new T.CylinderGeometry(0.043, 0.019, 0.19, 22, 1, true), Object.assign(mat(0x14161a, 0.4), { side: T.DoubleSide }), 0, 0, -0.17, -Math.PI / 2)); extintor.add(bico); mao(extintor, 'E', V(-0.03, -0.2, -0.76), V(0, 0, -1), V(0.82, 0.57, 0), V(-0.32, -0.5, -0.36));
  }
  const tudo: Record<NaMao, T.Group> = { lanterna, radio, visao, tonfa, escudo, extintor }; Object.values(tudo).forEach((g) => { g.visible = false; cena.add(g); }); cena.add(rastro);
  let cx = 0, cy = 0, cr = 0, tempo = 0;
  return {
    cena, camera,
    /** Acompanha a luz do lugar, para a mão não brilhar no escuro. */
    clarear(k: number) { ceu.intensity = 0.3 + k * 0.6; s.intensity = 0.7 + k * 1.6; contra.intensity = 0.4 + k * 0.7; },
    pose({ qual, alto, p, passo, vira, aspecto, foco, combo, bloqueio, dt }: Pose) {
      for (const [n, g] of Object.entries(tudo)) g.visible = n === qual; tempo += dt;
      camera.aspect = aspecto; camera.fov = aspecto < 1 ? 68 : 50; camera.updateProjectionMatrix();
      // A mão tem peso: atrasa em relação ao passo e à virada.
      const m = 1 - Math.exp(-dt * 10); cx += (passo * 0.009 - vira * 0.016 - cx) * m; cy += (-Math.abs(passo) * 0.011 + Math.sin(tempo * 1.5) * 0.0025 - cy) * m; cr += (-vira * 0.035 + passo * 0.012 - cr) * m;
      const e = 1 - (1 - alto) ** 3, cai = (1 - e) * 0.62, g = tudo[qual], aperta = aspecto < 1 ? 0.62 : 1;
      if (qual === 'lanterna') { const c = p > 0 ? Math.sin(p * Math.PI) : 0; g.position.set(0.21 * aperta + cx - foco * 0.03, -0.165 + cy - cai + foco * 0.018, -0.46 - foco * 0.05 + c * 0.012); g.rotation.set(0.05 + (1 - e) * 0.7 - foco * 0.02 + c * 0.05, 0.14 - vira * 0.05, cr); }
      else if (qual === 'radio') { const v = p > 0 ? Math.min(1, p * 9, (1 - p) * 9) : 0, k = suave(v); g.position.set(-0.17 * aperta + cx + k * 0.05, -0.17 + cy - cai + k * 0.085, -0.42 + k * 0.07); g.rotation.set(0.1 + (1 - e) * 0.5 - k * 0.12, 0.32 - k * 0.12, 0.1 + cr - k * 0.16 + (v === 1 ? Math.sin(tempo * 17) * 0.005 : 0)); led.color.setHex(p > 0 ? 0xff4a3a : 0x35e08a); }
      else if (qual === 'visao') { const k = suave(Math.max(0, Math.min(1, (alto - 0.4) / 0.6))); g.position.set(cx * (1 - k), -0.2 + k * 0.2 + cy * (1 - k) - (1 - Math.min(1, alto * 2.4)) * 0.4, -0.42 + k * 0.28); g.rotation.set((1 - k) * 0.35, 0, 0); g.visible = alto < 0.93; }
      else if (qual === 'tonfa') {
        const q = GOLPES[combo % 3], r = [0, 0, 0]; let frente = 0;
        for (let i = 0; i < 3; i++) r[i] = p <= 0 ? 0 : p < 0.26 ? q.arma[i] * suave(p / 0.26) : p < 0.42 ? q.arma[i] + (q.bate[i] - q.arma[i]) * ((p - 0.26) / 0.16) ** 1.7 : p < 0.58 ? q.bate[i] + (q.passa[i] - q.bate[i]) * (1 - (1 - (p - 0.42) / 0.16) ** 2) : q.passa[i] * (1 - suave((p - 0.58) / 0.42));
        if (p > 0) frente = p < 0.26 ? -0.07 * suave(p / 0.26) : p < 0.42 ? -0.07 + 0.2 * ((p - 0.26) / 0.16) : 0.13 * (1 - suave(Math.min(1, (p - 0.42) / 0.5)));
        g.position.set(0.27 * aperta + cx, -0.56 + cy - cai, -0.08 - frente); g.rotation.set(r[0] + (1 - e) * 0.5, r[1], r[2] + cr);
      }
      else if (qual === 'escudo') { const soco = p > 0 ? (p < 0.18 ? -0.35 * suave(p / 0.18) : p < 0.36 ? -0.35 + 1.35 * ((p - 0.18) / 0.18) : 1 - suave((p - 0.36) / 0.64)) : 0, b = bloqueio; g.position.set((aspecto < 1 ? -0.02 : -0.13) + cx + soco * 0.09 + Math.sin(tempo * 70) * b * 0.012, -0.13 + cy - cai * 1.25 + soco * 0.05, -0.92 - soco * 0.3 + b * 0.16); g.rotation.set(soco * -0.14 + (1 - e) * 0.5 + b * 0.16, 0.16 - soco * 0.16, 0.05 + cr + b * 0.05); }
      else { const j = p > 0 ? Math.min(1, p * 8, (1 - p) * 5) : 0; g.position.set((aspecto < 1 ? -0.06 : 0.1) + cx + j * Math.sin(tempo * 83) * 0.003, 0.02 + cy - cai * 1.25 + j * Math.sin(tempo * 67) * 0.002, 0.02 + j * 0.035); g.rotation.set((1 - e) * 0.4 + j * 0.02, -vira * 0.03, cr * 0.6); }
      // Rastro só enquanto o bastão corta o ar.
      const corta = qual === 'tonfa' && p > 0.24 && p < 0.66; if (corta) { g.updateMatrixWorld(true); pontas.unshift([V(0, 0.45, 0).applyMatrix4(arma.matrixWorld), V(0, 0.33, 0).applyMatrix4(arma.matrixWorld)]); if (pontas.length > RAS) pontas.pop(); } else if (pontas.length) pontas.pop();
      rastro.visible = pontas.length > 1; if (rastro.visible) { for (let i = 0; i < RAS; i++) { const [a, b] = pontas[Math.min(i, pontas.length - 1)], f = i < pontas.length ? (1 - i / RAS) ** 2 * 0.1 : 0; a.toArray(rp, i * 6); b.toArray(rp, i * 6 + 3); rc.set([f * 0.85, f * 0.93, f, 0, 0, 0], i * 6); } gr.attributes.position.needsUpdate = gr.attributes.color.needsUpdate = true; }
      return true;
    },
    fechar() { cena.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const k of ([] as T.Material[]).concat(m.material ?? [])) { (k as T.MeshStandardMaterial).map?.dispose(); k.dispose(); } }); trama.dispose(); },
  };
}
