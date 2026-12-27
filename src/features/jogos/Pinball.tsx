import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Rocket } from 'lucide-react';
import { BUMPERS, GATE, H, LETTERS, PIVOTS, R, SLINGS, W, WALLS, newTable, release, step, type Seg, type Table } from './pinball';
import { play } from './sfx';
import { aoPausar, emPausa, quieto, useJogando } from './pausa';
import imgMesa from '@/assets/jogos/mesa.webp';

const mesa = typeof Image === 'undefined' ? null : new Image();
if (mesa) mesa.src = imgMesa;

const KEY = 'plantaopro_pinball_v1';
const read = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };

/** Deitado, a mesa aparece mais larga e a câmera acompanha a bola. */
const DEITADO = '(orientation: landscape) and (max-height: 560px)';
const VISTA = 470;

function draw(c: CanvasRenderingContext2D, t: Table, now: number) {
  c.fillStyle = '#0a0e18'; c.fillRect(0, 0, W, H);
  if (mesa?.complete && mesa.naturalWidth) c.drawImage(mesa, 0, 0, W, H);
  c.fillStyle = 'rgba(4,7,14,.34)'; c.fillRect(0, 0, W, H);
  const a = now / 900;
  c.fillStyle = 'rgba(150,190,255,.07)'; c.beginPath(); c.moveTo(189, 390); c.arc(189, 390, 250, a, a + .35); c.fill();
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
  const disc = (x: number, y: number, r: number, fill: CanvasGradient | string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const metal = (x: number, y: number, r: number) => { const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#f8fafc'); g.addColorStop(.35, '#8d97a8'); g.addColorStop(.55, '#e8ecf3'); g.addColorStop(1, '#3a4150'); return g; };
  BUMPERS.forEach((b, i) => {
    const red = i === 1, lit = t.flash[i];
    disc(b.x + 3, b.y + 7, b.r + 4, 'rgba(0,0,0,.55)');
    c.save(); c.shadowColor = red ? '#D4574E' : '#3d8bff'; c.shadowBlur = 8 + lit * 34; disc(b.x, b.y, b.r + 1, metal(b.x, b.y, b.r)); c.restore();
    disc(b.x, b.y, b.r - 5, '#10141c');
    const dome = c.createRadialGradient(b.x - 6, b.y - 8, 2, b.x, b.y, b.r - 7);
    dome.addColorStop(0, lit > .2 ? '#ffffff' : red ? '#EE9A90' : '#a9ccff'); dome.addColorStop(.45, red ? '#c01f2c' : '#1d5fd0'); dome.addColorStop(1, red ? '#3d070c' : '#07173d');
    disc(b.x, b.y, b.r - 7 + lit * 2, dome);
    c.fillStyle = '#f0d18a'; c.strokeStyle = '#5a4318'; c.lineWidth = 1; c.beginPath();
    for (let k = 0; k < 10; k++) { const an = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? 4.5 : 11; c.lineTo(b.x + Math.cos(an) * rr, b.y + Math.sin(an) * rr); }
    c.closePath(); c.fill(); c.stroke();
  });
  PIVOTS.forEach((p, i) => {
    c.save(); c.translate(p.x, p.y); c.rotate(t.angle[i]);
    const shape = (dy: number) => { c.beginPath(); c.arc(0, dy, 11, Math.PI / 2, -Math.PI / 2); c.lineTo(p.len, dy - 6); c.arc(p.len, dy, 6, -Math.PI / 2, Math.PI / 2); c.closePath(); };
    shape(5); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill();
    const g = c.createLinearGradient(0, -11, 0, 11); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, '#aab4c4'); g.addColorStop(1, '#414959');
    shape(0); c.fillStyle = g; c.fill(); c.strokeStyle = '#c4222f'; c.lineWidth = 3; c.stroke();
    disc(0, 0, 6, metal(0, 0, 6)); disc(0, 0, 2, '#161a22');
    c.restore();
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

  useJogando(!hud.over, true);

  const flip = (i: number, on: boolean) => { if (on && !table.current.press[i]) play('flip'); table.current.press[i] = on; };
  const pull = (on: boolean) => {
    if (on) { if (!table.current.live) table.current.charging = true; }
    else { const s = release(table.current); if (s) play(s); }
  };

  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    const k = Math.min(3, window.devicePixelRatio || 1) * 1.5;
    const media = window.matchMedia?.(DEITADO);
    let vista = H, cam = 0;
    const fit = () => { vista = media?.matches ? VISTA : H; canvas.current!.width = W * k; canvas.current!.height = vista * k; };
    fit();
    media?.addEventListener('change', fit);
    let last = performance.now(), frame = 0, sig = '';
    const loop = (now: number) => {
      const dt = Math.min(.033, (now - last) / 1000); last = now;
      const t = table.current;
      if (!quieto()) step(t, dt, play);
      const alvo = Math.max(0, Math.min(H - vista, t.y - vista * .5));
      cam += (alvo - cam) * Math.min(1, dt * 9);
      c.setTransform(k, 0, 0, k, 0, -(vista === H ? 0 : cam) * k);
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
    const soltaPausa = aoPausar(() => { if (emPausa()) { table.current.press[0] = table.current.press[1] = false; table.current.charging = false; } });
    return () => { soltaPausa(); cancelAnimationFrame(frame); media?.removeEventListener('change', fit); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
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
