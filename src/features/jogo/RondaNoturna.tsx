import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BatteryFull, Binoculars, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Flashlight, Gavel, Grid3x3, Hand, Lock, MapPin, Pause, Play, RadioTower, RotateCcw, DoorOpen, FireExtinguisher, Flame, Heart, Shield, Skull, Star, Volume2, VolumeX } from 'lucide-react';
import { Dialog, DialogClose, DialogDescription, DialogPortal, DialogTitle } from '@/components/ui/dialog';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { FullscreenButton } from '@/components/FullscreenButton';
import { anuncio, estencil, QUANTOS } from '@/features/jogos/cartazes';
import paredeImg from '@/assets/jogos3d/parede.webp';
import portaImg from '@/assets/jogos3d/porta.webp';
import pisoImg from '@/assets/jogos3d/piso.webp';
import { T, criarPalco, pintar, tex } from '@/features/jogos/tres';
import { criarCorrida } from '@/features/jogos/corrida';
import { isMuted, play, setMuted } from '@/features/jogos/sfx';
import capa from '@/assets/midias/ronda-noturna.webp';
import { LEVELS, TILES_PER_SECOND, buildLevel, distances, readStars, saveStars, starsFor, type Level } from './maze';
import { criarAmeacas, type Placar } from './ameacas';
import { criarMaos } from './maos';
import { mobiliar } from './corredor';
import { SALAS, criarPavilhao } from './pavilhao';
import { prepararMonstros } from './monstros';
import './jogo.css';

type Screen = 'menu' | 'play' | 'pause' | 'won' | 'lost';
interface Hud { left: number; done: number; vida: number; abates: number }
interface Resumo extends Placar { motivo: 'saida' | 'carga' | 'folego' }
const KEYS: Record<string, [number, number]> = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };

function Stars({ n, size = 18 }: { n: number; size?: number }) {
  return <span className="jg-stars" role="img" aria-label={`${n} de 3 estrelas`}>{[1, 2, 3].map((i) => <Star key={i} size={size} data-on={i <= n} fill="currentColor" aria-hidden />)}</span>;
}

const FERRAMENTAS = [
  { id: 'lanterna', nome: 'Lanterna', Icon: Flashlight, usar: 'Mudar o foco' },
  { id: 'radio', nome: 'Rádio', Icon: RadioTower, usar: 'Chamar a central' },
  { id: 'visao', nome: 'Visão noturna', Icon: Binoculars, usar: 'Baixar o binóculo' },
  { id: 'tonfa', nome: 'Tonfa', Icon: Gavel, usar: 'Golpear' },
  { id: 'escudo', nome: 'Escudo', Icon: Shield, usar: 'Investir' },
  { id: 'extintor', nome: 'Extintor', Icon: FireExtinguisher, usar: 'Disparar' },
] as const;
type Ferramenta = (typeof FERRAMENTAS)[number]['id'];

const CEL = 2.3, ALT = 2.75, OLHO = 1.62; // metros

/** Uma partida: o pavilhão em 3D, só com a luz da lanterna e das emergências. */
function Board({ level, paused, onHud, onEnd }: { level: Level; paused: boolean; onHud: (h: Hud) => void; onEnd: (won: boolean, left: number, r: Resumo) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mapa = useRef<HTMLCanvasElement>(null);
  const [perto, setPerto] = useState('');
  const cenaRef = useRef<HTMLDivElement>(null);
  const msg = useRef<HTMLParagraphElement>(null);
  const seta = useRef<HTMLDivElement>(null), poRef = useRef<HTMLElement>(null);
  const [ferr, setFerr] = useState<Ferramenta>('lanterna');
  const acao = useRef<{ trocar: (f: Ferramenta) => void; usar: () => void; mexer: () => void }>({ trocar: () => {}, usar: () => {}, mexer: () => {} });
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

    // Luminárias apagadas e canos, distribuídos sempre do mesmo jeito em cada nível.
    const sorte = (x: number, y: number, k: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7 + level.n) * 43758.5453; return v - Math.floor(v); };
    const tubos: { x: number; z: number; ry: number }[] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (wall[y][x]) continue;
      if (sorte(x, y, 9) < 0.34) tubos.push({ x: px(x + 0.5), z: px(y + 0.5), ry: wall[y][x - 1] === false || wall[y][x + 1] === false ? Math.PI / 2 : 0 });
    }
    const instancias = (geo: T.BufferGeometry, mat: T.Material, itens: { x: number; z: number; ry: number }[], y: number, sombra = false) => { if (!itens.length) return; const m = new T.InstancedMesh(geo, mat, itens.length); itens.forEach((p, i) => { o3.position.set(p.x, y, p.z); o3.rotation.set(0, p.ry, 0); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); }); m.receiveShadow = true; m.castShadow = sombra; cena.add(m); };
    const ferro = new T.MeshStandardMaterial({ color: 0x39414d, roughness: 0.5, metalness: 0.6 });
    const pt = tex(portaImg), portaMat = new T.MeshStandardMaterial({ map: pt, bumpMap: pt, bumpScale: 4, roughness: 0.6, metalness: 0.2, color: 0x7f8b9e });
    instancias(new T.BoxGeometry(0.24, 0.09, 1.3), new T.MeshStandardMaterial({ color: 0xb9c0c9, roughness: 0.4, emissive: 0x20262f }), tubos, ALT - 0.05);

    // Cartazes com foto e a assinatura do desenvolvedor pelas paredes dos corredores.
    const comCartaz = new Set<string>();
    { const lugares: { x: number; z: number; ry: number }[][] = Array.from({ length: QUANTOS + 1 }, () => []), ocupada = (x: number, y: number) => [...level.posts, level.exit].some((q) => q.x === x && q.y === y) || level.portas.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 1) || level.salas.some((s) => x >= s.x && x < s.x + 3 && y >= s.y && y < s.y + 3);
      let n = Math.floor(sorte(3, 5, 1) * QUANTOS), autor = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (wall[y][x] || ocupada(x, y)) continue; const lados = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([a, b]) => wall[y + b]?.[x + a] !== false); if (!lados.length || sorte(x, y, 21) > 0.24) continue;
        const [a, b] = lados[Math.floor(sorte(x, y, 22) * lados.length)], pinta = autor++ % 4 === 0; comCartaz.add(`${x},${y}`); lugares[pinta ? QUANTOS : n++ % QUANTOS].push({ x: px(x + 0.5 + a * 0.5) - a * 0.02, z: px(y + 0.5 + b * 0.5) - b * 0.02, ry: Math.atan2(-a, -b) }); }
      const papel = new T.PlaneGeometry(0.78, 1.1), moldura = new T.BoxGeometry(0.84, 1.16, 0.03);
      lugares.forEach((l, i) => { if (!l.length) return; if (i === QUANTOS) { instancias(new T.PlaneGeometry(1.5, 0.586), new T.MeshStandardMaterial({ map: estencil(), transparent: true, depthWrite: false, roughness: 0.9 }), l, 1.72); return; } instancias(moldura, ferro, l, 1.62); instancias(papel, new T.MeshStandardMaterial({ map: anuncio(i, 512, 722), roughness: 0.55 }), l.map((p) => ({ ...p, x: p.x + Math.sin(p.ry) * 0.018, z: p.z + Math.cos(p.ry) * 0.018 })), 1.62); });
    }

    const reservada = new Set([level.start, level.exit, ...level.posts, ...level.packs].map((c) => `${c.x},${c.y}`));
    const corredor = mobiliar({ cena, level, CEL, ALT, sorte, livre: (x, y) => !comCartaz.has(`${x},${y}`) && !reservada.has(`${x},${y}`) && !level.portas.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 2) });
    const pav = criarPavilhao({ cena, level, CEL, ALT, ferro, chao: corredor.chao });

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

    const som = criarCorrida('cimento');
    // Ferramentas: guarda uma, saca outra, e cada uma tem o próprio gesto.
    const f = { atual: 'lanterna' as Ferramenta, prox: null as Ferramenta | null, alto: 0, uso: 0, combo: 0, bloq: 0, foco: 0, focoA: 0, nv: 0, rota: 0, espera: 0, chamada: 0, aviso: 0, po: 6, jato: 0 };
    let abertas = 0, dica = 0;
    const falar = (t: string, s = 4) => { if (msg.current) { msg.current.textContent = t; msg.current.dataset.on = 'true'; } f.aviso = s; };
    const ameacas = criarAmeacas({
      pav, cena, level, CEL, ALT, me, falar,
      sentir: (q) => { tranco = q === 'dor' ? 2.6 : 1.3; if (q === 'bloqueio') f.bloq = 1; congela = q === 'dor' ? 0.05 : 0.085; navigator.vibrate?.(q === 'dor' ? [60, 40, 60] : 30); play(q === 'dor' ? 'dor' : q === 'bloqueio' ? 'bloqueio' : 'pancada'); hudAt = 0; if (q === 'dor' && cenaRef.current) { cenaRef.current.dataset.dor = 'false'; void cenaRef.current.offsetWidth; cenaRef.current.dataset.dor = 'true'; } },
      carga: (k) => { left = Math.max(1, Math.min(level.battery, left + level.battery * k)); hudAt = 0; },
      apara: () => f.atual === 'escudo' && f.uso > 0.3,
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
      } else if (f.atual === 'tonfa') { f.uso = 0.55; f.combo++; som.golpe(); }
      else if (f.atual === 'escudo') { f.uso = 0.6; som.golpe(); }
      else if (f.atual === 'extintor') {
        if (f.po < 1) { play('no'); falar('Extintor vazio: a pilha verde também recarrega o pó', 2.5); return; }
        f.po--; f.uso = 0.75; f.jato = 0; play('jato');
      }
      else trocar('lanterna');
    };
    /** Abre portas e revista armários. */
    let revista: { a: (typeof pav.armarios)[number]; t: number } | null = null, rotulo = '', camera2 = 0;
    const mexer = () => {
      if (pausedRef.current || over || revista) return false; const q = pav.foco(me); if (!q) return false;
      if (q.tipo === 'porta') { if (!pav.mexer(q.v, me.x, me.y, [me, ...ameacas.males])) falar('Tem alguém no vão da porta', 1.6); else { if (q.v.aberta) abertas++; som.metal(); tranco = Math.max(tranco, 0.5); } }
      else { q.a.aberto = true; revista = { a: q.a, t: 0.8 }; som.metal(); }
      return true;
    };
    const achar = (a: (typeof pav.armarios)[number]) => {
      const s = SALAS[level.salas[a.sala].tipo]; play('target'); hudAt = 0;
      if (s.achado === 'po') { f.po = 6; left = Math.min(level.battery, left + level.battery * 0.05); falar('Depósito: extintor cheio de novo e carga +5%', 3.4); }
      else if (s.achado === 'folego') { ameacas.placar.vida = Math.min(5, ameacas.placar.vida + 2); falar('Enfermaria: curativo aplicado, fôlego +2', 3.4); }
      else if (s.achado === 'camera') { camera2 = 25; falar('Câmeras ligadas: o mapa mostra tudo que se mexe por 25 s', 4); }
      else { left = Math.min(level.battery, left + level.battery * 0.1); falar('Pilha encontrada no armário, carga +10%', 3.4); }
    };
    acao.current = { trocar, usar, mexer };
    const held = new Set<string>();
    let drag: { x: number; y: number; dx: number; dy: number } | null = null;
    let left = level.battery, last = performance.now(), hudAt = 0, mapAt = 0, frame = 0, over = false, pe = 0, toque = 0;

    const down = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (KEYS[k]) { held.add(k); e.preventDefault(); return; } if (e.repeat) return; if (k >= '1' && k <= '6') trocar(FERRAMENTAS[+k - 1].id); else if (k === 'e' || k === 'enter') { e.preventDefault(); if (!mexer()) falar('Chegue perto de uma porta ou de um armário', 1.6); } else if (k === ' ' || k === 'f') { e.preventDefault(); usar(); } };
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
        const v = me.v * dt, vx = Math.cos(me.a) * v, vy = Math.sin(me.a) * v, k = 0.2;
        const free = (x: number, y: number) => pav.cabe(x, y, k); pav.centrar(me, vx, vy, dt);
        const x0 = me.x, y0 = me.y; if (free(me.x + vx, me.y)) me.x += vx;
        if (free(me.x, me.y + vy)) me.y += vy;
        // Esbarrou de frente em um móvel ou batente: contorna pelo lado que estiver livre.
        if (Math.hypot(me.x - x0, me.y - y0) < Math.abs(v) * 0.45) {
          const s = Math.sign(v), fx = Math.cos(me.a) * s, fy = Math.sin(me.a) * s, eixoX = Math.abs(fx) > Math.abs(fy), ax = eixoX ? Math.sign(fx) * 0.12 : 0, ay = eixoX ? 0 : Math.sign(fy) * 0.12;
          busca: for (let q = 0.06; q < 0.55; q += 0.06) for (const l of [1, -1]) { const ox = eixoX ? 0 : l, oy = eixoX ? l : 0; if (!free(me.x + ox * q, me.y + oy * q) || !free(me.x + ox * q + ax, me.y + oy * q + ay)) continue; const d = Math.min(q, dt * 1.5); if (free(me.x + ox * d, me.y + oy * d)) { me.x += ox * d; me.y += oy * d; } break busca; }
        }
        me.anda += Math.abs(v) * CEL;
        const p = Math.floor(me.anda / 1.25); if (p !== pe) { pe = p; som.passo(p % 2 === 0); }
      }
      // Se um tranco deixou o corpo encostado em um móvel, desliza de volta para o meio da célula.
      if (!pav.cabe(me.x, me.y, 0.19)) { me.x += (Math.floor(me.x) + 0.5 - me.x) * Math.min(1, dt * 4); me.y += (Math.floor(me.y) + 0.5 - me.y) * Math.min(1, dt * 4); }
      som.vento(0.9);
      pav.passo(dt); camera2 = Math.max(0, camera2 - dt); if (revista && (revista.t -= dt) <= 0) { achar(revista.a); revista = null; }
      const q = revista ? null : pav.foco(me), novo = q?.rotulo ?? ''; if (novo !== rotulo) { rotulo = novo; setPerto(novo); }
      // Ensina a abrir: avisa ao avistar uma porta fechada, até a pessoa abrir duas.
      if (abertas < 2 && !q && (dica -= dt) <= 0) {
        const v = pav.vaos.find((o) => { const dx = o.cx - me.x, dy = o.cy - me.y, d = Math.hypot(dx, dy); if (o.aberta || d > 3.2 || (dx * Math.cos(me.a) + dy * Math.sin(me.a)) / d < 0.8) return false; for (let s = 0.3; s < d - 0.6; s += 0.25) if (solid(me.x + (dx / d) * s, me.y + (dy / d) * s)) return false; return true; });
        if (v) { dica = 9; falar(TOQUE ? 'Porta à frente: chegue perto e toque em “Abrir porta”' : 'Porta à frente: chegue perto e aperte E para abrir', 4); }
      }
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
      if (f.prox) { f.alto -= dt * 5.5; if (f.alto <= 0) { f.alto = 0; f.atual = f.prox; f.prox = null; } }
      else f.alto = Math.min(1, f.alto + dt * 3.6);
      f.uso = Math.max(0, f.uso - dt);
      f.bloq = Math.max(0, f.bloq - dt * 4.5); const u = f.uso, dura = { lanterna: 0.25, radio: 2.4, visao: 1, tonfa: 0.55, escudo: 0.6, extintor: 0.75 }[f.atual];
      maoVista = maos.pose({ qual: f.atual, alto: f.alto, p: u > 0 ? 1 - u / dura : 0, passo: passo * forca, vira: me.va, aspecto: camera.aspect, foco: f.focoA, combo: f.combo, bloqueio: f.bloq, dt }); maos.clarear(Math.min(1, ambiente.intensity / 1.8));
      if (f.atual === 'escudo' && usoAntes.v > 0.42 && u <= 0.42 && u > 0) ameacas.golpear('escudo');
      if (f.atual === 'extintor' && u > 0) { const ox = Math.cos(me.a), oz = Math.sin(me.a); ameacas.jato(camera.position.x + ox * 0.95 - oz * 0.05, camera.position.y - 0.25, camera.position.z + oz * 0.95 + ox * 0.05); if (usoAntes.v > 0.55 && u <= 0.55) ameacas.golpear('extintor'); }
      // Instante do impacto da tonfa. Sem ninguém na frente, bater na porta só faz barulho.
      if (f.atual === 'tonfa' && usoAntes.v > 0.33 && u <= 0.33 && u > 0 && !ameacas.golpear('tonfa')) {
        const q = pav.foco(me); if (q?.tipo === 'porta' && !q.v.aberta) { som.metal(); navigator.vibrate?.(35); tranco = 1; }
      }
      usoAntes.v = u;
    };
    let tranco = 0, maoVista = false, congela = 0;
    const draw = (t: number, dt: number) => {
      const passo = Math.sin((me.anda / 1.25) * Math.PI), forca = Math.min(1, Math.abs(me.v) / 2.4), dx = Math.cos(me.a), dz = Math.sin(me.a);
      const retrato = camera.aspect < 1, fov = retrato ? 74 : 62;
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
      camera.position.set(px(me.x) - dz * passo * 0.022 * forca, OLHO - Math.abs(passo) * 0.045 * forca, px(me.y) + dx * passo * 0.022 * forca);
      camera.lookAt(camera.position.x + dx, camera.position.y - 0.05, camera.position.z + dz); camera.rotation.z -= me.va * 0.008;
      const carga = left / level.battery, medo = ameacas.medo, falha = (carga < 0.15 || medo > 0.3) && Math.sin(t / 47) * Math.sin(t / 131) > (carga < 0.15 ? 0.35 : 0.85 - medo * 0.45) ? 0.25 : 1;
      // Perto da parede a mão recua o foco e a luz rebatida clareia o corredor, como na vida real.
      let livreM = 0; while (livreM < 7 && !pav.cego(me.x + (dx * livreM) / CEL, me.y + (dz * livreM) / CEL)) livreM += 0.15;
      abertura += (livreM - abertura) * Math.min(1, dt * 6);
      const junto = Math.max(0.05, Math.min(1, (abertura / 5) ** 1.6)); ambiente.intensity = 0.75 + (1 - Math.min(1, abertura / 4)) * 1.5 * Math.min(1, 0.3 + carga);
      lanterna.intensity = 84 * junto * Math.max(0.45, Math.min(1, 0.5 + carga)) * falha * (over && left <= 0 ? 0 : 1);
      const desvio = 0.05 + 0.13 * Math.min(1, abertura / 4); lanterna.position.set(camera.position.x - dz * desvio - dx * 0.25, OLHO - desvio, camera.position.z + dx * desvio - dz * 0.25);
      mira.lerp(new T.Vector3(dx, 0, dz), 1 - Math.exp(-dt * 11)); if (mira.lengthSq() < 0.01) mira.set(dx, 0, dz);
      lanterna.target.position.set(lanterna.position.x + mira.x * 6 + dz * desvio, OLHO - 0.4 + passo * 0.09 * forca, lanterna.position.z + mira.z * 6 - dx * desvio);
      maoPose(dt, passo, forca); tranco = Math.max(0, tranco - dt * 7); camera.rotation.x += tranco * 0.012; camera.rotation.z += tranco > 1.4 ? Math.sin(t / 22) * 0.02 : 0;
      // O corpo acompanha o golpe: arma para trás e gira junto com o braço.
      if (f.atual === 'tonfa' && f.uso > 0) { const p = 1 - f.uso / 0.55, g = (p < 0.26 ? -p / 0.26 : p < 0.45 ? -1 + ((p - 0.26) / 0.19) * 2 : 1 - (p - 0.45) / 0.55) * [1, -1, 0][f.combo % 3]; camera.rotation.z += g * 0.016; camera.rotation.x -= Math.max(0, Math.sin(p * Math.PI)) * ([0, 0, 1][f.combo % 3] ? 0.03 : 0.012); }
      ameacas.desenhar(pausedRef.current ? 0 : dt, t); corredor.quadro(t, camera.position.x, camera.position.z);
      const lado = ameacas.aviso(); tranco = Math.max(tranco, ameacas.tremor());
      if (seta.current) { seta.current.style.opacity = lado === null ? '0' : '1'; if (lado !== null) seta.current.style.transform = `rotate(${lado}rad)`; }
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
        pav.mapa(ctx, m);
        if (f.rota > 0 && rumo.length) { ctx.strokeStyle = `rgba(90,190,255,${Math.min(1, f.rota)})`; ctx.lineWidth = m * 0.34; ctx.lineJoin = 'round'; ctx.beginPath(); rumo.forEach((c, i) => ctx[i ? 'lineTo' : 'moveTo']((c.x + 0.5) * m, (c.y + 0.5) * m)); ctx.stroke(); }
        level.posts.forEach((c, i) => { ctx.fillStyle = done[i] ? '#2fbf73' : !level.ordered || i === prox ? '#ffc24a' : '#8b7a52'; ctx.beginPath(); ctx.arc((c.x + 0.5) * m, (c.y + 0.5) * m, m * 0.5, 0, 7); ctx.fill(); });
        level.packs.forEach((c, i) => { if (packs[i]) return; ctx.fillStyle = '#35d07f'; ctx.fillRect((c.x + 0.33) * m, (c.y + 0.15) * m, m * 0.34, m * 0.7); });
        ctx.fillStyle = done.every(Boolean) ? '#2fbf73' : '#d4574e'; ctx.fillRect(level.exit.x * m, level.exit.y * m, m, m);
        const bola = (x: number, y: number, cor: string, k: number) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x * m, y * m, m * k, 0, 7); ctx.fill(); };
        ameacas.males.forEach((o) => { if (f.nv > 0.5 || camera2 > 0 || Math.hypot(o.x - me.x, o.y - me.y) < 5) bola(o.x, o.y, { vulto: '#8fe6ff', rastejador: '#ff4a3a', bruto: '#ff8a2b', colosso: '#b98aff' }[o.tipo], o.tipo === 'colosso' ? 0.75 : 0.48); });
        ctx.save(); ctx.translate(me.x * m, me.y * m); ctx.rotate(me.a); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(m * 0.95, 0); ctx.lineTo(-m * 0.6, -m * 0.62); ctx.lineTo(-m * 0.3, 0); ctx.lineTo(-m * 0.6, m * 0.62); ctx.fill(); ctx.restore();
      }
    };

    const loop = (t: number) => {
      const dt = Math.min(.05, Math.max(0, (t - last) / 1000));
      last = t;
      // No acerto o tempo prende por um instante: dá peso à pancada.
      congela = Math.max(0, congela - dt); const d2 = congela > 0 ? dt * 0.08 : dt;
      if (!pausedRef.current && !over) step(d2);
      draw(t, d2);
      if (t - hudAt > 180) { hudAt = t; cb.current.onHud({ left: Math.max(0, left), done: done.filter(Boolean).length, vida: Math.max(0, ameacas.placar.vida), abates: ameacas.placar.abates }); }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame); ameacas.fechar(); maos.fechar(); palco.fechar(); som.parar(); acao.current = { trocar: () => {}, usar: () => {}, mexer: () => {} };
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur);
      cv.removeEventListener('pointerdown', pd); cv.removeEventListener('pointermove', pm); cv.removeEventListener('pointerup', pu); cv.removeEventListener('pointercancel', pu);
    };
  }, [level]);

  return (
    <div className="jg-cena" ref={cenaRef}>
      <canvas ref={canvas} className="jg-canvas" aria-label="Visão do agente. Para cima anda, para os lados vira." />
      <div className="jg-nv" aria-hidden />
      <canvas ref={mapa} className="jg-mapa" aria-hidden />
      <div className="jg-dor" aria-hidden />
      <div ref={seta} className="jg-seta" aria-hidden><i /></div>
      {perto && <button type="button" className="jg-abrir" onPointerDown={(e) => { e.preventDefault(); acao.current.mexer(); }} onClick={(e) => { if (e.detail === 0) acao.current.mexer(); }}><DoorOpen size={22} aria-hidden />{TOQUE ? perto : <><span className="jg-aperte">Aperte</span><kbd>E</kbd><span>{`para ${perto.charAt(0).toLowerCase()}${perto.slice(1)}`}</span></>}</button>}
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
  const pad = touch && window.innerHeight > 520 ? 118 : 0;
  const alto = parseFloat(document.documentElement.style.getPropertyValue('--tela')) || window.innerHeight;
  return window.innerWidth / Math.max(200, alto - 58 - pad);
}

/** Janela do jogo. `status` mostra o andamento da ronda real por cima da partida. */
/** Tela de toque: a dica fala em tocar no botão, e não em tecla. */
const TOQUE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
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
    const nota = starsFor(left, level.battery);
    if (won) { setStars(saveStars(level.n, nota)); onWin?.(nota); }
    setResumo(q); setHud((h) => ({ ...h, left, vida: Math.max(0, q.vida), abates: q.abates }));
    setScreen(won ? 'won' : 'lost');
  }, [level]); // eslint-disable-line react-hooks/exhaustive-deps
  // Os monstros são esculpidos enquanto se lê o menu.
  useEffect(() => { if (!open) setScreen('menu'); else void prepararMonstros(); }, [open]);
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
            <b>Patrulha Noturna<small className="jx-dev">Desenvolvido por <b>Franc Denis</b></small></b>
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
                <p>A luz caiu e algo anda pelo pavilhão. Confira os postos, enfrente o que aparecer e chegue à saída.</p>
                <ul>
                  <li><MapPin size={18} aria-hidden />Passe pelos postos amarelos e saia. Do nível 5 em diante, siga os números.</li>
                  <li><Shield size={18} aria-hidden />O escudo apara de frente. Invista na hora do ataque e o monstro fica caído.</li>
                  <li><Flashlight size={18} aria-hidden />Vultos: concentre a lanterna neles ou use o extintor.</li>
                  <li><DoorOpen size={18} aria-hidden />Reviste os armários das salas. Porta fechada atrasa quem persegue.</li>
                </ul>
                <p className="jg-how">Setas ou WASD andam, E abre, 1 a 6 trocam a ferramenta, espaço usa. No celular, use os botões da tela.</p>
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
                    {screen === 'won' && <Stars n={starsFor(hud.left, level.battery)} size={44} />}
                    <h2>{screen === 'won' ? (n === LEVELS ? 'Ronda completa' : 'Posto a posto, tudo conferido') : screen === 'lost' ? (resumo?.motivo === 'folego' ? 'Você ficou sem fôlego' : 'A lanterna apagou') : 'Jogo pausado'}</h2>
                    <p>{screen === 'won' ? `Sobrou ${pct}% de carga.` : screen === 'lost' ? `Você conferiu ${hud.done} de ${level.posts.length} postos.` : `Nível ${n}, ${pct}% de carga.`}</p>
                    {screen !== 'pause' && resumo && <ul className="jg-resumo"><li><Skull size={18} aria-hidden /><b>{resumo.abates}</b>ameaças vencidas</li><li><Flame size={18} aria-hidden /><b>{resumo.sequencia}</b>maior sequência</li></ul>}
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
