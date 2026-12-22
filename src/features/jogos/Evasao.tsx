import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ChevronLeft, ChevronRight, Hand, RotateCcw, Star, Wind } from 'lucide-react';
import capa from '@/assets/jogos2/capa-fuga.webp';
import agenteImg from '@/assets/jogos2/corre-agente.webp';
import fugaImg from '@/assets/jogos2/corre-fuga.webp';
import cerca from '@/assets/jogos2/obs-cerca.webp';
import pneus from '@/assets/jogos2/obs-pneus.webp';
import tora from '@/assets/jogos2/obs-tora.webp';
import caixas from '@/assets/jogos2/obs-caixas.webp';
import tambor from '@/assets/jogos2/obs-tambor.webp';
import palmeiraImg from '@/assets/jogos2/palmeira.webp';
import arvoreImg from '@/assets/jogos2/arvore.webp';
import moitaImg from '@/assets/jogos2/moita.webp';
import { CENARIOS, arte, textura, type CenarioId } from './cenarios';
import { criarCorrida } from './corrida';
import { isMuted, play } from './sfx';

/** Evasão: corrida a pé, em terceira pessoa, até alcançar quem fugiu. Sem arma e sem agressão: termina em recondução. */
const MISSOES: { unidade: string; nome: string; cena: CenarioId; fugas: number; gap: number; vFuga: number; espaco: number; tempo: number }[] = [
  { unidade: 'CS Feijó', nome: 'Fundos da unidade, à noite', cena: 'noite', fugas: 1, gap: 20, vFuga: 6.8, espaco: 15, tempo: 60 },
  { unidade: 'CS Brasiléia', nome: 'Pasto na beira da estrada', cena: 'dia', fugas: 1, gap: 26, vFuga: 6.9, espaco: 13.5, tempo: 65 },
  { unidade: 'CS Purus', nome: 'Trilha na mata, ao amanhecer', cena: 'amanhecer', fugas: 2, gap: 22, vFuga: 6.9, espaco: 12.5, tempo: 95 },
  { unidade: 'CS Juruá', nome: 'Barranco do rio, ao pôr do sol', cena: 'rio', fugas: 2, gap: 25, vFuga: 7.0, espaco: 11.5, tempo: 100 },
  { unidade: 'CS Acre', nome: 'Periferia de Rio Branco', cena: 'cidade', fugas: 3, gap: 23, vFuga: 7.1, espaco: 11, tempo: 130 },
];
const OBST = [
  { src: cerca, larg: 0.62, baixo: true }, { src: pneus, larg: 0.46, baixo: true }, { src: tora, larg: 0.6, baixo: true },
  { src: caixas, larg: 0.3, baixo: false }, { src: tambor, larg: 0.42, baixo: false },
];
const FAIXA = 0.62; // distância entre as três faixas
const LONGE = 48; // além disso, a pessoa some de vista
const GRAV = 17, IMPULSO = 6.4;
const PASSADA = 1.3; // metros por quadro da corrida
const ALCANCE = 3.6; // distância em que dá para abordar

const KEY = 'plantaopro_evasao_v1';
const ler = (): number[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
type Fim = { venceu: boolean; estrelas: number; motivo: string };
type Obst = { z: number; lane: number; k: number; batido: boolean };
type Acao = 'esq' | 'dir' | 'pular' | 'abordar';

/** Voz do próprio aparelho, em português. Sem voz instalada, o jogo segue só com os sons. */
function falar(texto: string, tom = 0.8, ritmo = 1.12) {
  if (isMuted() || typeof speechSynthesis === 'undefined') return;
  const v = new SpeechSynthesisUtterance(texto), voz = speechSynthesis.getVoices().find((o) => o.lang.replace('_', '-').toLowerCase().startsWith('pt'));
  if (voz) v.voice = voz;
  v.lang = 'pt-BR'; v.pitch = tom; v.rate = ritmo;
  speechSynthesis.cancel(); speechSynthesis.speak(v);
}
const ORDENS = ['Parado! Agente socioeducativo!', 'Pare de correr!', 'Para aí! Vamos conversar!', 'Não adianta correr!'];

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
  const comecar = (k: number) => { forca.current = false; setFim(null); setFase(k); setRun((r) => r + 1); };

  useEffect(() => {
    if (fase === null) return;
    const cv = canvas.current!, ctx = cv.getContext('2d');
    if (!ctx) return;
    const m = MISSOES[fase], cn = CENARIOS[m.cena];
    const fundo = arte(cn.fundo), agente = arte(agenteImg), fuga = arte(fugaImg);
    const imgs = OBST.map((o) => arte(o.src));
    const [palmeira, arvore, moita] = [palmeiraImg, arvoreImg, moitaImg].map((s) => arte(s, cn.claro));
    const chao = textura(cn.terra, [78, 178], 260);
    const som = criarCorrida();

    let W = 0, H = 0, quadro = 0, antes = performance.now();
    let lane = 0, x = 0, vx = 0, y = 0, vy = 0, vel = 0, andou = 0, passada = 0, pePrev = 0, folego = 1, tropeco = 0, vida = 3, tremor = 0;
    let gap = m.gap, resta = m.tempo, pegos = 0, captura = 0, largada = 1.6, prox = 26, respiro = 0, solta = false, curva = 0, alvoCurva = 0, camX = 0, acabou = false;
    const f = { lane: 0, x: 0, y: 0, vy: 0, fase: 0 };
    const obst: Obst[] = [];
    const po: { x: number; y: number; vx: number; vy: number; t: number; r: number }[] = [];
    const medir = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    const ro = new ResizeObserver(medir); ro.observe(cv); medir();
    let ordem = 5, drible = 0, folga = 0, ordemN = 0;
    som.radio(); falar(`Central, evasão confirmada. ${m.unidade.replace('CS', 'Unidade')}. Iniciando busca.`, 0.7, 1.15);

    agir.current = (a) => {
      if (acabou || largada > 0 || captura > 0) return;
      if (a === 'esq') lane = Math.max(-1, lane - 1);
      else if (a === 'dir') lane = Math.min(1, lane + 1);
      else if (a === 'abordar') {
        if (gap > ALCANCE || y > 0) return;
        // Precisa estar na mesma faixa; fora dela a mão passa no vazio.
        if (Math.abs(x - f.x) < 0.45) { captura = 1.9; obst.length = 0; play('target'); falar('Calma, acabou. Vamos voltar.', 0.75, 1); }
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
      acabou = true; som.parar(); falar(venceu ? 'Central, evadido reconduzido. Retornando à unidade.' : 'Central, perdi o contato. Solicito apoio.', 0.7, 1.12);
      const n = venceu ? vida : 0;
      if (venceu) setEstrelas((v) => { const novo = Array.from(MISSOES, (_, i) => v[i] ?? 0); novo[fase] = Math.max(novo[fase], n); try { localStorage.setItem(KEY, JSON.stringify(novo)); } catch { /* vale até fechar */ } return novo; });
      play(venceu ? 'win' : 'lose');
      setFim({ venceu, estrelas: n, motivo });
    };
    const poeira = (px: number, py: number, n: number, forte = 1) => { for (let i = 0; i < n && po.length < 90; i++) po.push({ x: px + (Math.random() - 0.5) * 18, y: py, vx: (Math.random() - 0.5) * 90 * forte, vy: -Math.random() * 70 * forte, t: 0.35 + Math.random() * 0.4, r: 3 + Math.random() * 7 }); };
    const geo = () => {
      const retrato = H > W;
      return { hz: H * (retrato ? 0.36 : 0.4), meia: retrato ? W * 0.62 : Math.min(W * 0.36, H * 0.72), base: H * (retrato ? 0.8 : 0.93), alt: H * (retrato ? 0.27 : 0.4) };
    };

    const passo = (dt: number) => {
      if (botao.current) botao.current.dataset.on = String(largada <= 0 && captura <= 0 && !acabou && gap < ALCANCE);
      const { meia, base } = geo();
      for (let i = po.length - 1; i >= 0; i--) { const p = po[i]; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.r += dt * 16; if (p.t <= 0) po.splice(i, 1); }
      tremor = Math.max(0, tremor - dt);
      if (largada > 0) { largada -= dt; return; }
      if (captura > 0) {
        // Alcançou: os dois desaceleram juntos.
        captura -= dt; vel = Math.max(0, vel - dt * 9); passada += (vel * dt) / PASSADA; f.fase = passada; gap += (0.5 - gap) * dt * 4; andou += vel * dt; lane = f.lane;
        x += (f.x + (f.x > 0.1 ? -0.34 : 0.34) - x) * dt * 6; vx = 0; som.vento(0);
        for (const o of obst) o.z -= vel * dt;
        if (captura <= 0) {
          pegos++;
          if (pegos >= m.fugas) { terminar(true, m.fugas > 1 ? `Os ${m.fugas} evadidos foram alcançados e reconduzidos à unidade.` : 'Evadido alcançado e reconduzido à unidade em segurança.'); return; }
          gap = m.gap; f.lane = Math.floor(Math.random() * 3) - 1; f.x = f.lane * FAIXA; obst.length = 0; prox = 24; folga = 3; som.radio(); falar('Um alcançado. Seguindo atrás do próximo.', 0.7, 1.15);
        }
        return;
      }
      tropeco = Math.max(0, tropeco - dt);
      const corre = forca.current && folego > 0.03 && tropeco <= 0;
      folego = Math.max(0, Math.min(1, folego + (corre ? -dt * 0.3 : dt * 0.1)));
      const alvo = tropeco > 0 ? 3.2 : corre ? 9.3 : 7.4;
      vel += (alvo - vel) * Math.min(1, dt * (tropeco > 0 ? 9 : 2.6));
      andou += vel * dt; resta -= dt;
      // Encurralado, ele dribla: arranca e troca de faixa de tempos em tempos.
      drible = Math.max(0, drible - dt); folga -= dt;
      if (gap < ALCANCE && folga <= 0) { folga = 2.6; if (Math.random() < 0.55) drible = 0.55; f.lane = f.lane === 0 ? (Math.random() < 0.5 ? -1 : 1) : 0; }
      if (gap >= ALCANCE) folga = Math.max(folga, 1.5);
      gap = Math.max(1.3, gap + (m.vFuga + (drible > 0 ? 5 : 0) - vel) * dt);
      ordem -= dt; if (ordem <= 0 && gap < 22) { ordem = 7 + Math.random() * 3; falar(ORDENS[ordemN++ % ORDENS.length]); }
      // Troca de faixa com peso: mola amortecida.
      vx += ((lane * FAIXA - x) * 58 - vx * 14) * dt; x += vx * dt; camX += (x * 0.55 - camX) * Math.min(1, dt * 5);
      if (y > 0) { vy -= GRAV * dt; y += vy * dt; if (y <= 0) { y = 0; vy = 0; som.passo(true); poeira(W / 2 + (x - camX) * meia, base, 8, 1.2); } }
      else {
        passada += (vel * dt) / PASSADA; // seis quadros por ciclo
        const pe = Math.floor(passada / 3);
        if (pe !== pePrev) { pePrev = pe; som.passo(pe % 2 === 0); poeira(W / 2 + (x - camX) * meia + (pe % 2 ? 10 : -10), base, 3); }
      }
      respiro -= dt; if (respiro <= 0) { solta = !solta; respiro = 0.32 + folego * 0.3; som.folego(1 - folego, solta); }
      som.vento(vel / 9.3);
      curva += (alvoCurva - curva) * dt * 0.5; if (Math.random() < dt * 0.25) alvoCurva = (Math.random() * 2 - 1) * 0.8;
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
          o.batido = true; vida--; tropeco = 0.85; tremor = 0.45; vy = 0; som.tropeco(); navigator.vibrate?.(110); poeira(W / 2 + (x - camX) * meia, base - 20, 22, 2);
        }
        if (o.z < -4) obst.splice(i, 1);
      }
      // Quem foge também pula e desvia, olhando poucos metros à frente.
      const perto = obst.filter((o) => o.z - gap > 0 && o.z - gap < 5.5), frente = perto.find((o) => o.lane === f.lane);
      if (frente) {
        if (OBST[frente.k].baixo) { if (frente.z - gap < 1.7 * (m.vFuga / 6.4) && f.y <= 0) { f.vy = IMPULSO; f.y = 0.001; } }
        else { const livre = [-1, 0, 1].filter((l) => Math.abs(l - f.lane) === 1 && !perto.some((o) => o.lane === l)); if (livre.length) f.lane = livre[Math.floor(Math.random() * livre.length)]; }
      }
      f.x += (f.lane * FAIXA - f.x) * Math.min(1, dt * 6);
      if (f.y > 0) { f.vy -= GRAV * dt; f.y = Math.max(0, f.y + f.vy * dt); } else f.fase += (m.vFuga * dt) / PASSADA;
      if (vida <= 0) terminar(false, 'Você se machucou nos obstáculos e perdeu o contato.');
      else if (gap > LONGE) terminar(false, 'O evadido sumiu de vista.');
      else if (resta <= 0) terminar(false, 'O tempo acabou. A busca segue com o apoio.');
    };

    const CAM = 5;
    const desenhar = (t: number) => {
      const { hz, meia, base, alt } = geo();
      const esc = (z: number) => CAM / (CAM + z), yDe = (s: number) => hz + (base - hz) * s;
      const centro = (s: number) => W / 2 - camX * meia * s + curva * (1 - s) ** 2 * W * 0.3;
      ctx.save();
      if (tremor > 0) ctx.translate(Math.round((Math.random() - 0.5) * tremor * 26), Math.round((Math.random() - 0.5) * tremor * 20));
      ctx.fillStyle = cn.mato[0]; ctx.fillRect(-40, -40, W + 80, H + 80);
      if (fundo.complete && fundo.width) {
        const fh = hz * 1.3, fw = Math.max(W * 1.2, (fh * fundo.width) / fundo.height), dx = camX * 14 - curva * 26;
        for (let fx = -((((-dx) % fw) + fw) % fw) - fw; fx < W + 40; fx += fw) ctx.drawImage(fundo, fx, hz - fh + 4, fw + 1, fh);
      }
      ctx.imageSmoothingEnabled = false;
      for (let py = Math.floor(hz) + 1; py < H + 20; py += 2) {
        const s = (py - hz) / (base - hz), z = CAM / s - CAM, zz = z + andou, c = centro(s), w = meia * s;
        ctx.fillStyle = cn.mato[Math.floor(zz / 3) % 2 ? 0 : 1]; ctx.fillRect(-40, py, W + 80, 3);
        // Beira irregular da trilha.
        const b1 = 1.14 + Math.sin(zz * 1.7) * 0.05 + Math.sin(zz * 0.6) * 0.05, b2 = 1.14 + Math.sin(zz * 1.3 + 2) * 0.05;
        ctx.drawImage(chao, 0, Math.floor(((((zz * 26) % 255) + 255) % 255)), 256, 1, c - w * b1, py, w * (b1 + b2), 3);
        ctx.fillStyle = `rgba(${cn.nevoa},${Math.min(0.86, z / 60)})`; ctx.fillRect(-40, py, W + 80, 2);
      }
      ctx.imageSmoothingEnabled = true;
      const lista: { z: number; d: () => void }[] = [];
      for (let k = 0; k < 16; k++) {
        const z = k * 4 - (andou % 4) - 2, n = Math.floor(andou / 4) + k;
        for (const lado of [-1, 1]) lista.push({ z, d: () => {
          const s = esc(z); if (s <= 0 || s > 1.9) return;
          const sorte = (n * 7 + (lado > 0 ? 3 : 0)) % 6, img = sorte < 2 ? palmeira : sorte < 4 ? arvore : moita;
          if (!img.complete || !img.width) return;
          const h = alt * s * (img === moita ? 0.5 : 2.1 + ((n * 5) % 4) * 0.25), w = (h * img.width) / img.height;
          ctx.globalAlpha = Math.max(0.12, 1 - z / 66);
          ctx.drawImage(img, centro(s) + lado * meia * s * (1.75 + ((n * 11 + lado) % 3) * 0.4) - w / 2, yDe(s) - h + 3, w, h);
          ctx.globalAlpha = 1;
        } });
      }
      for (const o of obst) lista.push({ z: o.z, d: () => {
        const s = esc(o.z), img = imgs[o.k]; if (s <= 0 || s > 2 || !img.complete || !img.width) return;
        const w = meia * OBST[o.k].larg * s, h = (w * img.height) / img.width, px = centro(s) + o.lane * FAIXA * meia * s, py = yDe(s);
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(px, py, w * 0.54, w * 0.09, 0, 0, 7); ctx.fill();
        ctx.globalAlpha = Math.min(1, (58 - o.z) / 10) * (o.batido ? 0.55 : 1);
        ctx.drawImage(img, px - w / 2, py - h, w, h);
        ctx.globalAlpha = 1;
      } });
      const pessoa = (img: HTMLImageElement, z: number, px0: number, pulo: number, quadroN: number, h0: number, inclina: number, no_ar: boolean) => {
        if (!img.complete || !img.width) return;
        const s = esc(z), h = h0 * s, fw = img.width / 6, w = (h * fw) / img.height, px = centro(s) + px0 * meia * s, py = yDe(s);
        const n = no_ar ? 2 : vel < 1.2 && captura > 0 ? 0 : ((Math.floor(quadroN) % 6) + 6) % 6, balanco = no_ar ? 0 : Math.abs(Math.sin((quadroN / 3) * Math.PI)) * h * 0.02;
        const sm = Math.max(0.4, 1 - pulo * 0.6);
        ctx.fillStyle = `rgba(0,0,0,${0.5 * sm})`; ctx.beginPath(); ctx.ellipse(px, py, w * 0.36 * sm, w * 0.075 * sm, 0, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(px, py - pulo * h * 0.55 - balanco); ctx.rotate(inclina);
        ctx.drawImage(img, n * fw, 0, fw, img.height, -w / 2, -h, w, h);
        ctx.restore();
      };
      lista.push({ z: gap, d: () => {
        if (largada <= 0 || Math.floor(t / 160) % 2 === 0 || largada < 0.8) pessoa(fuga, gap, f.x, f.y, f.fase, alt * 0.97, (f.lane * FAIXA - f.x) * 0.18, f.y > 0.05);
        if (captura > 0) return;
        const s = esc(gap), px = centro(s) + f.x * meia * s, py = yDe(s) - alt * s * (1.02 + f.y * 0.55) - 6 - Math.abs(Math.sin(t / 200)) * 4;
        ctx.fillStyle = '#ff5a4f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 9, py - 15); ctx.lineTo(px + 9, py - 15); ctx.closePath(); ctx.fill(); ctx.stroke();
      } });
      lista.push({ z: 0, d: () => {
        const px = W / 2 + (x - camX) * meia;
        // Lanterna: mancha de luz macia no chão à frente, acompanhando o corpo.
        if (cn.noite > 0.5) {
          const s = 0.4, cx = centro(s) + (x + 0.12) * meia * s, cy = yDe(s), rx = meia * 0.62, ry = (base - hz) * 0.3;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (const [k, a] of [[1, 0.26], [0.5, 0.24]]) {
            ctx.save(); ctx.translate(cx, cy); ctx.scale(rx * k, ry * k);
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(255,240,205,${a * cn.noite})`); g.addColorStop(0.55, `rgba(255,236,196,${a * 0.45 * cn.noite})`); g.addColorStop(1, 'rgba(255,236,196,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.fill(); ctx.restore();
          }
          ctx.restore();
        }
        for (const p of po) { ctx.fillStyle = `rgba(190,160,125,${Math.min(0.32, p.t * 0.6)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
        pessoa(agente, 0, x, y, passada, alt, vx * 0.03 + (tropeco > 0 ? Math.sin(tropeco * 16) * 0.13 : 0), y > 0.05);
      } });
      lista.sort((a, b) => b.z - a.z).forEach((o) => o.d());
      if (forca.current && folego > 0.03 && captura <= 0 && largada <= 0) {
        ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1.5; ctx.beginPath();
        for (let i = 0; i < 20; i++) { const g = Math.random() * 7, r = Math.max(W, H) * (0.44 + Math.random() * 0.25); ctx.moveTo(W / 2 + Math.cos(g) * r, hz + Math.sin(g) * r); ctx.lineTo(W / 2 + Math.cos(g) * r * 1.16, hz + Math.sin(g) * r * 1.16); }
        ctx.stroke();
      }
      if (cn.chuva) {
        ctx.strokeStyle = 'rgba(180,200,235,.16)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let i = 0; i < 60; i++) { const rx = ((i * 97.3 + t * 0.12) % (W + 80)) - 40, ry = (i * 53.7 + t * 1.1) % H; ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 16); }
        ctx.stroke();
      }
      const vin = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.38, W / 2, H * 0.55, Math.max(W, H) * 0.75);
      vin.addColorStop(0, 'rgba(0,0,0,0)'); vin.addColorStop(1, `rgba(0,0,0,${0.2 + cn.noite * 0.4})`); ctx.fillStyle = vin; ctx.fillRect(-40, -40, W + 80, H + 80);
      ctx.restore();
      const aviso = largada > 0 ? [m.unidade, 'Evasão confirmada'] : captura > 0 ? ['Alcançado', 'Calma, acabou. Vamos voltar.'] : null;
      if (aviso) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineJoin = 'round';
        aviso.forEach((txt, i) => { ctx.font = `${i ? 650 : 850} ${Math.min(W, H) * (i ? 0.045 : 0.09)}px Archivo, sans-serif`; ctx.lineWidth = i ? 4 : 6; const yy = H * (i ? 0.33 : 0.25); ctx.strokeText(txt, W / 2, yy, W * 0.92); ctx.fillText(txt, W / 2, yy, W * 0.92); });
      }
      const el = hud.current;
      if (el) {
        const [dist, tempo, vidas, alvo, barra] = Array.from(el.querySelectorAll<HTMLElement>('b, u'));
        dist.textContent = `${Math.max(0, Math.round(gap))} m`;
        tempo.textContent = `${Math.max(0, Math.ceil(resta))} s`;
        vidas.textContent = `${Math.max(0, vida)} de 3`;
        alvo.textContent = `${pegos} de ${m.fugas}`;
        barra.style.width = `${Math.round(folego * 100)}%`;
      }
    };

    const loop = (t: number) => {
      const dt = Math.min(0.04, Math.max(0, (t - antes) / 1000)); antes = t;
      if (!acabou && !document.hidden) passo(dt);
      desenhar(t);
      quadro = requestAnimationFrame(loop);
    };
    quadro = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(quadro); ro.disconnect(); som.parar(); agir.current = () => {}; if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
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
        <p className="pg-how">No computador: setas para os lados, seta para cima ou espaço para pular, Shift para correr mais e E para abordar. No celular: arraste o dedo ou use os botões. Chegou perto, fique na mesma faixa e aborde.</p>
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
      <canvas ref={canvas} aria-label="Trilha: o agente corre atrás de uma pessoa em fuga" />
      <div className="pg-hud" ref={hud}>
        <span>Distância<b /></span><span>Tempo<b /></span><span>Energia<b /></span><span>Alcançados<b /></span>
        <span className="pg-turbo">Fôlego<i><u /></i></span>
      </div>
      {!fim && (
        <div className="pg-pad">
          <button type="button" ref={botao} className="pg-abordar" data-on="false" {...toque('abordar')}><Hand size={22} aria-hidden />Abordar</button>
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
