import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, GripVertical, Minus, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAgentProfile } from '@/hooks/useAgentProfile';
import { useServerTime } from '@/hooks/useServerTime';
import { DUTY_ORDER, getDutyTeam } from '@/lib/dutyTeam';
import * as api from '@/features/rondas/api';
import { unitFromName, useUnit } from '@/lib/unitTheme';
import { quickRoundStatus, readQuickSession } from '@/features/rondas/quickSession';

const DEFAULT_GUEST_UNIT = 'dd77c458-92fb-49e2-819d-7a32288cc390';
const ls = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const hm = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Rio_Branco' });
const clock = (ms: number) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
};

interface View {
  /** Muda quando outro agente assume: o que foi fechado volta a aparecer. */
  id: string;
  tone: 'live' | 'scheduled';
  label: string;
  agent: string;
  timer: string;
  legenda: string;
  proximo?: string;
  /** Quanto do turno do agente já passou, de 0 a 1. */
  parte?: number;
}

const POS = 'plantaopro_widget_ronda_pos', MINI = 'plantaopro_widget_ronda_mini', FECHADO = 'plantaopro_widget_ronda_fechado';
const lerPos = (): { x: number; y: number } | null => { try { const v = JSON.parse(localStorage.getItem(POS) ?? ''); return typeof v?.x === 'number' && typeof v?.y === 'number' ? v : null; } catch { return null; } };
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* vale até fechar */ } };

/**
 * Widget da ronda: quem está nela, quanto falta e quem assume depois. Usa os mesmos
 * dados do Gestor (turno no banco ou rodízio salvo neste aparelho). Arrasta, minimiza
 * e fecha; fechado, volta quando o próximo agente assume.
 */
export function HomeRoundAlert() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { agent } = useAgentProfile();
  const now = useServerTime(1000).getTime();
  // Uma ronda iniciada no plantão anterior continua travada nele após as 07h
  // (mesma regra do Gestor) — então também procura a equipe anterior.
  const theme = useUnit();
  const unitsQ = useQuery({ queryKey: ['units-picker'], queryFn: () => api.listUnitsForPicker(), enabled: !user });
  const unitSlug = unitFromName(agent?.unit?.name)?.slug ?? theme.slug;
  const team = getDutyTeam(new Date(now), unitSlug).team;
  const prevTeam = DUTY_ORDER[(DUTY_ORDER.indexOf(team) + 3) % 4];
  const unitId = agent?.unit_id ?? unitsQ.data?.find((u) => unitFromName(u.name)?.slug === theme.slug)?.id ?? ls('plantaopro_guest_unit_v1') ?? DEFAULT_GUEST_UNIT;
  const guestDeviceId = user ? null : ls('plantaopro_guest_device_id_v1');

  const shiftQ = useQuery({
    queryKey: ['patrol-shift', unitId, team, guestDeviceId],
    queryFn: () => api.getActiveShift(unitId, team, guestDeviceId),
    refetchInterval: 30_000,
    enabled: !!unitId && (!!user || !!guestDeviceId),
  });
  const prevShiftQ = useQuery({
    queryKey: ['patrol-shift', unitId, prevTeam, guestDeviceId],
    queryFn: () => api.getActiveShift(unitId, prevTeam, guestDeviceId),
    refetchInterval: 60_000,
    enabled: !!unitId && (!!user || !!guestDeviceId) && !shiftQ.data,
  });
  const shift = shiftQ.data ?? prevShiftQ.data ?? null;
  const shiftId = shift?.id;
  const slotsQ = useQuery({
    queryKey: ['patrol-slots', shiftId],
    queryFn: () => api.listShiftSlots(shiftId!),
    refetchInterval: 15_000,
    enabled: !!shiftId,
  });

  let view: View | null = null;
  const slots = slotsQ.data ?? [];
  // Quarto em curso: o iniciado pelo agente ou, se ninguém apertou "iniciar",
  // o que cobre o horário atual pela programação.
  const active = slots.find((s) => s.status === 'active')
    ?? slots.find((s) => (s.status === 'pending' || s.status === 'late')
      && new Date(s.scheduled_start).getTime() <= now && now < new Date(s.scheduled_end).getTime());
  const quick = quickRoundStatus(readQuickSession(unitId, team), now) ?? quickRoundStatus(readQuickSession(unitId, prevTeam), now);

  if (active) {
    const ini = new Date(active.scheduled_start).getTime(), end = new Date(active.scheduled_end).getTime();
    const depois = slots.filter((s) => s.id !== active.id && s.status === 'pending' && new Date(s.scheduled_start).getTime() >= end - 60_000).sort((a, b) => a.scheduled_start.localeCompare(b.scheduled_start))[0];
    view = {
      id: active.id, tone: 'live', label: active.sector?.name ? `Na ronda, ${active.sector.name}` : 'Na ronda agora', agent: active.agent?.name ?? 'Agente',
      timer: end > now ? clock(end - now) : `+${clock(now - end)}`, legenda: end > now ? 'para a rendição' : 'de atraso',
      proximo: depois ? `${depois.agent?.name ?? 'A definir'}, às ${hm(new Date(depois.scheduled_start).getTime())}` : undefined, parte: (now - ini) / Math.max(1, end - ini),
    };
  } else if (quick?.kind === 'running') {
    view = {
      id: `${quick.sliceStart}`, tone: 'live', label: `Na ronda, ${quick.index + 1} de ${quick.count}`, agent: quick.agent, timer: clock(quick.msLeft), legenda: quick.next ? 'para a rendição' : 'para encerrar',
      proximo: quick.next ? `${quick.next}, às ${hm(quick.sliceEnd)}` : undefined, parte: (now - quick.sliceStart) / (quick.sliceEnd - quick.sliceStart),
    };
  } else if (quick?.kind === 'waiting') {
    view = { id: `w${quick.startsAt}`, tone: 'scheduled', label: `Ronda programada, ${hm(quick.startsAt)}`, agent: quick.first, timer: clock(quick.msToStart), legenda: 'para começar' };
  } else {
    const next = slots.find((s) => s.status === 'pending' && new Date(s.scheduled_start).getTime() > now);
    if (next) {
      const start = new Date(next.scheduled_start).getTime();
      view = { id: `p${next.id}`, tone: 'scheduled', label: `Próxima ronda, ${hm(start)}`, agent: next.agent?.name ?? 'A definir', timer: clock(start - now), legenda: 'para começar' };
    } else if (shift) {
      const end = new Date(shift.end_at).getTime(); // sem quartos programados, ou todos já cumpridos
      view = { id: shift.id, tone: 'live', label: 'Turno em andamento', agent: `Equipe ${shift.team}`, timer: end > now ? clock(end - now) : '00:00', legenda: 'para terminar' };
    }
  }

  const [mini, setMini] = useState(() => (ls(MINI) ?? (window.innerWidth < 900 ? '1' : '0')) === '1') // no celular, começa pequeno para não cobrir a matrícula;
  const [fechado, setFechado] = useState(() => ls(FECHADO));
  const [pos, setPos] = useState(lerPos);
  const caixa = useRef<HTMLElement>(null);
  const pega = useRef<{ x: number; y: number; px: number; py: number; andou: boolean } | null>(null);
  const [solto, setSolto] = useState(false);
  /** Sempre inteiro na tela, abaixo do topo. */
  const dentro = (x: number, y: number) => {
    const b = caixa.current?.getBoundingClientRect(), w = b?.width ?? 300, h = b?.height ?? 60;
    return { x: Math.max(8, Math.min(window.innerWidth - w - 8, x)), y: Math.max(8, Math.min(window.innerHeight - h - 8, y)) };
  };
  useEffect(() => {
    const cabe = () => setPos((p) => { if (!p) return p; const n = dentro(p.x, p.y); return n.x === p.x && n.y === p.y ? p : n; });
    cabe(); window.addEventListener('resize', cabe);
    return () => window.removeEventListener('resize', cabe);
  }, [mini, view?.id]);

  if (!view || fechado === view.id) return null;
  const v = view;
  const mover = (x: number, y: number, salva = false) => { const n = dentro(x, y); setPos(n); if (salva) guardar(POS, JSON.stringify(n)); };
  const trocaMini = (m: boolean) => { setMini(m); guardar(MINI, m ? '1' : '0'); };
  const segura = {
    onPointerDown: (e: ReactPointerEvent) => {
      if (e.button !== 0 || !caixa.current || (e.target as HTMLElement).closest('.rw-x')) return;
      const b = caixa.current.getBoundingClientRect(); pega.current = { x: e.clientX, y: e.clientY, px: b.left, py: b.top, andou: false };
    },
    onPointerMove: (e: ReactPointerEvent) => {
      const p = pega.current; if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (!p.andou && Math.hypot(dx, dy) < 6) return;
      if (!p.andou) { p.andou = true; setSolto(true); try { caixa.current?.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } }
      mover(p.px + dx, p.py + dy);
    },
    onPointerUp: (e: ReactPointerEvent) => { const p = pega.current; if (p?.andou) { mover(p.px + e.clientX - p.x, p.py + e.clientY - p.y, true); setSolto(false); window.setTimeout(() => { pega.current = null; }, 0); } else pega.current = null; },
    onPointerCancel: () => { pega.current = null; setSolto(false); },
    // Arrastar termina em clique no navegador: esse clique não abre nada.
    onClickCapture: (e: ReactMouseEvent) => { if (pega.current?.andou) { e.stopPropagation(); e.preventDefault(); } },
  };
  const teclas = (e: ReactKeyboardEvent) => {
    const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (!d || !caixa.current) return;
    e.preventDefault(); const b = caixa.current.getBoundingClientRect(); mover(b.left + d[0], b.top + d[1], true);
  };
  const fechar = () => { setFechado(v.id); guardar(FECHADO, v.id); };

  return createPortal(
    <aside ref={caixa} className="rw" data-tone={v.tone} data-mini={mini} data-solto={solto} aria-label="Ronda em andamento" style={pos ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto' } : undefined} {...segura}>
      {mini ? (
        <button type="button" className="rw-pill" aria-label={`${v.label}: ${v.agent}, ${v.timer} ${v.legenda}. Expandir`} onClick={() => trocaMini(false)}><i aria-hidden /><b>{v.agent}</b><span>{v.timer}</span></button>
      ) : <>
        <header>
          <button type="button" className="rw-alca" aria-label="Mover o widget. Use as setas do teclado." onKeyDown={teclas}><GripVertical size={17} aria-hidden /></button>
          <span><i aria-hidden />{v.label}</span>
          <button type="button" className="rw-x" aria-label="Minimizar" title="Minimizar" onClick={() => trocaMini(true)}><Minus size={18} aria-hidden /></button>
          <button type="button" className="rw-x" aria-label="Fechar até o próximo agente assumir" title="Fechar até a próxima troca" onClick={fechar}><X size={18} aria-hidden /></button>
        </header>
        <button type="button" className="rw-corpo" aria-label={`${v.agent}, ${v.timer} ${v.legenda}. ${v.proximo ? `Próximo: ${v.proximo}. ` : ''}Abrir o Gestor de rondas`} onClick={() => navigate('/rondas')}>
          <b key={v.agent}>{v.agent}</b>
          <span className="rw-tempo"><strong>{v.timer}</strong>{v.legenda}</span>
          {v.parte !== undefined && <u aria-hidden><s style={{ transform: `scaleX(${Math.max(0, Math.min(1, v.parte))})` }} /></u>}
          <span className="rw-prox"><span>{v.proximo ? <>Próximo: <em>{v.proximo}</em></> : v.tone === 'live' ? 'Último da escala' : 'Primeiro da escala'}</span><ChevronRight size={18} aria-hidden /></span>
        </button>
      </>}
    </aside>, document.body,
  );
}
