import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Rocket } from 'lucide-react';
import { BUMPERS, GATE, H, LETTERS, PIVOTS, R, SLINGS, W, WALLS, newTable, release, step, type Seg, type Table } from './pinball';
import { play } from './sfx';

const KEY = 'plantaopro_pinball_v1';
const read = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };

function draw(c: CanvasRenderingContext2D, t: Table, now: number) {
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#152344'); bg.addColorStop(1, '#080b14');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(120,160,255,.13)'; c.lineWidth = 1;
  for (let r = 50; r < 340; r += 48) { c.beginPath(); c.arc(189, 390, r, 0, 7); c.stroke(); }
  const a = now / 900;
  c.fillStyle = 'rgba(90,140,255,.09)'; c.beginPath(); c.moveTo(189, 390); c.arc(189, 390, 290, a, a + .5); c.fill();
  // Brasão central
  c.save(); c.translate(189, 405); c.fillStyle = 'rgba(211,176,115,.16)'; c.strokeStyle = 'rgba(211,176,115,.6)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, -62); c.lineTo(52, -42); c.lineTo(52, 4); c.quadraticCurveTo(44, 48, 0, 68); c.quadraticCurveTo(-44, 48, -52, 4); c.lineTo(-52, -42); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = 'rgba(243,240,233,.8)'; c.textAlign = 'center'; c.font = '800 19px Archivo, sans-serif'; c.fillText('PLANTÃO', 0, -4); c.font = '800 34px Archivo, sans-serif'; c.fillText(`×${t.mult}`, 0, 34); c.restore();
  const seg = ([x1, y1, x2, y2]: Seg, color: string, width: number) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  WALLS.forEach((w) => { seg(w, '#5d6678', 7); seg(w, '#cfd6e4', 2); });
  if (!t.inLane) seg(GATE, '#d3b073', 4);
  SLINGS.forEach((s) => { seg(s, '#d3b073', 9); seg(s, '#fff3d0', 2); });
  LETTERS.forEach((l, i) => {
    c.beginPath(); c.arc(l.x, l.y, l.r, 0, 7); c.fillStyle = t.lit[i] ? '#f2c14e' : '#1d2640'; c.fill(); c.strokeStyle = '#d3b073'; c.lineWidth = 2; c.stroke();
    c.fillStyle = t.lit[i] ? '#10131a' : '#cfd6e4'; c.font = '800 14px Archivo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(l.l, l.x, l.y + 1); c.textBaseline = 'alphabetic';
  });
  BUMPERS.forEach((b, i) => {
    const red = (Math.floor(now / 350) + i) % 2 === 0, col = red ? '#e5484d' : '#3b82f6';
    c.save(); c.shadowColor = col; c.shadowBlur = 12 + t.flash[i] * 30;
    const g = c.createRadialGradient(b.x - 8, b.y - 9, 3, b.x, b.y, b.r);
    g.addColorStop(0, '#fff'); g.addColorStop(.3, col); g.addColorStop(1, '#111827');
    c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, b.r + t.flash[i] * 3, 0, 7); c.fill(); c.restore();
    c.strokeStyle = '#cfd6e4'; c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.stroke();
  });
  PIVOTS.forEach((p, i) => {
    const e: Seg = [p.x, p.y, p.x + Math.cos(t.angle[i]) * p.len, p.y + Math.sin(t.angle[i]) * p.len, 0];
    seg(e, '#8a6d34', 17); seg(e, '#e7c98a', 11);
    c.fillStyle = '#10131a'; c.beginPath(); c.arc(p.x, p.y, 4, 0, 7); c.fill();
  });
  c.fillStyle = '#232c3f'; c.fillRect(357, 676, 26, 18); c.fillStyle = '#f2c14e'; c.fillRect(357, 694 - 18 * t.charge, 26, 18 * t.charge);
  if (!t.over) {
    const g = c.createRadialGradient(t.x - 3, t.y - 4, 1, t.x, t.y, R);
    g.addColorStop(0, '#fff'); g.addColorStop(.45, '#c3cad6'); g.addColorStop(1, '#4b5263');
    c.fillStyle = g; c.beginPath(); c.arc(t.x, t.y, R, 0, 7); c.fill();
  }
}

export function Pinball() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const table = useRef(newTable());
  const [hud, setHud] = useState({ score: 0, balls: 3, mult: 1, over: false });
  const [record, setRecord] = useState(read);

  const flip = (i: number, on: boolean) => { if (on && !table.current.press[i]) play('flip'); table.current.press[i] = on; };
  const pull = (on: boolean) => {
    if (on) { if (!table.current.live) table.current.charging = true; }
    else { const s = release(table.current); if (s) play(s); }
  };

  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    const k = Math.min(3, window.devicePixelRatio || 1) * 1.5;
    canvas.current!.width = W * k; canvas.current!.height = H * k; c.setTransform(k, 0, 0, k, 0, 0);
    let last = performance.now(), frame = 0, sig = '';
    const loop = (now: number) => {
      const dt = Math.min(.033, (now - last) / 1000); last = now;
      const t = table.current;
      if (!document.hidden) step(t, dt, play);
      draw(c, t, now);
      const next = `${t.score}|${t.balls}|${t.mult}|${t.over}`;
      if (next !== sig) { sig = next; setHud({ score: t.score, balls: t.balls, mult: t.mult, over: t.over }); }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    const key = (e: KeyboardEvent, on: boolean) => {
      const k2 = e.key.toLowerCase();
      if (k2 === 'arrowleft' || k2 === 'z') flip(0, on);
      else if (k2 === 'arrowright' || k2 === 'm') flip(1, on);
      else if (k2 === ' ' || k2 === 'arrowdown') pull(on);
      else return;
      e.preventDefault();
    };
    const down = (e: KeyboardEvent) => { if (!e.repeat) key(e, true); else e.preventDefault(); };
    const up = (e: KeyboardEvent) => key(e, false);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);
  useEffect(() => {
    if (!hud.over || hud.score <= record) return;
    setRecord(hud.score);
    try { localStorage.setItem(KEY, String(hud.score)); } catch { /* vale até fechar */ }
  }, [hud.over, hud.score, record]);

  const hold = (on: (v: boolean) => void) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); on(true); },
    onPointerUp: () => on(false), onPointerCancel: () => on(false), onLostPointerCapture: () => on(false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const restart = () => { table.current = newTable(); };

  return (
    <div className="jx-game pb">
      <aside className="jx-panel pb-score">
        <dl>
          <div><dt>Pontos</dt><dd>{hud.score.toLocaleString('pt-BR')}</dd></div>
          <div><dt>Recorde</dt><dd>{Math.max(record, hud.score).toLocaleString('pt-BR')}</dd></div>
          <div><dt>Bolas</dt><dd>{hud.balls}</dd></div>
          <div><dt>Multiplicador</dt><dd>×{hud.mult}</dd></div>
        </dl>
      </aside>
      <div className="pb-mid">
        <canvas ref={canvas} aria-label="Mesa de pinball. Setas movem as palhetas e espaço lança a bola." />
        {hud.over && <div className="jx-end"><h2>Fim do plantão</h2><p>{hud.score.toLocaleString('pt-BR')} pontos</p><button type="button" onClick={restart}>Jogar de novo</button></div>}
      </div>
      <aside className="jx-panel pb-help">
        <h2>Como jogar</h2>
        <p>Segure Lançar e solte. Setas esquerda e direita (ou Z e M) movem as palhetas; espaço lança.</p>
        <p>Acerte as cinco letras de RONDA para subir o multiplicador.</p>
        <button type="button" className="jx-wide" onClick={restart}><RotateCcw size={16} aria-hidden />Nova partida</button>
      </aside>
      <div className="pb-pad">
        <button type="button" aria-label="Palheta esquerda" {...hold((v) => flip(0, v))}><ChevronLeft size={34} aria-hidden /></button>
        <button type="button" className="pb-go" {...hold(pull)}><Rocket size={22} aria-hidden />Lançar</button>
        <button type="button" aria-label="Palheta direita" {...hold((v) => flip(1, v))}><ChevronRight size={34} aria-hidden /></button>
      </div>
    </div>
  );
}
