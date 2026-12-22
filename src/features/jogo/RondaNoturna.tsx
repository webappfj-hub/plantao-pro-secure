import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BatteryFull, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Flag, Grid3x3, Lock, MapPin, Pause, Play, RotateCcw, Star, X } from 'lucide-react';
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
    const dark = document.createElement('canvas');
    const dk = dark.getContext('2d')!;
    // Paredes e piso na cor da unidade.
    const css = getComputedStyle(document.documentElement), hue = css.getPropertyValue('--uh').trim() || '226', sat = Number(css.getPropertyValue('--us')) || 1;
    const tone = (st: number, l: number, a = 1) => `hsla(${hue}, ${Math.min(100, st * sat)}%, ${l}%, ${a})`;
    const C = { out: tone(65, 8), wall: tone(56, 31), edge: `hsl(${css.getPropertyValue('--act').trim() || '34 44% 66%'})`, a: tone(23, 64), b: tone(25, 68), dark: tone(70, 7, .9), map: tone(60, 11, .88), seen: tone(42, 50) };
    const { wall, size } = level;
    const solid = (x: number, y: number) => wall[Math.floor(y)]?.[Math.floor(x)] !== false;
    const me = { x: level.start.x + 0.5, y: level.start.y + 0.5, a: 0, walk: 0 };
    const done = level.posts.map(() => false);
    const packs = level.packs.map(() => false);
    const seen = wall.map((r) => r.map(() => false));
    const held = new Set<string>();
    let drag: { x: number; y: number; dx: number; dy: number } | null = null;
    let left = level.battery, last = performance.now(), hudAt = 0, frame = 0, over = false;
    let W = 0, H = 0, dpr = 1;

    const fit = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = dark.width = Math.round(W * dpr);
      cv.height = dark.height = Math.round(H * dpr);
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
      let vx = 0, vy = 0;
      held.forEach((k) => { vx += KEYS[k][0]; vy += KEYS[k][1]; });
      if (drag && Math.hypot(drag.dx, drag.dy) > 10) { vx = drag.dx; vy = drag.dy; }
      const m = Math.hypot(vx, vy);
      if (m) {
        vx = (vx / m) * TILES_PER_SECOND * dt; vy = (vy / m) * TILES_PER_SECOND * dt;
        const free = (x: number, y: number) => !solid(x - 0.27, y - 0.27) && !solid(x + 0.27, y - 0.27) && !solid(x - 0.27, y + 0.27) && !solid(x + 0.27, y + 0.27);
        // Perto de uma entrada, desliza até o centro do corredor em vez de travar na quina.
        if (free(me.x + vx, me.y)) me.x += vx; else if (Math.abs(vy) < 1e-4) me.y += Math.sign(Math.floor(me.y) + 0.5 - me.y) * Math.min(Math.abs(Math.floor(me.y) + 0.5 - me.y), 2.4 * dt);
        if (free(me.x, me.y + vy)) me.y += vy; else if (Math.abs(vx) < 1e-4) me.x += Math.sign(Math.floor(me.x) + 0.5 - me.x) * Math.min(Math.abs(Math.floor(me.x) + 0.5 - me.x), 2.4 * dt);
        const want = Math.atan2(vy, vx);
        me.a += Math.atan2(Math.sin(want - me.a), Math.cos(want - me.a)) * Math.min(1, dt * 11);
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

    const draw = (t: number) => {
      const tile = Math.max(34, Math.min(64, Math.min(W, H) / 9.5));
      const cx = W / 2 - me.x * tile, cy = H / 2 - me.y * tile;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = C.out; ctx.fillRect(0, 0, W, H);
      const x0 = Math.max(0, Math.floor(-cx / tile)), x1 = Math.min(size - 1, Math.ceil((W - cx) / tile)), y0 = Math.max(0, Math.floor(-cy / tile)), y1 = Math.min(size - 1, Math.ceil((H - cy) / tile));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = cx + x * tile, py = cy + y * tile;
        if (!wall[y][x]) {
          ctx.fillStyle = (x + y) % 2 ? C.a : C.b; ctx.fillRect(px, py, tile + 1, tile + 1);
          ctx.strokeStyle = 'rgba(20,30,70,.16)'; ctx.lineWidth = 1; ctx.strokeRect(px + .5, py + .5, tile, tile);
        } else {
          ctx.fillStyle = C.wall; ctx.fillRect(px, py, tile + 1, tile + 1);
          if (wall[y + 1]?.[x] === false) { ctx.fillStyle = C.edge; ctx.fillRect(px, py + tile * .8, tile + 1, tile * .2); }
        }
      }
      const nextPost = done.indexOf(false);
      level.posts.forEach((c, i) => {
        const px = cx + (c.x + .5) * tile, py = cy + (c.y + .5) * tile, on = !done[i] && (!level.ordered || i === nextPost);
        ctx.beginPath(); ctx.arc(px, py, tile * (.3 + (on ? Math.sin(t / 260) * .025 : 0)), 0, 7);
        ctx.fillStyle = done[i] ? '#1F9D5F' : on ? '#F2C14E' : '#5A6796'; ctx.fill();
        ctx.fillStyle = '#0C1531'; ctx.font = `700 ${tile * .34}px Archivo, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(done[i] ? '✓' : String(i + 1), px, py + tile * .02);
      });
      level.packs.forEach((c, i) => {
        if (packs[i]) return;
        const px = cx + (c.x + .5) * tile, py = cy + (c.y + .5) * tile;
        ctx.fillStyle = '#35D07F'; ctx.fillRect(px - tile * .13, py - tile * .2, tile * .26, tile * .42); ctx.fillRect(px - tile * .06, py - tile * .27, tile * .12, tile * .08);
      });
      { const open = done.every(Boolean), px = cx + level.exit.x * tile, py = cy + level.exit.y * tile;
        ctx.fillStyle = open ? '#1F9D5F' : '#96262D'; ctx.fillRect(px + tile * .1, py + tile * .1, tile * .8, tile * .8);
        ctx.fillStyle = '#fff'; ctx.font = `700 ${tile * .2}px Archivo, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(open ? 'SAÍDA' : 'FECHADO', px + tile / 2, py + tile / 2, tile * .74); }

      // Luz: raios até a primeira parede; feixe longo à frente, claridade curta em volta.
      const power = Math.max(.42, Math.min(1, .5 + left / level.battery));
      const flick = left < level.battery * .15 ? .86 + Math.random() * .14 : 1;
      const far = 7.4 * power * flick, near = 2.7;
      dk.setTransform(dpr, 0, 0, dpr, 0, 0); dk.globalCompositeOperation = 'source-over'; dk.clearRect(0, 0, W, H); dk.fillStyle = C.dark; dk.fillRect(0, 0, W, H);
      const ray = (a: number, max: number) => {
        const sx = Math.cos(a) * .06, sy = Math.sin(a) * .06;
        let x = me.x, y = me.y, d = 0, hit = 0;
        while (d < max) { x += sx; y += sy; d += .06; if (solid(x, y)) { hit += .06; if (hit > .42) break; } else if (hit) break; const sc = seen[Math.floor(y)]; if (sc) sc[Math.floor(x)] = true; }
        return [cx + x * tile, cy + y * tile] as const;
      };
      const poly = (from: number, to: number, n: number, max: number, soft: number) => {
        dk.beginPath(); dk.moveTo(W / 2, H / 2);
        for (let i = 0; i <= n; i++) dk.lineTo(...ray(from + ((to - from) * i) / n, max));
        dk.closePath();
        const g = dk.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, max * tile);
        g.addColorStop(0, `rgba(0,0,0,${soft})`); g.addColorStop(.55, `rgba(0,0,0,${soft * .8})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        dk.fillStyle = g; dk.fill();
      };
      dk.globalCompositeOperation = 'destination-out';
      poly(0, Math.PI * 2, 120, near, .72);
      poly(me.a - .5, me.a + .5, 90, far, .7); poly(me.a - .3, me.a + .3, 60, far, .9);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(dark, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Agente visto de cima: camiseta azul, colete e boné.
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(me.a);
      const s = tile * .3, sw = Math.sin(me.walk) * s * .28;
      ctx.fillStyle = '#B79566'; ctx.fillRect(-s * .3 + sw, -s * .62, s * .75, s * .4); ctx.fillRect(-s * .3 - sw, s * .22, s * .75, s * .4);
      ctx.fillStyle = '#2B47A8'; ctx.beginPath(); ctx.ellipse(0, 0, s * .62, s * 1.05, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#10151F'; ctx.beginPath(); ctx.ellipse(0, 0, s * .5, s * .72, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#2B47A8'; ctx.beginPath(); ctx.arc(0, 0, s * .5, 0, 7); ctx.fill(); ctx.fillRect(s * .25, -s * .36, s * .48, s * .72);
      ctx.fillStyle = '#FFF3C4'; ctx.fillRect(s * .62, s * .62, s * .4, s * .22); ctx.restore();

      // Mapa do que já foi visto.
      const ms = Math.min(116, W * .27), k = ms / size, mx = W - ms - 12, my = 12;
      ctx.fillStyle = C.map; ctx.fillRect(mx - 5, my - 5, ms + 10, ms + 10);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (seen[y][x] && !wall[y][x]) { ctx.fillStyle = C.seen; ctx.fillRect(mx + x * k, my + y * k, k + .5, k + .5); }
      level.posts.forEach((c, i) => { ctx.fillStyle = done[i] ? '#1F9D5F' : !level.ordered || i === nextPost ? '#F2C14E' : '#6C7AA8'; ctx.fillRect(mx + c.x * k - 1, my + c.y * k - 1, k + 2, k + 2); });
      if (done.every(Boolean)) { ctx.fillStyle = Math.floor(t / 350) % 2 ? '#35D07F' : '#fff'; ctx.fillRect(mx + level.exit.x * k - 1, my + level.exit.y * k - 1, k + 2, k + 2); }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx + me.x * k, my + me.y * k, Math.max(2.4, k * .55), 0, 7); ctx.fill();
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

  return <canvas ref={canvas} className="jg-canvas" aria-label="Mapa da ronda. Use as setas do teclado ou arraste o dedo para andar." />;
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
      {btn('ArrowUp', 'Andar para cima', ChevronUp, 'u')}
      {btn('ArrowLeft', 'Andar para a esquerda', ChevronLeft, 'l')}
      {btn('ArrowRight', 'Andar para a direita', ChevronRight, 'r')}
      {btn('ArrowDown', 'Andar para baixo', ChevronDown, 'd')}
    </div>
  );
}

/** Janela do jogo. `status` mostra o andamento da ronda real por cima da partida. */
export default function RondaNoturna({ open, onOpenChange, status }: { open: boolean; onOpenChange: (v: boolean) => void; status?: string }) {
  const [screen, setScreen] = useState<Screen>('menu');
  const [n, setN] = useState(1);
  const [run, setRun] = useState(0);
  const [stars, setStars] = useState<number[]>(readStars);
  const [hud, setHud] = useState<Hud>({ left: 0, done: 0 });
  const level = useMemo(() => buildLevel(n), [n]);
  const unlocked = Math.min(LEVELS, stars.filter((s) => s > 0).length + 1);
  const total = stars.reduce((a, b) => a + b, 0);
  const start = (k: number) => { setN(k); setRun((r) => r + 1); setHud({ left: buildLevel(k).battery, done: 0 }); setScreen('play'); };
  const end = useCallback((won: boolean, left: number) => {
    if (won) setStars(saveStars(level.n, starsFor(left, level.battery)));
    setHud((h) => ({ ...h, left }));
    setScreen(won ? 'won' : 'lost');
  }, [level]);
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
            <b>Ronda Noturna</b>
            {screen !== 'menu' && <>
              <span className="jg-lv">Nível {n}</span>
              <span><MapPin size={17} aria-hidden />{hud.done} de {level.posts.length}</span>
              <span className="jg-bat" data-low={pct < 25}><BatteryFull size={18} aria-hidden /><i><u style={{ width: `${pct}%` }} /></i>{pct}%</span>
            </>}
            {status && <span className="jg-round" role="status">{status}</span>}
            <div>
              {screen === 'play' && <button type="button" className="fd-icon" aria-label="Pausar" onClick={() => setScreen('pause')}><Pause size={19} /></button>}
              <FullscreenButton />
              <DialogClose asChild><button type="button" className="fd-icon" aria-label="Fechar o jogo"><X size={21} /></button></DialogClose>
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
                <p className="jg-how">Computador: setas ou W, A, S, D. Celular: arraste o dedo.</p>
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
