import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ChevronLeft, ChevronRight, Hand, RotateCcw, Star, Wind } from 'lucide-react';
import capa from '@/assets/jogos2/capa-fuga.webp';
import agenteUrl from '@/assets/jogos3d/agente.glb?url';
import fugaUrl from '@/assets/jogos3d/fuga.glb?url';
import fuga2Url from '@/assets/jogos3d/fuga2.glb?url';
import { CENARIOS, type CenarioId } from './cenarios';
import { montarMundo, type Local, type Mundo } from './mundo3d';
import { T, criarPalco, pessoa, pintar, type Pessoa } from './tres';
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
/** Roupas dos evadidos: dois modelos de corpo e várias combinações, sem repetir na mesma partida. */
const VISUAIS: { m: 0 | 1; c: Record<string, number> }[] = [
  { m: 0, c: { moletom: 0x70747c, bermuda: 0x1e2a4a, tenis: 0xc4c7cc } },
  { m: 1, c: { camisa: 0x96342c, calca: 0x34466a, tenis: 0x2a2c30 } },
  { m: 0, c: { moletom: 0x23303a, bermuda: 0x8a8166, tenis: 0x9c2f2a, pele: 0x6e4a35 } },
  { m: 1, c: { camisa: 0xd8d5cc, calca: 0x23252b, tenis: 0xd0d2d6, pele: 0x6a4632 } },
  { m: 0, c: { moletom: 0x4c5a35, bermuda: 0x17181c, tenis: 0x2c2e33, pele: 0xa9785a } },
  { m: 1, c: { camisa: 0x2f6a58, calca: 0x6b5f4c, tenis: 0x31343a, pele: 0xa57355 } },
  { m: 0, c: { moletom: 0x7a2f3a, bermuda: 0x3a4049, tenis: 0xd6d6d6 } },
  { m: 1, c: { camisa: 0x24395f, calca: 0x4a5a78, tenis: 0x8c2d28, cabelo: 0x3a2618 } },
];

/** Cerca, pneus e tora dão para pular; caixas e tambor, só desviando. */
const OBST = [{ baixo: true }, { baixo: true }, { baixo: true }, { baixo: false }, { baixo: false }];
const METRO = 2.6; // uma unidade de faixa em metros do mundo 3D
const FAIXA = 0.62; // distância entre as três faixas
const LONGE = 38; // além disso, a pessoa some de vista
const GRAV = 17, IMPULSO = 6.4;
const PASSADA = 0.52; // sexto do ciclo: 3,1 m por ciclo, o tamanho real da passada; mais que isso o pé patina
const ALCANCE = 3.2; // distância em que dá para abordar

const KEY = 'plantaopro_evasao_v1';
const ler = (): number[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
type Fim = { venceu: boolean; estrelas: number; motivo: string };
type Obst = { z: number; lane: number; k: number; batido: boolean };
type Acao = 'esq' | 'dir' | 'pular' | 'abordar';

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
  const comecar = (k: number) => { forca.current = false; setFim(null); setPronto(false); setFase(k); setRun((r) => r + 1); };

  useEffect(() => {
    if (fase === null) return;
    const cv = canvas.current!;
    const m = MISSOES[fase], cn = CENARIOS[m.cena];
    let palco: ReturnType<typeof criarPalco>;
    try { palco = criarPalco(cv); } catch { setErro(true); return; }
    const { r, cena, camera } = palco;
    const locais = [...LOCAIS[fase]].sort(() => Math.random() - 0.5), visuais = [...VISUAIS].sort(() => Math.random() - 0.5).slice(0, m.fugas);
    let mundo: Mundo = montarMundo(cena, r, locais[0]), escuro = mundo.escuro;
    const lanterna = new T.SpotLight(0xfff0cf, 0, 34, 0.5, 0.9, 1.5); cena.add(lanterna, lanterna.target);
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
    ];
    const reserva = moldes.map((f0) => Array.from({ length: 5 }, () => { const g = f0(); g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); g.visible = false; cena.add(g); return g; }));

    // Poeira dos passos.
    const fumaca = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    const graos = Array.from({ length: 40 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: fumaca, color: cn.chuva ? 0x8b8f98 : 0xa87850, transparent: true, depthWrite: false, opacity: 0 })); p.visible = false; cena.add(p); return { p, t: 0, v: new T.Vector3() }; });
    // Marcador sobre quem foge.
    const seta = new T.Mesh(new T.ConeGeometry(0.13, 0.26, 4), new T.MeshBasicMaterial({ color: 0xff5a4f, fog: false })); seta.rotation.x = Math.PI; cena.add(seta);

    let agente: Pessoa | null = null, fuga: Pessoa | null = null, fugas: Pessoa[] = [], vivo = true;
    const escuta = { proximo: () => {} };
    void Promise.all([pessoa(agenteUrl), ...visuais.map((v) => pessoa(v.m ? fuga2Url : fugaUrl, v.c))]).then(([a, ...bs]) => {
      if (!vivo) return;
      agente = a; fugas = bs; fuga = bs[0]; cena.add(a.no, bs[0].no);
      escuta.proximo = () => {
        if (fuga) cena.remove(fuga.no);
        fuga = fugas[pegos] ?? fugas[0]; cena.add(fuga.no);
        const velho = mundo; mundo = montarMundo(cena, r, locais[pegos % locais.length]); velho.fim(); acender();
      };
      const nome = pintar(512, 128, (c) => { c.fillStyle = '#f2f3f5'; c.font = '900 104px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AGENTE', 256, 68, 490); });
      const placa = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.06, 12, 1, true, Math.PI - 0.24, 0.48), new T.MeshStandardMaterial({ map: nome, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
      placa.position.set(0, 0.02, 0.315); a.osso('Spine2')?.add(placa);
      setPronto(true);
    }).catch(() => { if (vivo) setErro(true); });
    const som = criarCorrida();

    let quadro = 0, antes = performance.now();
    let lane = 0, x = 0, vx = 0, y = 0, vy = 0, vel = 0, andou = 0, passada = 0, pePrev = 0, folego = 1, tropeco = 0, vida = 3, tremor = 0;
    let gap = m.gap, resta = m.tempo, pegos = 0, captura = 0, largada = 1.6, prox = 22, respiro = 0, solta = false, acabou = false, parado = 0;
    const cam = new T.Vector3(0, 2.2, 4.6), olhar = new T.Vector3(0, 1.1, -6);
    lane = Math.floor(Math.random() * 3) - 1; x = lane * FAIXA; andou = Math.random() * 90;
    const l0 = Math.floor(Math.random() * 3) - 1, f = { lane: l0, x: l0 * FAIXA, y: 0, vy: 0, fase: 0 };
    const obst: Obst[] = [];
    let drible = 0, folga = 0, dobra = 0, alvoDobra = 0;
    som.radio();

    agir.current = (a) => {
      if (acabou || largada > 0 || captura > 0) return;
      if (a === 'esq') lane = Math.max(-1, lane - 1);
      else if (a === 'dir') lane = Math.min(1, lane + 1);
      else if (a === 'abordar') {
        if (gap > ALCANCE || y > 0) return;
        // Precisa estar na mesma faixa; fora dela a mão passa no vazio.
        if (Math.abs(x - f.x) < 0.45) { captura = 2.6; obst.length = 0; play('target'); }
        else { tropeco = 0.35; som.pulo(); }
      } else if (y <= 0) { vy = IMPULSO; y = 0.001; som.pulo(); }
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'shift') { forca.current = true; return; }
      const a: Acao | null = k === 'arrowleft' || k === 'a' ? 'esq' : k === 'arrowright' || k === 'd' ? 'dir' : k === 'arrowup' || k === ' ' || k === 'w' ? 'pular' : k === 'e' || k === 'enter' ? 'abordar' : null;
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
      if (Math.abs(dx) > Math.abs(dy)) agir.current(dx > 0 ? 'dir' : 'esq'); else if (dy < 0) agir.current('pular');
      toque = null;
    };
    const tu = () => { toque = null; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', soltar);
    cv.addEventListener('pointerdown', td); cv.addEventListener('pointermove', tm); cv.addEventListener('pointerup', tu); cv.addEventListener('pointercancel', tu);

    const terminar = (venceu: boolean, motivo: string) => {
      acabou = true; som.parar();
      const n = venceu ? vida : 0;
      if (venceu) setEstrelas((v) => { const novo = Array.from(MISSOES, (_, i) => v[i] ?? 0); novo[fase] = Math.max(novo[fase], n); try { localStorage.setItem(KEY, JSON.stringify(novo)); } catch { /* vale até fechar */ } return novo; });
      play(venceu ? 'win' : 'lose');
      setFim({ venceu, estrelas: n, motivo });
    };
    const poeira = (px: number, n: number, z = 0) => { for (const g of graos) { if (n <= 0) break; if (g.t > 0) continue; n--; g.t = 0.5 + Math.random() * 0.4; g.p.visible = true; g.p.position.set(px * METRO + (Math.random() - 0.5) * 0.3, 0.08, z + Math.random() * 0.3); g.p.scale.setScalar(0.18 + Math.random() * 0.2); g.v.set((Math.random() - 0.5) * 0.9, 0.5 + Math.random() * 0.7, 1.5 + Math.random() * 2); } };

    const passo = (dt: number) => {
      if (botao.current) botao.current.dataset.on = String(largada <= 0 && captura <= 0 && !acabou && gap < ALCANCE);
      tremor = Math.max(0, tremor - dt);
      if (!agente) return;
      if (largada > 0) { largada -= dt; return; }
      if (captura > 0) {
        // Alcançou: os dois desaceleram juntos.
        captura -= dt; vel = Math.max(0, vel - dt * 7); passada += (vel * dt) / PASSADA; f.fase = passada; gap += (0.5 - gap) * dt * 4; andou += vel * dt; lane = f.lane;
        x += (f.x + (f.x > 0.1 ? -0.4 : 0.4) - x) * dt * 6; vx = 0; som.vento(0);
        for (const o of obst) o.z -= vel * dt;
        if (captura <= 0) {
          pegos++;
          if (pegos >= m.fugas) { terminar(true, m.fugas > 1 ? `Os ${m.fugas} evadidos foram alcançados e reconduzidos à unidade.` : 'Evadido alcançado e reconduzido à unidade em segurança.'); return; }
          gap = m.gap + Math.random() * 4; f.lane = Math.floor(Math.random() * 3) - 1; f.x = f.lane * FAIXA; lane = Math.floor(Math.random() * 3) - 1; x = lane * FAIXA; obst.length = 0; prox = 20; folga = 3; largada = 1.5; andou = Math.random() * 90; vel = 0; passada = 0; pePrev = 0; escuta.proximo(); cam.set(x * METRO + (Math.random() < 0.5 ? -3 : 3), 2.6, 6.5); som.radio();
        }
        return;
      }
      tropeco = Math.max(0, tropeco - dt);
      const corre = forca.current && folego > 0.03 && tropeco <= 0;
      folego = Math.max(0, Math.min(1, folego + (corre ? -dt * 0.3 : dt * 0.1)));
      const alvo = tropeco > 0 ? 2.4 : corre ? 6.7 : 5.35;
      vel += (alvo - vel) * Math.min(1, dt * (tropeco > 0 ? 9 : 2.6));
      andou += vel * dt; resta -= dt;
      // Encurralado, ele dribla: arranca e troca de faixa de tempos em tempos.
      drible = Math.max(0, drible - dt); folga -= dt;
      if (gap < ALCANCE && folga <= 0) { folga = 2.6; if (Math.random() < 0.55) drible = 0.55; f.lane = f.lane === 0 ? (Math.random() < 0.5 ? -1 : 1) : 0; }
      if (gap >= ALCANCE) folga = Math.max(folga, 1.5);
      gap = Math.max(1.3, gap + (m.vFuga + (drible > 0 ? 3.6 : 0) - vel) * dt);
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
        const l = Math.floor(Math.random() * 3) - 1; obst.push({ z: 58, lane: l, k: Math.floor(Math.random() * 5), batido: false });
        if (Math.random() < 0.42) obst.push({ z: 58, lane: ((l + 2 + (Math.random() < 0.5 ? 0 : 1)) % 3) - 1, k: Math.floor(Math.random() * 5), batido: false });
      }
      for (let i = obst.length - 1; i >= 0; i--) {
        const o = obst[i]; o.z -= vel * dt;
        if (!o.batido && o.z < 0.55 && o.z > -0.5 && Math.abs(x - o.lane * FAIXA) < 0.36 && (!OBST[o.k].baixo || y < 0.42)) {
          o.batido = true; vida--; tropeco = 0.85; tremor = 0.45; vy = 0; som.tropeco(); navigator.vibrate?.(110); poeira(x, 14, -0.5);
        }
        if (o.z < -4) obst.splice(i, 1);
      }
      // Quem foge também pula e desvia, olhando poucos metros à frente.
      const perto = obst.filter((o) => o.z - gap > 0 && o.z - gap < 5.5), frente = perto.find((o) => o.lane === f.lane);
      if (frente) {
        if (OBST[frente.k].baixo) { if (frente.z - gap < 1.7 * (m.vFuga / 6.4 + 0.12) && f.y <= 0) { f.vy = IMPULSO; f.y = 0.001; } }
        else { const livre = [-1, 0, 1].filter((l) => Math.abs(l - f.lane) === 1 && !perto.some((o) => o.lane === l)); if (livre.length) f.lane = livre[Math.floor(Math.random() * livre.length)]; }
      }
      f.x += (f.lane * FAIXA - f.x) * Math.min(1, dt * 6);
      if (f.y > 0) { f.vy -= GRAV * dt; f.y = Math.max(0, f.y + f.vy * dt); } else f.fase += (m.vFuga * dt) / PASSADA;
      if (vida <= 0) terminar(false, 'Você se machucou nos obstáculos e perdeu o contato.');
      else if (gap > LONGE) terminar(false, 'O evadido sumiu de vista.');
      else if (resta <= 0) terminar(false, 'O tempo acabou. A busca segue com o apoio.');
    };

    const desenhar = (t: number, dt: number) => {
      const retrato = camera.aspect < 1, px = x * METRO, fx = f.x * METRO, fz = -Math.max(captura > 0 ? 0.35 : 1.3, gap);
      const pego = captura > 0 || (acabou && pegos >= m.fugas);
      dobra += (alvoDobra - dobra) * dt * 0.35; if (Math.random() < dt * 0.2) alvoDobra = (Math.random() * 2 - 1) * 0.0022;
      mundo.mover(andou, camera.position.x, t, pego ? 0 : dobra);
      for (const l of reserva) for (const g of l) g.visible = false;
      for (const o of obst) { const g = reserva[o.k].find((q) => !q.visible); if (!g) continue; g.visible = true; g.position.set(o.lane * FAIXA * METRO, 0, -o.z); g.rotation.x = o.batido && o.z < 1.5 ? -0.25 : 0; }
      for (const g of graos) { if (g.t <= 0) continue; g.t -= dt; g.p.position.addScaledVector(g.v, dt); g.v.multiplyScalar(1 - dt * 2); g.p.scale.addScalar(dt * 0.9); g.p.material.opacity = Math.max(0, g.t) * 0.5; if (g.t <= 0) g.p.visible = false; }
      // Personagens: a passada vem da distância percorrida; parar é uma transição, não um corte.
      parado += ((largada > 0 || (pego && vel < 1.6) ? 1 : 0) - parado) * Math.min(1, dt * 5);
      const ar = y > 0.05 ? 1 : 0;
      if (agente) {
        agente.pose(ar ? 0.32 : passada / 6, 1 - parado, parado, dt);
        agente.no.position.set(px, y, 0);
        agente.no.rotation.set(tropeco > 0 ? -Math.sin(Math.min(1, tropeco) * Math.PI) * 0.42 : -0.05 * (vel / 6), -vx * 0.13, -vx * 0.045);
      }
      if (fuga) {
        fuga.pose(f.y > 0.05 ? 0.32 : f.fase / 6 + 0.3, 1 - parado, parado, dt);
        fuga.no.position.set(fx, f.y, fz);
        fuga.no.rotation.set(-0.05, -(f.lane * FAIXA - f.x) * 0.9, 0);
      }
      seta.visible = !pego && largada <= 0 && !!fuga; seta.position.set(fx, f.y + 2.15 + Math.sin(t / 220) * 0.06, fz); seta.rotation.y = t / 700;
      // Lanterna na mão direita, com o balanço do corpo.
      if (escuro) { const b = Math.sin((passada / 3) * Math.PI) * 0.35 * (1 - parado); lanterna.position.set(px + 0.3, 1.15 + y, -0.45); lanterna.target.position.set(px * 0.7 + fx * 0.3 + b, 0.25, -9); }
      // Câmera: persegue com atraso, abre no pique e dá a volta na abordagem.
      const corre = forca.current && folego > 0.03 && !pego, dist = retrato ? 6 : 4.5;
      const alvoCam = pego ? new T.Vector3((px + fx) / 2 + (px > fx ? 2.5 : -2.5), 1.65, retrato ? 4.2 : 2.7) : new T.Vector3(px * 0.72, retrato ? 2.75 : 2.15, dist + (corre ? 0.5 : 0));
      const alvoOl = pego ? new T.Vector3((px + fx) / 2, 1.05, fz / 2) : new T.Vector3(px * 0.6, retrato ? 0.75 : 1.15, -6);
      const q = 1 - Math.exp(-dt * (pego ? 2.6 : 6)); cam.lerp(alvoCam, q); olhar.lerp(alvoOl, q);
      camera.position.copy(cam); if (largada <= 0 && !pego) camera.position.y += Math.sin((passada / 3) * Math.PI * 2) * 0.018;
      if (tremor > 0) { camera.position.x += (Math.random() - 0.5) * tremor * 0.22; camera.position.y += (Math.random() - 0.5) * tremor * 0.16; }
      camera.lookAt(olhar); camera.rotation.z -= vx * 0.012;
      const fov = (retrato ? 64 : 58) + (corre ? 7 : 0); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
      r.render(cena, camera);

      const av = aviso.current, txt = largada > 0 ? (pegos ? `${m.fugas - pegos > 1 ? `Faltam ${m.fugas - pegos}` : 'Falta 1'}|O próximo fugiu por aqui` : `${m.unidade}|Evasão confirmada`) : captura > 0 ? 'Alcançado|Calma, acabou. Vamos voltar.' : '';
      if (av && av.dataset.t !== txt) { av.dataset.t = txt; const [a, b] = txt.split('|'); av.replaceChildren(); if (a) { const h = document.createElement('b'), p = document.createElement('span'); h.textContent = a; p.textContent = b; av.append(h, p); } }
      const el = hud.current;
      if (el) {
        const [dd, tempo, vidas, alvo, barra] = Array.from(el.querySelectorAll<HTMLElement>('b, u'));
        dd.textContent = `${Math.max(0, Math.round(gap))} m`;
        tempo.textContent = `${Math.max(0, Math.ceil(resta))} s`;
        vidas.textContent = `${Math.max(0, vida)} de 3`;
        alvo.textContent = `${pegos} de ${m.fugas}`;
        barra.style.width = `${Math.round(folego * 100)}%`;
      }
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
  }, [fase, run]);

  const toque = (a: Acao) => ({ onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); agir.current(a); }, onContextMenu: (e: React.MouseEvent) => e.preventDefault() });
  const solta = () => { forca.current = false; };
  const Estrelas = ({ n, size = 16 }: { n: number; size?: number }) => <span className="pg-stars" aria-label={`${n} de 3 estrelas`}>{[0, 1, 2].map((i) => <Star key={i} size={size} data-on={i < n} />)}</span>;

  if (fase === null) return (
    <div className="pg-menu">
      <img src={capa} alt="Agente corre por uma estrada de terra atrás de uma pessoa em fuga, ao anoitecer" />
      <div>
        <h2>Evasão</h2>
        <p>Alguém fugiu da unidade. Corra atrás, desvie das caixas e dos tambores, pule cercas, pneus e troncos, e leve a pessoa de volta em segurança.</p>
        <p className="pg-how">No computador: setas para os lados, seta para cima ou espaço para pular, Shift para correr mais e E para abordar. No celular: arraste o dedo ou use os botões. O botão Abordar acende quando você chega perto: fique na mesma faixa e aperte.</p>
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
      <div className="pg-hud" ref={hud}>
        <span>Distância<b /></span><span>Tempo<b /></span><span>Energia<b /></span><span>Alcançados<b /></span>
        <span className="pg-turbo">Fôlego<i><u /></i></span>
      </div>
      {!fim && (
        <div className="pg-pad">
          <button type="button" ref={botao} className="pg-abordar" data-on="false" {...toque('abordar')}><Hand size={22} aria-hidden />Abordar<kbd>E</kbd></button>
          <button type="button" aria-label="Ir para a esquerda" {...toque('esq')}><ChevronLeft size={34} /></button>
          <button type="button" aria-label="Ir para a direita" {...toque('dir')}><ChevronRight size={34} /></button>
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
