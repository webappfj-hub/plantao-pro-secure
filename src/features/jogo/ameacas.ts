import fugaUrl from '@/assets/jogos3d/fuga.glb?url';
import fuga2Url from '@/assets/jogos3d/fuga2.glb?url';
import { T, molde, pintar, type Pessoa } from '@/features/jogos/tres';
import { AGENTES, criarAgente, fecharCintura } from '@/features/jogos/personagens';
import { play } from '@/features/jogos/sfx';
import { distances, type Cell, type Level } from './maze';

/** O que a noite reserva em cada nível. */
export type Evento = 'vulto' | 'criatura' | 'fuga';
export function eventosDaNoite(n: number): Evento[] {
  const vultos = Math.min(5, 1 + Math.floor(n / 3)), criaturas = Math.min(5, 1 + Math.floor(n / 4)), fugas = Math.min(3, 1 + Math.floor(n / 7)), fila: Evento[] = [];
  for (let i = 0; i < Math.max(vultos, criaturas, fugas); i++) { if (i < vultos) fila.push('vulto'); if (i < fugas) fila.push('fuga'); if (i < criaturas) fila.push('criatura'); }
  return fila;
}

export type Golpe = 'tonfa' | 'escudo' | 'extintor';
/** Alcance em células, abertura (cosseno), dano, empurrão e segundos de tontura. */
const GOLPES: Record<Golpe, { alcance: number; abre: number; dano: number; vulto: number; empurra: number; tonto: number }> = {
  tonfa: { alcance: 1.2, abre: 0.5, dano: 1, vulto: 1, empurra: 3.4, tonto: 0.45 },
  escudo: { alcance: 1.35, abre: 0.35, dano: 1, vulto: 0.5, empurra: 7.5, tonto: 1.3 },
  extintor: { alcance: 3.2, abre: 0.84, dano: 1, vulto: 2, empurra: 2.4, tonto: 2.4 },
};

interface Mal { tipo: 'vulto' | 'criatura'; x: number; y: number; vx: number; vy: number; hp: number; max: number; estado: 'caca' | 'arma' | 'tonto' | 'some'; t: number; espera: number; olha: number; flash: number; ciclo: number; nasce: number; g: T.Group; barra: T.Sprite; fundo: T.Sprite; pinta: (dt: number, tempo: number) => void; morre: (k: number) => void; alto: number }
interface Interno { x: number; y: number; estado: 'corre' | 'conduz' | 'entra'; impulso: number; olha: number; ciclo: number; t: number; g: T.Group; p: Pessoa | null }
export interface Placar { vida: number; abates: number; conduzidos: number; fugiram: number; fugas: number }

interface Contexto {
  cena: T.Scene; level: Level; CEL: number; ALT: number;
  me: { x: number; y: number; a: number };
  /** Portas do pavilhão, com a célula do corredor à frente de cada uma. */
  portas: { x: number; z: number; ry: number; ix: number; iy: number }[];
  falar: (t: string, s?: number) => void;
  /** Batida, dor e bloqueio mexem na tela e no som. */
  sentir: (q: 'dor' | 'bloqueio' | 'acerto') => void;
  carga: (parte: number) => void;
  defende: () => boolean;
}

export function criarAmeacas({ cena, level, CEL, ALT, me, portas, falar, sentir, carga, defende }: Contexto) {
  const { wall, w, h } = level, px = (c: number) => c * CEL;
  const solido = (x: number, y: number) => wall[Math.floor(y)]?.[Math.floor(x)] !== false;
  const placar: Placar = { vida: 5, abates: 0, conduzidos: 0, fugiram: 0, fugas: 0 };
  const fila = eventosDaNoite(level.n), folga = Math.min(15, (level.battery * 0.62) / fila.length);
  let relogio = 0, proximo = 6, ativo = true, dor = 0;
  const males: Mal[] = [], moldes: { fuga?: { novo: () => Pessoa }; interno?: { novo: () => Pessoa } } = {};
  let interno: Interno | null = null;

  /* ---------- Alojamento: de onde o interno sai e para onde volta ---------- */
  const daSaida = distances(wall, level.exit);
  const porta = [...portas].filter((p) => Math.hypot(p.ix - level.exit.x, p.iy - level.exit.y) > 3).sort((a, b) => daSaida[b.iy][b.ix] - daSaida[a.iy][a.ix])[0] ?? portas[0];
  const casa: Cell = porta ? { x: porta.ix, y: porta.iy } : level.start, daCasa = distances(wall, casa);
  const luzCasa = new T.PointLight(0x5aa9ff, 1.3, 5, 1.7);
  if (porta) {
    const nx = Math.sin(porta.ry), nz = Math.cos(porta.ry);
    const t = pintar(640, 128, (c) => { c.fillStyle = '#1b4f8f'; c.fillRect(0, 0, 640, 128); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 78px Archivo, Arial, sans-serif'; c.fillText('ALOJAMENTO', 320, 68, 600); });
    const s = new T.Mesh(new T.PlaneGeometry(1.2, 0.24), new T.MeshBasicMaterial({ map: t, toneMapped: false })); s.position.set(porta.x + nx * 0.08, 2.5, porta.z + nz * 0.08); s.rotation.y = porta.ry; cena.add(s);
    luzCasa.position.set(porta.x + nx * 0.7, 2.2, porta.z + nz * 0.7); cena.add(luzCasa);
  }

  /* ---------- Partículas: faíscas, cinza e pó do extintor ---------- */
  const N = 260, pos = new Float32Array(N * 3).fill(-50), cor = new Float32Array(N * 3), vel = new Float32Array(N * 3), vida = new Float32Array(N), base = new Float32Array(N * 3); let cursor = 0;
  const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.BufferAttribute(pos, 3)); gp.setAttribute('color', new T.BufferAttribute(cor, 3));
  const pingo = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const po = new T.Points(gp, new T.PointsMaterial({ map: pingo, size: 0.24, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); po.frustumCulled = false; cena.add(po);
  const solta = (x: number, y: number, z: number, c: T.Color, n: number, forca: number, dir?: T.Vector3) => {
    for (let k = 0; k < n; k++) {
      const i = cursor = (cursor + 1) % N, j = i * 3, r = () => (Math.random() - 0.5) * 2;
      pos[j] = x; pos[j + 1] = y; pos[j + 2] = z; vida[i] = 0.5 + Math.random() * 0.5;
      vel[j] = (dir ? dir.x * forca : 0) + r() * forca * (dir ? 0.17 : 1); vel[j + 1] = (dir ? dir.y * forca : forca * 0.4) + r() * forca * (dir ? 0.14 : 0.7); vel[j + 2] = (dir ? dir.z * forca : 0) + r() * forca * (dir ? 0.17 : 1);
      base[j] = c.r; base[j + 1] = c.g; base[j + 2] = c.b;
    }
  };
  const CIANO = new T.Color(0x7fe0ff), BRASA = new T.Color(0xff5a1c), CLARO = new T.Color(0x8d97a3), VERDE = new T.Color(0x4dffa0);

  // Uma luz só, que acompanha a ameaça mais próxima: criar luzes no meio do jogo trava a cena.
  const luzMal = new T.PointLight(0x7fe0ff, 0, 6, 1.6); cena.add(luzMal);

  const barras = () => {
    const f = new T.Sprite(new T.SpriteMaterial({ color: 0x0a0d12, transparent: true, opacity: 0.8, depthWrite: false })), b = new T.Sprite(new T.SpriteMaterial({ color: 0xff5340, depthWrite: false, toneMapped: false }));
    f.scale.set(0.62, 0.075, 1); b.center.set(0, 0.5); b.scale.set(0.58, 0.045, 1); f.renderOrder = 4; b.renderOrder = 5; return { f, b };
  };

  /* ---------- Vulto: véu translúcido, atravessa paredes ---------- */
  const veu = (() => {
    const p: T.Vector2[] = []; for (let i = 0; i <= 26; i++) { const k = i / 26; p.push(k < 0.28 ? new T.Vector2(Math.sin((k / 0.28) * Math.PI * 0.5) * 0.24, 1.86 - (1 - Math.cos((k / 0.28) * Math.PI * 0.5)) * 0.27) : new T.Vector2(0.24 + Math.sin(((k - 0.28) / 0.72) * 1.35) * 0.2, 1.59 - ((k - 0.28) / 0.72) * 1.42)); }
    return new T.LatheGeometry(p, 40);
  })();
  const braco = new T.CylinderGeometry(0.035, 0.085, 0.62, 10, 6).rotateX(-Math.PI / 2).translate(0, 0, -0.31);
  const novoVulto = () => {
    const g = new T.Group(), un = { t: { value: Math.random() * 9 }, some: { value: 1 }, dano: { value: 0 } };
    const m = new T.ShaderMaterial({
      uniforms: un, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'uniform float t; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec3 p = position; float baixo = smoothstep(1.5, .15, p.y); float a = atan(p.z, p.x); p.xz *= 1. + baixo * (.16 * sin(a * 5. + t * 2.4) + .07 * sin(a * 11. - t * 3.7)); p.y += baixo * .12 * sin(a * 7. + t * 3.); p.x += baixo * .13 * sin(t * 1.7 + p.y * 3.); vP = p; vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float t; uniform float some; uniform float dano; varying vec3 vN; varying vec3 vV; varying vec3 vP; float h(vec3 p){ return fract(sin(dot(floor(p * 26.), vec3(12.9, 78.2, 37.7))) * 43758.5); } void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.7); float fio = .5 + .5 * sin(vP.y * 13. - t * 2.6 + sin(vP.x * 9.) * 1.6); float n = h(vP); if (n < some) discard; float beira = smoothstep(.16, 0., n - some) * step(.01, some); vec3 c = mix(vec3(.10, .26, .36), vec3(.72, .95, 1.), f) + fio * .05; c = mix(c, vec3(1., .72, .3), clamp(dano + beira, 0., 1.)); float a = (.2 + f * .72) * smoothstep(.1, .75, vP.y) + dano * .3; gl_FragColor = vec4(c * 1.25, clamp(a, 0., 1.)); }',
    });
    g.add(new T.Mesh(veu, m));
    for (const q of [-1, 1]) { const b = new T.Mesh(braco, m); b.position.set(q * 0.27, 1.32, -0.05); b.rotation.set(0.12, q * -0.16, 0); g.add(b); }
    const preto = new T.MeshBasicMaterial({ color: 0x02060a, transparent: true }), brasa = new T.MeshBasicMaterial({ color: 0xff3b28, toneMapped: false, transparent: true });
    for (const q of [-1, 1]) { const o = new T.Mesh(new T.SphereGeometry(0.052, 14, 12), preto), i = new T.Mesh(new T.SphereGeometry(0.017, 10, 8), brasa); o.scale.set(0.9, 1.35, 0.5); o.position.set(q * 0.085, 1.68, -0.2); i.position.set(q * 0.083, 1.675, -0.228); g.add(o, i); }
    const boca = new T.Mesh(new T.SphereGeometry(0.06, 14, 12), preto); boca.scale.set(0.75, 1.7, 0.4); boca.position.set(0, 1.5, -0.225); g.add(boca);
    return { g, alto: 2.1, pinta: (o: Mal, dt: number) => { un.t.value += dt * (o.estado === 'tonto' ? 0.4 : 1); un.dano.value = o.flash; if (o.estado !== 'some') un.some.value = Math.max(0, un.some.value - dt * 1.1); boca.scale.y = o.estado === 'arma' ? 2.6 : 1.7 + Math.sin(un.t.value * 2) * 0.2; }, morre: (k: number) => { un.some.value = k; preto.opacity = brasa.opacity = 1 - k; } };
  };

  /* ---------- Criatura: corpo articulado, chifres, garras e olhos em brasa ---------- */
  const chifre = (() => { const c = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(0.06, 0.08, 0.01), new T.Vector3(0.09, 0.19, -0.02), new T.Vector3(0.06, 0.29, -0.07)]); const g = new T.TubeGeometry(c, 14, 0.032, 9), p = g.attributes.position; for (let i = 0; i <= 14; i++) { const o = c.getPointAt(i / 14), k = 1 - (i / 14) * 0.93; for (let j = 0; j <= 9; j++) { const n = i * 10 + j; p.setXYZ(n, o.x + (p.getX(n) - o.x) * k, o.y + (p.getY(n) - o.y) * k, o.z + (p.getZ(n) - o.z) * k); } } g.computeVertexNormals(); return g; })();
  const novaCriatura = () => {
    const g = new T.Group(), p = moldes.fuga!.novo(); p.no.scale.set(1.16, 1.12, 1.16); g.add(p.no);
    const couro = new T.MeshStandardMaterial({ color: 0x2a1f1d, roughness: 0.42, metalness: 0.15, emissive: 0x7a1405, emissiveIntensity: 0.12, transparent: true }), osso = new T.MeshStandardMaterial({ color: 0xb9a98a, roughness: 0.5 }), olho = new T.MeshBasicMaterial({ color: 0xffa21f, toneMapped: false });
    p.no.traverse((o) => { const m = o as T.SkinnedMesh; if (m.isMesh) m.material = couro; });
    p.pose(0, 0, 1, 0); g.updateMatrixWorld(true);
    const prende = (nome: string, feitas: (c: T.Vector3) => T.Object3D[]) => { const b = p.osso(nome); if (!b) return; const c = b.getWorldPosition(new T.Vector3()); feitas(c).forEach((o) => { g.add(o); o.updateMatrixWorld(true); b.attach(o); }); };
    prende('Head', (c) => [-1, 1].flatMap((q) => {
      const i = new T.Mesh(chifre, osso), e = new T.Mesh(new T.SphereGeometry(0.021, 12, 10), olho); i.position.set(c.x + q * 0.06, c.y + 0.17, c.z - 0.01); if (q < 0) i.scale.x = -1; e.scale.set(1.5, 0.75, 0.8); e.position.set(c.x + q * 0.04, c.y + 0.1, c.z - 0.125); e.rotation.z = q * 0.35; return [i, e];
    }));
    for (const n of ['LeftHand', 'RightHand']) prende(n, (c) => { const antes = p.osso(n.replace('Hand', 'ForeArm'))!.getWorldPosition(new T.Vector3()), d = c.clone().sub(antes).normalize(); return [-1, 0, 1].map((k) => { const u = new T.Mesh(new T.ConeGeometry(0.016, 0.17, 8).translate(0, 0.085, 0), osso); u.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); u.position.copy(c).addScaledVector(d, 0.09).add(new T.Vector3(0, 0, k * 0.032)); return u; }); });
    const cabeca = p.osso('Head'), maos = [p.osso('LeftHand'), p.osso('RightHand')];
    let anda = 0;
    return { g, alto: 2.25, pinta: (o: Mal, dt: number) => {
      const move = Math.hypot(o.vx, o.vy); anda += ((o.estado === 'caca' ? 1 : 0) - anda) * Math.min(1, dt * 9); o.ciclo += move * dt * CEL * 0.42; p.pose(o.ciclo, anda, 1 - anda, dt);
      cabeca?.scale.setScalar(1.22); maos.forEach((m) => m?.scale.setScalar(1.5)); p.girar('Spine1', -0.24);
      if (o.estado === 'arma') { const k = Math.min(1, (0.55 - o.t) / 0.4); p.girar('LeftArm', 2 * k); p.girar('RightArm', 2 * k); }
      couro.emissiveIntensity = 0.12 + o.flash * 2.4 + (o.estado === 'arma' ? 0.35 : 0); g.rotation.z = o.estado === 'tonto' ? Math.sin(o.t * 16) * 0.07 : 0;
    }, morre: (k: number) => { couro.opacity = 1 - k * k; g.rotation.x = k * 1.35; g.position.y = -k * 0.35; couro.emissiveIntensity = (1 - k) * 1.6; } };
  };

  /* ---------- Colegas de serviço e interno ---------- */
  let vivo = true; const colegas: Pessoa[] = [];
  const posta = (p: Pessoa, c: Cell, lado: number) => {
    const muro = [[0, -1], [1, 0], [0, 1], [-1, 0]].filter(([dx, dy]) => wall[c.y + dy]?.[c.x + dx]), m = muro[lado % Math.max(1, muro.length)] ?? [0, 0], livre = [[0, -1], [1, 0], [0, 1], [-1, 0]].find(([dx, dy]) => wall[c.y + dy]?.[c.x + dx] === false) ?? [0, 1];
    p.no.position.set(px(c.x + 0.5 + m[0] * 0.3), 0, px(c.y + 0.5 + m[1] * 0.3)); p.no.rotation.y = -Math.atan2(livre[1], livre[0]) - Math.PI / 2; cena.add(p.no); colegas.push(p);
  };
  void molde(fugaUrl).then((m) => { if (vivo) moldes.fuga = m; }).catch(() => {});
  // Agasalho vermelho, como o do interno; polo azul e calça cáqui, como a farda do agente.
  void molde(fuga2Url, { camisa: 0xc01822, calca: 0xa8121c, tenis: 0x17181b, cabelo: 0x1e1410 }).then((m) => { if (vivo) moldes.interno = m; }).catch(() => {});
  void criarAgente(AGENTES[1]).then((p) => { if (vivo) posta(p, casa, 1); }).catch(() => {});
  void criarAgente(AGENTES[2]).then((p) => { if (vivo) posta(p, level.exit, 1); }).catch(() => {});

  /* ---------- Movimento ---------- */
  const anda = (o: { x: number; y: number }, dx: number, dy: number, raio = 0.2) => {
    const livre = (x: number, y: number) => !solido(x - raio, y - raio) && !solido(x + raio, y - raio) && !solido(x - raio, y + raio) && !solido(x + raio, y + raio);
    if (livre(o.x + dx, o.y)) o.x += dx; if (livre(o.x, o.y + dy)) o.y += dy;
  };
  /** Próximo ponto descendo o mapa de distâncias: sempre pelo meio do corredor. */
  const guia = (o: { x: number; y: number }, d: number[][]) => {
    const cx = Math.floor(o.x), cy = Math.floor(o.y), aqui = d[cy]?.[cx] ?? -1; if (aqui <= 0) return { x: cx + 0.5, y: cy + 0.5, d: aqui };
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => d[cy + b]?.[cx + a] === aqui - 1) ?? [0, 0];
    const fora = n[0] ? Math.abs(o.y - cy - 0.5) : Math.abs(o.x - cx - 0.5); // alinha antes de dobrar a esquina
    return fora > 0.22 ? { x: cx + 0.5, y: cy + 0.5, d: aqui } : { x: cx + n[0] + 0.5, y: cy + n[1] + 0.5, d: aqui };
  };
  const enxerga = (x: number, y: number) => { const d = Math.hypot(x - me.x, y - me.y); for (let k = 0.2; k < d; k += 0.2) if (solido(me.x + ((x - me.x) * k) / d, me.y + ((y - me.y) * k) / d)) return false; return true; };
  const relativo = (x: number, y: number) => { const ax = x - me.x, ay = y - me.y, d = Math.hypot(ax, ay) || 0.001; return { d, c: (ax * Math.cos(me.a) + ay * Math.sin(me.a)) / d, lado: Math.atan2(ay, ax) - me.a, ux: ax / d, uy: ay / d }; };
  let ateMim = distances(wall, level.start), refaz = 0;

  const nascer = (tipo: 'vulto' | 'criatura') => {
    if (tipo === 'criatura' && !moldes.fuga) return false;
    const op: Cell[] = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const d = ateMim[y][x]; if (d >= 5 && d <= 10 && !enxerga(x + 0.5, y + 0.5)) op.push({ x, y }); }
    const c = op[Math.floor(Math.random() * op.length)]; if (!c) return false;
    const corpo = tipo === 'vulto' ? novoVulto() : novaCriatura(), { f, b } = barras(), max = tipo === 'vulto' ? 2 : level.n > 9 ? 4 : 3; corpo.g.add(f, b); cena.add(corpo.g);
    const o: Mal = { tipo, x: c.x + 0.5, y: c.y + 0.5, vx: 0, vy: 0, hp: max, max, estado: 'caca', t: 0, espera: 0.6, olha: 0, flash: 0, ciclo: Math.random(), nasce: 0, g: corpo.g, barra: b, fundo: f, alto: corpo.alto, pinta: (dt) => corpo.pinta(o, dt), morre: corpo.morre };
    males.push(o); play(tipo === 'vulto' ? 'assombro' : 'urro');
    falar(tipo === 'vulto' ? 'Um vulto atravessou a parede. Concentre a lanterna nele ou use o extintor.' : 'Tem uma criatura no corredor. Tonfa ou escudo!', 3.6); return true;
  };
  const fugir = () => {
    if (!moldes.interno) return false;
    const p = fecharCintura(moldes.interno.novo(), 0xc01822), g = new T.Group(); g.add(p.no); cena.add(g);
    interno = { x: casa.x + 0.5, y: casa.y + 0.5, estado: 'corre', impulso: 0, olha: 0, ciclo: 0, t: 0, g, p }; placar.fugas++; play('siren');
    falar('Fuga no alojamento! Alcance o interno e conduza de volta, sem usar força.', 5); return true;
  };
  const fere = (o: Mal, dano: number, ux: number, uy: number, empurra: number, tonto: number) => {
    if (o.estado === 'some') return; o.hp -= dano; o.flash = 1; o.vx = ux * empurra; o.vy = uy * empurra;
    const vulto = o.tipo === 'vulto'; solta(px(o.x), 1.4, px(o.y), vulto ? CIANO : BRASA, 14, 1.7);
    if (o.hp > 0.01) { o.estado = 'tonto'; o.t = tonto; return; }
    o.estado = 'some'; o.t = 0; placar.abates++; carga(0.06); solta(px(o.x), 1.2, px(o.y), vulto ? CIANO : BRASA, 46, 2.6); play(vulto ? 'sumiu' : 'tombo'); falar(vulto ? 'Vulto desfeito, carga +6%' : 'Criatura derrubada, carga +6%', 2);
  };
  const remove = (g: T.Object3D) => { cena.remove(g); g.traverse((o) => { const m = o as T.Mesh; if (m.isMesh || (o as T.Sprite).isSprite) for (const k of ([] as T.Material[]).concat(m.material ?? [])) if (!(o as T.SkinnedMesh).isSkinnedMesh || k.name === '') k.dispose(); }); };

  return {
    placar,
    alojamento: casa,
    get males() { return males.filter((o) => o.estado !== 'some'); },
    get interno() { return interno?.estado === 'entra' ? null : interno; },
    /** Instante do golpe. Devolve verdadeiro se acertou algo. */
    golpear(qual: Golpe) {
      const G = GOLPES[qual]; let pegou = false;
      for (const o of males) { if (o.estado === 'some') continue; const r = relativo(o.x, o.y); if (r.d > G.alcance || (r.c < G.abre && r.d > 0.45) || (o.tipo === 'criatura' && !enxerga(o.x, o.y))) continue; pegou = true; fere(o, o.tipo === 'vulto' ? G.vulto : G.dano, r.ux, r.uy, G.empurra, G.tonto); }
      if (pegou) sentir('acerto');
      else if (interno && qual !== 'extintor') { const r = relativo(interno.x, interno.y); if (r.d < 1.5 && r.c > 0.4) { falar('Com interno não se usa força: chegue perto e conduza.', 3); return true; } }
      return pegou;
    },
    jato(x: number, y: number, z: number) { solta(x, y, z, CLARO, 5, 5.2, new T.Vector3(Math.cos(me.a), 0.02, Math.sin(me.a))); },
    /** Lanterna concentrada queima os vultos. */
    queimar(dt: number) { for (const o of males) { if (o.tipo !== 'vulto' || o.estado === 'some') continue; const r = relativo(o.x, o.y); if (r.d > 5.5 || r.c < 0.95 || !enxerga(o.x, o.y)) continue; o.vx *= 0.2; o.vy *= 0.2; const antes = o.hp; o.hp -= dt * 0.95; o.flash = Math.max(o.flash, 0.55); if (Math.random() < dt * 22) solta(px(o.x), 1.5, px(o.y), CIANO, 2, 1); if (antes > 0 && o.hp <= 0) fere(o, 0, r.ux, r.uy, 1, 0); } },
    passo(dt: number) {
      if (!ativo) return; relogio += dt; dor = Math.max(0, dor - dt);
      refaz -= dt; if (refaz <= 0) { refaz = 0.3; const c = { x: Math.floor(me.x), y: Math.floor(me.y) }; if (!solido(me.x, me.y)) ateMim = distances(wall, c); }
      if (fila.length && relogio > proximo) {
        const ev = fila[0], cheio = males.length >= 3 || (level.n < 6 && (interno !== null || (ev === 'fuga' && males.length > 0))) || (ev === 'fuga' && interno !== null);
        if (!cheio && (ev === 'fuga' ? fugir() : nascer(ev))) { fila.shift(); proximo = relogio + folga; }
      }
      for (let i = males.length - 1; i >= 0; i--) {
        const o = males[i]; o.t = o.estado === 'some' ? o.t + dt * 1.25 : Math.max(0, o.t - dt); o.espera -= dt; o.flash = Math.max(0, o.flash - dt * 3.2); o.nasce = Math.min(1, o.nasce + dt * 1.4);
        if (o.estado === 'some') { if (o.t >= 1) { remove(o.g); males.splice(i, 1); } continue; }
        const r = relativo(o.x, o.y), quer = o.tipo === 'vulto' ? 1.1 + level.n * 0.025 : 1.45 + level.n * 0.03; let ax = 0, ay = 0;
        if (o.estado === 'tonto') { if (o.t <= 0) o.estado = 'caca'; }
        else if (o.estado === 'arma') {
          if (o.t <= 0) {
            o.estado = 'caca'; o.espera = 1.5;
            if (r.d < 1.05) {
              if (defende() && r.c > 0.3) { sentir('bloqueio'); fere(o, 0, r.ux, r.uy, 5.5, 1.3); falar('Escudo segurou', 1.4); }
              else if (dor <= 0) { dor = 0.9; placar.vida--; sentir('dor'); if (placar.vida === 2) falar('Fôlego baixo: cada posto conferido recupera um.', 3); }
            }
          }
        } else if (r.d < 0.8 && o.espera <= 0) { o.estado = 'arma'; o.t = 0.55; }
        else if (r.d > 0.55) {
          let tx = me.x, ty = me.y; if (o.tipo === 'criatura' && !(r.d < 1.6 && enxerga(o.x, o.y))) { const g = guia(o, ateMim); tx = g.x; ty = g.y; }
          const d = Math.hypot(tx - o.x, ty - o.y) || 1; ax = ((tx - o.x) / d) * quer; ay = ((ty - o.y) / d) * quer;
        }
        const k = Math.min(1, dt * (o.estado === 'tonto' ? 4 : 7)); o.vx += (ax - o.vx) * k; o.vy += (ay - o.vy) * k;
        if (o.tipo === 'vulto') { o.x = Math.max(0.6, Math.min(w - 0.6, o.x + o.vx * dt)); o.y = Math.max(0.6, Math.min(h - 0.6, o.y + o.vy * dt)); } else anda(o, o.vx * dt, o.vy * dt);
      }
      const q = interno;
      if (q) {
        const r = relativo(q.x, q.y); q.t += dt;
        if (q.estado === 'entra') { if (q.t > 0.9) { remove(q.g); interno = null; } }
        else {
          // Chegou perto, conduz. Se ficar para trás, ele volta a correr.
          if (r.d < (q.estado === 'conduz' ? 1.7 : 0.95) && enxerga(q.x, q.y)) { if (q.estado === 'corre') { q.estado = 'conduz'; play('place'); falar('Interno alcançado. Siga junto até o alojamento.', 3.4); } q.impulso = 1.1; }
          else { q.impulso -= dt; if (q.estado === 'conduz' && q.impulso <= 0) { q.estado = 'corre'; play('no'); falar('Ele escapou da condução. Alcance de novo!', 2.6); } }
          const volta = q.estado === 'conduz', g = guia(q, volta ? daCasa : daSaida), d = Math.hypot(g.x - q.x, g.y - q.y), v = volta ? 2.35 : 1.35 + level.n * 0.03;
          if (g.d <= 0 && d < 0.25) {
            q.t = 0;
            if (volta) { q.estado = 'entra'; placar.conduzidos++; carga(0.15); play('target'); solta(px(q.x), 1.1, px(q.y), VERDE, 30, 1.8); falar('Interno de volta ao alojamento, carga +15%', 3.2); }
            else { q.estado = 'entra'; placar.fugiram++; carga(-0.12); play('lose'); falar('O interno saiu pela porta. A central assumiu a busca: carga −12%', 4); }
          } else { q.olha = Math.atan2(g.y - q.y, g.x - q.x); anda(q, (Math.min(v * dt, d) * (g.x - q.x)) / (d || 1), (Math.min(v * dt, d) * (g.y - q.y)) / (d || 1), 0.18); q.ciclo += v * dt * CEL * (volta ? 0.3 : 0.36); }
        }
      }
    },
    desenhar(dt: number, t: number) {
      let perto: Mal | null = null, menor = 9;
      for (const o of males) {
        const r = relativo(o.x, o.y); if (r.d < menor && o.estado !== 'some') { menor = r.d; perto = o; }
        const alvo = -Math.atan2(me.y - o.y, me.x - o.x) - Math.PI / 2; o.olha += Math.atan2(Math.sin(alvo - o.olha), Math.cos(alvo - o.olha)) * Math.min(1, dt * 7);
        o.g.position.set(px(o.x), o.tipo === 'vulto' ? 0.12 + Math.sin(t / 520 + o.ciclo * 9) * 0.09 : 0, px(o.y)); o.g.rotation.set(0, o.olha, 0); if (o.tipo === 'criatura') o.g.scale.setScalar(0.4 + 0.6 * o.nasce);
        if (o.estado === 'arma') o.g.translateZ(o.t < 0.14 ? -0.28 : 0.12);
        o.pinta(dt, t); if (o.estado === 'some') o.morre(Math.min(1, o.t));
        const ve = o.estado !== 'some' && o.hp < o.max; o.barra.visible = o.fundo.visible = ve;
        if (ve) { o.fundo.position.set(0, o.alto, 0); const lado = new T.Vector3(-Math.sin(me.a), 0, Math.cos(me.a)).applyAxisAngle(new T.Vector3(0, 1, 0), -o.g.rotation.y).multiplyScalar(-0.29); o.barra.position.set(lado.x, o.alto, lado.z); o.barra.scale.x = 0.58 * Math.max(0.02, o.hp / o.max); }
      }
      if (perto) { luzMal.position.set(px(perto.x), 1.5, px(perto.y)); luzMal.color.copy(perto.tipo === 'vulto' ? CIANO : BRASA); }
      luzMal.intensity += ((perto ? 2 + Math.sin(t / 90) * 0.5 : 0) - luzMal.intensity) * Math.min(1, dt * 5);
      const q = interno;
      if (q?.p) { q.g.position.set(px(q.x), 0, px(q.y)); const al = -q.olha - Math.PI / 2; q.g.rotation.y += Math.atan2(Math.sin(al - q.g.rotation.y), Math.cos(al - q.g.rotation.y)) * Math.min(1, dt * 9); q.p.pose(q.ciclo, q.estado === 'entra' ? 0 : 1, q.estado === 'entra' ? 1 : 0, dt); if (q.estado === 'entra') q.g.scale.setScalar(Math.max(0.01, 1 - q.t)); }
      luzCasa.intensity = q?.estado === 'conduz' || q?.estado === 'corre' ? 2.6 + Math.sin(t / 170) * 1.4 : 1.1;
      colegas.forEach((p) => p.pose(0, 0, 1, dt));
      for (let i = 0; i < N; i++) { if (vida[i] <= 0) continue; const j = i * 3; vida[i] -= dt; if (vida[i] <= 0) { pos[j + 1] = -50; continue; } const a = Math.exp(-dt * 2.6); vel[j] *= a; vel[j + 1] = vel[j + 1] * a - dt * 0.5; vel[j + 2] *= a; for (let k = 0; k < 3; k++) { pos[j + k] += vel[j + k] * dt; cor[j + k] = base[j + k] * Math.min(1, vida[i] * 1.8); } if (pos[j + 1] > ALT) pos[j + 1] = ALT; }
      gp.attributes.position.needsUpdate = gp.attributes.color.needsUpdate = true;
    },
    /** Maior perigo fora da vista, para a seta na borda da tela. */
    aviso() { const o = males.filter((v) => v.estado !== 'some').map((v) => ({ v, r: relativo(v.x, v.y) })).filter((v) => v.r.d < 4.5 && v.r.c < 0.72).sort((a, b) => a.r.d - b.r.d)[0]; return o ? o.r.lado : null; },
    rumoInterno() { return interno && interno.estado !== 'entra' ? relativo(interno.x, interno.y) : null; },
    fechar() { vivo = ativo = false; },
  };
}

/* ---------- Ferramentas em 3D na mão ---------- */
/** Escudo e extintor: desenhados por cima da cena, com luz própria, para nunca entrarem na parede. */
export function criarMaos() {
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(52, 1, 0.05, 10);
  cena.add(new T.HemisphereLight(0xb9c8e6, 0x1a1512, 1.1)); const s = new T.DirectionalLight(0xfff0d8, 2.1); s.position.set(-0.6, 1.2, 1); cena.add(s);
  const mat = (cor: number, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: cor, roughness: r, metalness: m });
  const luva = mat(0x15171b, 0.75), manga = mat(0x1f3157, 0.9), preto = mat(0x101215, 0.45), cinza = mat(0x9aa2aa, 0.35, 0.4);
  const faz = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
  /** Punho fechado em torno de uma barra no eixo X. */
  const punho = () => { const g = new T.Group(); g.add(faz(new T.CapsuleGeometry(0.04, 0.05, 6, 14), luva, 0, -0.005, 0.03, 0, 0, Math.PI / 2)); for (let i = 0; i < 4; i++) { g.add(faz(new T.TorusGeometry(0.03, 0.0135, 9, 16, 4.6), luva, -0.036 + i * 0.024, 0, 0, 0, Math.PI / 2, 0)); } g.add(faz(new T.CapsuleGeometry(0.0145, 0.04, 6, 10), luva, 0.045, 0.024, 0.02, 0.4, 0, 1.1)); return g; };
  const antebraco = (g: T.Group, x: number, y: number, z: number, para: T.Vector3) => { const de = new T.Vector3(x, y, z), d = para.clone().sub(de), n = d.length(); const c = (r1: number, r2: number, a: number, b: number, m: T.Material) => { const o = new T.Mesh(new T.CylinderGeometry(r1, r2, n * (b - a), 20), m); o.position.copy(de).addScaledVector(d, (a + b) / 2); o.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d.clone().normalize()); g.add(o); }; c(0.036, 0.043, 0, 0.24, luva); c(0.052, 0.078, 0.2, 1, manga); };

  const escudo = new T.Group(); {
    const R = 0.95, A = 0.74, H = 0.86, plastico = new T.MeshPhysicalMaterial({ color: 0xbcd3e8, transparent: true, opacity: 0.17, roughness: 0.08, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
    const arco = (alt: number, raio: number, m: T.Material, y: number) => { const o = new T.Mesh(new T.CylinderGeometry(raio, raio, alt, 40, 1, true, Math.PI - A / 2, A), m); o.position.set(0, y, R); return o; };
    const borda = mat(0x14171c, 0.5); borda.side = T.DoubleSide; escudo.add(arco(H, R, plastico, 0), arco(0.03, R - 0.004, borda, H / 2), arco(0.03, R - 0.004, borda, -H / 2), arco(0.13, R + 0.004, borda, 0.2));
    for (const q of [-1, 1]) escudo.add(faz(new T.BoxGeometry(0.022, H, 0.022), borda, Math.sin((q * A) / 2) * R, 0, R - Math.cos(A / 2) * R));
    // Do lado de dentro o letreiro aparece espelhado, como no escudo de verdade.
    const t = pintar(512, 96, (c) => { c.fillStyle = '#14171c'; c.fillRect(0, 0, 512, 96); c.translate(512, 0); c.scale(-1, 1); c.fillStyle = '#e9eef4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 54px Archivo, Arial, sans-serif'; c.fillText('SOCIOEDUCATIVO', 256, 50, 480); });
    escudo.add(faz(new T.PlaneGeometry(0.52, 0.098), new T.MeshBasicMaterial({ map: t }), 0, 0.2, 0.062));
    escudo.add(faz(new T.CylinderGeometry(0.017, 0.017, 0.2, 14), preto, 0.03, -0.1, 0.12, 0, 0, Math.PI / 2)); for (const x of [-0.07, 0.13]) escudo.add(faz(new T.BoxGeometry(0.025, 0.035, 0.12), preto, x, -0.1, 0.065));
    const p = punho(); p.position.set(0.03, -0.1, 0.12); escudo.add(p); antebraco(escudo, 0.04, -0.11, 0.17, new T.Vector3(0.24, -0.56, 0.42));
  }
  const extintor = new T.Group(); {
    const verm = new T.MeshPhysicalMaterial({ color: 0xc0181f, roughness: 0.25, clearcoat: 1 }), perfil = [[0, -0.42], [0.07, -0.42], [0.078, -0.4], [0.078, -0.09], [0.066, -0.045], [0.03, -0.02], [0.022, 0.01], [0, 0.01]].map(([x, y]) => new T.Vector2(x, y));
    const tubo = new T.Group(); tubo.position.set(0.25, -0.2, -0.72); tubo.rotation.set(0.12, 0, -0.1); tubo.add(new T.Mesh(new T.LatheGeometry(perfil, 40), verm), faz(new T.BoxGeometry(0.05, 0.035, 0.06), cinza, 0, 0.025, 0), faz(new T.BoxGeometry(0.028, 0.012, 0.17), preto, 0, 0.06, 0.05, 0.12), faz(new T.BoxGeometry(0.026, 0.01, 0.15), preto, 0, 0.022, 0.055, -0.05));
    const rot = pintar(256, 256, (c) => { c.fillStyle = '#f2efe6'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#b5161d'; c.fillRect(0, 0, 256, 70); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 44px Archivo, Arial, sans-serif'; c.fillText('PÓ ABC', 128, 52); c.fillStyle = '#1b1d21'; c.font = '800 88px Archivo, Arial, sans-serif'; c.fillText('6 kg', 128, 170); }); const r = new T.Mesh(new T.CylinderGeometry(0.0795, 0.0795, 0.16, 24, 1, true, -0.9, 1.8), new T.MeshStandardMaterial({ map: rot, roughness: 0.5 })); r.position.y = -0.2; tubo.add(r);
    const p1 = punho(); p1.rotation.y = Math.PI / 2; p1.position.set(0, 0.045, 0.06); tubo.add(p1); extintor.add(tubo); antebraco(extintor, 0.27, -0.17, -0.6, new T.Vector3(0.5, -0.52, -0.22));
    extintor.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0.23, -0.17, -0.74), new T.Vector3(0.12, -0.2, -0.86), new T.Vector3(0.0, -0.33, -0.8), new T.Vector3(-0.04, -0.28, -0.66), new T.Vector3(-0.03, -0.21, -0.74)]), 40, 0.0125, 10), preto));
    const bico = new T.Group(); bico.position.set(-0.03, -0.2, -0.76); bico.rotation.set(0.05, -0.05, 0); bico.add(faz(new T.CylinderGeometry(0.018, 0.018, 0.16, 16), preto, 0, 0, 0, Math.PI / 2), faz(new T.CylinderGeometry(0.043, 0.019, 0.19, 22, 1, true), Object.assign(mat(0x14161a, 0.4), { side: T.DoubleSide }), 0, 0, -0.17, -Math.PI / 2)); const p2 = punho(); p2.rotation.y = Math.PI / 2; bico.add(p2); extintor.add(bico); antebraco(extintor, -0.04, -0.23, -0.69, new T.Vector3(-0.3, -0.52, -0.3));
  }
  cena.add(escudo, extintor); escudo.visible = extintor.visible = false;
  return {
    /** `alto` 0 a 1 (sacada), `p` progresso do golpe de 0 a 1 (0 parado). */
    pose(qual: 'escudo' | 'extintor' | null, alto: number, p: number, passo: number, vira: number, aspecto: number) {
      escudo.visible = qual === 'escudo'; extintor.visible = qual === 'extintor'; if (!qual) return false;
      camera.aspect = aspecto; camera.fov = aspecto < 1 ? 66 : 52; camera.updateProjectionMatrix();
      const e = 1 - (1 - alto) ** 3, soco = p > 0 ? Math.sin(Math.min(1, p * 1.5) * Math.PI) : 0, cai = (1 - e) * 0.8, bx = passo * 0.008 - vira * 0.012, by = -Math.abs(passo) * 0.012 - cai;
      if (qual === 'escudo') { escudo.position.set((aspecto < 1 ? -0.02 : -0.13) + bx + soco * 0.09, -0.13 + by + soco * 0.05, -0.92 - soco * 0.3); escudo.rotation.set(soco * -0.12 + (1 - e) * 0.5, 0.16 - soco * 0.16, 0.05 - vira * 0.03); }
      else { extintor.position.set((aspecto < 1 ? -0.06 : 0.1) + bx + (p > 0 ? (Math.random() - 0.5) * 0.005 : 0), 0.02 + by, 0.02 + (p > 0 ? 0.03 : 0)); extintor.rotation.set((1 - e) * 0.4, -vira * 0.03, 0); }
      return true;
    },
    cena, camera,
    fechar() { cena.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const k of ([] as T.Material[]).concat(m.material ?? [])) { (k as T.MeshStandardMaterial).map?.dispose(); k.dispose(); } }); },
  };
}
