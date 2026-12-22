import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Play, RotateCcw, Star, Zap } from 'lucide-react';
import viatura from '@/assets/jogos2/viatura.webp';
import suspeito from '@/assets/jogos2/suspeito.webp';
import carro from '@/assets/jogos2/carro.webp';
import caminhao from '@/assets/jogos2/caminhao.webp';
import ceu from '@/assets/jogos2/ceu.webp';
import capa from '@/assets/jogos2/capa.webp';
import { play } from './sfx';

/** Perseguição: alcance o veículo em fuga, desviando do trânsito. */
const MISSOES = [
  { nome: 'Saída da cidade', dist: 260, transito: 1.5, vel: 34, curva: 0.5, tempo: 60 },
  { nome: 'Estrada da mata', dist: 320, transito: 1.25, vel: 36, curva: 1, tempo: 65 },
  { nome: 'Ponte do rio', dist: 380, transito: 1.05, vel: 38, curva: 0.7, tempo: 70 },
  { nome: 'Ramal sem luz', dist: 440, transito: 0.9, vel: 39, curva: 1.3, tempo: 72 },
  { nome: 'BR-364 de madrugada', dist: 520, transito: 0.75, vel: 41, curva: 1.1, tempo: 78 },
] as const;

const KEY = 'plantaopro_perseguicao_v1';
const ler = (): number[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

type Fim = { venceu: boolean; estrelas: number; motivo: string };
type Obst = { z: number; lane: number; img: number; batido: boolean };

export function Perseguicao() {
  const [fase, setFase] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const [fim, setFim] = useState<Fim | null>(null);
  const [estrelas, setEstrelas] = useState<number[]>(ler);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const comando = useRef({ esq: false, dir: false, nitro: false });
  const aberta = Math.min(MISSOES.length - 1, estrelas.filter((s) => s > 0).length);
  const comecar = (k: number) => { comando.current = { esq: false, dir: false, nitro: false }; setFim(null); setFase(k); setRun((r) => r + 1); play('siren'); };

  useEffect(() => {
    if (fase === null) return;
    const cv = canvas.current!, ctx = cv.getContext('2d');
    if (!ctx) return;
    const m = MISSOES[fase];
    const [iv, is, ic, it, fundo] = [viatura, suspeito, carro, caminhao, ceu].map((src) => { const i = new Image(); i.src = src; return i; });
    const transito = [ic, it, is];
    let W = 0, H = 0, quadro = 0, antes = performance.now();
    let x = 0, vel = 18, gap: number = m.dist, vida = 3, nitro = 1, resta: number = m.tempo, andou = 0, spawn = 1, tremor = 0, sirene = 3, curva = 0, alvoX = 0, fundoX = 0, acabou = false;
    const obst: Obst[] = [];
    const medir = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    const ro = new ResizeObserver(medir); ro.observe(cv); medir();
    const tecla = (e: KeyboardEvent, v: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') comando.current.esq = v;
      else if (k === 'arrowright' || k === 'd') comando.current.dir = v;
      else if (k === 'arrowup' || k === ' ' || k === 'w') comando.current.nitro = v;
      else return;
      e.preventDefault();
    };
    const down = (e: KeyboardEvent) => tecla(e, true), up = (e: KeyboardEvent) => tecla(e, false);
    const soltar = () => { comando.current = { esq: false, dir: false, nitro: false }; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', soltar);

    const terminar = (venceu: boolean, motivo: string) => {
      acabou = true;
      const n = venceu ? vida : 0;
      if (venceu) setEstrelas((v) => { const novo = v.slice(); novo[fase] = Math.max(novo[fase] ?? 0, n); try { localStorage.setItem(KEY, JSON.stringify(novo)); } catch { /* vale até fechar */ } return Array.from(novo, (s) => s ?? 0); });
      play(venceu ? 'win' : 'lose');
      setFim({ venceu, estrelas: n, motivo });
    };

    const passo = (dt: number) => {
      const c = comando.current;
      const turbo = c.nitro && nitro > 0.02;
      nitro = Math.max(0, Math.min(1, nitro + (turbo ? -dt * 0.42 : dt * 0.09)));
      const alvo = m.vel + (turbo ? 20 : 8);
      vel += (alvo - vel) * Math.min(1, dt * 0.9);
      andou += vel * dt; resta -= dt;
      curva += (alvoX - curva) * dt * 0.6;
      if (Math.random() < dt * 0.3) alvoX = (Math.random() * 2 - 1) * m.curva;
      x += ((c.dir ? 1 : 0) - (c.esq ? 1 : 0)) * dt * 2.3 - curva * dt * 0.35 * (vel / m.vel);
      x = Math.max(-1.25, Math.min(1.25, x));
      if (Math.abs(x) > 1.08) { vel = Math.min(vel, m.vel * 0.7); tremor = Math.max(tremor, 0.15); }
      fundoX += curva * dt * 30;
      gap = Math.min(m.dist * 1.5, gap - (vel - m.vel) * dt);
      spawn -= dt;
      if (spawn <= 0) { spawn = m.transito * (0.7 + Math.random() * 0.6); obst.push({ z: 160, lane: Math.floor(Math.random() * 3) - 1, img: Math.random() < 0.3 ? 1 : Math.random() < 0.5 ? 2 : 0, batido: false }); }
      for (let i = obst.length - 1; i >= 0; i--) {
        const o = obst[i];
        o.z -= (vel - 18) * dt;
        if (!o.batido && o.z < 3.5 && o.z > -1 && Math.abs(x - o.lane * 0.66) < 0.42) { o.batido = true; vida--; vel = 14; tremor = 0.6; play('take'); navigator.vibrate?.(90); }
        if (o.z < -12) obst.splice(i, 1);
      }
      tremor = Math.max(0, tremor - dt);
      sirene -= dt; if (sirene <= 0) { sirene = 4.5; play('siren'); }
      if (vida <= 0) terminar(false, 'A viatura não aguentou as batidas.');
      else if (gap <= 4) terminar(true, 'Veículo interceptado.');
      else if (resta <= 0) terminar(false, 'O tempo acabou e o veículo escapou.');
    };

    const desenhar = (t: number) => {
      const retrato = H > W;
      const hz = H * (retrato ? 0.36 : 0.4);
      const meia = retrato ? W * 0.72 : Math.min(W * 0.48, H * 0.95);
      const cam = 9; // distância da câmera até a viatura
      const esc = (z: number) => cam / (cam + z);
      const yDe = (s: number) => hz + (H * 0.93 - hz) * s;
      const centro = (s: number) => W / 2 - x * meia * 0.66 * s + curva * (1 - s) ** 2 * W * 0.42;
      ctx.save();
      if (tremor > 0) ctx.translate((Math.random() - 0.5) * tremor * 22, (Math.random() - 0.5) * tremor * 16);
      ctx.fillStyle = '#05080f'; ctx.fillRect(-20, -20, W + 40, H + 40);
      if (fundo.complete && fundo.width) {
        const fh = hz * 1.35, fw = Math.max(W * 1.2, (fh * fundo.width) / fundo.height);
        let fx = -((fundoX % fw) + fw) % fw;
        for (; fx < W; fx += fw) ctx.drawImage(fundo, fx, hz - fh + 4, fw + 1, fh);
      }
      // Pista em fatias, do horizonte até a câmera.
      for (let y = Math.floor(hz); y < H + 2; y += 2) {
        const s = (y - hz) / (H * 0.93 - hz);
        if (s <= 0.004) continue;
        const z = cam / s - cam, faixa = Math.floor((z + andou) / 6) % 2 === 0;
        const c = centro(s), w = meia * s;
        ctx.fillStyle = faixa ? '#0b1710' : '#0d1c13'; ctx.fillRect(-20, y, W + 40, 4);
        ctx.fillStyle = faixa ? '#c9ccd3' : '#9A382F'; ctx.fillRect(c - w * 1.09, y, w * 2.18, 4);
        ctx.fillStyle = faixa ? '#23262d' : '#272a31'; ctx.fillRect(c - w, y, w * 2, 4);
        if (faixa) { ctx.fillStyle = 'rgba(235,238,245,.75)'; for (const l of [-0.33, 0.33]) ctx.fillRect(c + w * l - w * 0.008, y, w * 0.016 + 1, 4); }
        const luz = Math.max(0, 1 - z / 110);
        ctx.fillStyle = `rgba(4,7,14,${(1 - luz) * 0.72})`; ctx.fillRect(-20, y, W + 40, 4);
      }
      // Árvores e postes nas margens.
      for (let k = 12; k >= 0; k--) {
        const z = k * 14 - (andou % 14), s = esc(z);
        if (s <= 0 || s > 1.6) continue;
        const n = Math.floor(andou / 14) + k;
        for (const lado of [-1, 1]) {
          const px = centro(s) + lado * meia * s * (1.4 + ((n * 7 + lado) % 3) * 0.18), py = yDe(s), h = meia * s * (0.8 + ((n * 5 + lado) % 4) * 0.14);
          if ((n + (lado > 0 ? 2 : 0)) % 4 === 0) {
            ctx.strokeStyle = '#3a4152'; ctx.lineWidth = Math.max(1, meia * s * 0.025); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - h); ctx.lineTo(px - lado * h * 0.25, py - h); ctx.stroke();
            const lx = px - lado * h * 0.25, g = ctx.createRadialGradient(lx, py - h, 0, lx, py - h, h * 0.3);
            g.addColorStop(0, 'rgba(255,214,140,.95)'); g.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = g; ctx.fillRect(lx - h * 0.3, py - h * 1.3, h * 0.6, h * 0.6);
          } else {
            ctx.fillStyle = '#06100b'; ctx.fillRect(px - h * 0.03, py - h * 0.55, h * 0.06, h * 0.55);
            ctx.beginPath(); for (const [dx, dy, r] of [[0, -0.75, 0.24], [-0.17, -0.6, 0.18], [0.17, -0.6, 0.19]]) { ctx.moveTo(px + h * (dx + r), py + h * dy); ctx.arc(px + h * dx, py + h * dy, h * r, 0, 7); } ctx.fill();
          }
        }
      }
      const veiculo = (img: HTMLImageElement, z: number, lane: number, larg: number) => {
        if (!img.complete || !img.width || z > 160 || z < -6) return;
        const s = esc(z), w = meia * larg * s, h = (w * img.height) / img.width, px = centro(s) + lane * meia * 0.66 * s, py = yDe(s);
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.ellipse(px, py, w * 0.55, w * 0.09, 0, 0, 7); ctx.fill();
        ctx.drawImage(img, px - w / 2, py - h, w, h);
      };
      const lista = obst.map((o) => ({ z: o.z, f: () => veiculo(transito[o.img], o.z, o.lane, o.img === 1 ? 0.46 : 0.4) }));
      const zAlvo = Math.min(120, gap * 0.42 + 6);
      lista.push({ z: zAlvo, f: () => {
        const lane = Math.sin(andou / 38) * 0.8;
        veiculo(is, zAlvo, lane, 0.42);
        const s = esc(zAlvo), px = centro(s) + lane * meia * 0.66 * s, py = yDe(s) - meia * 0.42 * s;
        ctx.fillStyle = '#D4574E'; ctx.beginPath(); ctx.moveTo(px, py - 8); ctx.lineTo(px - 9, py - 24); ctx.lineTo(px + 9, py - 24); ctx.fill();
      } });
      lista.sort((a, b) => b.z - a.z).forEach((o) => o.f());
      // Viatura do jogador, com o reflexo do giroflex.
      const turbo = comando.current.nitro && nitro > 0.02;
      const giro = Math.floor(t / 130) % 2 === 0;
      const fator = retrato ? 0.46 : 0.34, larg = meia * fator, alt = iv.width ? (larg * iv.height) / iv.width : larg, px = W / 2 + curva * 4, py = H * 0.93 + Math.sin(t / 60) * 1.2;
      const g = ctx.createRadialGradient(px, py - alt * 0.8, 0, px, py - alt * 0.8, larg * 1.5);
      g.addColorStop(0, giro ? 'rgba(255,40,50,.34)' : 'rgba(40,110,255,.38)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(-20, hz, W + 40, H - hz);
      if (turbo) for (const d of [-0.22, 0.22]) { ctx.fillStyle = 'rgba(90,170,255,.85)'; ctx.beginPath(); ctx.ellipse(px + larg * d, py - alt * 0.12, larg * 0.035, alt * (0.1 + Math.random() * 0.1), 0, 0, 7); ctx.fill(); }
      veiculo(iv, 0, (px - centro(1)) / (meia * 0.66), fator);
      if (turbo || vel > m.vel + 6) {
        ctx.strokeStyle = `rgba(200,220,255,${turbo ? 0.35 : 0.14})`; ctx.lineWidth = 1.5; ctx.beginPath();
        for (let i = 0; i < 22; i++) { const a = Math.random() * 7, r = Math.max(W, H) * (0.42 + Math.random() * 0.3); ctx.moveTo(W / 2 + Math.cos(a) * r, hz + Math.sin(a) * r); ctx.lineTo(W / 2 + Math.cos(a) * r * 1.18, hz + Math.sin(a) * r * 1.18); }
        ctx.stroke();
      }
      ctx.restore();
      const el = hud.current;
      if (el) {
        const [dist, tempo, dano, barra] = Array.from(el.querySelectorAll<HTMLElement>('b, u'));
        dist.textContent = `${Math.max(0, Math.round(gap))} m`;
        tempo.textContent = `${Math.max(0, Math.ceil(resta))} s`;
        dano.textContent = `${Math.round((Math.max(0, vida) / 3) * 100)}%`;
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
    return () => { cancelAnimationFrame(quadro); ro.disconnect(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', soltar); };
  }, [fase, run]);

  const segurar = (k: 'esq' | 'dir' | 'nitro') => ({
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
        <p>Alcance o veículo em fuga antes do tempo acabar. Desvie do trânsito e use o turbo na hora certa.</p>
        <p className="pg-how">No computador: setas para virar, seta para cima ou espaço para o turbo. No celular: botões na tela.</p>
        <ol>{MISSOES.map((m, i) => (
          <li key={m.nome}><button type="button" disabled={i > aberta} onClick={() => comecar(i)}>
            {i > aberta ? <Lock size={18} aria-hidden /> : <Play size={18} fill="currentColor" aria-hidden />}
            <span>{m.nome}</span><Estrelas n={estrelas[i] ?? 0} />
          </button></li>
        ))}</ol>
      </div>
    </div>
  );

  return (
    <div className="pg-stage">
      <canvas ref={canvas} aria-label="Pista: a viatura segue o veículo em fuga" />
      <div className="pg-hud" ref={hud}>
        <span>Distância<b /></span><span>Tempo<b /></span><span>Viatura<b /></span>
        <span className="pg-turbo">Turbo<i><u /></i></span>
      </div>
      {!fim && (
        <div className="pg-pad">
          <button type="button" aria-label="Virar para a esquerda" {...segurar('esq')}><ChevronLeft size={34} /></button>
          <button type="button" aria-label="Virar para a direita" {...segurar('dir')}><ChevronRight size={34} /></button>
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
