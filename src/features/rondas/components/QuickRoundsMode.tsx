import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ClipboardEvent, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, CalendarClock, CheckCircle2, Gamepad2, History, Play, Plus, ShieldAlert, Dices, Trash2, Users, X } from 'lucide-react';
import { SorteioOverlay } from './SorteioOverlay';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { useAuth } from '@/contexts/AuthContext';
import { getServerDate, acreWallTimeToServerMs, syncServerTime } from '@/hooks/useServerTime';
import * as api from '../api';
import { buildQuickModeWindows } from './AgentScheduleTimeline';
import { ShareScheduleButton } from './ShareScheduleButton';
import { QuickRoundHero } from './QuickRoundHero';
import { RoundLogbook } from './RoundLogbook';
import { RoundRing } from './RoundRing';
import { MaqueteRonda } from '@/features/objetos3d/MaqueteRonda';
import { LinhaRonda } from '@/features/objetos3d/LinhaRonda';
import { UnidadeMini } from '@/features/objetos3d/UnidadeMini';
import { CANCEL_PHRASE, minuteOfDay, phraseOk, splitNames } from '../roundTools';
import { addLocalHistory, clearLocalHistory, fmtClockTime, fmtDuration, needsSeconds, readLocalHistory, type LocalHistoryRow } from '../quickSession';

/** Início/fim em "HH:mm" → duração em minutos. Vira o dia (fim < início) soma 24h. */
function diffMinutes(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let diff = (eh * 60 + em) - (sh * 60 + sm);
  if (diff <= 0) diff += 24 * 60;
  return diff;
}

const Jogos = lazy(() => import('@/features/jogos/Jogos').then((m) => ({ default: m.Jogos })));
const toMin = (hm: string) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
const toHm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Próxima ocorrência de "HH:mm" (fuso do Acre) a partir do relógio do
 * servidor — hoje, ou amanhã se já passou. Nunca usa a hora do dispositivo
 * (Seção 41): dispositivos com data/hora alterada não conseguem mentir
 * pro cronômetro de rondas. */
function nextOccurrence(hm: string): Date {
  const [h, m] = hm.split(':').map(Number);
  const todayMs = acreWallTimeToServerMs(h, m, 0);
  return new Date(todayMs <= getServerDate().getTime() ? acreWallTimeToServerMs(h, m, 1) : todayMs);
}

/** "HH:mm" aplicado ao dia de hoje (fuso do Acre, hora do servidor). */
function todayAt(hm: string): Date {
  const [h, m] = hm.split(':').map(Number);
  return new Date(acreWallTimeToServerMs(h, m, 0));
}

function fmtClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Tempo que a tela de conclusão fica visível antes de fechar sozinha. */
const AUTO_CLOSE_MS = 60_000;

/** Períodos mais usados na ronda. */
const PRESETS = [['22:00', '06:00'], ['19:00', '07:00'], ['00:00', '06:00']] as const;

interface QuickRoundsModeProps {
  unitId: string | null;
  unitName?: string | null;
  team: string | null;
  /** Avisa quem hospeda o painel se existe um rodízio esperando ou rodando
   * (mesmo sem cadastro/login) — usado pra travar o fechamento acidental da
   * janela/aba enquanto o Modo Rápido está ativo, do mesmo jeito que já
   * acontece para um turno estruturado. "done" não conta: a ronda já
   * terminou, só falta o cartão de conclusão fechar sozinho. */
  onSessionActiveChange?: (active: boolean) => void;
  /** Outras ferramentas do gestor, na coluna de conferência. */
  tools?: ReactNode;
}

interface Session {
  names: string[];
  startTime: string;
  endTime: string;
  durationMinutes: number;
  triggerAt: string; // ISO — quando o cronômetro efetivamente começa a contar
  phase: 'waiting' | 'running' | 'done';
  wasScheduled: boolean;
  finishedAt?: string; // ISO — setado quando phase vira 'done'
}

/**
 * Modo rápido: nomes digitados na hora, tempo dividido proporcionalmente,
 * cronômetro automático. Uma vez ativado (agora ou programado para um
 * horário), o estado é salvo no localStorage — sobrevive a refresh e só
 * libera a tela de configuração quando a programação termina ou é cancelada.
 */
export function QuickRoundsMode({ unitId, unitName, team, onSessionActiveChange, tools }: QuickRoundsModeProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const storageKey = `quick-rounds-session-${unitId ?? 'x'}-${team ?? 'x'}`;
  // Fica no aparelho mesmo fechando o navegador: uma ronda programada não pode sumir.
  const store = localStorage;

  const [names, setNames] = useState<string[]>(['', '']);
  // Sugestão inicial: o período de ronda mais usado.
  const [startTime, setStartTime] = useState('22:00');
  const [endTime, setEndTime] = useState('06:00');
  const savedRef = useRef(false);
  const load = (): Session | null => {
    try {
      const raw = store.getItem(storageKey) ?? sessionStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      return null;
    }
  };
  const [session, setSession] = useState<Session | null>(load);
  // Trocar de unidade ou de equipe mostra a ronda daquela unidade, sem apagar a outra.
  const shownKey = useRef(storageKey);
  useEffect(() => {
    if (shownKey.current === storageKey) return;
    shownKey.current = storageKey;
    savedRef.current = false;
    setSession(load());
  }); 
  const [, forceTick] = useState(0);
  const [confirmScheduleOpen, setConfirmScheduleOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelPhrase, setCancelPhrase] = useState('');

  const durationMinutes = diffMinutes(startTime, endTime);
  const activeNames = useMemo(() => names.map((n) => n.trim()).filter(Boolean), [names]);
  // Início e fim iguais viram 24h inteiras via diffMinutes (regra de "virou
  // o dia") — provavelmente um esquecimento de trocar o horário de término,
  // não uma escolha real. Avisa em vez de deixar passar quieto.
  const sameStartEnd = startTime === endTime;
  // Se "programar para HH:mm" já passou hoje, o rodízio só entra amanhã —
  // detecta isso ANTES de travar a programação (Seção "sem desfazer depois").
  const scheduleResolvesTomorrow = nextOccurrence(startTime).getTime() - todayAt(startTime).getTime() > 60_000;

  const historyQuery = useQuery({
    queryKey: ['quick-round-history', unitId, team],
    queryFn: () => api.listQuickRoundHistory(unitId, team),
    enabled: !!user,
  });
  // Logado: histórico registrado no banco. Visitante: últimos 4 só neste aparelho.
  const [localHistory, setLocalHistory] = useState<LocalHistoryRow[]>(() => readLocalHistory(unitId, team));
  useEffect(() => { setLocalHistory(readLocalHistory(unitId, team)); }, [unitId, team]);
  const history: Array<{ id: string; agent_names: string[]; started_at?: string; completed_at: string; duration_minutes?: number; per_agent_minutes?: number; team?: string | null }> =
    user ? (historyQuery.data ?? []) : localHistory;
  const [game, setGame] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [clearHistoryOpen, setClearHistoryOpen] = useState(false);

  const persist = (s: Session | null) => {
    setSession(s);
    try {
      if (s) store.setItem(storageKey, JSON.stringify(s));
      else { store.removeItem(storageKey); sessionStorage.removeItem(storageKey); }
    } catch { /* ignore */ }
  };

  // Cronômetro: 1 tick/s sempre que há sessão ativa (esperando, rodando ou concluída).
  useEffect(() => {
    if (!session) return;
    const iv = window.setInterval(() => forceTick((t) => t + 1), 1000);
    return () => window.clearInterval(iv);
  }, [session]);

  // Avisa quem hospeda o painel que há um rodízio esperando/rodando — mesmo
  // pra visitante sem login — pra travar o fechamento acidental da janela.
  useEffect(() => {
    const active = session != null && session.phase !== 'done';
    onSessionActiveChange?.(active);
    return () => onSessionActiveChange?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.phase]);

  // Ressincroniza o relógio do servidor ao montar e sempre que a aba volta
  // ao foco — garante que uma ronda ativa nunca fique presa a um desvio de
  // horário do dispositivo detectado enquanto a aba estava em segundo plano.
  useEffect(() => {
    void syncServerTime();
    const onFocus = () => { void syncServerTime(true); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const now = getServerDate().getTime();
  const triggerMs = session ? new Date(session.triggerAt).getTime() : 0;
  const isWaiting = session?.phase === 'waiting' && now < triggerMs;

  // Programado: assim que a hora chega, vira "running" sozinho.
  useEffect(() => {
    if (session?.phase === 'waiting' && now >= triggerMs) {
      persist({ ...session, phase: 'running' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  const sessionNames = session ? session.names : [];
  const perAgentMs = session ? (session.durationMinutes * 60_000) / sessionNames.length : 0;
  const totalMs = session ? session.durationMinutes * 60_000 : 0;
  const elapsedMs = session && session.phase === 'running' ? Math.max(0, now - triggerMs) : 0;
  const currentIndex = session && session.phase === 'running' ? Math.min(Math.floor(elapsedMs / perAgentMs), sessionNames.length - 1) : -1;
  const isDone = session?.phase === 'running' && elapsedMs >= totalMs;

  // Ao terminar o cronômetro, vira "done": some da tela de rodízio ativo e
  // mostra um cartão compacto de conclusão por 1 minuto antes de fechar
  // sozinha — dá tempo do supervisor ver que terminou sem travar a tela.
  useEffect(() => {
    if (!isDone || !session) return;
    persist({ ...session, phase: 'done', finishedAt: getServerDate().toISOString() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone]);

  // Salva o histórico assim que conclui — de forma discreta (não é um
  // registro definitivo: fica só pra consulta rápida e pode ser limpo).
  useEffect(() => {
    if (session?.phase !== 'done' || savedRef.current) return;
    savedRef.current = true;
    (async () => {
      if (user) {
        try {
          await api.saveQuickRoundHistory({
            unit_id: unitId, team, agent_names: session.names,
            duration_minutes: session.durationMinutes, per_agent_minutes: session.durationMinutes / session.names.length,
            started_at: session.triggerAt, created_by: user.id,
          });
          queryClient.invalidateQueries({ queryKey: ['quick-round-history', unitId, team] });
        } catch { /* segue mesmo se não conseguir salvar o histórico */ }
      } else {
        setLocalHistory(addLocalHistory(unitId, team, {
          team, agent_names: session.names, duration_minutes: session.durationMinutes,
          per_agent_minutes: session.durationMinutes / session.names.length,
          started_at: session.triggerAt, completed_at: getServerDate().toISOString(),
        }));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.phase]);

  const finishedMs = session?.finishedAt ? new Date(session.finishedAt).getTime() : 0;
  const closeInMs = session?.phase === 'done' ? Math.max(0, AUTO_CLOSE_MS - (now - finishedMs)) : 0;

  // Fecha sozinha 1 minuto depois de concluir.
  useEffect(() => {
    if (session?.phase !== 'done') return;
    if (closeInMs <= 0) {
      persist(null);
      setNames(['', '']);
      savedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.phase, closeInMs]);

  const [hover, setHover] = useState(-1);
  const focusLast = useRef(false);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const moveName = (i: number, d: -1 | 1) => setNames((prev) => { const n = [...prev]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });
  const [drawing, setDrawing] = useState<string[] | null>(null);
  // Colar "Ana, Beto, Caio" em um campo preenche um agente por nome.
  const pasteNames = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    const list = splitNames(e.clipboardData.getData('text'));
    if (list.length < 2) return;
    e.preventDefault();
    setNames((prev) => [...prev.slice(0, i), ...list, ...prev.slice(i + 1).filter((x) => x.trim())]);
  };
  const loadTeam = async () => {
    if (!unitId || !team) return;
    setLoadingTeam(true);
    try {
      const rows = await api.listUnitTeamAgents(unitId, team);
      if (rows.length) setNames(rows.map((r) => r.name)); else toast.info('Nenhum agente desta equipe cadastrado na unidade.');
    } catch { toast.error('Não foi possível carregar a equipe. Digite os nomes.'); }
    setLoadingTeam(false);
  };

  const addName = () => setNames((prev) => [...prev, '']);
  const removeName = (i: number) => setNames((prev) => prev.filter((_, idx) => idx !== i));
  const updateName = (i: number, value: string) => setNames((prev) => prev.map((n, idx) => (idx === i ? value : n)));

  const startSession = (mode: 'now' | 'scheduled') => {
    if (activeNames.length < 1) {
      toast.error('Informe o nome de pelo menos um agente.');
      return;
    }
    savedRef.current = false;
    const now = getServerDate();
    const typedStart = todayAt(startTime);

    if (mode === 'scheduled') {
      const triggerAt = nextOccurrence(startTime);
      persist({
        names: activeNames, startTime, endTime, durationMinutes,
        triggerAt: triggerAt.toISOString(), phase: 'waiting', wasScheduled: true,
      });
      toast.success(`Rodízio programado para as ${startTime}.`);
      return;
    }

    // "Iniciar agora": respeita o horário de início digitado, não o
    // instante do clique. Se o horário ainda não chegou, o sistema
    // INTERCEPTA o clique — em vez de ignorar o que foi digitado e começar
    // já (fora do horário programado), entra sozinho em contagem regressiva
    // até o primeiro quarto de hora, exatamente como "Programar" faria.
    // Se já passou, o rodízio nasce sabendo quanto tempo já se foi: os
    // agentes cujo pedaço já venceu aparecem concluídos, só o atual/futuros
    // ficam ativos.
    if (typedStart.getTime() > now.getTime()) {
      persist({
        names: activeNames, startTime, endTime, durationMinutes,
        triggerAt: typedStart.toISOString(), phase: 'waiting', wasScheduled: false,
      });
      toast.info(`O rodízio começa automaticamente às ${startTime}.`);
      return;
    }

    const backdatedMinutes = Math.round((now.getTime() - typedStart.getTime()) / 60_000);
    // O horário digitado já passou por completo hoje (ex.: 00:00 com o
    // relógio em 23h) — isso não é um erro do usuário, é ambiguidade de
    // dia: um turno que atravessa a madrugada (meia-noite até o dia
    // seguinte) naturalmente "já passou" se lido como hoje de manhã bem
    // cedo. Sem travar nada, reinterpreta pra próxima vez que esse horário
    // chega (essa madrugada/amanhã) e entra em contagem regressiva —
    // nunca bloqueia a criação da ronda.
    if (backdatedMinutes >= durationMinutes) {
      const nextStart = nextOccurrence(startTime);
      const isTomorrow = nextStart.getTime() - typedStart.getTime() > 60_000;
      persist({
        names: activeNames, startTime, endTime, durationMinutes,
        triggerAt: nextStart.toISOString(), phase: 'waiting', wasScheduled: false,
      });
      toast.info(`As ${startTime} de hoje já passaram — o rodízio vai começar sozinho às ${startTime}${isTomorrow ? ' de amanhã' : ''}.`);
      return;
    }
    persist({
      names: activeNames, startTime, endTime, durationMinutes,
      triggerAt: typedStart.toISOString(), phase: 'running', wasScheduled: false,
    });
    if (backdatedMinutes > 1) {
      toast.success(`Rodízio iniciado. ${backdatedMinutes} min já contados desde as ${startTime}.`);
    } else {
      toast.success('Rodízio iniciado.');
    }
  };

  const handleScheduleClick = () => {
    if (activeNames.length < 1) {
      toast.error('Informe o nome de pelo menos um agente.');
      return;
    }
    setConfirmScheduleOpen(true);
  };

  const confirmSchedule = () => {
    setConfirmScheduleOpen(false);
    startSession('scheduled');
  };

  const doCancel = () => {
    savedRef.current = true;
    persist(null);
    setCancelDialogOpen(false);
    setCancelPhrase('');
    toast.info('Rodízio cancelado. Nada foi salvo.');
  };

  const handleCancelClick = () => {
    setCancelPhrase('');
    setCancelDialogOpen(true);
  };

  // Parar o rodízio (aguardando ou em ronda) sempre exige reescrever a
  // frase — evita interromper a escala de todos por um toque sem querer.
  const requiresPhrase = session != null && session.phase !== 'done';
  const canConfirmCancel = !requiresPhrase || phraseOk(cancelPhrase);

  const handleClearHistory = async () => {
    if (!user) {
      clearLocalHistory(unitId, team);
      setLocalHistory([]);
      toast.success('Histórico deste aparelho apagado.');
      return;
    }
    try {
      await api.clearQuickRoundHistory(unitId, team);
      queryClient.invalidateQueries({ queryKey: ['quick-round-history', unitId, team] });
      toast.success('Histórico limpo.');
    } catch (e: any) {
      toast.error(e?.message ?? 'Não foi possível limpar o histórico.');
    }
  };

  const cancelDialog = (
    <AlertDialog open={cancelDialogOpen} onOpenChange={(v) => { setCancelDialogOpen(v); if (!v) setCancelPhrase(''); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-destructive" />
            {session?.phase === 'running' ? 'Parar o rodízio em andamento?' : 'Cancelar o rodízio programado?'}
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-3 text-left">
            {session?.phase === 'running' ? (
              <span className="block">
                O rodízio da equipe <strong className="text-foreground">{team}</strong> está em andamento
                ({sessionNames.length} agente{sessionNames.length !== 1 ? 's' : ''}). Parar agora interrompe o controle de tempo de
                todos os agentes escalados e não pode ser desfeito.
              </span>
            ) : (
              <span className="block">
                O rodízio programado para <strong className="text-foreground">{session?.startTime}</strong> ainda não começou.
                Ao parar, a programação é cancelada e nada fica salvo.
              </span>
            )}
            {requiresPhrase && (
              <span className="block space-y-1.5">
                <span className="block font-medium text-destructive">
                  Para confirmar, digite <strong>{CANCEL_PHRASE}</strong> abaixo:
                </span>
                <Input
                  autoFocus
                  value={cancelPhrase}
                  onChange={(e) => setCancelPhrase(e.target.value)}
                  placeholder={CANCEL_PHRASE}
                  className="h-9"
                />
              </span>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setCancelPhrase('')}>Voltar</AlertDialogCancel>
          <AlertDialogAction
            onClick={doCancel}
            disabled={!canConfirmCancel}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-40"
          >
            {session?.phase === 'waiting' ? 'Cancelar programação' : 'Parar ronda'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  // ---------- Aguardando horário programado: painel em destaque ----------
  if (session && isWaiting) {
    return (
      <>
        <QuickRoundHero
          team={team}
          unitName={unitName}
          names={sessionNames}
          phase="waiting"
          now={now}
          triggerMs={triggerMs}
          perAgentMs={perAgentMs}
          totalMs={totalMs}
          onStop={handleCancelClick}
        />
        {cancelDialog}
      </>
    );
  }

  // ---------- Concluída: cartão compacto por 1 minuto, depois fecha sozinha ----------
  if (session && session.phase === 'done') {
    return (
      <div className="gr-ended">
        <section className="gr-done">
          <CheckCircle2 size={34} aria-hidden />
          <div>
            <h2>Ronda concluída</h2>
            <p>{sessionNames.join(', ')}. Esta tela fecha em {fmtClock(closeInMs)}.</p>
          </div>
          <button type="button" className="gr-btn" onClick={() => { persist(null); setNames(['', '']); savedRef.current = false; }}>Montar nova ronda</button>
        </section>
        <RoundLogbook readOnly team={team} unit={unitName} names={sessionNames} triggerMs={triggerMs} perAgentMs={perAgentMs} agent="" />
      </div>
    );
  }

  // ---------- Rodando: painel em destaque com cronômetro e escala ----------
  if (session && session.phase === 'running') {
    return (
      <>
        <QuickRoundHero
          team={team}
          unitName={unitName}
          names={sessionNames}
          phase="running"
          now={now}
          triggerMs={triggerMs}
          perAgentMs={perAgentMs}
          totalMs={totalMs}
          onStop={handleCancelClick}
          actions={team ? (
            <ShareScheduleButton
              team={team}
              rangeStart={new Date(triggerMs)}
              rangeEnd={new Date(triggerMs + totalMs)}
              windows={buildQuickModeWindows(sessionNames, new Date(triggerMs), perAgentMs)}
            />
          ) : undefined}
        />
        {cancelDialog}
      </>
    );
  }

  // ---------- Configuração ----------
  const perAgentMsPreview = activeNames.length > 0 ? (durationMinutes * 60_000) / activeNames.length : 0;
  // Mapeia cada linha digitada (pode ter nome vazio) pro seu índice dentro
  // de `activeNames` — é o que determina a fatia de horário que ela ocupa.
  // Sem isso, o índice bruto de `names` desalinha assim que alguém apaga um
  // nome no meio da lista.
  let activeCursor = 0;
  const rowWindow = (name: string): { start: Date; end: Date } | null => {
    if (!name.trim() || durationMinutes <= 0 || perAgentMsPreview <= 0) return null;
    const idx = activeCursor++;
    const base = todayAt(startTime).getTime() + idx * perAgentMsPreview;
    return { start: new Date(base), end: new Date(base + perAgentMsPreview) };
  };
  const fmtRowTime = (d: Date) => fmtClockTime(d.getTime(), needsSeconds(perAgentMsPreview));
  const total = durationMinutes * 60_000;
  const shownSlice = hover >= 0 && hover < activeNames.length ? hover : -1;
  const slotOf = (i: number) => { const b = todayAt(startTime).getTime() + i * perAgentMsPreview; return `${fmtRowTime(new Date(b))} às ${fmtRowTime(new Date(b + perAgentMsPreview))}`; };

  return (
    <div className="gr-build">
      <section className="gr-panel gr-who dv" aria-label="Divisor de ronda">
        <header className="gr-card-h">
          <h2>Divisor de ronda</h2>
          <p className="dv-conta"><b>{fmtDuration(total)}</b> de ronda{activeNames.length > 0 && <>, <b>{fmtDuration(perAgentMsPreview)}</b> para cada</>}</p>
        </header>
        <div className="dv-hora">
          <div className="gr-times">
            <label>Início<input type="time" value={startTime} onChange={(e) => e.target.value && setStartTime(e.target.value)} aria-label="Horário de início do rodízio" /></label>
            <label>Fim<input type="time" value={endTime} onChange={(e) => e.target.value && setEndTime(e.target.value)} aria-label="Horário de término do rodízio" /></label>
          </div>
          <div className="gr-presets" role="group" aria-label="Horários prontos">
            {PRESETS.map(([a, b]) => (
              <button key={a + b} type="button" aria-pressed={startTime === a && endTime === b} onClick={() => { setStartTime(a); setEndTime(b); }}>{a.slice(0, 2)}h às {b.slice(0, 2)}h</button>
            ))}
          </div>
        </div>
        {activeNames.length > 0
          ? <LinhaRonda nomes={activeNames} inicio={toMin(startTime)} duracao={durationMinutes} feito={0} andando={false} falta="" ativo={shownSlice} aoPassar={setHover} />
          : <p className="dv-vazio">Digite os nomes e o horário é dividido por igual entre os agentes.</p>}
        <header className="gr-card-h dv-ag">
          <h3>Agentes{activeNames.length > 0 && <span className="gr-count" key={activeNames.length}>{activeNames.length}</span>}</h3>
          <div>
            {user && <button type="button" className="gr-mini" onClick={() => void loadTeam()} disabled={loadingTeam}><Users size={16} aria-hidden />{loadingTeam ? 'Carregando…' : 'Trazer equipe'}</button>}
            <button type="button" className="gr-mini gr-draw" onClick={() => setDrawing(activeNames)} disabled={activeNames.length < 2} title="O sistema sorteia a ordem ao acaso"><Dices size={18} aria-hidden />Sortear ordem</button>
          </div>
        </header>
        {drawing && <SorteioOverlay names={drawing} slots={drawing.map((_, i) => slotOf(i))} onDone={(order) => { setNames(order); setDrawing(null); }} onCancel={() => setDrawing(null)} />}
        {activeNames.length > 1 && <p className="gr-draw-hint">Quer decidir sem escolha de ninguém? <b>Sortear ordem</b> deixa o sistema definir ao acaso quem fica em cada horário.</p>}
        <ol className="gr-agents gr-scroll">
          {names.map((name, i) => {
            const win = rowWindow(name);
            const idx = names.slice(0, i).filter((x) => x.trim()).length;
            return (
              <li key={i} data-hot={!!win && idx === shownSlice} onMouseEnter={() => win && setHover(idx)} onMouseLeave={() => setHover(-1)}>
                <span className="gr-pos" data-on={!!win}>{i + 1}</span>
                <span className="gr-agent">
                  <input value={name} onChange={(e) => updateName(i, e.target.value)} onPaste={(e) => pasteNames(i, e)} onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) { e.preventDefault(); if (i === names.length - 1) { addName(); focusLast.current = true; } else (e.currentTarget.closest('li')?.nextElementSibling?.querySelector('input') as HTMLInputElement | null)?.focus(); } }} ref={i === names.length - 1 ? (el) => { if (el && focusLast.current) { focusLast.current = false; el.focus(); } } : undefined} placeholder={i === 0 ? 'Nome ou lista' : 'Nome do agente'} aria-label={`Agente ${i + 1}`} />
                  {win && <span className="gr-num">{fmtRowTime(win.start)} às {fmtRowTime(win.end)}</span>}
                </span>
                <button type="button" className="gr-ico" aria-label={`Subir agente ${i + 1}`} disabled={i === 0} onClick={() => moveName(i, -1)}><ArrowUp size={17} /></button>
                <button type="button" className="gr-ico" aria-label={`Descer agente ${i + 1}`} disabled={i === names.length - 1} onClick={() => moveName(i, 1)}><ArrowDown size={17} /></button>
                <button type="button" className="gr-ico" aria-label={`Remover agente ${i + 1}`} disabled={names.length < 2} onClick={() => removeName(i)}><X size={17} /></button>
              </li>
            );
          })}
        </ol>
        <button type="button" className="gr-add" onClick={() => { addName(); focusLast.current = true; }}><Plus size={18} aria-hidden />Adicionar agente</button>
      </section>

      <section className="gr-panel gr-check" aria-label="Conferência">
        <UnidadeMini unidade={unitName} descricao="Arraste os marcos para mudar o horário ou toque em Simular para ver a ronda.">
          <MaqueteRonda
            rotulo="Maquete da unidade em um relógio de 24 horas. Os horários também podem ser digitados no divisor de ronda."
            inicio={toMin(startTime)} duracao={durationMinutes} nomes={activeNames} ativo={shownSlice} agora={Math.floor(minuteOfDay(now))} unidade={unitName}
            aoHorario={(a, b) => { setStartTime(toHm(a)); setEndTime(toHm(b)); }} aoPassar={setHover}
            aoTrocar={(de, para) => { const n = [...activeNames]; n.splice(para, 0, ...n.splice(de, 1)); setNames(n); }}
            reserva={(
          <RoundRing start={toMin(startTime)} duration={durationMinutes} now={minuteOfDay(now)} count={activeNames.length} active={shownSlice} onHover={setHover} onChange={(a, b) => { setStartTime(toHm(a)); setEndTime(toHm(b)); }} label={activeNames.length ? `${activeNames.length} agentes, ${fmtDuration(perAgentMsPreview)} para cada` : 'Aguardando os nomes'}>
            {shownSlice >= 0 ? (
              <><b className="gr-mid">{activeNames[shownSlice]}</b><span>{slotOf(shownSlice)}</span></>
            ) : (
              <><b className="gr-big">{fmtDuration(total)}</b><span>de ronda</span></>
            )}
          </RoundRing>
            )} />
        </UnidadeMini>
        <h2>Conferência</h2>
        <dl>
          <div><dt>Período</dt><dd>{startTime} às {endTime}</dd></div>
          <div><dt>Cada agente</dt><dd key={perAgentMsPreview}>{activeNames.length ? fmtDuration(perAgentMsPreview) : 'Falta informar'}</dd></div>
          <div><dt>Começa</dt><dd>{activeNames[0] ?? 'Falta informar'}</dd></div>
          <div><dt>Encerra</dt><dd>{activeNames[activeNames.length - 1] ?? 'Falta informar'}</dd></div>
        </dl>
        {sameStartEnd && <p className="gr-warn">Início e fim iguais: a ronda vai durar 24 horas.</p>}
        <div className="gr-check-tools">
          {tools}
          <button type="button" className="gr-tool" onClick={() => setGame(true)}><Gamepad2 size={19} aria-hidden />Jogos do plantão</button>
          <button type="button" className="gr-tool" onClick={() => setHistoryOpen(true)}><History size={19} aria-hidden />Últimas rondas</button>
        </div>
        <div className="gr-partida">
          <button type="button" className="gr-btn gr-prog" data-ready={activeNames.length > 0} onClick={handleScheduleClick}><CalendarClock size={22} aria-hidden /><span>Programar<small>Começa às {startTime}</small></span></button>
          <button type="button" className="gr-btn gr-go" data-ready={activeNames.length > 0} onClick={() => startSession('now')}><Play size={19} fill="currentColor" aria-hidden />Iniciar ronda</button>
        </div>
      </section>

      <AlertDialog open={confirmScheduleOpen} onOpenChange={setConfirmScheduleOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-destructive" />
              Confirmar programação
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 text-left">
              <span className="block">
                Ao confirmar, o rodízio de <strong className="text-foreground">{activeNames.length} agente{activeNames.length > 1 ? 's' : ''}</strong> fica travado para iniciar{' '}
                <strong className="text-foreground">{scheduleResolvesTomorrow ? 'amanhã' : 'hoje'} às {startTime}</strong> e rodar sozinho até {endTime}.
              </span>
              {scheduleResolvesTomorrow && (
                <span className="block text-warning">
                  As {startTime} de hoje já passaram — por isso a programação só entra amanhã. Se não era essa a intenção, ajuste o horário antes de confirmar.
                </span>
              )}
              <span className="block font-medium text-destructive">
                Para mudar o horário depois, será preciso cancelar a programação digitando a frase de confirmação.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar e revisar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmSchedule} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Confirmar e travar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {game && <Suspense fallback={null}><Jogos overlay onClose={() => setGame(false)} /></Suspense>}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="gr gr-hist">
          <DialogTitle>Últimas rondas</DialogTitle>
          <DialogDescription>{user ? 'Rondas concluídas pela equipe.' : 'Só neste aparelho, as 4 mais recentes.'}</DialogDescription>
          <header>
            {history.length > 0 && <button type="button" className="gr-mini" onClick={() => setClearHistoryOpen(true)}><Trash2 size={16} aria-hidden />Limpar</button>}
          </header>
          {history.length === 0 ? (
            <p className="gr-empty">As rondas concluídas aparecem aqui.</p>
          ) : (
            <ul>
              {history.map((h) => {
                const a = new Date(h.started_at ?? h.completed_at).getTime();
                const b = h.duration_minutes ? a + h.duration_minutes * 60_000 : new Date(h.completed_at).getTime();
                return (
                  <li key={h.id}>
                    <b>{new Date(a).toLocaleDateString('pt-BR', { timeZone: 'America/Rio_Branco', day: '2-digit', month: 'short' }).replace('.', '')}</b>
                    <span>{h.agent_names.join(', ')}</span>
                    <span className="gr-num">{fmtClockTime(a)} às {fmtClockTime(b)}</span>
                  </li>
                );
              })}
            </ul>
          )}
          <AlertDialog open={clearHistoryOpen} onOpenChange={setClearHistoryOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Limpar o histórico de rodízios?</AlertDialogTitle>
                <AlertDialogDescription>
                  {user
                    ? 'Os rodízios registrados desta equipe serão apagados do sistema. Essa ação não pode ser desfeita.'
                    : 'Os últimos rodízios guardados neste aparelho serão apagados. Essa ação não pode ser desfeita.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Voltar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => { void handleClearHistory(); }}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Limpar histórico
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </DialogContent>
      </Dialog>
    </div>
  );
}
