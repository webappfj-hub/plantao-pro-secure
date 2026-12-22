import { useEffect, useRef, useState } from 'react';
import { BedDouble, Pause, Play } from 'lucide-react';
import { AGENDA, FIM, MAP, ROOMS, assign, clock, newShift, rest, step, type Shift } from './plantao';
import { play } from './sfx';
import imgMapa from '@/assets/jogos/unidade.webp';
import imgGuarda from '@/assets/jogos/guarda.webp';
import imgJovem from '@/assets/jogos/jovem.webp';

const KEY = 'plantaopro_plantao24_v1';
const LEVELS = [['Recruta', 1.5, 'Prazos folgados'], ['Agente', 1, 'Ritmo de um plantão normal'], ['Comandante', 0.7, 'Prazos curtos']] as const;
const CORES = ['#f2c14e', '#4cc3ff'];
const read = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };
const img = (src: string) => { const i = new Image(); i.src = src; return i; };

function draw(c: CanvasRenderingContext2D, s: Shift, art: HTMLImageElement[], deitar: boolean, sel: number | null, now: number) {
  const [mapa, guarda, jovem] = art;
  c.save();
  if (deitar) { c.translate(MAP.h, 0); c.rotate(Math.PI / 2); }
  c.fillStyle = '#1b2028'; c.fillRect(0, 0, MAP.w, MAP.h);
  if (mapa.complete) c.drawImage(mapa, 0, 0, MAP.w, MAP.h);
  const hora = (7 + s.t / 60) % 24;
  const noite = hora >= 19 || hora < 5 ? 0.55 : hora >= 18 ? (hora - 18) * 0.55 : hora < 6 ? (6 - hora) * 0.55 : 0;
  if (noite) {
    c.fillStyle = `rgba(6,12,34,${noite})`; c.fillRect(0, 0, MAP.w, MAP.h);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const a of s.agents) {
      const g = c.createRadialGradient(a.x, a.y, 10, a.x, a.y, 190);
      g.addColorStop(0, `rgba(255,226,160,${noite * 0.5})`); g.addColorStop(1, 'rgba(255,226,160,0)');
      c.fillStyle = g; c.fillRect(a.x - 190, a.y - 190, 380, 380);
    }
    c.restore();
  }
  /** Texto sempre em pé, mesmo com a planta girada no celular. */
  const em = (x: number, y: number, f: () => void) => { c.save(); c.translate(x, y); if (deitar) c.rotate(-Math.PI / 2); f(); c.restore(); };
  const pill = (text: string, y: number, bg: string, fg: string, size: number) => {
    c.font = `800 ${size}px Archivo, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + size;
    c.fillStyle = bg; c.beginPath(); c.roundRect(-w / 2, y - size * 0.75, w, size * 1.5, 8); c.fill();
    c.fillStyle = fg; c.fillText(text, 0, y + 1);
  };
  const size = deitar ? 34 : 27;
  ROOMS.forEach((r, i) => {
    const waiting = s.tasks.filter((t) => t.agent === null && t.def.steps[t.step].room === i);
    if (waiting.length) {
      const t = waiting[0], left = Math.max(0, 1 - (s.t - t.born) / t.limit);
      const col = left > 0.5 ? '#34d389' : left > 0.25 ? '#f2c14e' : '#ff4d57';
      c.strokeStyle = col; c.lineWidth = 8 + Math.sin(now / 180) * 3; c.beginPath(); c.roundRect(r.x - 150, r.y - 130, 300, 260, 18); c.stroke();
      em(r.x, r.y, () => {
        c.fillStyle = 'rgba(10,14,20,.88)'; c.beginPath(); c.arc(0, -18, 44, 0, 7); c.fill();
        c.strokeStyle = col; c.lineWidth = 9; c.beginPath(); c.arc(0, -18, 44, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2); c.stroke();
        c.fillStyle = '#fff'; c.font = '900 52px Archivo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 0, -16);
        pill(t.def.title, 56, col, '#0d0f12', size);
      });
    } else em(r.x, r.y, () => pill(r.name, deitar ? 0 : 104, 'rgba(10,14,20,.7)', '#e7e4dc', size - 5));
  });
  const sprite = (im: HTMLImageElement, x: number, y: number, dir: number, h: number, walking: boolean) => {
    if (!im.complete || !im.naturalWidth) return;
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(5, 9, h * 0.3, h * 0.24, 0, 0, 7); c.fill();
    c.rotate(dir - Math.PI / 2 + (walking ? Math.sin(now / 90) * 0.09 : 0));
    const k = walking ? 1 + Math.sin(now / 110) * 0.03 : 1, w = (h * im.naturalWidth) / im.naturalHeight;
    c.drawImage(im, (-w * k) / 2, -h / 2, w * k, h); c.restore();
  };
  // Adolescentes: no alojamento quando não estão em atividade.
  const fora = s.agents.filter((a) => { const t = s.tasks.find((x) => x.id === a.task); return t?.def.steps[t.step]?.escort; });
  if (!fora.length) [[150, 120], [285, 120], [150, 235]].forEach(([x, y], i) => sprite(jovem, x + 35, y, i * 2.1, 66, false));
  s.agents.forEach((a, i) => {
    const t = s.tasks.find((x) => x.id === a.task), andando = a.path.length > 0;
    if (t?.def.steps[t.step]?.escort) [1, 2].forEach((n) => sprite(jovem, a.x - Math.cos(a.dir) * 52 * n, a.y - Math.sin(a.dir) * 52 * n + (andando ? 0 : n * 14), a.dir, 70, andando));
    c.strokeStyle = CORES[i]; c.lineWidth = sel === i ? 9 : 5; c.beginPath(); c.arc(a.x, a.y, 48 + (sel === i ? Math.sin(now / 150) * 4 : 0), 0, 7); c.stroke();
    sprite(guarda, a.x, a.y, a.dir, 92, andando);
    em(a.x, a.y, () => {
      pill(a.resting && !andando ? `A${i + 1} descansando` : `A${i + 1}`, -66, CORES[i], '#0d0f12', size - 6);
      if (t && !andando) {
        c.fillStyle = 'rgba(10,14,20,.85)'; c.fillRect(-55, 58, 110, 14);
        c.fillStyle = CORES[i]; c.fillRect(-52, 61, 104 * Math.min(1, a.work / t.def.steps[t.step].work), 8);
      }
    });
  });
  c.restore();
}

export function Plantao() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const shift = useRef<Shift>(newShift());
  const [level, setLevel] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [, setTick] = useState(0);
  const [aviso, setAviso] = useState('');
  const [record, setRecord] = useState(read);
  const live = useRef({ sel, paused, level, deitar: false });
  Object.assign(live.current, { sel, paused, level });

  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    const art = [img(imgMapa), img(imgGuarda), img(imgJovem)];
    const fit = () => {
      const el = box.current!;
      const deitar = el.clientWidth < 600 && window.innerHeight > window.innerWidth;
      live.current.deitar = deitar;
      canvas.current!.width = deitar ? MAP.h : MAP.w; canvas.current!.height = deitar ? MAP.w : MAP.h;
    };
    fit();
    window.addEventListener('resize', fit);
    let last = performance.now(), frame = 0, painted = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const v = live.current, s = shift.current;
      if (v.level !== null && !v.paused && !document.hidden) step(s, dt, (cue, t) => {
        if (cue === 'new') { play(t.def.kind === 'seguranca' ? 'siren' : 'target'); setAviso(`${clock(s.t)} · ${t.def.title}`); }
        else if (cue === 'done') { play('win'); setAviso(`${t.def.title}: concluído.`); }
        else { play('lose'); setAviso(`${t.def.title}: prazo perdido.`); }
      });
      draw(c, s, art, v.deitar, v.sel, now);
      if (now - painted > 120) { painted = now; setTick((n) => n + 1); }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', fit); };
  }, []);

  const s = shift.current;
  useEffect(() => {
    if (!s.over || s.score <= record) return;
    setRecord(s.score);
    try { localStorage.setItem(KEY, String(s.score)); } catch { /* vale até fechar */ }
  }, [s.over, s.score, record]);

  const start = (i: number) => { shift.current = newShift(LEVELS[i][1]); setLevel(i); setPaused(false); setSel(null); setAviso('Plantão iniciado. Toque numa ocorrência para enviar um agente.'); play('siren'); };
  const send = (id: number) => { if (assign(shift.current, id, sel)) { play('move'); setSel(null); } else { play('no'); setAviso('Os dois agentes estão ocupados.'); } };
  const tapMap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const el = canvas.current!, r = el.getBoundingClientRect();
    let x = ((e.clientX - r.left) / r.width) * el.width, y = ((e.clientY - r.top) / r.height) * el.height;
    if (live.current.deitar) [x, y] = [y, MAP.h - x];
    const who = s.agents.findIndex((a) => Math.hypot(a.x - x, a.y - y) < 60);
    if (who >= 0) { setSel(sel === who ? null : who); return; }
    const room = ROOMS.findIndex((room) => Math.abs(room.x - x) < 170 && Math.abs(room.y - y) < 150);
    const task = s.tasks.find((t) => t.agent === null && t.def.steps[t.step].room === room);
    if (task) send(task.id);
  };
  const rank = !s.over ? '' : s.done >= AGENDA.length - 2 ? 'Comandante' : s.done >= AGENDA.length * 0.7 ? 'Inspetor' : s.done >= AGENDA.length * 0.45 ? 'Agente' : 'Recruta';
  const survived = s.rotina > 0 && s.seguranca > 0;

  return (
    <div className="jx-game pt">
      <div className="pt-hud">
        <span className="pt-clock"><b>{clock(Math.min(s.t, FIM))}</b><i><i style={{ width: `${Math.min(100, (s.t / FIM) * 100)}%` }} /></i></span>
        {([['Rotina', s.rotina], ['Segurança', s.seguranca]] as const).map(([n, v]) => <span key={n} className="pt-meter" data-low={v < 35}><small>{n}</small><i><i style={{ width: `${v}%` }} /></i></span>)}
        <span><small>Pontos</small><b>{s.score}</b></span>
        {level !== null && <button type="button" aria-label={paused ? 'Continuar' : 'Pausar'} onClick={() => setPaused(!paused)}>{paused ? <Play size={18} /> : <Pause size={18} />}</button>}
      </div>
      <div className="pt-stage" ref={box}>
        <canvas ref={canvas} onClick={tapMap} aria-label="Planta da unidade. Toque numa sala com ocorrência para enviar um agente." />
        {level === null && (
          <div className="jx-end pt-intro">
            <h2>Plantão 24 horas</h2>
            <p>Comande dois agentes na rotina da unidade, das 07h às 07h. Refeições, medicação, escola, atendimentos, revista, rondas e rendição, cada um no seu horário.</p>
            <ul><li>Toque na ocorrência e o agente livre mais próximo assume.</li><li>Prazo perdido derruba a Rotina ou a Segurança.</li><li>Agente cansado anda devagar: mande descansar.</li></ul>
            {LEVELS.map(([n, , d], i) => <button key={n} type="button" onClick={() => start(i)}>{n}<small>{d}</small></button>)}
          </div>
        )}
        {paused && <div className="jx-end"><h2>Pausado</h2><button type="button" onClick={() => setPaused(false)}>Continuar</button></div>}
        {level !== null && s.over && (
          <div className="jx-end">
            <h2>{survived ? 'Plantão entregue' : 'Plantão sob intervenção'}</h2>
            <p>{s.done} tarefas concluídas, {s.lost} perdidas. {s.score} pontos (recorde {Math.max(record, s.score)}).</p>
            <p>Patente deste plantão: <b>{rank}</b></p>
            <button type="button" onClick={() => start(level)}>Assumir novo plantão</button>
          </div>
        )}
      </div>
      <p className="pt-aviso" role="status">{aviso}</p>
      <div className="pt-agents">
        {s.agents.map((a, i) => {
          const t = s.tasks.find((x) => x.id === a.task);
          return (
            <div key={i} data-sel={sel === i} style={{ borderColor: CORES[i] }}>
              <button type="button" onClick={() => setSel(sel === i ? null : i)}><b>Agente {i + 1}</b><span>{t ? (a.path.length ? `A caminho: ${ROOMS[a.room].name}` : t.def.steps[t.step].label) : a.resting ? 'Descansando' : 'Livre'}</span><i><i data-low={a.energy < 25} style={{ width: `${a.energy}%` }} /></i></button>
              <button type="button" aria-label={`Descansar agente ${i + 1}`} disabled={a.task !== null || a.resting || level === null} onClick={() => rest(shift.current, i)}><BedDouble size={20} aria-hidden /></button>
            </div>
          );
        })}
      </div>
      <ul className="pt-tasks">
        {s.tasks.map((t) => (
          <li key={t.id}>
            <button type="button" disabled={t.agent !== null} onClick={() => send(t.id)} data-kind={t.def.kind}>
              <b>{t.def.title}</b>
              <span>{t.agent !== null ? `Agente ${t.agent + 1} em serviço` : `${t.def.steps[t.step].label}: ${ROOMS[t.def.steps[t.step].room].name}`}</span>
              {t.agent === null && <i style={{ width: `${Math.max(0, 100 - ((s.t - t.born) / t.limit) * 100)}%` }} />}
            </button>
          </li>
        ))}
        {!s.tasks.length && level !== null && !s.over && <li className="pt-calm">Sem ocorrência aberta. Próxima: {AGENDA[s.next] ? `${clock(AGENDA[s.next].at)}, ${AGENDA[s.next].title}` : 'fim do plantão'}.</li>}
      </ul>
    </div>
  );
}
