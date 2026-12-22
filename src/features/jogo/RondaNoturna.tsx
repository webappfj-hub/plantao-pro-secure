import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BatteryFull, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Flag, Grid3x3, Lock, MapPin, Pause, Play, RotateCcw, Star } from 'lucide-react';
import { Dialog, DialogClose, DialogDescription, DialogPortal, DialogTitle } from '@/components/ui/dialog';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { FullscreenButton } from '@/components/FullscreenButton';
import capa from '@/assets/midias/ronda-noturna.webp';
import { LEVELS, TILES_PER_SECOND, buildLevel, readStars, saveStars, starsFor, type Level } from './maze';
import './jogo.css';

type Screen = 'menu' | 'play' | 'pause' | 'won' | 'lost';
interface Hud { left: number; done: number }
const KEYS: Record<string, [number, number]> = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };

function Stars({ n, size = 18 }: { n: number; size?: number }) {
  return <span className="jg-stars" role="img" aria-label={`${n} de 3 estrelas`}>{[1, 2, 3].map((i) => <Star key={i} size={size} data-on={i <= n} fill="currentColor" aria-hidden />)}</span>;
}

/** Uma partida: o mapa no escuro, a lanterna com sombras e o agente. */
function Board({ level, paused, onHud, onEnd }: { level: Level; paused: boolean; onHud: (h: Hud) => void; onEnd: (won: boolean, left: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const cb = useRef({ onHud, onEnd });
  cb.current = { onHud, onEnd };

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const { wall, w, h } = level;
    const solid = (x: number, y: number) => wall[Math.floor(y)]?.[Math.floor(x)] !== false;
    const me = { x: level.start.x + 0.5, y: level.start.y + 0.5, a: 0, walk: 0 };
    const livre = [[1, 0], [0, 1], [-1, 0], [0, -1]].findIndex(([dx, dy]) => !solid(me.x + dx, me.y + dy));
    me.a = Math.max(0, livre) * (Math.PI / 2);
    // Parede de blocos com rodapé; a segunda é uma porta de alojamento.
    const textura = (porta: boolean) => {
      const t = document.createElement('canvas'); t.width = t.height = 64;
      const g = t.getContext('2d')!;
      g.fillStyle = '#8d8a82'; g.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,255,255' : '0,0,0'},.07)`; g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); }
      g.fillStyle = 'rgba(0,0,0,.35)';
      for (let y = 0; y < 64; y += 16) { g.fillRect(0, y, 64, 1); for (let x = (y / 16) % 2 ? 0 : 16; x < 64; x += 32) g.fillRect(x, y, 1, 16); }
      g.fillStyle = '#23324f'; g.fillRect(0, 50, 64, 14); g.fillStyle = '#c9a86a'; g.fillRect(0, 48, 64, 2);
      if (porta) {
        g.fillStyle = '#2c3440'; g.fillRect(12, 8, 40, 56); g.fillStyle = '#48566b'; g.fillRect(15, 11, 34, 53);
        g.fillStyle = '#0b0f16'; g.fillRect(21, 17, 22, 14); g.fillStyle = '#8b97a8';
        for (let x = 24; x < 43; x += 5) g.fillRect(x, 17, 1.5, 14);
        g.fillRect(40, 40, 5, 3);
      }
      return t;
    };
    const paredes = [textura(false), textura(true)];
    const fundo: number[] = [];
    const done = level.posts.map(() => false);
    const packs = level.packs.map(() => false);
    const held = new Set<string>();
    let drag: { x: number; y: number; dx: number; dy: number } | null = null;
    let left = level.battery, last = performance.now(), hudAt = 0, frame = 0, over = false;
    let W = 0, H = 0, dpr = 1;

    const fit = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    fit();

    const down = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (KEYS[k]) { held.add(k); e.preventDefault(); } };
    const up = (e: KeyboardEvent) => held.delete(e.key.toLowerCase());
    const blur = () => { held.clear(); drag = null; };
    const pd = (e: PointerEvent) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; };
    const pm = (e: PointerEvent) => {
      if (!drag) return;
      drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y;
      const m = Math.hypot(drag.dx, drag.dy);
      if (m > 54) { drag.x += (drag.dx / m) * (m - 54); drag.y += (drag.dy / m) * (m - 54); }
    };
    const pu = () => { drag = null; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', pu);

    const step = (dt: number) => {
      let gira = 0, anda = 0;
      held.forEach((k) => { gira += KEYS[k][0]; anda -= KEYS[k][1]; });
      if (drag) {
        if (Math.abs(drag.dx) > 10) gira = Math.max(-1, Math.min(1, drag.dx / 50));
        if (Math.abs(drag.dy) > 10) anda = Math.max(-1, Math.min(1, -drag.dy / 40));
      }
      me.a += Math.max(-1, Math.min(1, gira)) * 2.4 * dt;
      if (anda) {
        const v = Math.max(-1, Math.min(1, anda)) * TILES_PER_SECOND * 0.62 * dt;
        const vx = Math.cos(me.a) * v, vy = Math.sin(me.a) * v;
        const free = (x: number, y: number) => !solid(x - 0.22, y - 0.22) && !solid(x + 0.22, y - 0.22) && !solid(x - 0.22, y + 0.22) && !solid(x + 0.22, y + 0.22);
        if (free(me.x + vx, me.y)) me.x += vx;
        if (free(me.x, me.y + vy)) me.y += vy;
        me.walk += dt * 9;
      }
      left -= dt;
      const at = (c: { x: number; y: number }) => Math.hypot(c.x + 0.5 - me.x, c.y + 0.5 - me.y) < 0.62;
      const nextPost = done.indexOf(false);
      level.posts.forEach((c, i) => { if (!done[i] && at(c) && (!level.ordered || i === nextPost)) { done[i] = true; hudAt = 0; } });
      level.packs.forEach((c, i) => { if (!packs[i] && at(c)) { packs[i] = true; left = Math.min(level.battery, left + level.battery * 0.22); hudAt = 0; } });
      if (done.every(Boolean) && at(level.exit)) { over = true; cb.current.onEnd(true, left); }
      else if (left <= 0) { over = true; cb.current.onEnd(false, 0); }
    };

    const FOV = 1.15;
    const draw = (t: number) => {
      const passo = Math.sin(me.walk) * H * 0.008;
      const meio = H / 2 + passo;
      const proj = W / 2 / Math.tan(FOV / 2);
      const power = Math.max(0.5, Math.min(1, 0.55 + left / level.battery));
      const alcance = 7.5 * power * (left < level.battery * 0.15 ? 0.85 + Math.random() * 0.15 : 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Teto e piso.
      let g = ctx.createLinearGradient(0, 0, 0, meio); g.addColorStop(0, '#1a1d24'); g.addColorStop(1, '#030406');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, meio);
      g = ctx.createLinearGradient(0, meio, 0, H); g.addColorStop(0, '#040506'); g.addColorStop(1, '#4a453c');
      ctx.fillStyle = g; ctx.fillRect(0, meio, W, H - meio);
      // Paredes: um raio por faixa da tela.
      const col = Math.max(2, W / 420);
      fundo.length = 0;
      for (let i = 0; i * col < W; i++) {
        const tela = i * col + col / 2 - W / 2;
        const ang = me.a + Math.atan(tela / proj);
        const dx = Math.cos(ang), dy = Math.sin(ang);
        let mx = Math.floor(me.x), my = Math.floor(me.y);
        const ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
        let tx = (dx < 0 ? me.x - mx : mx + 1 - me.x) * ddx, ty = (dy < 0 ? me.y - my : my + 1 - me.y) * ddy, lado = 0;
        for (let k = 0; k < 64; k++) {
          if (tx < ty) { tx += ddx; mx += sx; lado = 0; } else { ty += ddy; my += sy; lado = 1; }
          if (solid(mx, my)) break;
        }
        const d = lado === 0 ? tx - ddx : ty - ddy;
        const perp = Math.max(0.05, d * Math.cos(ang - me.a));
        fundo[i] = perp;
        const alt = proj / perp, topo = meio - alt / 2;
        let u = lado === 0 ? me.y + d * dy : me.x + d * dx; u -= Math.floor(u);
        const tex = paredes[(mx * 7 + my * 13) % 5 === 0 ? 1 : 0];
        ctx.drawImage(tex, Math.min(63, Math.floor(u * 64)), 0, 1, 64, i * col, topo, col + 0.6, alt);
        const escuro = Math.min(0.97, Math.max(0, perp / alcance) ** 1.3 + (lado ? 0.12 : 0));
        ctx.fillStyle = `rgba(3,4,8,${escuro})`; ctx.fillRect(i * col, topo - 1, col + 0.6, alt + 2);
      }
      // Postos, pilhas e saída, do mais longe ao mais perto.
      const nextPost = done.indexOf(false);
      const coisas: { x: number; y: number; tipo: 'posto' | 'pilha' | 'saida'; i: number }[] = [
        ...level.posts.map((c, i) => ({ x: c.x + 0.5, y: c.y + 0.5, tipo: 'posto' as const, i })),
        ...level.packs.map((c, i) => ({ x: c.x + 0.5, y: c.y + 0.5, tipo: 'pilha' as const, i })).filter((c) => !packs[c.i]),
        { x: level.exit.x + 0.5, y: level.exit.y + 0.5, tipo: 'saida' as const, i: 0 },
      ];
      coisas.sort((a, b) => Math.hypot(b.x - me.x, b.y - me.y) - Math.hypot(a.x - me.x, a.y - me.y));
      for (const o of coisas) {
        const rx = o.x - me.x, ry = o.y - me.y;
        const frente = rx * Math.cos(me.a) + ry * Math.sin(me.a), lateral = -rx * Math.sin(me.a) + ry * Math.cos(me.a);
        if (frente < 0.25 || frente > alcance + 1) continue;
        const x = W / 2 + (lateral / frente) * proj, alt = proj / frente, faixa = Math.floor(x / col);
        if (x < 0 || x >= W || fundo[faixa] < frente - 0.3) continue;
        ctx.save(); ctx.globalAlpha = Math.max(0.25, 1 - frente / (alcance + 1)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (o.tipo === 'pilha') {
          ctx.fillStyle = '#35D07F'; ctx.fillRect(x - alt * 0.06, meio + alt * 0.22, alt * 0.12, alt * 0.22); ctx.fillRect(x - alt * 0.025, meio + alt * 0.19, alt * 0.05, alt * 0.04);
        } else if (o.tipo === 'posto') {
          const on = !done[o.i] && (!level.ordered || o.i === nextPost);
          const y = meio - alt * 0.04 + Math.sin(t / 280) * alt * 0.02, r = alt * 0.14;
          ctx.fillStyle = done[o.i] ? '#1F9D5F' : on ? '#F2C14E' : '#5A6796'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = on ? 24 : 0;
          ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
          ctx.fillStyle = '#0C1531'; ctx.font = `800 ${r * 1.2}px Archivo, sans-serif`; ctx.fillText(done[o.i] ? '✓' : String(o.i + 1), x, y);
        } else {
          const open = done.every(Boolean);
          ctx.fillStyle = open ? '#1F9D5F' : '#96262D'; ctx.fillRect(x - alt * 0.28, meio - alt * 0.3, alt * 0.56, alt * 0.8);
          ctx.fillStyle = '#fff'; ctx.font = `800 ${alt * 0.1}px Archivo, sans-serif`; ctx.fillText(open ? 'SAÍDA' : 'FECHADO', x, meio - alt * 0.12, alt * 0.5);
        }
        ctx.restore();
      }
      // Facho da lanterna.
      const raio = Math.max(W, H) * 0.62;
      g = ctx.createRadialGradient(W / 2, meio, raio * 0.12, W / 2, meio, raio);
      g.addColorStop(0, 'rgba(255,228,170,.10)'); g.addColorStop(0.45, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(0,0,0,.86)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // Mão com a lanterna, balançando com o passo.
      const u = Math.min(W, H) * 0.09, bx = W * 0.72 + Math.cos(me.walk / 2) * u * 0.25, by = H - u * 1.4 + Math.abs(passo) * 1.5;
      ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.42);
      ctx.fillStyle = '#1a2547'; ctx.fillRect(-u * 0.75, u * 0.9, u * 1.5, u * 3);
      ctx.fillStyle = '#a9764f'; ctx.beginPath(); ctx.roundRect(-u * 0.62, u * 0.1, u * 1.24, u * 1.1, u * 0.35); ctx.fill();
      ctx.fillStyle = '#15181f'; ctx.fillRect(-u * 0.34, -u * 1.1, u * 0.68, u * 1.9); ctx.fillRect(-u * 0.5, -u * 1.5, u, u * 0.5);
      ctx.fillStyle = '#fff3c4'; ctx.fillRect(-u * 0.42, -u * 1.58, u * 0.84, u * 0.12);
      ctx.restore();
      // Mapa pequeno no canto.
      const m = Math.min(W * 0.34, H * 0.3, 190) / Math.max(w, h), ox = W - w * m - 8, oy = 8;
      ctx.fillStyle = 'rgba(5,8,14,.72)'; ctx.fillRect(ox - 4, oy - 4, w * m + 8, h * m + 8);
      ctx.fillStyle = 'rgba(200,210,230,.3)';
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!wall[y][x]) ctx.fillRect(ox + x * m, oy + y * m, m + 0.5, m + 0.5);
      level.posts.forEach((c, i) => { ctx.fillStyle = done[i] ? '#1F9D5F' : '#F2C14E'; ctx.fillRect(ox + (c.x + 0.2) * m, oy + (c.y + 0.2) * m, m * 0.6, m * 0.6); });
      ctx.fillStyle = done.every(Boolean) ? '#1F9D5F' : '#d8434d'; ctx.fillRect(ox + level.exit.x * m, oy + level.exit.y * m, m, m);
      ctx.save(); ctx.translate(ox + me.x * m, oy + me.y * m); ctx.rotate(me.a); ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(m * 0.8, 0); ctx.lineTo(-m * 0.5, -m * 0.55); ctx.lineTo(-m * 0.5, m * 0.55); ctx.fill(); ctx.restore();
      if (drag) { ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; const r = cv.getBoundingClientRect(); ctx.beginPath(); ctx.arc(drag.x - r.left, drag.y - r.top, 46, 0, 7); ctx.stroke(); }
    };

    const loop = (t: number) => {
      const dt = Math.min(.05, (t - last) / 1000);
      last = t;
      if (!pausedRef.current && !over) step(dt);
      draw(t);
      if (t - hudAt > 180) { hudAt = t; cb.current.onHud({ left: Math.max(0, left), done: done.filter(Boolean).length }); }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame); ro.disconnect();
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur);
      cv.removeEventListener('pointerdown', pd); cv.removeEventListener('pointermove', pm); cv.removeEventListener('pointerup', pu); cv.removeEventListener('pointercancel', pu);
    };
  }, [level]);

  return <canvas ref={canvas} className="jg-canvas" aria-label="Visão do agente. Para cima anda, para os lados vira." />;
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
  const [run, setRun] = useState(0);
  const [stars, setStars] = useState<number[]>(readStars);
  const [hud, setHud] = useState<Hud>({ left: 0, done: 0 });
  const [aspect, setAspect] = useState(stageAspect);
  const level = useMemo(() => buildLevel(n, aspect), [n, aspect]);
  const unlocked = Math.min(LEVELS, stars.filter((s) => s > 0).length + 1);
  const total = stars.reduce((a, b) => a + b, 0);
  const start = (k: number) => { const a = stageAspect(); setAspect(a); setN(k); setRun((r) => r + 1); setHud({ left: buildLevel(k, a).battery, done: 0 }); setScreen('play'); };
  const end = useCallback((won: boolean, left: number) => {
    if (won) { setStars(saveStars(level.n, starsFor(left, level.battery))); onWin?.(starsFor(left, level.battery)); }
    setHud((h) => ({ ...h, left }));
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
          <DialogTitle className="sr-only">Ronda Noturna</DialogTitle>
          <DialogDescription className="sr-only">Jogo de labirinto com lanterna, em {LEVELS} níveis.</DialogDescription>
          <header className="jg-bar" data-screen={screen}>
            <DialogClose asChild><button type="button" className="jg-back"><ArrowLeft size={19} aria-hidden />Voltar</button></DialogClose>
            <b>Ronda Noturna<small>por Franc Denis</small></b>
            {screen !== 'menu' && <>
              <span className="jg-lv">Nível {n}</span>
              <span><MapPin size={17} aria-hidden />{hud.done} de {level.posts.length}</span>
              <span className="jg-bat" data-low={pct < 25}><BatteryFull size={18} aria-hidden /><i><u style={{ width: `${pct}%` }} /></i>{pct}%</span>
            </>}
            {status && <span className="jg-round" role="status">{status}</span>}
            <div>
              {screen === 'play' && <button type="button" className="fd-icon" aria-label="Pausar" onClick={() => setScreen('pause')}><Pause size={19} /></button>}
              <FullscreenButton />
            </div>
          </header>

          {screen === 'menu' ? (
            <div className="jg-menu">
              <img src={capa} alt="" />
              <div>
                <h2>Ronda Noturna</h2>
                <p>A luz caiu. Confira todos os postos e chegue à saída antes de a lanterna apagar.</p>
                <ul>
                  <li><MapPin size={18} aria-hidden />Passe por cada posto amarelo. Do nível 5 em diante, siga a ordem dos números.</li>
                  <li><BatteryFull size={18} aria-hidden />A pilha verde recarrega a lanterna.</li>
                  <li><Flag size={18} aria-hidden />A saída abre quando todos os postos estiverem conferidos.</li>
                </ul>
                <p className="jg-how">Para cima anda, para os lados vira. No celular, use o direcional ou arraste o dedo.</p>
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
                    <h2>{screen === 'won' ? (n === LEVELS ? 'Ronda completa' : 'Posto a posto, tudo conferido') : screen === 'lost' ? 'A lanterna apagou' : 'Jogo pausado'}</h2>
                    <p>{screen === 'won' ? `Sobrou ${pct}% de carga.` : screen === 'lost' ? `Você conferiu ${hud.done} de ${level.posts.length} postos.` : `Nível ${n}, ${pct}% de carga.`}</p>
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
