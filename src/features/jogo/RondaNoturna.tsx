import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BatteryFull, Binoculars, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Flashlight, Gavel, Grid3x3, Hand, Lock, MapPin, Pause, Play, RadioTower, RotateCcw, FireExtinguisher, Heart, Shield, Skull, Star, UserRoundCheck, Volume2, VolumeX } from 'lucide-react';
import { Dialog, DialogClose, DialogDescription, DialogPortal, DialogTitle } from '@/components/ui/dialog';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { FullscreenButton } from '@/components/FullscreenButton';
import maoImg from '@/assets/jogos2/mao.webp';
import maoRadio from '@/assets/jogos3d/mao-radio.webp';
import maoTonfa from '@/assets/jogos3d/mao-tonfa.webp';
import maoBino from '@/assets/jogos3d/mao-binoculo.webp';
import paredeImg from '@/assets/jogos3d/parede.webp';
import portaImg from '@/assets/jogos3d/porta.webp';
import pisoImg from '@/assets/jogos3d/piso.webp';
import { T, criarPalco, pintar, tex } from '@/features/jogos/tres';
import { criarCorrida } from '@/features/jogos/corrida';
import { isMuted, play, setMuted } from '@/features/jogos/sfx';
import capa from '@/assets/midias/ronda-noturna.webp';
import { LEVELS, TILES_PER_SECOND, buildLevel, distances, readStars, saveStars, starsFor, type Level } from './maze';
import { criarAmeacas, criarMaos, type Placar } from './ameacas';
import './jogo.css';

type Screen = 'menu' | 'play' | 'pause' | 'won' | 'lost';
interface Hud { left: number; done: number; vida: number; abates: number }
interface Resumo extends Placar { motivo: 'saida' | 'carga' | 'folego' }
const KEYS: Record<string, [number, number]> = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };

function Stars({ n, size = 18 }: { n: number; size?: number }) {
  return <span className="jg-stars" role="img" aria-label={`${n} de 3 estrelas`}>{[1, 2, 3].map((i) => <Star key={i} size={size} data-on={i <= n} fill="currentColor" aria-hidden />)}</span>;
}

const FERRAMENTAS = [
  { id: 'lanterna', nome: 'Lanterna', Icon: Flashlight, img: maoImg, usar: 'Mudar o foco' },
  { id: 'radio', nome: 'Rádio', Icon: RadioTower, img: maoRadio, usar: 'Chamar a central' },
  { id: 'visao', nome: 'Visão noturna', Icon: Binoculars, img: maoBino, usar: 'Baixar o binóculo' },
  { id: 'tonfa', nome: 'Tonfa', Icon: Gavel, img: maoTonfa, usar: 'Golpear' },
  { id: 'escudo', nome: 'Escudo', Icon: Shield, img: null, usar: 'Investir' },
  { id: 'extintor', nome: 'Extintor', Icon: FireExtinguisher, img: null, usar: 'Disparar' },
] as const;
type Ferramenta = (typeof FERRAMENTAS)[number]['id'];

const CEL = 2.3, ALT = 2.75, OLHO = 1.62; // metros

/** Uma partida: o pavilhão em 3D, só com a luz da lanterna e das emergências. */
function Board({ level, paused, onHud, onEnd }: { level: Level; paused: boolean; onHud: (h: Hud) => void; onEnd: (won: boolean, left: number, r: Resumo) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mapa = useRef<HTMLCanvasElement>(null);
  const mao = useRef<HTMLImageElement>(null);
  const cenaRef = useRef<HTMLDivElement>(null);
  const msg = useRef<HTMLParagraphElement>(null);
  const seta = useRef<HTMLDivElement>(null), alvoRef = useRef<HTMLDivElement>(null), poRef = useRef<HTMLElement>(null);
  const [ferr, setFerr] = useState<Ferramenta>('lanterna');
  const acao = useRef<{ trocar: (f: Ferramenta) => void; usar: () => void }>({ trocar: () => {}, usar: () => {} });
  const usarNome = FERRAMENTAS.find((f) => f.id === ferr)!.usar;
  const [erro, setErro] = useState(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const cb = useRef({ onHud, onEnd });
  cb.current = { onHud, onEnd };

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    let palco: ReturnType<typeof criarPalco>;
    try { palco = criarPalco(cv); } catch { setErro(true); return; }
    const { r, cena, camera } = palco;
    r.toneMappingExposure = 1.25;
    const { wall, w, h } = level;
    const solid = (x: number, y: number) => wall[Math.floor(y)]?.[Math.floor(x)] !== false;
    const me = { x: level.start.x + 0.5, y: level.start.y + 0.5, a: 0, va: 0, v: 0, anda: 0 };
    const livre = [[1, 0], [0, 1], [-1, 0], [0, -1]].findIndex(([dx, dy]) => !solid(me.x + dx, me.y + dy));
    me.a = Math.max(0, livre) * (Math.PI / 2);
    const px = (c: number) => c * CEL;

    cena.background = new T.Color(0x020305); cena.fog = new T.Fog(0x020305, 6, 28);
    const ambiente = new T.HemisphereLight(0x7f93c0, 0x2a2824, 0.8); cena.add(ambiente);
    let abertura = 4; // metros livres à frente, suavizados
    const rel = (t: T.Texture, k = 2, rough = 0.8) => new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: k, roughness: rough });

    // Paredes, piso e forro.
    const cheias: [number, number][] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (wall[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => wall[y + b]?.[x + a] === false)) cheias.push([x, y]);
    const blocos = new T.InstancedMesh(new T.BoxGeometry(CEL, ALT, CEL), rel(tex(paredeImg), 2.4, 0.72), cheias.length), o3 = new T.Object3D();
    cheias.forEach(([x, y], i) => { o3.position.set(px(x + 0.5), ALT / 2, px(y + 0.5)); o3.rotation.set(0, 0, 0); o3.updateMatrix(); blocos.setMatrixAt(i, o3.matrix); });
    blocos.castShadow = true; blocos.receiveShadow = true; cena.add(blocos);
    const plano = (t: T.Texture, y: number, cima: boolean, cor: number, rough: number) => { const p = new T.Mesh(new T.PlaneGeometry(px(w), px(h)), rel(t, 1.6, rough)); (p.material as T.MeshStandardMaterial).color.set(cor); p.rotation.x = cima ? Math.PI / 2 : -Math.PI / 2; p.position.set(px(w) / 2, y, px(h) / 2); p.receiveShadow = true; cena.add(p); };
    plano(tex(pisoImg, w, h), 0, false, 0xffffff, 0.42);
    plano(tex(pisoImg, w * 0.5, h * 0.5), ALT, true, 0x8d9096, 0.95);

    // Portas de alojamento, luminárias apagadas e canos, distribuídos sempre do mesmo jeito em cada nível.
    const sorte = (x: number, y: number, k: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7 + level.n) * 43758.5453; return v - Math.floor(v); };
    const portas: { x: number; z: number; ry: number; cx: number; cy: number; ix: number; iy: number }[] = [], tubos: { x: number; z: number; ry: number }[] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (wall[y][x]) continue;
      [[0, -1, 0], [1, 0, -Math.PI / 2], [0, 1, Math.PI], [-1, 0, Math.PI / 2]].forEach(([dx, dy, ry], k) => { if (wall[y + dy]?.[x + dx] && sorte(x, y, k) < 0.3) portas.push({ x: px(x + 0.5 + dx * 0.5) - dx * 0.03, z: px(y + 0.5 + dy * 0.5) - dy * 0.03, ry, cx: x + 0.5 + dx * 0.5, cy: y + 0.5 + dy * 0.5, ix: x, iy: y }); });
      if (sorte(x, y, 9) < 0.34) tubos.push({ x: px(x + 0.5), z: px(y + 0.5), ry: wall[y][x - 1] === false || wall[y][x + 1] === false ? Math.PI / 2 : 0 });
    }
    const instancias = (geo: T.BufferGeometry, mat: T.Material, itens: { x: number; z: number; ry: number }[], y: number, sombra = false) => { if (!itens.length) return; const m = new T.InstancedMesh(geo, mat, itens.length); itens.forEach((p, i) => { o3.position.set(p.x, y, p.z); o3.rotation.set(0, p.ry, 0); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); }); m.receiveShadow = true; m.castShadow = sombra; cena.add(m); };
    const ferro = new T.MeshStandardMaterial({ color: 0x39414d, roughness: 0.5, metalness: 0.6 });
    const pt = tex(portaImg), portaMat = new T.MeshStandardMaterial({ map: pt, bumpMap: pt, bumpScale: 4, roughness: 0.6, metalness: 0.2, color: 0x7f8b9e });
    instancias(new T.BoxGeometry(1.24, 2.26, 0.1), ferro, portas, 1.13); instancias(new T.BoxGeometry(1.08, 2.14, 0.15), portaMat, portas, 1.08);
    instancias(new T.BoxGeometry(0.24, 0.09, 1.3), new T.MeshStandardMaterial({ color: 0xb9c0c9, roughness: 0.4, emissive: 0x20262f }), tubos, ALT - 0.05);

    // Portas a conferir com a tonfa: um ponto de luz âmbar sobre o batente.
    const conferir = [...portas].sort((a, b) => sorte(a.cx, a.cy, 21) - sorte(b.cx, b.cy, 21)).slice(0, Math.min(5, 2 + Math.floor(level.n / 4))).map((p) => {
      const l = new T.Mesh(new T.SphereGeometry(0.045, 12, 10), new T.MeshBasicMaterial({ color: 0xffb02e, toneMapped: false })), cx = Math.sin(p.ry), cz = Math.cos(p.ry); l.position.set(p.x + cx * 0.09, 2.38, p.z + cz * 0.09); cena.add(l); return { ...p, l, ok: false };
    });

    // Postos de controle: totem com leitor numerado. Saída: porta com letreiro.
    const done = level.posts.map(() => false), packs = level.packs.map(() => false);
    const visor = (t: string, cor: string) => pintar(256, 256, (c) => { c.fillStyle = '#0b1016'; c.fillRect(0, 0, 256, 256); c.strokeStyle = cor; c.lineWidth = 12; c.strokeRect(14, 14, 228, 228); c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '850 140px Archivo, Arial, sans-serif'; c.fillText(t, 128, 122); c.font = '700 30px Archivo, Arial, sans-serif'; c.fillText('POSTO', 128, 212); });
    const totens = level.posts.map((c, i) => {
      const g = new T.Group(), haste = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, 1.05, 14), ferro), base = new T.Mesh(new T.CylinderGeometry(0.2, 0.23, 0.05, 22), ferro), caixa = new T.Mesh(new T.BoxGeometry(0.36, 0.36, 0.08), ferro);
      haste.position.y = 0.53; base.position.y = 0.025; caixa.position.y = 1.2; caixa.rotation.x = -0.35;
      const tela = new T.Mesh(new T.PlaneGeometry(0.31, 0.31), new T.MeshBasicMaterial({ map: visor(String(i + 1), '#ffc24a'), toneMapped: false })); tela.position.set(0, 1.215, 0.043); tela.rotation.x = -0.35;
      g.add(haste, base, caixa, tela); g.traverse((o) => { o.castShadow = true; }); g.position.set(px(c.x + 0.5), 0, px(c.y + 0.5)); cena.add(g);
      return { g, tela };
    });
    const pilhas = level.packs.map((c) => { const g = new T.Group(), corpo = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.27, 20), new T.MeshStandardMaterial({ color: 0x1fae62, emissive: 0x0d7a3e, emissiveIntensity: 1.3, roughness: 0.35 })), topo = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 0.04, 14), ferro); topo.position.y = 0.155; g.add(corpo, topo); g.rotation.z = 0.3; g.position.set(px(c.x + 0.5), 0.95, px(c.y + 0.5)); cena.add(g); return g; });
    const letreiro = (txt: string, cor: string) => pintar(512, 160, (c) => { c.fillStyle = cor; c.fillRect(0, 0, 512, 160); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '850 96px Archivo, Arial, sans-serif'; c.fillText(txt, 256, 86, 480); });
    const saida = new T.Group(); {
      const viz = [[0, -1, 0], [1, 0, -Math.PI / 2], [0, 1, Math.PI], [-1, 0, Math.PI / 2]].find(([dx, dy]) => wall[level.exit.y + dy]?.[level.exit.x + dx]) ?? [0, -1, 0];
      saida.position.set(px(level.exit.x + 0.5 + viz[0] * 0.5) - viz[0] * 0.05, 0, px(level.exit.y + 0.5 + viz[1] * 0.5) - viz[1] * 0.05); saida.rotation.y = viz[2];
      saida.add(new T.Mesh(new T.BoxGeometry(1.7, 2.34, 0.16), ferro).translateY(1.17)); for (const x of [-0.39, 0.39]) { const f = new T.Mesh(new T.BoxGeometry(0.76, 2.2, 0.24), portaMat); f.position.set(x, 1.1, 0); saida.add(f); }
    }
    const placa = new T.Mesh(new T.PlaneGeometry(0.92, 0.29), new T.MeshBasicMaterial({ map: letreiro('FECHADO', '#a3372f'), toneMapped: false })); placa.position.set(0, 2.51, 0.14); saida.add(placa); cena.add(saida);
    const luzSaida = new T.PointLight(0xff5a48, 2.2, 7, 1.7); luzSaida.position.copy(saida.position).setY(2.3).add(new T.Vector3(Math.sin(saida.rotation.y), 0, Math.cos(saida.rotation.y)).multiplyScalar(0.7)); cena.add(luzSaida);
    // Duas luzes acompanham os postos mais próximos: barato e sempre onde se vê.
    const luzes = [0, 1].map(() => { const l = new T.PointLight(0xffb545, 0, 5.5, 1.7); cena.add(l); return l; });

    // Lanterna: foco com anéis, sombra e um pequeno atraso em relação ao olhar.
    const foco = pintar(256, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); const g = c.createRadialGradient(128, 128, 0, 128, 128, 126); for (const [p, v] of [[0, 255], [0.22, 240], [0.34, 168], [0.42, 186], [0.6, 96], [0.82, 46], [1, 0]]) g.addColorStop(p, `rgb(${v},${Math.round(v * 0.97)},${Math.round(v * 0.88)})`); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
    const lanterna = new T.SpotLight(0xfff3dc, 120, 26, 0.56, 0.5, 1.45); lanterna.map = foco; lanterna.castShadow = true; lanterna.shadow.mapSize.set(1024, 1024); lanterna.shadow.bias = -0.002; lanterna.shadow.normalBias = 0.03; lanterna.shadow.camera.near = 0.2; lanterna.shadow.camera.far = 22; cena.add(lanterna, lanterna.target);
    const mira = new T.Vector3();
    // Poeira suspensa no facho.
    const pts = new Float32Array(270 * 3).map(() => Math.random()); const po = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pts.map((v, i) => (i % 3 === 1 ? v * ALT : (v - 0.5) * 9)), 3)), new T.PointsMaterial({ color: 0xfff0d0, size: 0.014, transparent: true, opacity: 0.4, depthWrite: false })); cena.add(po);

    const som = criarCorrida();
    // Ferramentas: guarda uma, saca outra, e cada uma tem o próprio gesto.
    const f = { atual: 'lanterna' as Ferramenta, prox: null as Ferramenta | null, alto: 0, uso: 0, foco: 0, focoA: 0, nv: 0, rota: 0, espera: 0, chamada: 0, aviso: 0, po: 6, jato: 0 };
    const falar = (t: string, s = 4) => { if (msg.current) { msg.current.textContent = t; msg.current.dataset.on = 'true'; } f.aviso = s; };
    const ameacas = criarAmeacas({
      cena, level, CEL, ALT, me, portas, falar,
      sentir: (q) => { tranco = q === 'dor' ? 2.6 : 1.3; navigator.vibrate?.(q === 'dor' ? [60, 40, 60] : 30); play(q === 'dor' ? 'dor' : q === 'bloqueio' ? 'bloqueio' : 'pancada'); hudAt = 0; if (q === 'dor' && cenaRef.current) { cenaRef.current.dataset.dor = 'false'; void cenaRef.current.offsetWidth; cenaRef.current.dataset.dor = 'true'; } },
      carga: (k) => { left = Math.max(1, Math.min(level.battery, left + level.battery * k)); hudAt = 0; },
      defende: () => f.atual === 'escudo' && !f.prox && f.alto > 0.7,
    });
    const maos = criarMaos();
    const rumo: { x: number; y: number }[] = [];
    const tracar = (alvo: { x: number; y: number }) => {
      rumo.length = 0; const d = distances(wall, alvo); let c = { x: Math.floor(me.x), y: Math.floor(me.y) };
      for (let i = 0; i < 400 && d[c.y][c.x] > 0; i++) { rumo.push(c); const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ({ x: c.x + a, y: c.y + b })).find((q) => d[q.y]?.[q.x] === d[c.y][c.x] - 1); if (!n) break; c = n; }
      rumo.push(alvo); return d[Math.floor(me.y)][Math.floor(me.x)];
    };
    const trocar = (n: Ferramenta) => { if (n === f.atual && !f.prox) return; f.prox = n; f.uso = 0; play('card'); setFerr(n); };
    const usar = () => {
      if (pausedRef.current || over || f.prox || f.uso > 0) return;
      if (f.atual === 'lanterna') { f.foco = f.foco ? 0 : 1; f.uso = 0.25; play('flip'); falar(f.foco ? 'Foco concentrado: alcança longe' : 'Foco aberto: ilumina os lados', 2); }
      else if (f.atual === 'radio') {
        if (f.espera > 0) { falar(`Canal ocupado, aguarde ${Math.ceil(f.espera)} s`, 2); return; }
        f.uso = 2.4; f.espera = 14; som.radio(); falar('Central, aqui é a ronda. Solicito orientação.', 2.4); f.chamada = 1.6;
      } else if (f.atual === 'tonfa') { f.uso = 0.55; som.golpe(); }
      else if (f.atual === 'escudo') { f.uso = 0.6; som.golpe(); }
      else if (f.atual === 'extintor') {
        if (f.po < 1) { play('no'); falar('Extintor vazio: a pilha verde também recarrega o pó', 2.5); return; }
        f.po--; f.uso = 0.75; f.jato = 0; play('jato');
      }
      else trocar('lanterna');
    };
    acao.current = { trocar, usar };
    const held = new Set<string>();
    let drag: { x: number; y: number; dx: number; dy: number } | null = null;
    let left = level.battery, last = performance.now(), hudAt = 0, mapAt = 0, frame = 0, over = false, pe = 0, toque = 0;

    const down = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (KEYS[k]) { held.add(k); e.preventDefault(); return; } if (e.repeat) return; if (k >= '1' && k <= '6') trocar(FERRAMENTAS[+k - 1].id); else if (k === ' ' || k === 'f' || k === 'e') { e.preventDefault(); usar(); } };
    const up = (e: KeyboardEvent) => held.delete(e.key.toLowerCase());
    const blur = () => { held.clear(); drag = null; };
    const pd = (e: PointerEvent) => { cv.setPointerCapture(e.pointerId); toque = e.timeStamp; drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; };
    const pm = (e: PointerEvent) => {
      if (!drag) return;
      drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y;
      const m = Math.hypot(drag.dx, drag.dy);
      if (m > 54) { drag.x += (drag.dx / m) * (m - 54); drag.y += (drag.dy / m) * (m - 54); }
    };
    // Toque curto, sem arrastar, usa a ferramenta.
    const pu = (e: PointerEvent) => { if (drag && e.type === 'pointerup' && Math.hypot(drag.dx, drag.dy) < 8 && e.timeStamp - toque < 260) usar(); drag = null; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', pu);

    const step = (dt: number) => {
      let gira = 0, anda = 0;
      held.forEach((k) => { gira += KEYS[k][0]; anda -= KEYS[k][1]; });
      if (drag) {
        if (Math.abs(drag.dx) > 10) gira = Math.max(-1, Math.min(1, drag.dx / 50));
        if (Math.abs(drag.dy) > 10) anda = Math.max(-1, Math.min(1, -drag.dy / 40));
      }
      // Corpo com peso: acelera e freia, em vez de ligar e desligar.
      me.va += (Math.max(-1, Math.min(1, gira)) * 2.3 - me.va) * Math.min(1, dt * 9); me.a += me.va * dt;
      me.v += (Math.max(-0.6, Math.min(1, anda)) * TILES_PER_SECOND * 0.62 - me.v) * Math.min(1, dt * 7);
      if (Math.abs(me.v) > 0.02) {
        const v = me.v * dt, vx = Math.cos(me.a) * v, vy = Math.sin(me.a) * v, k = 0.25;
        const free = (x: number, y: number) => !solid(x - k, y - k) && !solid(x + k, y - k) && !solid(x - k, y + k) && !solid(x + k, y + k);
        if (free(me.x + vx, me.y)) me.x += vx;
        if (free(me.x, me.y + vy)) me.y += vy;
        me.anda += Math.abs(v) * CEL;
        const p = Math.floor(me.anda / 1.25); if (p !== pe) { pe = p; som.passo(p % 2 === 0); }
      }
      som.vento(0.9);
      ameacas.passo(dt); if (f.atual === 'lanterna' && f.foco && !f.prox) ameacas.queimar(dt);
      if (ameacas.placar.vida <= 0) { over = true; cb.current.onEnd(false, left, { ...ameacas.placar, motivo: 'folego' }); play('lose'); return; }
      left -= dt * (f.nv > 0.5 ? 1.4 : 1);
      f.espera = Math.max(0, f.espera - dt); f.rota = Math.max(0, f.rota - dt);
      if (f.chamada > 0) { f.chamada -= dt; if (f.chamada <= 0) {
        const k = level.ordered ? done.indexOf(false) : done.map((v, i) => ({ v, i })).filter((q) => !q.v).sort((a, b) => Math.hypot(level.posts[a.i].x - me.x, level.posts[a.i].y - me.y) - Math.hypot(level.posts[b.i].x - me.x, level.posts[b.i].y - me.y))[0]?.i ?? -1;
        const alvo = k >= 0 ? level.posts[k] : level.exit, n = tracar(alvo); f.rota = 10; falar(`Central: ${k >= 0 ? `posto ${k + 1}` : 'saída'} a ${Math.max(1, Math.round(n * CEL))} metros. Rota marcada no mapa.`, 5);
      } }
      if (f.aviso > 0) { f.aviso -= dt; if (f.aviso <= 0 && msg.current) msg.current.dataset.on = 'false'; }
      const at = (c: { x: number; y: number }) => Math.hypot(c.x + 0.5 - me.x, c.y + 0.5 - me.y) < 0.62;
      const nextPost = done.indexOf(false);
      level.posts.forEach((c, i) => {
        if (done[i] || !at(c) || (level.ordered && i !== nextPost)) return;
        done[i] = true; ameacas.placar.vida = Math.min(5, ameacas.placar.vida + 1); hudAt = 0; play('target');
        const t = totens[i].tela.material as T.MeshBasicMaterial; t.map?.dispose(); t.map = visor('OK', '#41e08a');
        if (done.every(Boolean)) { const q = placa.material as T.MeshBasicMaterial; q.map?.dispose(); q.map = letreiro('SAÍDA', '#168a4d'); luzSaida.color.set(0x4dff9e); som.radio(); }
      });
      level.packs.forEach((c, i) => { if (!packs[i] && at(c)) { packs[i] = true; f.po = Math.min(6, f.po + 3); pilhas[i].visible = false; left = Math.min(level.battery, left + level.battery * 0.22); hudAt = 0; play('flip'); } });
      if (done.every(Boolean) && at(level.exit)) { over = true; cb.current.onEnd(true, left, { ...ameacas.placar, motivo: 'saida' }); play('win'); }
      else if (left <= 0) { over = true; cb.current.onEnd(false, 0, { ...ameacas.placar, motivo: 'carga' }); play('lose'); }
    };

    const usoAntes = { v: 0 };
    /** Pose da mão na tela: guarda, saca, balança com o passo e faz o gesto de uso. */
    const maoPose = (dt: number, passo: number, forca: number) => {
      if (f.prox) { f.alto -= dt * 5.5; if (f.alto <= 0) { f.alto = 0; f.atual = f.prox; f.prox = null; const d = FERRAMENTAS.find((q) => q.id === f.atual)!; if (mao.current && d.img) { mao.current.src = d.img; mao.current.dataset.f = f.atual; } } }
      else f.alto = Math.min(1, f.alto + dt * 3.6);
      f.uso = Math.max(0, f.uso - dt);
      const e = 1 - (1 - f.alto) ** 3, u = f.uso;
      // Respiração e passo: a mão descansa baixa parada e sobe um pouco ao andar.
      const resp = Math.sin(performance.now() / 1300) * 0.7; let x = passo * 1.7 * forca - me.va * 1.5, y = (1 - e) * 105 + Math.abs(passo) * 2.8 * forca + resp + (1 - forca) * 5, r = -me.va * 0.9 + (1 - e) * 14, k = 1;
      if (f.atual === 'lanterna') { y += 8 - f.focoA * 9; r += 5 - f.focoA * 9; x += f.focoA * -5; if (u > 0) r += Math.sin((u / 0.25) * Math.PI) * 3; }
      if (f.atual === 'radio') { const v = Math.min(1, Math.max(0, Math.min((2.4 - u) * 4, u * 4))) * (u > 0 ? 1 : 0); y += 16 - v * 24; x += v * 16; r += -4 + v * 9; k = 1 + v * 0.12; }
      if (f.atual === 'tonfa') { const p = u > 0 ? 1 - u / 0.55 : 0, arma = p < 0.35 ? p / 0.35 : 0, bate = p >= 0.35 ? Math.max(0, 1 - (p - 0.35) / 0.65) : 0; r += arma * 20 - bate * 38; x += arma * 9 - bate * 26; y += 6 + arma * 4 - bate * 14; k = 1 + bate * 0.12; }
      if (f.atual === 'visao') { const s = Math.max(0, (f.alto - 0.45) / 0.55); k = 1 + s * s * 1.5; y -= s * s * 18; }
      if (mao.current) { mao.current.style.transform = `translate(${x.toFixed(2)}%, ${y.toFixed(2)}%) rotate(${r.toFixed(2)}deg) scale(${k.toFixed(3)})`; mao.current.style.opacity = f.atual === 'escudo' || f.atual === 'extintor' ? '0' : f.atual === 'visao' ? String(Math.max(0, 1 - Math.max(0, f.alto - 0.75) * 4)) : '1'; }
      const tresD = f.atual === 'escudo' || f.atual === 'extintor' ? f.atual : null;
      maoVista = maos.pose(tresD, f.alto, u > 0 ? 1 - u / (tresD === 'escudo' ? 0.6 : 0.75) : 0, passo * forca, me.va, camera.aspect);
      if (f.atual === 'escudo' && usoAntes.v > 0.42 && u <= 0.42 && u > 0) ameacas.golpear('escudo');
      if (f.atual === 'extintor' && u > 0) { const ox = Math.cos(me.a), oz = Math.sin(me.a); ameacas.jato(camera.position.x + ox * 0.95 - oz * 0.05, camera.position.y - 0.25, camera.position.z + oz * 0.95 + ox * 0.05); if (usoAntes.v > 0.55 && u <= 0.55) ameacas.golpear('extintor'); }
      // Instante do impacto da tonfa: primeiro quem ataca, depois a porta à frente.
      if (f.atual === 'tonfa' && usoAntes.v > 0.33 && u <= 0.33 && u > 0 && !ameacas.golpear('tonfa')) {
        const alvo = portas.map((p) => { const ax = p.cx - me.x, ay = p.cy - me.y, d = Math.hypot(ax, ay); return { p, d, c: (ax * Math.cos(me.a) + ay * Math.sin(me.a)) / Math.max(d, 0.01) }; }).filter((q) => q.d < 0.95 && q.c > 0.55).sort((a, b) => a.d - b.d)[0];
        if (alvo) {
          som.metal(); navigator.vibrate?.(35); tranco = 1;
          const q = conferir.find((v) => v.cx === alvo.p.cx && v.cy === alvo.p.cy && v.ry === alvo.p.ry);
          if (q && !q.ok) { q.ok = true; (q.l.material as T.MeshBasicMaterial).color.set(0x35e08a); left = Math.min(level.battery, left + level.battery * 0.1); hudAt = 0; play('target'); falar(`Porta trancada e segura. ${conferir.filter((v) => v.ok).length} de ${conferir.length} conferidas, carga +10%`, 3.5); }
          else falar(q ? 'Essa porta já foi conferida' : 'Porta firme', 1.8);
        }
      }
      usoAntes.v = u;
    };
    let tranco = 0, maoVista = false;
    const draw = (t: number, dt: number) => {
      const passo = Math.sin((me.anda / 1.25) * Math.PI), forca = Math.min(1, Math.abs(me.v) / 2.4), dx = Math.cos(me.a), dz = Math.sin(me.a);
      const retrato = camera.aspect < 1, fov = retrato ? 74 : 62;
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
      camera.position.set(px(me.x) - dz * passo * 0.022 * forca, OLHO - Math.abs(passo) * 0.045 * forca, px(me.y) + dx * passo * 0.022 * forca);
      camera.lookAt(camera.position.x + dx, camera.position.y - 0.05, camera.position.z + dz); camera.rotation.z -= me.va * 0.008;
      const carga = left / level.battery, falha = carga < 0.15 && Math.sin(t / 47) * Math.sin(t / 131) > 0.35 ? 0.25 : 1;
      // Perto da parede a mão recua o foco e a luz rebatida clareia o corredor, como na vida real.
      let livreM = 0; while (livreM < 7 && !solid(me.x + (dx * livreM) / CEL, me.y + (dz * livreM) / CEL)) livreM += 0.15;
      abertura += (livreM - abertura) * Math.min(1, dt * 6);
      const junto = Math.max(0.05, Math.min(1, (abertura / 5) ** 1.6)); ambiente.intensity = 0.75 + (1 - Math.min(1, abertura / 4)) * 1.5 * Math.min(1, 0.3 + carga);
      lanterna.intensity = 84 * junto * Math.max(0.45, Math.min(1, 0.5 + carga)) * falha * (over && left <= 0 ? 0 : 1);
      const desvio = 0.05 + 0.13 * Math.min(1, abertura / 4); lanterna.position.set(camera.position.x - dz * desvio - dx * 0.25, OLHO - desvio, camera.position.z + dx * desvio - dz * 0.25);
      mira.lerp(new T.Vector3(dx, 0, dz), 1 - Math.exp(-dt * 11)); if (mira.lengthSq() < 0.01) mira.set(dx, 0, dz);
      lanterna.target.position.set(lanterna.position.x + mira.x * 6 + dz * desvio, OLHO - 0.4 + passo * 0.09 * forca, lanterna.position.z + mira.z * 6 - dx * desvio);
      maoPose(dt, passo, forca); tranco = Math.max(0, tranco - dt * 7); camera.rotation.x += tranco * 0.012; camera.rotation.z += tranco > 1.4 ? Math.sin(t / 22) * 0.02 : 0;
      ameacas.desenhar(pausedRef.current ? 0 : dt, t);
      const lado = ameacas.aviso(), ri = ameacas.rumoInterno();
      if (seta.current) { seta.current.style.opacity = lado === null ? '0' : '1'; if (lado !== null) seta.current.style.transform = `rotate(${lado}rad)`; }
      if (alvoRef.current) { alvoRef.current.dataset.on = String(!!ri); if (ri) { (alvoRef.current.firstElementChild as HTMLElement).style.transform = `rotate(${ri.lado}rad)`; const tx = `${ameacas.interno?.estado === 'conduz' ? 'Conduza ao alojamento' : 'Interno em fuga'}, ${Math.max(1, Math.round(ri.d * CEL))} m`, sp = alvoRef.current.lastElementChild!; if (sp.textContent !== tx) sp.textContent = tx; } }
      if (poRef.current && poRef.current.textContent !== String(f.po)) poRef.current.textContent = String(f.po);
      f.focoA += (f.foco - f.focoA) * Math.min(1, dt * 7); lanterna.angle = 0.68 - f.focoA * 0.4; lanterna.intensity *= (f.atual === 'lanterna' ? 0.8 + f.focoA * 1.5 : 0.62);
      const nvAlvo = f.atual === 'visao' && f.alto > 0.8 && !f.prox ? 1 : 0; f.nv += (nvAlvo - f.nv) * Math.min(1, dt * (nvAlvo ? 7 : 14));
      if (f.nv > 0.01) { ambiente.intensity += f.nv * 5.2; lanterna.intensity *= 1 - f.nv * 0.93; }
      (cena.fog as T.Fog).far = 28 + f.nv * 34; r.toneMappingExposure = 1.25 + f.nv * 0.55;
      if (cenaRef.current) { cenaRef.current.dataset.nv = String(f.nv > 0.5); }
      const prox = done.indexOf(false);
      const perto = level.posts.map((c, i) => ({ i, d: Math.hypot(c.x + 0.5 - me.x, c.y + 0.5 - me.y) })).sort((a, b) => a.d - b.d);
      luzes.forEach((l, k) => { const p = perto[k]; if (!p) { l.intensity = 0; return; } const c = level.posts[p.i], ativo = !level.ordered || p.i === prox; l.position.set(px(c.x + 0.5), 1.45, px(c.y + 0.5)); l.color.set(done[p.i] ? 0x3fe08a : 0xffb545); l.intensity = done[p.i] ? 1.2 : ativo ? 2.2 + Math.sin(t / 260) * 0.8 : 0.6; });
      totens.forEach((q) => { q.g.rotation.y = Math.atan2(camera.position.x - q.g.position.x, camera.position.z - q.g.position.z); });
      pilhas.forEach((g, i) => { g.rotation.y = t / 600; g.position.y = 0.95 + Math.sin(t / 420 + i) * 0.05; });
      po.position.set(camera.position.x, Math.sin(t / 3000) * 0.1, camera.position.z); po.rotation.y = t / 26000;
      r.render(cena, camera);
      if (maoVista) { r.autoClear = false; r.clearDepth(); r.render(maos.cena, maos.camera); r.autoClear = true; }
      const mc = mapa.current, ctx = mc?.getContext('2d');
      if (mc && ctx && t - mapAt > 90) {
        mapAt = t; const m = Math.floor(Math.min(320 / w, 280 / h)); if (mc.width !== w * m) { mc.width = w * m; mc.height = h * m; }
        ctx.clearRect(0, 0, mc.width, mc.height); ctx.fillStyle = 'rgba(198,210,232,.3)';
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!wall[y][x]) ctx.fillRect(x * m, y * m, m, m);
        if (f.rota > 0 && rumo.length) { ctx.strokeStyle = `rgba(90,190,255,${Math.min(1, f.rota)})`; ctx.lineWidth = m * 0.34; ctx.lineJoin = 'round'; ctx.beginPath(); rumo.forEach((c, i) => ctx[i ? 'lineTo' : 'moveTo']((c.x + 0.5) * m, (c.y + 0.5) * m)); ctx.stroke(); }
        level.posts.forEach((c, i) => { ctx.fillStyle = done[i] ? '#2fbf73' : !level.ordered || i === prox ? '#ffc24a' : '#8b7a52'; ctx.beginPath(); ctx.arc((c.x + 0.5) * m, (c.y + 0.5) * m, m * 0.5, 0, 7); ctx.fill(); });
        level.packs.forEach((c, i) => { if (packs[i]) return; ctx.fillStyle = '#35d07f'; ctx.fillRect((c.x + 0.33) * m, (c.y + 0.15) * m, m * 0.34, m * 0.7); });
        ctx.fillStyle = done.every(Boolean) ? '#2fbf73' : '#d4574e'; ctx.fillRect(level.exit.x * m, level.exit.y * m, m, m);
        const cs = ameacas.alojamento; ctx.fillStyle = '#4f9dff'; ctx.fillRect(cs.x * m, cs.y * m, m, m);
        const bola = (x: number, y: number, cor: string, k: number) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x * m, y * m, m * k, 0, 7); ctx.fill(); };
        ameacas.males.forEach((o) => { if (f.nv > 0.5 || Math.hypot(o.x - me.x, o.y - me.y) < 5) bola(o.x, o.y, o.tipo === 'vulto' ? '#8fe6ff' : '#ff6a2b', 0.48); });
        const it = ameacas.interno; if (it) { bola(it.x, it.y, '#fff', 0.72); bola(it.x, it.y, '#e0232e', 0.52); }
        ctx.save(); ctx.translate(me.x * m, me.y * m); ctx.rotate(me.a); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(m * 0.95, 0); ctx.lineTo(-m * 0.6, -m * 0.62); ctx.lineTo(-m * 0.3, 0); ctx.lineTo(-m * 0.6, m * 0.62); ctx.fill(); ctx.restore();
      }
    };

    const loop = (t: number) => {
      const dt = Math.min(.05, Math.max(0, (t - last) / 1000));
      last = t;
      if (!pausedRef.current && !over) step(dt);
      draw(t, dt);
      if (t - hudAt > 180) { hudAt = t; cb.current.onHud({ left: Math.max(0, left), done: done.filter(Boolean).length, vida: Math.max(0, ameacas.placar.vida), abates: ameacas.placar.abates }); }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame); ameacas.fechar(); maos.fechar(); palco.fechar(); som.parar(); acao.current = { trocar: () => {}, usar: () => {} };
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur);
      cv.removeEventListener('pointerdown', pd); cv.removeEventListener('pointermove', pm); cv.removeEventListener('pointerup', pu); cv.removeEventListener('pointercancel', pu);
    };
  }, [level]);

  return (
    <div className="jg-cena" ref={cenaRef}>
      <canvas ref={canvas} className="jg-canvas" aria-label="Visão do agente. Para cima anda, para os lados vira." />
      <div className="jg-nv" aria-hidden />
      <img ref={mao} src={maoImg} alt="" className="jg-mao" data-f="lanterna" />
      <canvas ref={mapa} className="jg-mapa" aria-hidden />
      <div className="jg-dor" aria-hidden />
      <div ref={seta} className="jg-seta" aria-hidden><i /></div>
      <div ref={alvoRef} className="jg-alvo" data-on="false" aria-hidden><i><ChevronUp size={22} strokeWidth={3} /></i><span /></div>
      <p className="jg-msg" ref={msg} role="status" data-on="false" />
      <div className="jg-ferr" role="toolbar" aria-label="Ferramentas da ronda">
        {FERRAMENTAS.map((f, i) => <button key={f.id} type="button" aria-pressed={ferr === f.id} aria-label={f.nome} title={`${f.nome} (${i + 1})`} onPointerDown={(e) => { e.preventDefault(); acao.current.trocar(f.id); }} onClick={(e) => { if (e.detail === 0) acao.current.trocar(f.id); }}><f.Icon size={21} aria-hidden /><small>{f.nome}</small>{f.id === 'extintor' && <em ref={poRef}>6</em>}</button>)}
        <button type="button" className="jg-usar" onPointerDown={(e) => { e.preventDefault(); acao.current.usar(); }} onClick={(e) => { if (e.detail === 0) acao.current.usar(); }}><Hand size={20} aria-hidden />{usarNome}</button>
      </div>
      {erro && <p className="jg-erro" role="alert">Este aparelho não conseguiu abrir o jogo em 3D.</p>}
    </div>
  );
}

/** Direcional na tela, para celular: manda as mesmas teclas que o computador usa. */
function Pad() {
  const send = (key: string, type: 'keydown' | 'keyup') => window.dispatchEvent(new KeyboardEvent(type, { key }));
  const btn = (key: string, label: string, Icon: typeof ChevronUp, area: string) => (
    <button
      type="button" aria-label={label} style={{ gridArea: area }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); send(key, 'keydown'); }}
      onPointerUp={() => send(key, 'keyup')} onPointerCancel={() => send(key, 'keyup')} onLostPointerCapture={() => send(key, 'keyup')}
      onContextMenu={(e) => e.preventDefault()}
    ><Icon size={30} aria-hidden /></button>
  );
  return (
    <div className="jg-pad" role="group" aria-label="Direcional">
      {btn('ArrowUp', 'Andar para a frente', ChevronUp, 'u')}
      {btn('ArrowLeft', 'Virar para a esquerda', ChevronLeft, 'l')}
      {btn('ArrowRight', 'Virar para a direita', ChevronRight, 'r')}
      {btn('ArrowDown', 'Andar para trás', ChevronDown, 'd')}
    </div>
  );
}

/** Proporção da área do mapa: janela menos a barra e, no toque, o direcional. */
function stageAspect() {
  const touch = window.matchMedia?.('(pointer: coarse), (max-width: 760px)').matches;
  const pad = touch && window.innerHeight > 520 ? 225 : 0;
  return window.innerWidth / Math.max(200, window.innerHeight - 58 - pad);
}

/** Janela do jogo. `status` mostra o andamento da ronda real por cima da partida. */
export default function RondaNoturna({ open, onOpenChange, status, onWin }: { open: boolean; onOpenChange: (v: boolean) => void; status?: string; onWin?: (estrelas: number) => void }) {
  const [screen, setScreen] = useState<Screen>('menu');
  const [n, setN] = useState(1);
  const [mudo, setMudo] = useState(isMuted);
  const [run, setRun] = useState(0);
  const [stars, setStars] = useState<number[]>(readStars);
  const [hud, setHud] = useState<Hud>({ left: 0, done: 0, vida: 5, abates: 0 });
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [aspect, setAspect] = useState(stageAspect);
  const level = useMemo(() => buildLevel(n, aspect), [n, aspect]);
  const unlocked = Math.min(LEVELS, stars.filter((s) => s > 0).length + 1);
  const total = stars.reduce((a, b) => a + b, 0);
  const start = (k: number) => { const a = stageAspect(); setAspect(a); setN(k); setRun((r) => r + 1); setHud({ left: buildLevel(k, a).battery, done: 0, vida: 5, abates: 0 }); setScreen('play'); };
  const end = useCallback((won: boolean, left: number, q: Resumo) => {
    // Interno que saiu custa uma estrela.
    const nota = Math.max(1, starsFor(left, level.battery) - q.fugiram);
    if (won) { setStars(saveStars(level.n, nota)); onWin?.(nota); }
    setResumo(q); setHud((h) => ({ ...h, left, vida: Math.max(0, q.vida), abates: q.abates }));
    setScreen(won ? 'won' : 'lost');
  }, [level]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open) setScreen('menu'); }, [open]);
  useEffect(() => {
    const hide = () => { if (document.hidden) setScreen((s) => (s === 'play' ? 'pause' : s)); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  const pct = level.battery ? Math.round((hud.left / level.battery) * 100) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogPrimitive.Content className="jg" onEscapeKeyDown={(e) => { if (screen === 'play') { e.preventDefault(); setScreen('pause'); } }}>
          <DialogTitle className="sr-only">Patrulha Noturna</DialogTitle>
          <DialogDescription className="sr-only">Jogo de labirinto com lanterna, em {LEVELS} níveis.</DialogDescription>
          <header className="jg-bar" data-screen={screen}>
            <DialogClose asChild><button type="button" className="jg-back"><ArrowLeft size={19} aria-hidden />Voltar</button></DialogClose>
            <b>Patrulha Noturna<small>por Franc Denis</small></b>
            {screen !== 'menu' && <>
              <span className="jg-lv">Nível {n}</span>
              <span><MapPin size={17} aria-hidden />{hud.done} de {level.posts.length}</span>
              <span className="jg-vida" role="img" aria-label={`Fôlego ${hud.vida} de 5`}>{[1, 2, 3, 4, 5].map((i) => <Heart key={i} size={17} data-on={i <= hud.vida} fill="currentColor" aria-hidden />)}</span>
              <span className="jg-abates"><Skull size={17} aria-hidden />{hud.abates}</span>
              <span className="jg-bat" data-low={pct < 25}><BatteryFull size={18} aria-hidden /><i><u style={{ width: `${pct}%` }} /></i>{pct}%</span>
            </>}
            {status && <span className="jg-round" role="status">{status}</span>}
            <div>
              {screen === 'play' && <button type="button" className="fd-icon" aria-label="Pausar" onClick={() => setScreen('pause')}><Pause size={19} /></button>}
              <button type="button" className="fd-icon" aria-label={mudo ? 'Ligar o som' : 'Desligar o som'} onClick={() => { setMuted(!mudo); setMudo(!mudo); }}>{mudo ? <VolumeX size={19} /> : <Volume2 size={19} />}</button>
              <FullscreenButton />
            </div>
          </header>

          {screen === 'menu' ? (
            <div className="jg-menu">
              <img src={capa} alt="" />
              <div>
                <h2>Patrulha Noturna</h2>
                <p>A luz caiu e algo anda pelo pavilhão. Confira os postos, impeça as fugas e chegue à saída.</p>
                <ul>
                  <li><MapPin size={18} aria-hidden />Passe por cada posto amarelo. Do nível 5 em diante, siga a ordem dos números. A saída abre no fim.</li>
                  <li><Gavel size={18} aria-hidden />Criaturas: tonfa, escudo ou extintor. Com o escudo na mão, ataques pela frente são barrados.</li>
                  <li><Flashlight size={18} aria-hidden />Vultos: concentre o foco da lanterna neles ou use o extintor.</li>
                  <li><UserRoundCheck size={18} aria-hidden />Interno em fuga, de vermelho: alcance e siga junto até o alojamento. Com ele não se usa força.</li>
                  <li><BatteryFull size={18} aria-hidden />A pilha verde recarrega a lanterna e o extintor. Portas com luz âmbar pedem o teste com a tonfa.</li>
                </ul>
                <p className="jg-how">Setas para andar e virar, 1 a 6 para trocar de ferramenta e espaço ou um clique para usar. No celular, use o direcional e os botões na tela.</p>
                <button type="button" className="gr-btn" onClick={() => start(unlocked)}><Play size={19} fill="currentColor" aria-hidden />{total ? `Continuar no nível ${unlocked}` : 'Começar'}</button>
              </div>
              <section aria-label="Níveis">
                <h3>Níveis<span>{total} de {LEVELS * 3} estrelas</span></h3>
                <ol>{Array.from({ length: LEVELS }, (_, i) => {
                  const k = i + 1, ok = k <= unlocked;
                  return <li key={k}><button type="button" disabled={!ok} data-now={k === unlocked} onClick={() => start(k)} aria-label={ok ? `Jogar nível ${k}` : `Nível ${k}, bloqueado`}><b>{ok ? k : <Lock size={17} />}</b><Stars n={stars[i] ?? 0} size={12} /></button></li>;
                })}</ol>
              </section>
            </div>
          ) : (
            <div className="jg-stage">
              <Board key={`${n}-${run}`} level={level} paused={screen !== 'play'} onHud={setHud} onEnd={end} />
              {screen !== 'play' && (
                <div className="jg-over" role="alertdialog" aria-label="Fim de partida ou pausa">
                  <div>
                    {screen === 'won' && <Stars n={Math.max(1, starsFor(hud.left, level.battery) - (resumo?.fugiram ?? 0))} size={44} />}
                    <h2>{screen === 'won' ? (n === LEVELS ? 'Ronda completa' : 'Posto a posto, tudo conferido') : screen === 'lost' ? (resumo?.motivo === 'folego' ? 'Você ficou sem fôlego' : 'A lanterna apagou') : 'Jogo pausado'}</h2>
                    <p>{screen === 'won' ? `Sobrou ${pct}% de carga.` : screen === 'lost' ? `Você conferiu ${hud.done} de ${level.posts.length} postos.` : `Nível ${n}, ${pct}% de carga.`}</p>
                    {screen !== 'pause' && resumo && <ul className="jg-resumo"><li><Skull size={18} aria-hidden /><b>{resumo.abates}</b>ameaças vencidas</li><li><UserRoundCheck size={18} aria-hidden /><b>{resumo.conduzidos} de {resumo.fugas}</b>internos reconduzidos</li></ul>}
                    {screen === 'pause' && <button type="button" autoFocus className="gr-btn" onClick={() => setScreen('play')}><Play size={18} fill="currentColor" aria-hidden />Voltar ao jogo</button>}
                    {screen === 'won' && n < LEVELS && <button type="button" autoFocus className="gr-btn" onClick={() => start(n + 1)}>Ir para o nível {n + 1}</button>}
                    <button type="button" className={screen === 'lost' ? 'gr-btn' : 'gr-btn-line'} onClick={() => start(n)}><RotateCcw size={18} aria-hidden />Repetir o nível</button>
                    <button type="button" className="gr-btn-line" onClick={() => setScreen('menu')}><Grid3x3 size={18} aria-hidden />Ver níveis</button>
                  </div>
                </div>
              )}
            </div>
          )}
          {screen === 'play' && <Pad />}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
