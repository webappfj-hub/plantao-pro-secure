import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Megaphone, OctagonMinus, RotateCcw, Siren, Star, Zap } from 'lucide-react';
import caminhonete from '@/assets/jogos2/of-caminhonete.webp';
import van from '@/assets/jogos2/of-van.webp';
import suv from '@/assets/jogos2/of-suv.webp';
import suspeito from '@/assets/jogos2/suspeito.webp';
import carro from '@/assets/jogos2/carro.webp';
import caminhao from '@/assets/jogos2/caminhao.webp';
import capa from '@/assets/jogos2/capa.webp';
import palmeiraImg from '@/assets/jogos2/palmeira.webp';
import arvoreImg from '@/assets/jogos2/arvore.webp';
import moitaImg from '@/assets/jogos2/moita.webp';
import posteImg from '@/assets/jogos2/poste.webp';
import { CENARIOS, arte, textura, type CenarioId } from './cenarios';
import { play } from './sfx';
import { SIRENES, criarMotor } from './motor';

/** Uma missão por unidade socioeducativa do Acre, cada uma com cenário próprio. */
const MISSOES: { unidade: string; nome: string; cena: CenarioId; dist: number; transito: number; vel: number; curva: number; tempo: number }[] = [
  { unidade: 'CS Feijó', nome: 'Saída de Feijó à noite', cena: 'noite', dist: 260, transito: 1.5, vel: 34, curva: 0.5, tempo: 60 },
  { unidade: 'CS Brasiléia', nome: 'Estrada da fronteira', cena: 'dia', dist: 300, transito: 1.35, vel: 35, curva: 0.7, tempo: 63 },
  { unidade: 'CS Purus', nome: 'Amanhecer em Sena Madureira', cena: 'amanhecer', dist: 330, transito: 1.2, vel: 36, curva: 1, tempo: 65 },
  { unidade: 'CS Juruá', nome: 'Beira do rio em Cruzeiro do Sul', cena: 'rio', dist: 370, transito: 1.05, vel: 37, curva: 0.8, tempo: 69 },
  { unidade: 'CS Acre', nome: 'Entardecer em Rio Branco', cena: 'cidade', dist: 400, transito: 1, vel: 38, curva: 0.7, tempo: 71 },
  { unidade: 'CS Aquiri', nome: 'Ramal com chuva', cena: 'noite', dist: 440, transito: 0.95, vel: 39, curva: 1.3, tempo: 74 },
  { unidade: 'CS Mocinha Magalhães', nome: 'Via Verde ao entardecer', cena: 'cidade', dist: 480, transito: 0.9, vel: 40, curva: 1, tempo: 76 },
  { unidade: 'CS Santa Juliana', nome: 'BR-364 ao pôr do sol', cena: 'rio', dist: 520, transito: 0.86, vel: 41, curva: 1.2, tempo: 79 },
];

/** `placa` (centro x, y e largura), `lant` (altura das lanternas) e `corte` (início das rodas) são frações do desenho. */
const VEICULOS = [
  { id: 'caminhonete', nome: 'Caminhonete', dica: 'Equilibrada', src: caminhonete, corte: 0.8, placa: [0.505, 0.7, 0.2], lant: 0.48, extra: 0, giro: 1, nitro: 1 },
  { id: 'van', nome: 'Van de transporte', dica: 'Firme e com mais turbo', src: van, corte: 0.86, placa: [0.29, 0.725, 0.22], lant: 0.56, extra: -0.8, giro: 0.86, nitro: 1.45 },
  { id: 'suv', nome: 'Utilitário', dica: 'Mais rápido, turbo curto', src: suv, corte: 0.81, placa: [0.505, 0.565, 0.2], lant: 0.455, extra: 1.4, giro: 1.12, nitro: 0.8 },
] as const;

const KEY = 'plantaopro_perseguicao_v1', KEY_CARRO = 'plantaopro_perseguicao_carro';
const ler = (): number[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const lerCarro = () => { try { return Math.max(0, VEICULOS.findIndex((v) => v.id === localStorage.getItem(KEY_CARRO))); } catch { return 0; } };

type Fim = { venceu: boolean; estrelas: number; motivo: string };
type Obst = { z: number; lane: number; alvo: number; passou: boolean; img: number; batido: boolean };

export function Perseguicao() {
  const [fase, setFase] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const [fim, setFim] = useState<Fim | null>(null);
  const [estrelas, setEstrelas] = useState<number[]>(ler);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const comando = useRef({ esq: false, dir: false, nitro: false, freio: false });
  const [toque, setToque] = useState(0);
  const acao = useRef<{ buzina: () => void; sirene: (n: number) => void }>({ buzina: () => {}, sirene: () => {} });
  const trocarSirene = useRef(() => {});
  trocarSirene.current = () => { const n = (toque + 1) % SIRENES.length; setToque(n); acao.current.sirene(n); };
  const [carroEscolhido, setCarro] = useState(lerCarro);
  const escolher = (i: number) => { setCarro(i); try { localStorage.setItem(KEY_CARRO, VEICULOS[i].id); } catch { /* vale até fechar */ } };
  const comecar = (k: number) => { comando.current = { esq: false, dir: false, nitro: false, freio: false }; setFim(null); setToque(0); setFase(k); setRun((r) => r + 1); };

  useEffect(() => {
    if (fase === null) return;
    const cv = canvas.current!, ctx = cv.getContext('2d');
    if (!ctx) return;
    const m = MISSOES[fase], cn = CENARIOS[m.cena], ve = VEICULOS[carroEscolhido];
    const [iv, is, ic, it, fundo] = [ve.src, suspeito, carro, caminhao, cn.fundo].map((src) => arte(src));
    const [palmeira, arvore, moita, poste] = [palmeiraImg, arvoreImg, moitaImg, posteImg].map((src) => arte(src, cn.claro));
    const transito = [ic, it, is];
    const motor = criarMotor();
    const asfalto = textura(cn.asfalto, [62, 100, 156, 194]);
    const nome = m.unidade.toUpperCase();

    let W = 0, H = 0, quadro = 0, antes = performance.now();
    let x = 0, vx = 0, vel = 6, gap: number = m.dist, vida = 3, nitro = 1, resta: number = m.tempo, andou = 0, spawn = 1.5, tremor = 0, curva = 0, alvoX = 0, fundoX = 0, acabou = false;
    let largada = 3.2, contagem = 4;
    let camX = 0, rolagem = 0, rolagemV = 0, salto = 0, saltoV = 0;
    const obst: Obst[] = [];
    const faiscas: { x: number; y: number; vx: number; vy: number; t: number; cor: string }[] = [];
    const medir = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    const ro = new ResizeObserver(medir); ro.observe(cv); medir();
    const tecla = (e: KeyboardEvent, v: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') comando.current.esq = v;
      else if (k === 'arrowright' || k === 'd') comando.current.dir = v;
      else if (k === 'arrowup' || k === ' ' || k === 'w') comando.current.nitro = v;
      else if (k === 'arrowdown' || k === 's') comando.current.freio = v;
      else if (k === 'h' || k === 'b') { if (v && !e.repeat) acao.current.buzina(); }
      else if (k === 'q') { if (v && !e.repeat) trocarSirene.current(); }
      else return;
      e.preventDefault();
    };
    const down = (e: KeyboardEvent) => tecla(e, true), up = (e: KeyboardEvent) => tecla(e, false);
    const soltar = () => { comando.current = { esq: false, dir: false, nitro: false, freio: false }; };
    const oculto = () => motor.atualizar(0, false, 0);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', soltar); document.addEventListener('visibilitychange', oculto);

    let semBuzina = 0, avisouPerto = false;
    acao.current = {
      sirene: (n) => motor.sirene(n),
      // Buzinar abre caminho: o carro logo à frente, na sua faixa, muda de faixa.
      buzina: () => {
        if (semBuzina > 0 || acabou) return;
        semBuzina = 0.9; motor.buzina();
        const o = obst.filter((b) => b.z > 4 && b.z < 75 && Math.abs(b.alvo * 0.66 - x) < 0.42).sort((p, q) => p.z - q.z)[0];
        if (!o) return;
        const livre = [-1, 0, 1].filter((l) => Math.abs(l - o.alvo) === 1 && !obst.some((b) => b !== o && b.alvo === l && Math.abs(b.z - o.z) < 14));
        if (livre.length) o.alvo = livre[Math.floor(Math.random() * livre.length)];
      },
    };
    motor.radio();

    const terminar = (venceu: boolean, motivo: string) => {
      acabou = true;
      motor.parar();
      const n = venceu ? vida : 0;
      if (venceu) setEstrelas((v) => { const novo = v.slice(); novo[fase] = Math.max(novo[fase] ?? 0, n); try { localStorage.setItem(KEY, JSON.stringify(novo)); } catch { /* vale até fechar */ } return Array.from(novo, (s) => s ?? 0); });
      play(venceu ? 'win' : 'lose');
      setFim({ venceu, estrelas: n, motivo });
    };
    const geo = () => {
      const retrato = H > W;
      const hz = H * (retrato ? 0.38 : 0.42);
      const meia = retrato ? W * 0.74 : Math.min(W * 0.48, H * 0.95);
      const fator = retrato ? 0.56 : 0.46;
      return { retrato, hz, meia, fator, base: H * (retrato ? 0.83 : 0.93) }; // em pé, fica acima dos botões
    };

    const passo = (dt: number) => {
      if (largada > 0) {
        largada -= dt;
        const n = Math.ceil(largada);
        if (n < contagem) { contagem = n; motor.bip(n <= 0); }
        motor.atualizar(0.12 + Math.max(0, Math.sin(largada * 7)) * 0.1, false, 0);
        return;
      }
      const c = comando.current;
      const turbo = c.nitro && nitro > 0.02 && !c.freio;
      semBuzina = Math.max(0, semBuzina - dt);
      if (gap < 90 && !avisouPerto) { avisouPerto = true; motor.radio(); }
      nitro = Math.max(0, Math.min(1, nitro + (turbo ? (-dt * 0.42) / ve.nitro : dt * 0.09)));
      vel += ((c.freio ? 20 : m.vel + ve.extra + (turbo ? 20 : 8)) - vel) * Math.min(1, dt * (c.freio ? 2.4 : 0.9));
      andou += vel * dt; resta -= dt;
      curva += (alvoX - curva) * dt * 0.6;
      if (Math.random() < dt * 0.3) alvoX = (Math.random() * 2 - 1) * m.curva;
      const volante = (c.dir ? 1 : 0) - (c.esq ? 1 : 0), aderencia = Math.min(1, vel / m.vel);
      vx += (volante * 1.75 * ve.giro * aderencia - vx) * Math.min(1, dt * (volante ? 4.2 : 6.5));
      x = Math.max(-1.25, Math.min(1.25, x + vx * dt - curva * dt * 0.3 * (vel / m.vel)));
      camX += (x * 0.62 - camX) * Math.min(1, dt * 3.5);
      // Carroceria: inclina para fora da curva e volta balançando pouco.
      rolagemV += ((-vx * 0.55 - rolagem) * 90 - rolagemV * 13) * dt; rolagem += rolagemV * dt;
      if (c.freio && vel > 22) saltoV -= dt * 260; // o nariz afunda ao frear
      saltoV += (-salto * 160 - saltoV * 11) * dt; salto += saltoV * dt;
      const fora = Math.abs(x) > 1.08;
      if (fora) { vel = Math.min(vel, m.vel * 0.7); tremor = Math.max(tremor, 0.15); }
      fundoX += curva * dt * 30;
      gap = Math.min(m.dist * 1.5, gap - (vel - m.vel) * dt);
      spawn -= dt;
      if (spawn <= 0) { spawn = m.transito * (0.7 + Math.random() * 0.6); obst.push({ z: 160, lane: 0, alvo: Math.floor(Math.random() * 3) - 1, passou: false, img: Math.random() < 0.3 ? 1 : Math.random() < 0.5 ? 2 : 0, batido: false }); const n = obst[obst.length - 1]; n.lane = n.alvo; }
      for (let i = obst.length - 1; i >= 0; i--) {
        const o = obst[i];
        o.z -= (vel - 18) * dt; o.lane += (o.alvo - o.lane) * Math.min(1, dt * 3);
        if (!o.passou && o.z < 1) { o.passou = true; if (!o.batido) motor.passagem(o.lane * 0.66 - x, Math.abs(x - o.lane * 0.66) < 0.62); }
        if (!o.batido && o.z < 3.5 && o.z > -1 && Math.abs(x - o.lane * 0.66) < 0.42) {
          o.batido = true; vida--; vel *= 0.45; vx = x < o.lane * 0.66 ? -1.5 : 1.5; saltoV = -90; rolagemV += vx; tremor = 0.7; motor.batida(); navigator.vibrate?.(120);
          const { meia, base } = geo();
          for (let k = 0; k < 46; k++) faiscas.push({ x: W / 2 + (o.lane * 0.66 - x > 0 ? 1 : -1) * meia * 0.14, y: base - H * 0.11, vx: (Math.random() - 0.5) * 620, vy: -Math.random() * 480, t: 0.4 + Math.random() * 0.5, cor: Math.random() < 0.7 ? '#ffd27a' : '#fff' });
        }
        if (o.z < -12) obst.splice(i, 1);
      }
      for (let i = faiscas.length - 1; i >= 0; i--) { const f = faiscas[i]; f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 900 * dt; if (f.t <= 0) faiscas.splice(i, 1); }
      tremor = Math.max(0, tremor - dt);
      motor.atualizar(Math.min(0.999, vel / (m.vel + 20)), turbo, fora ? 0.6 : Math.abs(vx) > 1.45 ? (Math.abs(vx) - 1.45) * 1.6 : 0, c.freio && vel > 21.5 ? 1 : 0);
      if (vida <= 0) terminar(false, 'A viatura não aguentou as batidas.');
      else if (gap <= 4) terminar(true, 'Veículo interceptado.');
      else if (resta <= 0) terminar(false, 'O tempo acabou e o veículo escapou.');
    };

    const desenhar = (t: number) => {
      const { hz, meia, fator, retrato, base } = geo();
      const cam = 9;
      const esc = (z: number) => cam / (cam + z);
      const yDe = (s: number) => hz + (base - hz) * s;
      const centro = (s: number) => W / 2 - camX * meia * 0.66 * s + curva * (1 - s) ** 2 * W * 0.42;
      const giro = Math.floor(t / 130) % 2 === 0;
      const turbo = comando.current.nitro && nitro > 0.02 && largada <= 0;
      ctx.save();
      // Tremor em pixels inteiros: deslocamento quebrado cria listras na pista.
      if (tremor > 0) ctx.translate(Math.round((Math.random() - 0.5) * tremor * 24), Math.round((Math.random() - 0.5) * tremor * 18));
      ctx.fillStyle = '#05080f'; ctx.fillRect(-40, -40, W + 80, H + 80);
      if (fundo.complete && fundo.width) {
        const fh = hz * 1.35, fw = Math.max(W * 1.2, (fh * fundo.width) / fundo.height);
        for (let fx = -((fundoX % fw) + fw) % fw - fw; fx < W + 40; fx += fw) ctx.drawImage(fundo, fx, hz - fh + 4, fw + 1, fh);
      }
      // Pista com textura em perspectiva.
      for (let y = Math.floor(hz) + 1; y < H + 20; y += 2) {
        const s = (y - hz) / (base - hz);
        const z = cam / s - cam, zz = z + andou, zebra = Math.floor(zz / 3) % 2 === 0, traco = zz % 12 < 6;
        const c = centro(s), w = meia * s, nevoa = Math.max(0, 1 - z / 120);
        ctx.fillStyle = cn.mato[Math.floor(zz / 9) % 2 ? 0 : 1]; ctx.fillRect(-40, y, W + 80, 3);
        ctx.fillStyle = '#3a3a34'; ctx.fillRect(c - w * 1.2, y, w * 2.4, 3);
        ctx.fillStyle = zebra ? '#d9dbe0' : '#9a382f'; ctx.fillRect(c - w * 1.08, y, w * 2.16, 3);
        ctx.imageSmoothingEnabled = false; ctx.drawImage(asfalto, 0, Math.floor((zz * 14) % 255), 256, 1, c - w, y, w * 2, 3); ctx.imageSmoothingEnabled = true;
        ctx.fillStyle = 'rgba(236,240,248,.82)';
        ctx.fillRect(c - w * 0.955, y, w * 0.022, 2); ctx.fillRect(c + w * 0.933, y, w * 0.022, 2);
        if (traco) for (const l of [-0.33, 0.33]) ctx.fillRect(c + w * l - w * 0.009, y, w * 0.018, 2);
        ctx.fillStyle = `rgba(${cn.nevoa},${(1 - nevoa) * 0.8})`; ctx.fillRect(-40, y, W + 80, 2);
      }
      // Faróis da viatura no asfalto.
      const luzF = ctx.createRadialGradient(W / 2, H * 0.68, 0, W / 2, H * 0.68, meia * 0.9);
      luzF.addColorStop(0, `rgba(255,240,205,${0.2 * cn.noite})`); luzF.addColorStop(1, 'rgba(255,240,205,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = luzF; ctx.fillRect(-40, hz, W + 80, H - hz); ctx.restore();
      // Defensa metálica dos dois lados.
      for (let k = 30; k >= 0; k--) {
        const z0 = k * 5 - (andou % 5), z1 = z0 + 5;
        if (z0 < -3) continue;
        const s0 = esc(z0), s1 = esc(z1);
        for (const lado of [-1.24, 1.24]) {
          const x0 = centro(s0) + lado * meia * s0, x1 = centro(s1) + lado * meia * s1;
          ctx.strokeStyle = `rgba(148,160,180,${Math.max(0.12, 0.75 - z0 / 170)})`; ctx.lineWidth = Math.max(1, meia * s0 * 0.028);
          ctx.beginPath(); ctx.moveTo(x0, yDe(s0) - meia * s0 * 0.09); ctx.lineTo(x1, yDe(s1) - meia * s1 * 0.09); ctx.stroke();
          ctx.lineWidth = Math.max(1, meia * s0 * 0.016); ctx.beginPath(); ctx.moveTo(x0, yDe(s0)); ctx.lineTo(x0, yDe(s0) - meia * s0 * 0.1); ctx.stroke();
        }
      }
      // Margens: palmeiras, árvores, moitas e postes.
      for (let k = 18; k >= 0; k--) {
        const z = k * 9 - (andou % 9), s = esc(z);
        if (s <= 0 || s > 1.7) continue;
        const n = Math.floor(andou / 9) + k;
        for (const lado of [-1, 1]) {
          const eposte = (n + (lado > 0 ? 3 : 0)) % 6 === 0, sorte = (n * 7 + (lado > 0 ? 2 : 0)) % 5;
          const img = eposte ? poste : sorte < 2 ? palmeira : sorte < 4 ? arvore : moita;
          if (!img.complete || !img.width) continue;
          const h = meia * s * (eposte ? 1.35 : img === moita ? 0.34 : 0.95 + ((n * 5) % 4) * 0.17), w = (h * img.width) / img.height;
          const px = centro(s) + lado * meia * s * (eposte ? 1.38 : 1.7 + ((n * 11 + lado) % 3) * 0.32), py = yDe(s) + 2;
          ctx.save(); ctx.globalAlpha = Math.min(1, Math.max(0.15, 1.25 - z / 140));
          ctx.translate(px, py); if (eposte && lado > 0) ctx.scale(-1, 1);
          ctx.drawImage(img, -w / 2, -h, w, h);
          if (eposte && cn.noite > 0.4) {
            const lx = w * 0.3, ly = -h * 0.95, g = ctx.createRadialGradient(lx, ly, 0, lx, ly, h * 0.32);
            g.addColorStop(0, 'rgba(255,214,140,.85)'); g.addColorStop(1, 'rgba(255,190,90,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(lx - h * 0.32, ly - h * 0.32, h * 0.64, h * 0.64);
          }
          ctx.restore();
        }
      }
      const luz = (px: number, py: number, r: number, cor: string) => {
        const g = ctx.createRadialGradient(px, py, 0, px, py, Math.max(1, r));
        g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save(); ctx.globalAlpha = 0.45 + cn.noite * 0.55; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(px - r, py - r, r * 2, r * 2); ctx.restore();
      };
      const reflexo = (px: number, py: number, w: number, alt: number, rgb: string, forca: number) => {
        if (!cn.chuva) return; // só asfalto molhado reflete
        const g = ctx.createLinearGradient(0, py, 0, py + alt);
        g.addColorStop(0, `rgba(${rgb},${forca})`); g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
        for (let i = 0; i < 3; i++) ctx.fillRect(px - w / 2 + (i - 1) * w * 0.55 + Math.sin(t / 90 + i * 2) * w * 0.08, py, w * (i === 1 ? 1 : 0.3), alt * (i === 1 ? 1 : 0.7));
        ctx.restore();
      };
      const veiculo = (img: HTMLImageElement, z: number, lane: number, larg: number) => {
        if (!img.complete || !img.width || z > 160 || z < -6) return;
        const s = esc(z), w = meia * larg * s, h = (w * img.height) / img.width, px = centro(s) + lane * meia * 0.66 * s, py = yDe(s);
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.ellipse(px, py, w * 0.56, w * 0.1, 0, 0, 7); ctx.fill();
        for (const d of [-0.34, 0.34]) reflexo(px + w * d, py, w * 0.09, h * 0.9, '255,45,35', 0.34);
        ctx.globalAlpha = Math.min(1, (160 - z) / 30);
        ctx.drawImage(img, px - w / 2, py - h, w, h);
        ctx.globalAlpha = 1;
        for (const d of [-0.34, 0.34]) { luz(px + w * d, py - h * 0.48, w * 0.2, 'rgba(255,40,30,.6)'); luz(px + w * d, py - h * 0.02, w * 0.14, 'rgba(255,40,30,.25)'); }
      };
      const lista = obst.map((o) => ({ z: o.z, f: () => veiculo(transito[o.img], o.z, o.lane, o.img === 1 ? 0.48 : 0.42) }));
      const zAlvo = Math.min(120, gap * 0.42 + 6);
      lista.push({ z: zAlvo, f: () => {
        const lane = Math.sin(andou / 75) * 0.8;
        veiculo(is, zAlvo, lane, 0.48);
        const s = esc(zAlvo), px = centro(s) + lane * meia * 0.66 * s, py = yDe(s) - meia * 0.44 * s - Math.abs(Math.sin(t / 200)) * 4;
        ctx.fillStyle = '#ff5a4f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py - 6); ctx.lineTo(px - 10, py - 22); ctx.lineTo(px + 10, py - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      } });
      lista.sort((q, w) => w.z - q.z).forEach((o) => o.f());
      // Viatura: desloca na pista, aponta para onde vai e a carroceria rola sobre as rodas.
      if (iv.complete && iv.width) {
        const larg = meia * fator * (ve.id === 'van' ? 0.92 : 1), alt = (larg * iv.height) / iv.width;
        const px = W / 2 + (x - camX) * meia * 0.66, py = base, pulo = salto + Math.sin(andou * 1.7) * 0.5;
        for (const d of [-0.37, 0.37]) reflexo(px + larg * d, py - alt * 0.04, larg * 0.08, H - py + alt * 0.4, '255,45,35', 0.5);
        reflexo(px, py - alt * 0.02, larg * 0.16, H - py + alt * 0.3, giro ? '255,40,45' : '45,110,255', 0.28);
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.ellipse(px, py - 2, larg * 0.55, alt * 0.075, 0, 0, 7); ctx.fill();
        if (largada <= 0) for (const lado of [-1, 1]) for (let i = 0; i < 24; i++) {
          const v = (t / 260 + i / 24 + (lado > 0 ? 0.37 : 0)) % 1;
          ctx.fillStyle = `rgba(${cn.chuva ? '215,228,250' : '190,165,135'},${(1 - v) * (cn.chuva ? 0.2 : 0.11)})`; ctx.beginPath(); ctx.arc(px + lado * larg * (0.38 + v * 0.3) - vx * v * larg * 0.12, py - v * alt * (0.12 + (i % 4) * 0.07) + v * v * alt * 0.3, 1.5 + v * larg * (0.025 + (i % 3) * 0.02), 0, 7); ctx.fill();
        }
        ctx.save();
        ctx.translate(px, py); ctx.transform(1, 0, -vx * 0.035, 1, 0, 0); // a frente (mais alta na tela) vai para o lado da curva
        // Rodas: faixa de baixo do desenho, sempre assentada no chão.
        const corte = ve.corte;
        ctx.drawImage(iv, 0, iv.height * corte, iv.width, iv.height * (1 - corte), -larg / 2, -alt * (1 - corte), larg, alt * (1 - corte));
        if (largada <= 0) {
          ctx.strokeStyle = 'rgba(150,158,172,.2)'; ctx.lineWidth = Math.max(1, alt * 0.008); ctx.beginPath();
          for (const lado of [-1, 1]) for (let i = 0; i < 4; i++) { const v = (andou * 0.9 + i / 4) % 1, yy = -alt * 0.1 + v * alt * 0.085, cx = lado * larg * 0.39; ctx.moveTo(cx - larg * 0.055, yy); ctx.lineTo(cx + larg * 0.055, yy); }
          ctx.stroke();
        }
        // Carroceria sobre a suspensão.
        ctx.translate(0, -alt * (1 - corte) + pulo); ctx.rotate(rolagem * 0.03);
        ctx.drawImage(iv, 0, 0, iv.width, iv.height * corte + 2, -larg / 2, -alt * corte, larg, alt * corte + 2);
        // Nome da unidade na placa.
        const [plx, ply, plw] = ve.placa;
        ctx.fillStyle = '#12203f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `800 ${alt * 0.045}px Archivo, sans-serif`; ctx.fillText(nome, larg * (plx - 0.5), -alt * (corte - ply), larg * plw * 0.88);
        const topo = -alt * (corte - 0.04);
        luz(-larg * 0.22, topo, larg * (giro ? 0.35 + cn.noite * 0.75 : 0.3), giro ? 'rgba(255,45,40,.55)' : 'rgba(255,45,40,.2)');
        luz(larg * 0.22, topo, larg * (giro ? 0.3 : 0.35 + cn.noite * 0.75), giro ? 'rgba(40,110,255,.2)' : 'rgba(40,110,255,.6)');
        for (const d of [-0.37, 0.37]) luz(larg * d, alt * (ve.lant - corte), larg * (comando.current.freio ? 0.26 : 0.14), comando.current.freio ? 'rgba(255,60,40,.95)' : 'rgba(255,50,35,.55)');
        if (turbo) for (const d of [-0.2, 0.2]) luz(larg * d, alt * 0.04, larg * (0.09 + Math.random() * 0.05), 'rgba(110,190,255,.95)');
        ctx.restore();
      }
      for (const f of faiscas) { ctx.strokeStyle = f.cor; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * 0.025, f.y - f.vy * 0.025); ctx.stroke(); }
      if (turbo || vel > m.vel + 6) {
        ctx.strokeStyle = `rgba(200,220,255,${turbo ? 0.34 : 0.12})`; ctx.lineWidth = 1.5; ctx.beginPath();
        for (let i = 0; i < (turbo ? 34 : 14); i++) { const g = Math.random() * 7, r = Math.max(W, H) * (0.42 + Math.random() * 0.3); ctx.moveTo(W / 2 + Math.cos(g) * r, hz + Math.sin(g) * r); ctx.lineTo(W / 2 + Math.cos(g) * r * 1.2, hz + Math.sin(g) * r * 1.2); }
        ctx.stroke();
      }
      // Chuva fina e moldura escura.
      if (cn.chuva) {
      ctx.strokeStyle = 'rgba(180,200,235,.16)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i < (retrato ? 45 : 90); i++) { const rx = ((i * 97.3 + t * 0.12) % (W + 80)) - 40, ry = (i * 53.7 + t * 1.1) % H; ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 16); }
      ctx.stroke();
      }
      const vin = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.75);
      vin.addColorStop(0, 'rgba(0,0,0,0)'); vin.addColorStop(1, `rgba(0,0,0,${0.22 + cn.noite * 0.38})`); ctx.fillStyle = vin; ctx.fillRect(-40, -40, W + 80, H + 80);
      ctx.restore();
      if (largada > -0.7) {
        const n = Math.ceil(largada);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 6;
        ctx.font = `900 ${Math.min(W, H) * 0.16}px Archivo, sans-serif`;
        const txt = n > 0 ? String(n) : 'Vai!';
        ctx.strokeText(txt, W / 2, H * 0.3); ctx.fillText(txt, W / 2, H * 0.3);
        ctx.font = `750 ${Math.min(W, H) * 0.05}px Archivo, sans-serif`; ctx.lineWidth = 4;
        ctx.strokeText(m.unidade, W / 2, H * 0.43); ctx.fillText(m.unidade, W / 2, H * 0.43);
        if (largada <= 0) largada -= 1 / 60;
      }
      const el = hud.current;
      if (el) {
        const [dist, tempo, dano, veloc, barra] = Array.from(el.querySelectorAll<HTMLElement>('b, u'));
        dist.textContent = `${Math.max(0, Math.round(gap))} m`;
        tempo.textContent = `${Math.max(0, Math.ceil(resta))} s`;
        dano.textContent = `${Math.round((Math.max(0, vida) / 3) * 100)}%`;
        veloc.textContent = `${largada > 0 ? 0 : Math.round(vel * 3.1)} km/h`;
        barra.style.width = `${Math.round(nitro * 100)}%`;
      }
    };

    const loop = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - antes) / 1000)); antes = t;
      if (!acabou && !document.hidden) passo(dt);
      desenhar(t);
      quadro = requestAnimationFrame(loop);
    };
    quadro = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(quadro); ro.disconnect(); motor.parar(); acao.current = { buzina: () => {}, sirene: () => {} }; window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', soltar); document.removeEventListener('visibilitychange', oculto); };
    // O carro só muda no menu; `run` reinicia a pista.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, run]);

  const segurar = (k: 'esq' | 'dir' | 'nitro' | 'freio') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); comando.current[k] = true; },
    onPointerUp: () => { comando.current[k] = false; },
    onPointerCancel: () => { comando.current[k] = false; },
    onLostPointerCapture: () => { comando.current[k] = false; },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const Estrelas = ({ n, size = 16 }: { n: number; size?: number }) => <span className="pg-stars" aria-label={`${n} de 3 estrelas`}>{[0, 1, 2].map((i) => <Star key={i} size={size} data-on={i < n} />)}</span>;

  if (fase === null) return (
    <div className="pg-menu">
      <img src={capa} alt="Viatura em perseguição noturna numa estrada molhada" />
      <div>
        <h2>Perseguição</h2>
        <p>Escolha a viatura e a unidade. Alcance o veículo em fuga antes do tempo acabar, desviando do trânsito.</p>
        <p className="pg-how">No computador: setas para virar, para cima para o turbo, para baixo para frear, H para buzinar e Q para trocar a sirene. No celular: botões na tela. A buzina abre caminho.</p>
        <fieldset className="pg-carros">
          <legend>Escolha a viatura</legend>
          {VEICULOS.map((v, i) => (
            <label key={v.id} data-on={i === carroEscolhido}>
              <input type="radio" name="viatura" checked={i === carroEscolhido} onChange={() => escolher(i)} />
              <img src={v.src} alt="" /><b>{v.nome}</b><small>{v.dica}</small>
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
      <canvas ref={canvas} aria-label="Pista: a viatura segue o veículo em fuga" />
      <div className="pg-hud" ref={hud}>
        <span>Distância<b /></span><span>Tempo<b /></span><span>Viatura<b /></span><span>Velocidade<b /></span>
        <span className="pg-turbo">Turbo<i><u /></i></span>
      </div>
      {!fim && (
        <div className="pg-pad">
          <button type="button" aria-label="Virar para a esquerda" {...segurar('esq')}><ChevronLeft size={34} /></button>
          <button type="button" aria-label="Virar para a direita" {...segurar('dir')}><ChevronRight size={34} /></button>
          <div className="pg-mini">
            <button type="button" aria-label="Buzinar" onPointerDown={() => acao.current.buzina()} onContextMenu={(e) => e.preventDefault()}><Megaphone size={22} /></button>
            <button type="button" aria-label={`Sirene: ${SIRENES[toque]}. Trocar`} data-off={toque === 3} onClick={() => trocarSirene.current()}><Siren size={22} /></button>
          </div>
          <button type="button" className="pg-freio" aria-label="Freio" {...segurar('freio')}><OctagonMinus size={28} /></button>
          <button type="button" className="pg-nitro" aria-label="Turbo" {...segurar('nitro')}><Zap size={30} /></button>
        </div>
      )}
      {fim && (
        <div className="pg-over" role="alertdialog" aria-label="Fim da missão">
          <div>
            {fim.venceu && <Estrelas n={fim.estrelas} size={40} />}
            <h2>{fim.venceu ? 'Missão cumprida' : 'Fim da missão'}</h2>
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
