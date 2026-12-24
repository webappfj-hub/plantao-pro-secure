import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Footprints, Hand, RadioTower, RotateCcw, Star, Wind } from 'lucide-react';
import capa from '@/assets/jogos2/capa-fuga.webp';
import retratoFarda from '@/assets/jogos2/ag-farda.webp';
import retratoPolo from '@/assets/jogos2/ag-polo.webp';
import retratoPaisana from '@/assets/jogos2/ag-paisana.webp';
import { CENARIOS, type CenarioId } from './cenarios';
import { montarMundo, type Local, type Mundo } from './mundo3d';
import { AGENTES, FUGITIVOS, criarAgente, criarFugitivo, gesto } from './personagens';
import { carregarCarro } from './carros3d';
import { T, criarPalco, pintar, type Pessoa } from './tres';
import { criarCorrida } from './corrida';
import { play } from './sfx';

/** Evasão: corrida a pé, em terceira pessoa, até alcançar quem fugiu. Sem arma e sem agressão: termina em recondução. */
const MISSOES: { unidade: string; nome: string; cena: CenarioId; fugas: number; gap: number; vFuga: number; espaco: number; tempo: number }[] = [
  { unidade: 'CS Feijó', nome: 'Fundos da unidade, à noite', cena: 'noite', fugas: 1, gap: 15, vFuga: 4.75, espaco: 12, tempo: 60 },
  { unidade: 'CS Brasiléia', nome: 'Pasto e estrada de terra', cena: 'dia', fugas: 2, gap: 15, vFuga: 4.8, espaco: 11, tempo: 100 },
  { unidade: 'CS Purus', nome: 'Trilha na mata, ao amanhecer', cena: 'amanhecer', fugas: 2, gap: 16, vFuga: 4.85, espaco: 10, tempo: 100 },
  { unidade: 'CS Juruá', nome: 'Vila na beira do rio', cena: 'rio', fugas: 3, gap: 15, vFuga: 4.9, espaco: 9.5, tempo: 140 },
  { unidade: 'CS Acre', nome: 'Ruas de Rio Branco', cena: 'cidade', fugas: 3, gap: 16, vFuga: 5, espaco: 9, tempo: 145 },
];
/** Lugares de cada missão. A partida começa num deles, sorteado, e cada evadido foge por um diferente. */
const L = (cena: CenarioId, chao: Local['chao'], lados: Local['lados'], meia = 2.9): Local => ({ cena, chao, lados, meia });
const LOCAIS: Local[][] = [
  [L('noite', 'terra', 'muro'), L('noite', 'asfalto', 'vila', 3.4), L('noite', 'terra', 'mata')],
  [L('dia', 'terra', 'mata'), L('dia', 'asfalto', 'vila', 3.4), L('dia', 'terra', 'muro')],
  [L('amanhecer', 'terra', 'mata'), L('amanhecer', 'terra', 'vila'), L('amanhecer', 'terra', 'muro')],
  [L('rio', 'asfalto', 'vila', 3.4), L('rio', 'terra', 'mata'), L('rio', 'terra', 'vila')],
  [L('cidade', 'asfalto', 'cidade', 3.4), L('cidade', 'asfalto', 'vila', 3.4), L('noite', 'asfalto', 'cidade', 3.4)],
];
/** Como passar por cada obstáculo. O tambor rolando (6) só aparece quando quem foge o derruba. */
const OBST = ['pula', 'pula', 'pula', 'desvia', 'desvia', 'desliza', 'pula', 'lama'] as const;
const METRO = 2.6; // uma unidade de faixa em metros do mundo 3D
const FAIXA = 0.62; // distância entre as três faixas
const LONGE = 38; // além disso, a pessoa some de vista
const GRAV = 17, IMPULSO = 6.4;
const PASSADA = 0.52; // sexto do ciclo: 3,1 m por ciclo, o tamanho real da passada; mais que isso o pé patina
const ALCANCE = 3.2; // distância em que dá para abordar

const KEY = 'plantaopro_evasao_v1', KEY_AGENTE = 'plantaopro_evasao_agente';
const lerAgente = () => { try { return Math.max(0, AGENTES.findIndex((a) => a.id === localStorage.getItem(KEY_AGENTE))); } catch { return 0; } };
const ler = (): number[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const RETRATOS = [retratoFarda, retratoPolo, retratoPaisana];
type Fim = { venceu: boolean; estrelas: number; motivo: string };
type Obst = { z: number; lane: number; k: number; batido: boolean };
type Acao = 'esq' | 'dir' | 'pular' | 'deslizar' | 'abordar' | 'apoio';

export function Evasao() {
  const [fase, setFase] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const [fim, setFim] = useState<Fim | null>(null);
  const [estrelas, setEstrelas] = useState<number[]>(ler);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const agir = useRef<(a: Acao) => void>(() => {});
  const forca = useRef(false);
  const botao = useRef<HTMLButtonElement>(null);
  const aviso = useRef<HTMLDivElement>(null);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState(false);
  const [quem, setQuem] = useState(lerAgente), [apoios, setApoios] = useState(1);
  const recadoRef = useRef<HTMLParagraphElement>(null);
  const escolher = (i: number) => { setQuem(i); try { localStorage.setItem(KEY_AGENTE, AGENTES[i].id); } catch { /* vale até fechar */ } };
  const comecar = (k: number) => { forca.current = false; setFim(null); setPronto(false); setApoios(MISSOES[k].fugas > 2 ? 2 : 1); setFase(k); setRun((r) => r + 1); };

  useEffect(() => {
    if (fase === null) return;
    const cv = canvas.current!;
    const m = MISSOES[fase], cn = CENARIOS[m.cena], ag = AGENTES[quem];
    let palco: ReturnType<typeof criarPalco>;
    try { palco = criarPalco(cv); } catch { setErro(true); return; }
    const { r, cena, camera } = palco;
    const locais = [...LOCAIS[fase]].sort(() => Math.random() - 0.5), visuais = [FUGITIVOS[0], ...FUGITIVOS.slice(1).sort(() => Math.random() - 0.5)].slice(0, m.fugas);
    let mundo: Mundo = montarMundo(cena, r, locais[0]), escuro = mundo.escuro;
    const lanterna = new T.SpotLight(0xfff0cf, 0, 34, 0.5, 0.9, 1.5); cena.add(lanterna, lanterna.target);
    const enche = new T.DirectionalLight(0xffffff, 0.9); enche.position.set(2, 4, 9); cena.add(enche);
    // Carros parados na rua, para o lugar parecer habitado.
    let parados: Awaited<ReturnType<typeof carregarCarro>> | null = null;
    const decorar = () => { const l = locais[pegos % locais.length]; if (!parados || l.chao !== 'asfalto') return; for (let i = 0; i < 5; i++) { const c = parados.novo(i), s = i % 2 ? 1 : -1; c.lanternas.forEach((q) => { q.visible = false; }); c.no.position.set(s * (l.meia + 0.55), 0.06, -10 - i * 22 - Math.random() * 8); if (s < 0) c.no.rotation.y = Math.PI; mundo.encostar(c.no); } };
    void carregarCarro('hatch', [null, [0.2, 0.34, 0.62], [0.26, 0.28, 0.31], [0.86, 0.8, 0.66]]).then((c) => { if (vivo) { parados = c; decorar(); } }).catch(() => {});
    const acender = () => { escuro = mundo.escuro; lanterna.intensity = escuro ? 90 : 0; }; acender();

    // Obstáculos de verdade, em volume.
    const madeira = pintar(128, 128, (c) => { c.fillStyle = '#7a5a3c'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 150; i++) { c.strokeStyle = `rgba(${Math.random() > 0.5 ? '40,24,12' : '190,150,110'},.18)`; const py = Math.random() * 128; c.beginPath(); c.moveTo(0, py); c.bezierCurveTo(40, py + 4, 80, py - 4, 128, py); c.stroke(); } });
    const mad = new T.MeshStandardMaterial({ map: madeira, bumpMap: madeira, bumpScale: 2, roughness: 0.9 }), borracha = new T.MeshStandardMaterial({ color: 0x191a1c, roughness: 0.85 }), casca = new T.MeshStandardMaterial({ map: madeira, color: 0x8f7a66, bumpMap: madeira, bumpScale: 6, roughness: 1 }), lata = new T.MeshStandardMaterial({ color: 0x235a92, roughness: 0.45, metalness: 0.5 }), laranja = new T.MeshStandardMaterial({ color: 0xe8611c, roughness: 0.7 });
    const caixa = (w: number, h: number, d: number, mt: T.Material, x = 0, py = 0, z = 0, rz = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), mt); b.position.set(x, py, z); b.rotation.z = rz; return b; };
    const moldes = [
      () => { const g = new T.Group(); for (const x of [-0.68, 0, 0.68]) g.add(caixa(0.1, 0.78, 0.1, mad, x, 0.39)); g.add(caixa(1.56, 0.13, 0.05, mad, 0, 0.66, 0.06, 0.012), caixa(1.56, 0.13, 0.05, mad, 0, 0.34, 0.06, -0.015)); return g; },
      () => { const g = new T.Group(), a = new T.TorusGeometry(0.27, 0.115, 12, 26); for (const [x, py, z] of [[-0.36, 0.115, 0], [0.34, 0.115, 0.06], [-0.05, 0.34, 0.02], [-0.02, 0.56, 0]]) { const p = new T.Mesh(a, borracha); p.rotation.x = Math.PI / 2; p.rotation.y = x * 0.1; p.position.set(x, py, z); g.add(p); } return g; },
      () => { const g = new T.Group(), t = new T.Mesh(new T.CylinderGeometry(0.27, 0.31, 1.6, 18), casca); t.rotation.z = Math.PI / 2; t.position.y = 0.29; const n = new T.Mesh(new T.CylinderGeometry(0.05, 0.08, 0.35, 8), casca); n.position.set(0.3, 0.6, 0); n.rotation.z = -0.5; g.add(t, n); return g; },
      () => { const g = new T.Group(); for (const [w, py, x, ry] of [[0.92, 0.46, 0, 0.08], [0.86, 1.35, 0.03, -0.12]] as const) { const c = new T.Group(); c.add(caixa(w, 0.86, w, mad)); for (const s of [-1, 1]) c.add(caixa(w + 0.05, 0.1, w + 0.05, casca, 0, s * 0.38)); c.position.set(x, py, 0); c.rotation.y = ry; g.add(c); } return g; },
      () => { const g = new T.Group(), b = new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 1, 26), lata); b.position.set(-0.14, 0.5, 0); g.add(b); for (const py of [0.02, 0.34, 0.67, 0.98]) { const a = new T.Mesh(new T.TorusGeometry(0.335, 0.018, 8, 28), lata); a.rotation.x = Math.PI / 2; a.position.set(-0.14, py, 0); g.add(a); } const c = new T.Mesh(new T.ConeGeometry(0.17, 0.62, 18), laranja); c.position.set(0.44, 0.33, 0.1); g.add(c, caixa(0.42, 0.04, 0.42, laranja, 0.44, 0.02, 0.1)); return g; },
      // Cancela baixa: só passa deslizando.
      () => { const g = new T.Group(); for (const x of [-0.78, 0.78]) g.add(caixa(0.12, 1.5, 0.12, mad, x, 0.75)); const t = pintar(256, 32, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f2f2f2' : '#c4202a'; c.fillRect(i * 32, 0, 32, 32); } }); g.add(caixa(1.7, 0.2, 0.09, new T.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 1.16), caixa(1.7, 0.1, 0.07, mad, 0, 1.42)); return g; },
      () => { const g = new T.Group(), b = new T.Group(); b.add(new T.Mesh(new T.CylinderGeometry(0.31, 0.31, 1.1, 26).rotateZ(Math.PI / 2), lata)); for (const x of [-0.53, 0, 0.53]) { const a = new T.Mesh(new T.TorusGeometry(0.315, 0.02, 8, 28).rotateY(Math.PI / 2), lata); a.position.x = x; b.add(a); } const f0 = new T.Mesh(new T.BoxGeometry(0.02, 0.4, 0.12), laranja); f0.position.x = 0.555; b.add(f0); b.position.y = 0.32; g.add(b); return g; },
      () => { const g = new T.Group(), p = new T.Mesh(new T.CircleGeometry(0.8, 28).rotateX(-Math.PI / 2).scale(1, 1, 1.5), new T.MeshStandardMaterial({ color: 0x3a2416, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.88 })); p.position.y = 0.018; g.add(p); return g; },
    ];
    // Garrafa de água: devolve o fôlego.
    const agua = new T.Group(); { const mt = new T.MeshPhysicalMaterial({ color: 0x62b8ff, roughness: 0.1, emissive: 0x1d6fc0, emissiveIntensity: 0.7, clearcoat: 1 }), q = new T.Mesh(new T.LatheGeometry([[0, 0], [0.11, 0], [0.12, 0.04], [0.1, 0.18], [0.12, 0.3], [0.045, 0.42], [0.045, 0.47], [0, 0.47]].map(([a, b]) => new T.Vector2(a, b)), 24), mt), tp = new T.Mesh(new T.CylinderGeometry(0.052, 0.052, 0.05, 18), new T.MeshStandardMaterial({ color: 0xffffff })); tp.position.y = 0.49; const aro = new T.Mesh(new T.TorusGeometry(0.4, 0.022, 10, 36), new T.MeshBasicMaterial({ color: 0x8fd0ff })); aro.position.y = 0.25; agua.add(q, tp, aro); agua.visible = false; cena.add(agua); }
    const reserva = moldes.map((f0) => Array.from({ length: 5 }, () => { const g = f0(); g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); g.visible = false; cena.add(g); return g; }));

    // Poeira dos passos.
    const fumaca = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    const graos = Array.from({ length: 40 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: fumaca, color: cn.chuva ? 0x8b8f98 : 0xa87850, transparent: true, depthWrite: false, opacity: 0 })); p.visible = false; cena.add(p); return { p, t: 0, v: new T.Vector3() }; });
    // Marcador sobre quem foge.
    const seta = new T.Mesh(new T.ConeGeometry(0.13, 0.26, 4), new T.MeshBasicMaterial({ color: 0xff5a4f, fog: false })); seta.rotation.x = Math.PI; cena.add(seta);

    let agente: Pessoa | null = null, fuga: Pessoa | null = null, fugas: Pessoa[] = [], vivo = true;
    const escuta = { proximo: () => {} };
    let colega: Pessoa | null = null;
    void criarAgente(AGENTES[(quem + 1) % AGENTES.length]).then((c) => { if (vivo) { colega = c; c.no.visible = false; cena.add(c.no); } }).catch(() => {});
    void Promise.all([criarAgente(ag, 'AGENTE'), ...visuais.map(criarFugitivo)]).then(([a, ...bs]) => {
      if (!vivo) return;
      agente = a; fugas = bs; fuga = bs[0]; cena.add(a.no, bs[0].no);
      escuta.proximo = () => {
        if (fuga) cena.remove(fuga.no);
        fuga = fugas[pegos] ?? fugas[0]; cena.add(fuga.no);
        const velho = mundo; mundo = montarMundo(cena, r, locais[pegos % locais.length]); velho.fim(); acender(); decorar();
      };
      setPronto(true);
    }).catch(() => { if (vivo) setErro(true); });
    const som = criarCorrida();

    let quadro = 0, antes = performance.now();
    let lane = 0, x = 0, vx = 0, y = 0, vy = 0, vel = 0, andou = 0, passada = 0, pePrev = 0, folego = 1, tropeco = 0, vida: number = ag.vida, tremor = 0;
    let gap = m.gap, resta = m.tempo, pegos = 0, captura = 0, largada = 1.6, prox = 22, respiro = 0, solta = false, acabou = false, parado = 0;
    const cam = new T.Vector3(0, 2.2, 4.6), olhar = new T.Vector3(0, 1.1, -6);
    lane = Math.floor(Math.random() * 3) - 1; x = lane * FAIXA; andou = Math.random() * 90;
    const l0 = Math.floor(Math.random() * 3) - 1, f = { lane: l0, x: l0 * FAIXA, y: 0, vy: 0, fase: 0, desl: 0 };
    const obst: Obst[] = [];
    let desl = 0, atola = 0, recado = 0, semApoio = MISSOES[fase].fugas > 2 ? 2 : 1, cerco = 0, colegaZ = -99, colegaX = 0, derruba = 7, empurra = 0, aguaZ = -99, aguaX = 0, proxAgua = 90, alcanca = 0, sorriso = 0;
    const dizer = (t: string, tom = '') => { const e = recadoRef.current; if (!e) return; e.textContent = t; e.dataset.tom = tom; e.dataset.on = 'true'; recado = 1.7; };
    let drible = 0, folga = 0, dobra = 0, alvoDobra = 0, deslK = 0, fDesl = 0;
    som.radio();

    agir.current = (a) => {
      if (acabou || largada > 0 || captura > 0) return;
      if (a === 'esq') lane = Math.max(-1, lane - 1);
      else if (a === 'dir') lane = Math.min(1, lane + 1);
      else if (a === 'abordar') {
        if (gap > ALCANCE || y > 0 || desl > 0) return; alcanca = 0.5;
        // Precisa estar na mesma faixa; fora dela a mão passa no vazio.
        if (Math.abs(x - f.x) < 0.45) { captura = 2.6; obst.length = 0; play('target'); }
        else { tropeco = 0.35; som.pulo(); }
      } else if (a === 'apoio') {
        if (semApoio < 1 || cerco > 0) return;
        semApoio--; setApoios(semApoio); cerco = 5; colegaZ = gap + 15; colegaX = (f.lane === 0 ? 1 : -f.lane) * FAIXA; som.radio(); dizer('Apoio na frente: ele vai perder o ritmo', 'bom');
      } else if (a === 'deslizar') { if (y > 0) vy = -9; if (desl <= 0) { desl = 0.8; som.pulo(); poeira(x, 5); } }
      else if (y <= 0) { desl = 0; vy = IMPULSO; y = 0.001; som.pulo(); }
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'shift') { forca.current = true; return; }
      const a: Acao | null = k === 'arrowleft' || k === 'a' ? 'esq' : k === 'arrowright' || k === 'd' ? 'dir' : k === 'arrowup' || k === ' ' || k === 'w' ? 'pular' : k === 'arrowdown' || k === 's' ? 'deslizar' : k === 'r' ? 'apoio' : k === 'e' || k === 'enter' ? 'abordar' : null;
      if (!a || (k === 'enter' && acabou)) return;
      e.preventDefault();
      if (!e.repeat) agir.current(a);
    };
    const up = (e: KeyboardEvent) => { if (e.key === 'Shift') forca.current = false; };
    const soltar = () => { forca.current = false; };
    // Arrastar o dedo na tela: lados trocam de faixa, para cima pula.
    let toque: { x: number; y: number } | null = null;
    const td = (e: PointerEvent) => { toque = { x: e.clientX, y: e.clientY }; };
    const tm = (e: PointerEvent) => {
      if (!toque) return;
      const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
      if (Math.abs(dx) > Math.abs(dy)) agir.current(dx > 0 ? 'dir' : 'esq'); else agir.current(dy < 0 ? 'pular' : 'deslizar');
      toque = null;
    };
    const tu = () => { toque = null; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', soltar);
    cv.addEventListener('pointerdown', td); cv.addEventListener('pointermove', tm); cv.addEventListener('pointerup', tu); cv.addEventListener('pointercancel', tu);

    const terminar = (venceu: boolean, motivo: string) => {
      acabou = true; som.parar();
      const n = venceu ? Math.min(3, vida) : 0;
      if (venceu) setEstrelas((v) => { const novo = Array.from(MISSOES, (_, i) => v[i] ?? 0); novo[fase] = Math.max(novo[fase], n); try { localStorage.setItem(KEY, JSON.stringify(novo)); } catch { /* vale até fechar */ } return novo; });
      play(venceu ? 'win' : 'lose');
      setFim({ venceu, estrelas: n, motivo });
    };
    const sorteio = () => { const k = Math.floor(Math.random() * 7); return k === 6 ? (locais[pegos % locais.length].chao === 'terra' ? 7 : 5) : k; };
    const poeira = (px: number, n: number, z = 0) => { for (const g of graos) { if (n <= 0) break; if (g.t > 0) continue; n--; g.t = 0.5 + Math.random() * 0.4; g.p.visible = true; g.p.position.set(px * METRO + (Math.random() - 0.5) * 0.3, 0.08, z + Math.random() * 0.3); g.p.scale.setScalar(0.18 + Math.random() * 0.2); g.v.set((Math.random() - 0.5) * 0.9, 0.5 + Math.random() * 0.7, 1.5 + Math.random() * 2); } };

    const passo = (dt: number) => {
      if (botao.current) botao.current.dataset.on = String(largada <= 0 && captura <= 0 && !acabou && gap < ALCANCE);
      tremor = Math.max(0, tremor - dt); alcanca = Math.max(0, alcanca - dt);
      if (recado > 0) { recado -= dt; if (recado <= 0 && recadoRef.current) recadoRef.current.dataset.on = 'false'; }
      if (!agente) return;
      if (largada > 0) { largada -= dt; return; }
      if (captura > 0) {
        // Alcançou: os dois desaceleram juntos.
        captura -= dt; vel = Math.max(0, vel - dt * 7); passada += (vel * dt) / PASSADA; f.fase = passada; gap += (0.5 - gap) * dt * 4; andou += vel * dt; lane = f.lane;
        x += (f.x + (f.x > 0.1 ? -0.4 : 0.4) - x) * dt * 6; vx = 0; som.vento(0);
        for (const o of obst) o.z -= vel * dt; colegaZ -= vel * dt;
        if (captura <= 0) {
          pegos++; cerco = 0; colegaZ = -99; aguaZ = -99; derruba = 6; desl = 0;
          if (pegos >= m.fugas) { terminar(true, m.fugas > 1 ? `Os ${m.fugas} evadidos foram alcançados e reconduzidos à unidade.` : 'Evadido alcançado e reconduzido à unidade em segurança.'); return; }
          gap = m.gap + Math.random() * 4; f.lane = Math.floor(Math.random() * 3) - 1; f.x = f.lane * FAIXA; lane = Math.floor(Math.random() * 3) - 1; x = lane * FAIXA; obst.length = 0; prox = 20; folga = 3; largada = 1.5; andou = Math.random() * 90; vel = 0; passada = 0; pePrev = 0; escuta.proximo(); cam.set(x * METRO + (Math.random() < 0.5 ? -3 : 3), 2.6, 6.5); som.radio();
        }
        return;
      }
      tropeco = Math.max(0, tropeco - dt);
      const corre = forca.current && folego > 0.03 && tropeco <= 0;
      folego = Math.max(0, Math.min(1, folego + (corre ? (-dt * 0.3) / ag.folego : dt * 0.1 * ag.folego)));
      desl = Math.max(0, desl - dt); atola = Math.max(0, atola - dt); cerco = Math.max(0, cerco - dt); empurra = Math.max(0, empurra - dt); sorriso += dt;
      const alvo = (tropeco > 0 ? 2.4 : atola > 0 ? 3.3 : corre ? 6.7 : 5.35) + ag.vel;
      vel += (alvo - vel) * Math.min(1, dt * (tropeco > 0 ? 9 : 2.6));
      andou += vel * dt; resta -= dt;
      // Encurralado, ele dribla: arranca e troca de faixa de tempos em tempos.
      drible = Math.max(0, drible - dt); folga -= dt;
      if (gap < ALCANCE && folga <= 0) { folga = 2.6; if (Math.random() < 0.55) drible = 0.55; f.lane = f.lane === 0 ? (Math.random() < 0.5 ? -1 : 1) : 0; }
      if (gap >= ALCANCE) folga = Math.max(folga, 1.5);
      gap = Math.max(1.3, gap + (m.vFuga + (drible > 0 ? 3.6 : 0) - (cerco > 0 ? 1.7 : 0) - vel) * dt);
      // Quem foge derruba tambores no caminho.
      derruba -= dt; if (derruba <= 0 && gap > 5 && gap < 17) { derruba = 6.5 - fase * 0.6 + Math.random() * 4; empurra = 0.5; obst.push({ z: gap + 0.6, lane: f.lane, k: 6, batido: false }); play('bloqueio'); dizer('Ele derrubou um tambor: pule', 'alerta'); }
      colegaZ -= vel * dt; aguaZ -= vel * dt; proxAgua -= vel * dt; if (proxAgua <= 0) { proxAgua = 120 + Math.random() * 70; aguaZ = 56; aguaX = (Math.floor(Math.random() * 3) - 1) * FAIXA; }
      if (Math.abs(aguaZ) < 0.7 && Math.abs(aguaX - x) < 0.36) { aguaZ = -99; folego = 1; play('target'); dizer('Fôlego cheio', 'bom'); }
      // Troca de faixa com peso: mola amortecida.
      vx += ((lane * FAIXA - x) * 58 - vx * 14) * dt; x += vx * dt;
      if (y > 0) { vy -= GRAV * dt; y += vy * dt; if (y <= 0) { y = 0; vy = 0; som.passo(true); poeira(x, 6); } }
      else {
        passada += (vel * dt) / PASSADA; // seis quadros por ciclo
        const pe = Math.floor(passada / 3 - 0.28); // instante em que a bota encosta
        if (pe !== pePrev) { pePrev = pe; som.passo(pe % 2 === 0); poeira(x + (pe % 2 ? 0.05 : -0.05), 1); }
      }
      respiro -= dt; if (respiro <= 0) { solta = !solta; respiro = 0.32 + folego * 0.3; som.folego(1 - folego, solta); }
      som.vento(vel / 6.7);
      // Obstáculos: no máximo duas faixas de três.
      prox -= vel * dt;
      if (prox <= 0) {
        prox = m.espaco * (0.8 + Math.random() * 0.5);
        const l = Math.floor(Math.random() * 3) - 1; obst.push({ z: 58, lane: l, k: sorteio(), batido: false });
        if (Math.random() < 0.42) obst.push({ z: 58, lane: ((l + 2 + (Math.random() < 0.5 ? 0 : 1)) % 3) - 1, k: sorteio(), batido: false });
      }
      for (let i = obst.length - 1; i >= 0; i--) {
        const o = obst[i], tipo = OBST[o.k]; o.z -= (vel + (o.k === 6 ? 2.6 : 0)) * dt;
        if (!o.batido && o.z < 0.55 && o.z > -0.5 && Math.abs(x - o.lane * FAIXA) < 0.36 && (tipo === 'desvia' || (tipo === 'desliza' ? desl <= 0 : y < (tipo === 'lama' ? 0.08 : 0.42)))) {
          if (tipo === 'lama') { o.batido = true; atola = 0.9; poeira(x, 10); dizer('Lama: pule para não perder ritmo'); continue; }
          o.batido = true; vida--; tropeco = 0.85; tremor = 0.45; vy = 0; som.tropeco(); navigator.vibrate?.(110); poeira(x, 14, -0.5);
        }
        if (o.z < -4) obst.splice(i, 1);
      }
      // Quem foge também pula e desvia, olhando poucos metros à frente.
      const perto = obst.filter((o) => o.z - gap > 0 && o.z - gap < 5.5), frente = perto.find((o) => o.lane === f.lane);
      if (frente) {
        const tp = OBST[frente.k]; if (tp === 'desliza') { if (frente.z - gap < 1.4) f.desl = 0.6; } else if (tp !== 'desvia') { if (frente.z - gap < 1.7 * (m.vFuga / 6.4 + 0.12) && f.y <= 0) { f.vy = IMPULSO; f.y = 0.001; } }
        else { const livre = [-1, 0, 1].filter((l) => Math.abs(l - f.lane) === 1 && !perto.some((o) => o.lane === l)); if (livre.length) f.lane = livre[Math.floor(Math.random() * livre.length)]; }
      }
      f.desl = Math.max(0, f.desl - dt); f.x += (f.lane * FAIXA - f.x) * Math.min(1, dt * 6);
      if (f.y > 0) { f.vy -= GRAV * dt; f.y = Math.max(0, f.y + f.vy * dt); } else f.fase += (m.vFuga * dt) / PASSADA;
      if (vida <= 0) terminar(false, 'Você se machucou nos obstáculos e perdeu o contato.');
      else if (gap > LONGE) terminar(false, 'O evadido sumiu de vista.');
      else if (resta <= 0) terminar(false, 'O tempo acabou. A busca segue com o apoio.');
    };

    const partes = hud.current ? Object.fromEntries(Array.from(hud.current.querySelectorAll<HTMLElement>('[data-k]')).map((e) => [e.dataset.k!, e])) : {};
    const por = (k: string, t: string) => { const e = partes[k]; if (e && e.textContent !== t) e.textContent = t; };
    const desenhar = (t: number, dt: number) => {
      const retrato = camera.aspect < 1, px = x * METRO, fx = f.x * METRO, fz = -Math.max(captura > 0 ? 0.35 : 1.3, gap);
      const pego = captura > 0 || (acabou && pegos >= m.fugas);
      dobra += (alvoDobra - dobra) * dt * 0.35; if (Math.random() < dt * 0.2) alvoDobra = (Math.random() * 2 - 1) * 0.0022;
      mundo.mover(andou, camera.position.x, t, pego ? 0 : dobra);
      for (const l of reserva) for (const g of l) g.visible = false;
      for (const o of obst) { const g = reserva[o.k].find((q) => !q.visible); if (!g) continue; g.visible = true; g.position.set(o.lane * FAIXA * METRO, 0, -o.z); if (o.k === 6) g.children[0].rotation.x = o.z * 3; else g.rotation.x = o.batido && o.k !== 7 && o.z < 1.5 ? -0.25 : 0; }
      agua.visible = aguaZ > -3 && aguaZ < 58; agua.position.set(aguaX * METRO, 0.75 + Math.sin(t / 260) * 0.07, -aguaZ); agua.rotation.y = t / 500;
      if (colega) { colega.no.visible = colegaZ > -4 && colegaZ < 60; if (colega.no.visible) { colega.pose(0, 0, 1, dt); colega.girar('LeftArm', 1.2); colega.girar('RightArm', 1.2); colega.no.position.set(colegaX * METRO, 0, -colegaZ); colega.no.rotation.y = Math.PI; } }
      for (const g of graos) { if (g.t <= 0) continue; g.t -= dt; g.p.position.addScaledVector(g.v, dt); g.v.multiplyScalar(1 - dt * 2); g.p.scale.addScalar(dt * 0.9); g.p.material.opacity = Math.max(0, g.t) * 0.5; if (g.t <= 0) g.p.visible = false; }
      // Personagens: a passada vem da distância percorrida; parar é uma transição, não um corte.
      parado += ((largada > 0 || (pego && vel < 1.6) ? 1 : 0) - parado) * Math.min(1, dt * 5);
      const ar = y > 0.05 ? 1 : 0;
      if (agente) {
        agente.pose(ar ? 0.32 : passada / 6, 1 - parado, parado, dt);
        const kd = desl > 0 ? Math.min(1, desl * 6, (0.8 - desl) * 7) : 0; deslK += (kd - deslK) * Math.min(1, dt * 18);
        if (ar) gesto.salto(agente, Math.min(1, y * 2.6)); else if (deslK > 0.02) gesto.desliza(agente, deslK); else if (tropeco > 0) gesto.tropeca(agente, Math.min(1, tropeco * 1.4));
        if (alcanca > 0 || pego) gesto.alcanca(agente, pego ? 0.62 : Math.sin(Math.min(1, alcanca * 2) * Math.PI)); else if (!ar && deslK < 0.05 && tropeco <= 0) agente.girar('Spine', -0.1 * (1 - parado) - (forca.current ? 0.1 : 0));
        agente.no.position.set(px, y + deslK * 0.06, 0);
        agente.no.rotation.set(tropeco > 0 ? -Math.sin(Math.min(1, tropeco) * Math.PI) * 0.3 : deslK * 1.02 - 0.03 * (vel / 6), -vx * 0.13, -vx * 0.045);
      }
      if (fuga) {
        fuga.pose(f.y > 0.05 ? 0.32 : f.fase / 6 + 0.3, 1 - parado, parado, dt);
        const kf = f.desl > 0 ? Math.min(1, f.desl * 6) : 0; fDesl += (kf - fDesl) * Math.min(1, dt * 16);
        if (f.y > 0.05) gesto.salto(fuga, Math.min(1, f.y * 2.6)); else if (fDesl > 0.02) gesto.desliza(fuga, fDesl); else if (empurra > 0) { fuga.girar('RightArm', -1.3 * Math.sin(empurra * 2 * Math.PI)); fuga.girar('Spine1', 0.2); }
        // De vez em quando ele olha para trás.
        if (!pego && gap < 14 && sorriso % 5 < 0.7) { const b = fuga.osso('Head'); if (b) { fuga.girar('Head', 0); b.rotateY(Math.sin((sorriso % 5) / 0.7 * Math.PI) * 1.1); } } if (pego) fuga.girar('Neck', -0.35);
        fuga.no.position.set(fx, f.y, fz);
        fuga.no.rotation.set(-0.05 + fDesl * 1.02, -(f.lane * FAIXA - f.x) * 0.9, 0);
      }
      seta.visible = !pego && largada <= 0 && !!fuga; seta.position.set(fx, f.y + 2.15 + Math.sin(t / 220) * 0.06, fz); seta.rotation.y = t / 700;
      // Lanterna na mão direita, com o balanço do corpo.
      if (escuro) { const b = Math.sin((passada / 3) * Math.PI) * 0.35 * (1 - parado); lanterna.position.set(px + 0.3, 1.15 + y, -0.45); lanterna.target.position.set(px * 0.7 + fx * 0.3 + b, 0.25, -9); }
      // Câmera: persegue com atraso, abre no pique e dá a volta na abordagem.
      const corre = forca.current && folego > 0.03 && !pego, dist = retrato ? 5.2 : 3.75;
      const alvoCam = pego ? new T.Vector3((px + fx) / 2 + (px > fx ? 2.5 : -2.5), 1.65, retrato ? 4.2 : 2.7) : new T.Vector3(px * 0.72, (retrato ? 2.5 : 1.95) - deslK * 0.55, dist + (corre ? 0.55 : 0));
      const alvoOl = pego ? new T.Vector3((px + fx) / 2, 1.05, fz / 2) : new T.Vector3(px * 0.6, retrato ? 0.75 : 1.15, -6);
      const q = 1 - Math.exp(-dt * (pego ? 2.6 : 6)); cam.lerp(alvoCam, q); olhar.lerp(alvoOl, q);
      camera.position.copy(cam); if (largada <= 0 && !pego) { camera.position.y += Math.sin((passada / 3) * Math.PI * 2) * 0.026 * (1 - parado); camera.position.x += Math.sin((passada / 3) * Math.PI) * 0.018 * (1 - parado); }
      if (tremor > 0) { camera.position.x += (Math.random() - 0.5) * tremor * 0.22; camera.position.y += (Math.random() - 0.5) * tremor * 0.16; }
      camera.lookAt(olhar); camera.rotation.z -= vx * 0.012;
      const fov = (retrato ? 66 : 61) + (corre ? 8 : 0); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
      r.render(cena, camera);

      const av = aviso.current, txt = largada > 0 ? (pegos ? `${m.fugas - pegos > 1 ? `Faltam ${m.fugas - pegos}` : 'Falta 1'}|O próximo fugiu por aqui` : `${m.unidade}|Evasão confirmada`) : captura > 0 ? 'Alcançado|Calma, acabou. Vamos voltar.' : '';
      if (av && av.dataset.t !== txt) { av.dataset.t = txt; const [a, b] = txt.split('|'); av.replaceChildren(); if (a) { const h = document.createElement('b'), p = document.createElement('span'); h.textContent = a; p.textContent = b; av.append(h, p); } }
      por('dist', `${Math.max(0, Math.round(gap))} m`); por('tempo', `${Math.max(0, Math.ceil(resta))}`); por('vida', `${Math.max(0, vida)} de ${ag.vida}`); por('pegos', `${pegos} de ${m.fugas}`);
      if (partes.folego) partes.folego.style.transform = `scaleX(${folego})`; if (partes.alvo) partes.alvo.style.left = `${Math.min(97, 5 + (gap / LONGE) * 92)}%`;
      if (hud.current) { hud.current.dataset.turbo = String(corre); hud.current.dataset.pouco = String(resta < 11 && largada <= 0); }
    };

    const loop = (t: number) => {
      const dt = Math.min(0.04, Math.max(0, (t - antes) / 1000)); antes = t;
      if (!acabou && !document.hidden) passo(dt);
      desenhar(t, document.hidden ? 0 : dt);
      quadro = requestAnimationFrame(loop);
    };
    quadro = requestAnimationFrame(loop);
    return () => {
      vivo = false; cancelAnimationFrame(quadro); mundo.fim(); palco.fechar(); som.parar(); agir.current = () => {};
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', soltar);
      cv.removeEventListener('pointerdown', td); cv.removeEventListener('pointermove', tm); cv.removeEventListener('pointerup', tu); cv.removeEventListener('pointercancel', tu);
    };
    // O agente só muda no menu; `run` reinicia a missão.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, run]);

  const toque = (a: Acao) => ({ onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); agir.current(a); }, onContextMenu: (e: React.MouseEvent) => e.preventDefault() });
  const solta = () => { forca.current = false; };
  const Estrelas = ({ n, size = 16 }: { n: number; size?: number }) => <span className="pg-stars" aria-label={`${n} de 3 estrelas`}>{[0, 1, 2].map((i) => <Star key={i} size={size} data-on={i < n} />)}</span>;

  if (fase === null) return (
    <div className="pg-menu">
      <img src={capa} alt="Agente corre por uma estrada de terra atrás de uma pessoa em fuga, ao anoitecer" />
      <div>
        <h2>Evasão</h2>
        <p>Alguém fugiu da unidade. Alcance e leve de volta em segurança. Pule cercas, pneus e tambores, deslize sob as cancelas e desvie das caixas.</p>
        <p className="pg-how">Teclado: setas para os lados, para cima pula, para baixo desliza, Shift corre mais, R chama o apoio e E aborda, na mesma faixa. No celular, arraste o dedo ou use os botões.</p>
        <fieldset className="pg-carros pv-agentes">
          <legend>Escolha o agente</legend>
          {AGENTES.map((v, i) => (
            <label key={v.id} data-on={i === quem}>
              <input type="radio" name="agente" checked={i === quem} onChange={() => escolher(i)} />
              <img src={RETRATOS[i]} alt="" /><b>{v.nome}</b><small>{v.dica}</small>
            </label>
          ))}
        </fieldset>
      </div>
      <ol className="pg-missoes mi-list">{MISSOES.map((m, i) => (
        <li key={m.unidade}><button type="button" onClick={() => comecar(i)}>
          <img src={CENARIOS[m.cena].fundo} alt="" />
          <span><b>{m.unidade}</b><small>{m.nome}</small></span><Estrelas n={estrelas[i] ?? 0} />
        </button></li>
      ))}</ol>
    </div>
  );

  return (
    <div className="pg-stage">
      <canvas key={run} ref={canvas} aria-label="Trilha: o agente corre atrás de uma pessoa em fuga" />
      <div className="pg-aviso" ref={aviso} aria-live="polite" />
      {(!pronto || erro) && <div className="pg-carrega" role="status">{erro ? 'Este aparelho não conseguiu abrir o jogo em 3D.' : 'Preparando a missão…'}</div>}
      <div className="pc-hud pv-hud" ref={hud}>
        <div className="pc-linhas" aria-hidden />
        <div className="pc-topo">
          <span className="pc-tempo">Tempo<b data-k="tempo" /></span>
          <div className="pc-rota"><i><Hand size={14} aria-hidden /></i><i className="pc-alvo" data-k="alvo"><Footprints size={14} aria-hidden /></i><b data-k="dist" /></div>
          <div className="pv-dupla"><span>Energia<b data-k="vida" /></span><span>Alcançados<b data-k="pegos" /></span></div>
        </div>
        <div className="pv-folego"><span>Fôlego</span><i className="pc-nitro"><u data-k="folego" /></i></div>
      </div>
      <p className="pc-recado" ref={recadoRef} data-on="false" role="status" />
      {!fim && (
        <div className="pg-pad">
          <button type="button" ref={botao} className="pg-abordar" data-on="false" {...toque('abordar')}><Hand size={22} aria-hidden />Abordar<kbd>E</kbd></button>
          <button type="button" aria-label="Ir para a esquerda" {...toque('esq')}><ChevronLeft size={34} /></button>
          <button type="button" aria-label="Ir para a direita" {...toque('dir')}><ChevronRight size={34} /></button>
          <div className="pg-mini"><button type="button" aria-label={`Chamar apoio. Restam ${apoios}`} data-off={apoios < 1} {...toque('apoio')}><RadioTower size={22} aria-hidden /><small>Apoio {apoios}</small></button></div>
          <button type="button" className="pg-pular pv-desliza" aria-label="Deslizar" {...toque('deslizar')}><ArrowDown size={32} /></button>
          <button type="button" className="pg-pular" aria-label="Pular" {...toque('pular')}><ArrowUp size={32} /></button>
          <button type="button" className="pg-nitro" aria-label="Correr mais" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); forca.current = true; }} onPointerUp={solta} onPointerCancel={solta} onLostPointerCapture={solta} onContextMenu={(e) => e.preventDefault()}><Wind size={30} /></button>
        </div>
      )}
      {fim && (
        <div className="pg-over" role="alertdialog" aria-label="Fim da busca">
          <div>
            {fim.venceu && <Estrelas n={fim.estrelas} size={40} />}
            <h2>{fim.venceu ? 'Missão cumprida' : 'Fim da busca'}</h2>
            <p>{fim.motivo}</p>
            {fim.venceu && fase < MISSOES.length - 1 && <button type="button" autoFocus onClick={() => comecar(fase + 1)}>Próxima missão</button>}
            <button type="button" onClick={() => comecar(fase)}><RotateCcw size={18} aria-hidden />Repetir</button>
            <button type="button" onClick={() => setFase(null)}>Ver missões</button>
          </div>
        </div>
      )}
    </div>
  );
}
