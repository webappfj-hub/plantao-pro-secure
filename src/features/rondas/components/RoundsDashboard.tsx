import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { WifiOff, Clock3, Sun, Moon, Users, Building2, MapPin, UserCheck, SplitSquareHorizontal, ShieldOff, CalendarPlus, CalendarClock, CalendarDays, Hourglass, UserPlus, Search, Loader2, ShieldCheck, RadioTower, Square, ShieldAlert, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAgentProfile } from '@/hooks/useAgentProfile';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { RoundCompletionCelebration, type RoundCompletionStats } from './RoundCompletionCelebration';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CANCEL_PHRASE, phraseOk } from '../roundTools';
import { BrasaoSentinela } from '@/components/BrasaoSentinela';
import { getServerDate, useServerClockParts, parseAcreDateTimeLocal, formatAcreDateTimeLocal } from '@/hooks/useServerTime';
import { teamPosters, getTeamColors, getTeamEmblem } from '@/lib/teamAssets';
import { useLowMotion } from '@/hooks/useLowMotion';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { QuickRoundsMode } from './QuickRoundsMode';
import * as api from '../api';
import { useRoundTimer, formatClock } from '../useRoundTimer';
import { RoundTimer } from './RoundTimer';
import { RoundControls } from './RoundControls';
import { RoundMetrics } from './RoundMetrics';
import { RoundTimeline } from './RoundTimeline';
import { AgentScheduleTimeline, buildAgentWindows } from './AgentScheduleTimeline';
import { ShareScheduleButton } from './ShareScheduleButton';
import { TimeDistributionDonut } from './TimeDistributionDonut';
import { RoundAgentList } from './RoundAgentList';
import { IncidentDialog } from './IncidentDialog';
import { ShiftDivider } from './ShiftDivider';
import { RoundHistory } from './RoundHistory';
import { enqueuePatrolAction, flushPatrolQueue, getQueueLength } from '../offlineQueue';
import type { PatrolSlot } from '../types';
import { UnitSwitcher } from '@/components/UnitSwitcher';
import { defaultTeamFor, unitFromName, useUnit } from '@/lib/unitTheme';
import { readQuickSession } from '../quickSession';
import { RoundsCommandCenter as RondasHero } from './RoundsCommandCenter';
import { ScheduleEditor } from './ScheduleEditor';
import { useServerTime } from '@/hooks/useServerTime';
import { getDutyTeam } from '@/lib/dutyTeam';

/**
 * Identidade do dispositivo do visitante sem login — gerada uma vez e
 * guardada no localStorage (nunca depende de conta/login). É o que garante
 * que a ronda avulsa de um visitante nunca "generaliza": cada aparelho só
 * enxerga e mexe no turno que ele mesmo criou, nunca o de outro visitante
 * nem o turno real de uma equipe autenticada (ver getActiveShift em api.ts).
 */
const GUEST_DEVICE_KEY = 'plantaopro_guest_device_id_v1';
function getGuestDeviceId(): string {
  try {
    let id = localStorage.getItem(GUEST_DEVICE_KEY);
    if (!id) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(GUEST_DEVICE_KEY, id);
    }
    return id;
  } catch {
    return `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

interface RoundsDashboardProps {
  /** Avisa quem hospeda o painel (ex.: o modal da home) se existe um turno
   * ativo — usado para travar o fechamento acidental do Gestor de Rondas
   * enquanto uma ronda está em andamento, mesmo para visitantes sem login. */
  onShiftActiveChange?: (active: boolean) => void;
}

/**
 * Central operacional de rondas. Hierarquia visual (Seção 20/53):
 * ronda atual > timer > próximas > timeline > agentes > ocorrências > KPIs.
 */
export function RoundsDashboard({ onShiftActiveChange }: RoundsDashboardProps = {}) {
  const { lowMotion } = useLowMotion();
  const { agent } = useAgentProfile();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [incidentOpen, setIncidentOpen] = useState(false);
  const [dividerOpen, setDividerOpen] = useState(false);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);
  const [endingShift, setEndingShift] = useState(false);
  const [endPhrase, setEndPhrase] = useState('');
  const [celebrationStats, setCelebrationStats] = useState<RoundCompletionStats | null>(null);
  const [isOnline, setIsOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [pendingCount, setPendingCount] = useState(() => getQueueLength());
  // Rodízio do Modo Rápido (ronda avulsa) esperando ou rodando — não gera
  // um `patrol_shift`, então precisa do próprio sinal pra travar o
  // fechamento acidental da janela (mesmo sem login).
  const [quickRoundActive, setQuickRoundActive] = useState(false);

  // Allow manual team/unit selection for unauthenticated users. Persistido
  // no localStorage (por dispositivo, igual ao guest_device_id): sem isso,
  // qualquer remontagem do painel (fechar/reabrir o modal, trocar de aba)
  // esquecia a equipe/unidade escolhida e voltava pro padrão fixo — a ronda
  // real (de outra equipe) continuava ativa no banco, mas sumia da tela,
  // dando a impressão de que "o sistema reiniciou".
  const GUEST_UNIT_KEY = 'plantaopro_guest_unit_v1';
  const [guestUnitId, setGuestUnitIdState] = useState<string | null>(() => {
    try { return localStorage.getItem(GUEST_UNIT_KEY) || 'dd77c458-92fb-49e2-819d-7a32288cc390'; } catch { return 'dd77c458-92fb-49e2-819d-7a32288cc390'; }
  });
  const setGuestUnitId = (v: string | null) => {
    setGuestUnitIdState(v);
    try { if (v) localStorage.setItem(GUEST_UNIT_KEY, v); } catch { /* ignore */ }
  };

  const flushQueue = async () => {
    const { synced, remaining } = await flushPatrolQueue({
      start: api.startSlot, pause: api.pauseSlot, resume: api.resumeSlot, complete: api.completeSlot,
      extend: (slotId, minutes) => api.extendSlot(slotId, minutes),
    });
    setPendingCount(remaining);
    if (synced > 0) {
      toast.success(`${synced} ação${synced > 1 ? 'ões' : ''} sincronizada${synced > 1 ? 's' : ''}.`);
      queryClient.invalidateQueries({ queryKey: ['patrol-slots'] });
      queryClient.invalidateQueries({ queryKey: ['patrol-metrics'] });
    }
  };

  useEffect(() => {
    const on = () => { setIsOnline(true); void flushQueue(); };
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    void flushQueue();
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Visitante: a unidade é a do tema escolhido, casada pelo nome com o cadastro.
  const themeUnit = useUnit();
  const unitsQuery = useQuery({ queryKey: ['units-picker'], queryFn: () => api.listUnitsForPicker(), enabled: !user });
  const unitsForPicker = unitsQuery.data ?? [];
  const themedId = unitsForPicker.find((u) => unitFromName(u.name)?.slug === themeUnit.slug)?.id;
  useEffect(() => { if (themedId) setGuestUnitId(themedId); }, [themedId]);
  const unitId = agent?.unit_id ?? guestUnitId ?? null;
  // A equipe é sempre a de plantão do turno (07h–07h) — ninguém escolhe. Se
  // uma ronda já está ativa quando o turno vira, a equipe fica travada nela
  // até a ronda terminar (senão a ronda em andamento sumiria da tela) e só
  // então volta a acompanhar a equipe do dia.
  const dutyTeam: string = getDutyTeam(useServerTime(60_000)).team;
  // Guardada no aparelho: reabrir depois das 07:00 não pode perder a ronda da equipe anterior.
  const LOCK_KEY = 'plantaopro_round_team_v1';
  const [lockedTeam, setLockedTeam] = useState<string | null>(() => { try { const [u, t] = (localStorage.getItem(LOCK_KEY) ?? '').split('|'); return u === unitId ? t || null : null; } catch { return null; } });
  // Feijó acompanha a escala real; as demais unidades começam na equipe Charlie.
  const unitSlug = unitFromName(agent?.unit?.name)?.slug ?? themeUnit.slug;
  const baseTeam = defaultTeamFor(unitSlug, dutyTeam);
  const team: string = lockedTeam ?? baseTeam;

  // Só existe para visitante sem login — um agente autenticado nunca usa
  // isolamento por dispositivo, sua ronda é sempre a da equipe (compartilhada).
  const guestDeviceId = useMemo(() => (user ? null : getGuestDeviceId()), [user]);

  const shiftQuery = useQuery({
    queryKey: ['patrol-shift', unitId, team, guestDeviceId],
    queryFn: () => api.getActiveShift(unitId!, team!, guestDeviceId),
    enabled: !!unitId && !!team,
    refetchInterval: 30_000,
    // Mantém o conteúdo da equipe anterior visível enquanto busca a nova
    // — sem isso, trocar de equipe piscava a tela inteira pro esqueleto
    // de carregamento a cada clique, mesmo numa conexão rápida.
    placeholderData: keepPreviousData,
  });
  const shift = shiftQuery.data ?? null;
  useEffect(() => {
    if (!unitId || shiftQuery.isPending || shiftQuery.isPlaceholderData) return;
    const quick = readQuickSession(unitId, team);
    const lock = shift || (quick && quick.phase !== 'done') ? team : null;
    setLockedTeam(lock);
    try { if (lock) localStorage.setItem(LOCK_KEY, `${unitId}|${lock}`); else localStorage.removeItem(LOCK_KEY); } catch { /* segue só em memória */ }
  }, [shift, team, unitId, quickRoundActive, shiftQuery.isPending, shiftQuery.isPlaceholderData]);

  // Existe alguma ronda em andamento — turno estruturado OU Modo Rápido.
  const hasActiveRound = !!shift || quickRoundActive;
  // Inclui a EDIÇÃO em andamento (form de criar turno ou dividir/reprogramar
  // aberto) — sem isso, o modal da home fechava livre (clique fora, Esc, X)
  // enquanto ainda não existia turno salvo, descartando tudo o que o
  // visitante estava preenchendo. Dava a impressão de "o sistema reiniciou".
  const isBusyWithRound = hasActiveRound || dividerOpen;

  // Reporta pra fora (o modal da home usa isso pra travar o botão de fechar
  // e pedir confirmação) — mesmo sem login, mesmo sendo ronda avulsa.
  useEffect(() => {
    onShiftActiveChange?.(isBusyWithRound);
    return () => onShiftActiveChange?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBusyWithRound]);

  // Trava o fechamento da PRÓPRIA ABA/JANELA do navegador (não só o modal
  // interno) enquanto há ronda em andamento — recarregar ou fechar a aba
  // sem querer não pode simplesmente descartar o acompanhamento. O texto do
  // `returnValue` é ignorado pelos navegadores modernos (mostram sempre a
  // mensagem padrão do próprio sistema), mas é obrigatório setar algo pra
  // acionar o aviso nativo de "Sair do site?".
  useEffect(() => {
    if (!isBusyWithRound) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
      return '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isBusyWithRound]);

  const slotsQuery = useQuery({
    queryKey: ['patrol-slots', shift?.id],
    queryFn: () => api.listShiftSlots(shift!.id),
    enabled: !!shift?.id,
    refetchInterval: 15_000,
    placeholderData: keepPreviousData,
  });
  const slots = slotsQuery.data ?? [];

  const agentsQuery = useQuery({
    queryKey: ['patrol-agents', shift?.id],
    queryFn: () => api.listShiftAgents(shift!.id),
    enabled: !!shift?.id,
  });
  const shiftAgents = agentsQuery.data ?? [];

  const sectorsQuery = useQuery({
    queryKey: ['patrol-sectors', unitId],
    queryFn: () => api.listSectors(unitId!),
    enabled: !!unitId,
  });
  const sectors = sectorsQuery.data ?? [];

  const unitName = agent?.unit?.name ?? unitsForPicker.find((u) => u.id === unitId)?.name ?? null;

  // Programações recorrentes criadas no Admin (scheduled_rounds) — só fazem
  // sentido oferecer quando não há turno ativo ainda para a equipe.
  const scheduledQuery = useQuery({
    queryKey: ['scheduled-rounds', unitId, team],
    queryFn: () => api.listScheduledRounds(unitId!, team!),
    enabled: !!unitId && !!team && !shiftQuery.data,
  });
  const scheduledRounds = scheduledQuery.data ?? [];
  const [scheduledOpen, setScheduledOpen] = useState(false);
  const [activatingId, setActivatingId] = useState<string | null>(null);

  const handleActivateScheduled = async (row: api.ScheduledRoundRow) => {
    if (!unitId || !team) return;
    setActivatingId(row.id);
    try {
      await api.activateScheduledRound(row, team, user?.id ?? null, guestDeviceId);
      await shiftQuery.refetch();
      toast.success(`Turno "${row.name}" ativado a partir da programação.`);
    } catch (e: any) {
      toast.error(e?.message ?? 'Não foi possível ativar essa programação.');
    } finally {
      setActivatingId(null);
    }
  };

  const metricsQuery = useQuery({
    queryKey: ['patrol-metrics', shift?.id],
    queryFn: () => api.getMetrics(shift!.id),
    enabled: !!shift?.id,
    refetchInterval: 20_000,
  });
  const metrics = metricsQuery.data ?? { total_slots: 0, completed_slots: 0, pending_slots: 0, late_slots: 0, open_incidents: 0, coverage_pct: 0 };

  // Realtime: reflete ações de outros agentes/supervisores imediatamente.
  useEffect(() => {
    if (!shift?.id) return;
    const channel = supabase
      .channel(`patrol-slots-${shift.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'patrol_slots', filter: `shift_id=eq.${shift.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['patrol-slots', shift.id] });
        queryClient.invalidateQueries({ queryKey: ['patrol-metrics', shift.id] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'patrol_incidents', filter: `unit_id=eq.${unitId}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['patrol-metrics', shift.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [shift?.id, unitId, queryClient]);

  // Marca slots atrasados periodicamente (não é cron de banco, é polling leve do cliente).
  useEffect(() => {
    if (!shift?.id) return;
    const iv = window.setInterval(() => {
      api.markLateSlots(shift.id).then(() => queryClient.invalidateQueries({ queryKey: ['patrol-slots', shift.id] })).catch(() => {});
    }, 30_000);
    return () => window.clearInterval(iv);
  }, [shift?.id, queryClient]);

  const agentMetaById = useMemo(
    () => new Map(shiftAgents.map((a) => [a.agent_id, { name: a.agent?.name ?? 'Agente', avatarUrl: a.agent?.avatar_url }])),
    [shiftAgents],
  );
  const agentWindows = useMemo(
    () => buildAgentWindows(slots, (id) => (id ? agentMetaById.get(id) ?? { name: 'Agente' } : { name: 'Sem agente' })),
    [slots, agentMetaById],
  );

  const currentAgentSlot = useMemo(
    () => slots.find((s) => s.agent_id === agent?.id && (s.status === 'active' || s.status === 'late' || s.status === 'incident')) ?? null,
    [slots, agent?.id],
  );
  const timer = useRoundTimer(currentAgentSlot);

  // Qualquer agente da equipe em ronda agora — não só o do usuário logado
  // (que pode nem estar vinculado a um agente, caso de visitante). Alimenta
  // o destaque "Agente em ronda agora" no topo do painel. Com mais de um
  // simultâneo (estratégia rotativa/blocos raramente sobrepõe), mostra o
  // que começou primeiro.
  const activePatrolSlot = useMemo(() => {
    const active = slots.filter((s) => s.status === 'active' && s.agent_id);
    if (active.length === 0) return null;
    return active.reduce((earliest, s) => (
      new Date(s.started_at ?? s.scheduled_start).getTime() < new Date(earliest.started_at ?? earliest.scheduled_start).getTime() ? s : earliest
    ));
  }, [slots]);
  const activePatrolTimer = useRoundTimer(activePatrolSlot);

  const invalidateAll = () => {
    if (!shift?.id) return;
    queryClient.invalidateQueries({ queryKey: ['patrol-slots', shift.id] });
    queryClient.invalidateQueries({ queryKey: ['patrol-metrics', shift.id] });
    queryClient.invalidateQueries({ queryKey: ['patrol-agents', shift.id] });
  };

  const handleRemoveShiftAgent = async (agentId: string) => {
    if (!shift?.id) return;
    try {
      await api.removeShiftAgent(shift.id, agentId);
      invalidateAll();
      toast.success('Agente removido da ronda.');
    } catch (e: any) {
      toast.error(e?.message ?? 'Não foi possível remover o agente.');
    }
  };

  const handleAddSupportAgent = async (agentId: string) => {
    if (!shift?.id) return;
    try {
      await api.addSupportAgentToShift(shift.id, agentId);
      invalidateAll();
      toast.success('Agente de apoio (BH) escalado.');
    } catch (e: any) {
      toast.error(e?.message ?? 'Não foi possível escalar o agente de apoio.');
    }
  };

  const handleStart = async (slot: PatrolSlot) => {
    try { await api.startSlot(slot.id); invalidateAll(); }
    catch (e: any) { toast.error(e?.message ?? 'Não foi possível iniciar a ronda.'); }
  };
  /** Se a rede falhar, a ação entra na fila offline em vez de ser perdida
   * (Seção 39) — nunca finge sucesso: o toast deixa claro que ficou pendente. */
  const runOrQueue = async (
    action: Parameters<typeof enqueuePatrolAction>[0],
    fn: () => Promise<unknown>,
    pendingMsg: string,
  ) => {
    try {
      await fn();
      invalidateAll();
    } catch (e: any) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        enqueuePatrolAction(action);
        setPendingCount(getQueueLength());
        toast.warning(pendingMsg + ' Sem conexão — será enviado quando a rede voltar.');
      } else {
        toast.error(e?.message ?? 'Ação não concluída.');
      }
    }
  };

  const handlePause = async () => {
    if (!currentAgentSlot) return;
    await runOrQueue({ type: 'pause', slotId: currentAgentSlot.id }, () => api.pauseSlot(currentAgentSlot.id), 'Pausa registrada localmente.');
  };
  const handleResume = async () => {
    if (!currentAgentSlot) return;
    await runOrQueue({ type: 'resume', slotId: currentAgentSlot.id }, () => api.resumeSlot(currentAgentSlot.id), 'Retomada registrada localmente.');
  };
  const handleComplete = async () => {
    if (!currentAgentSlot) return;
    await runOrQueue({ type: 'complete', slotId: currentAgentSlot.id }, async () => {
      await api.completeSlot(currentAgentSlot.id);
      toast.success('Ronda finalizada.');
    }, 'Finalização registrada localmente.');
  };
  const handleExtend = async () => {
    if (!currentAgentSlot) return;
    await runOrQueue({ type: 'extend', slotId: currentAgentSlot.id, minutes: 5 }, () => api.extendSlot(currentAgentSlot.id, 5), 'Extensão registrada localmente.');
  };
  const handleIncident = async (input: { type: string; severity: any; description: string }) => {
    if (!unitId) return;
    await api.createIncident({ slot_id: currentAgentSlot?.id ?? null, unit_id: unitId, agent_id: agent?.id ?? null, ...input });
    invalidateAll();
    toast.success('Ocorrência registrada.');
  };

  const handleConfirmEndShift = async () => {
    if (!shift) return;
    setEndingShift(true);
    try {
      const start = new Date(shift.start_at);
      const now = getServerDate();
      const totalMin = Math.max(1, Math.round((now.getTime() - start.getTime()) / 60_000));
      const h = Math.floor(totalMin / 60);
      const m = totalMin % 60;
      await api.closeShift(shift.id);
      setEndConfirmOpen(false);
      setCelebrationStats({
        team: shift.team,
        totalSlots: metrics.total_slots,
        completedSlots: metrics.completed_slots,
        coveragePct: metrics.coverage_pct,
        durationLabel: h > 0 ? `${h}h${m > 0 ? `${m}min` : ''}` : `${m}min`,
      });
      queryClient.invalidateQueries({ queryKey: ['patrol-shift', unitId, team, guestDeviceId] });
    } catch (e: any) {
      toast.error(e?.message ?? 'Não foi possível encerrar a ronda.');
    } finally {
      setEndingShift(false);
    }
  };

  // Ronda encerrada agora mesmo — mostra a celebração ANTES de checar
  // qualquer outra coisa (turno/loading), pois assim que `closeShift`
  // resolve, o refetch já pode ter apagado `shift` — sem essa checagem no
  // topo, a tela de conclusão seria desmontada antes do usuário lê-la.
  if (celebrationStats) {
    return (
      <RoundCompletionCelebration
        open
        onClose={() => setCelebrationStats(null)}
        stats={celebrationStats}
      />
    );
  }

  if (!unitId || !team) {
    // For authenticated users without profile link
    if (user) {
      return <p className="p-6 text-sm text-muted-foreground">Vincule seu perfil a uma unidade e equipe para usar o Gestor de Rondas.</p>;
    }
    // Guest users see a banner with quick team/unit switcher (non-blocking)
    // Already has defaults, so we show the dashboard with optional override
  }

  if (shiftQuery.isLoading) {
    return (
      <div className="rounds-dashboard gr">
        <RondasHero team={team} unitName={unitName} />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  if (!shift) {
    return (
      <div className="rounds-dashboard gr gr-fit">
        <RondasHero team={team} unitName={unitName} unitControl={user || quickRoundActive ? undefined : <UnitSwitcher />} />

        <CreateShiftDialog open={dividerOpen} onOpenChange={setDividerOpen} unitId={unitId} team={team} createdBy={user?.id ?? null} guestDeviceId={guestDeviceId} onCreated={() => shiftQuery.refetch()} />

        <QuickRoundsMode
          unitId={unitId} unitName={unitName} team={team} onSessionActiveChange={setQuickRoundActive}
          tools={<>
            <button type="button" className="gr-tool" onClick={() => setDividerOpen(true)}><CalendarPlus size={19} aria-hidden />Turno com setores</button>
            {scheduledRounds.length > 0 && <button type="button" className="gr-tool" onClick={() => setScheduledOpen(true)}><CalendarClock size={19} aria-hidden />Programações da unidade ({scheduledRounds.length})</button>}
          </>}
        />

        <Dialog open={scheduledOpen} onOpenChange={setScheduledOpen}>
          <DialogContent>
            <DialogTitle>Programações da unidade</DialogTitle>
            <DialogDescription>Cadastradas pela administração. Ative a do plantão de hoje.</DialogDescription>
            <ul className="gr-prog">
              {scheduledRounds.map((row) => (
                <li key={row.id}>
                  <div><b>{row.name}</b><span>{row.round_start_time && row.round_end_time ? `${row.round_start_time} às ${row.round_end_time}` : `${row.ronda_duration_min} min`}, quartos de {row.round_interval_min} min</span></div>
                  <Button disabled={activatingId === row.id} onClick={() => handleActivateScheduled(row)}>{activatingId === row.id ? 'Ativando…' : 'Ativar'}</Button>
                </li>
              ))}
            </ul>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  const shiftStart = new Date(shift.start_at);
  const shiftEnd = new Date(shift.end_at);
  const fmtHm = (d: Date) =>
    d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Rio_Branco' });
  const isNightShift = shiftStart.getHours() >= 18 || shiftStart.getHours() < 6;

  return (
    <div className="rounds-dashboard gr">
      {/* RondasHero fica sempre na mesma posição em todos os estados
          (carregando / sem turno / com turno) para que o React reaproveite
          o mesmo elemento de imagem ao trocar de equipe — sem isso, a troca
          desmontava e remontava a foto, gerando o "flash" branco e o atraso
          percebido na transição. */}
      <RondasHero
        team={team}
        unitName={unitName}
        active={activePatrolSlot && activePatrolTimer ? { timer: activePatrolTimer, sector: activePatrolSlot.sector?.name, agent: activePatrolSlot.agent?.name } : null}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-white/90">
              {isNightShift ? <Moon className="h-3.5 w-3.5 text-primary" strokeWidth={2.2} /> : <Sun className="h-3.5 w-3.5 text-primary" strokeWidth={2.2} />}
              {fmtHm(shiftStart)}–{fmtHm(shiftEnd)}
            </span>
            <span className="hidden h-3 w-px bg-white/20 sm:block" />
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-white/90">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2.2} /> <span className="max-w-[9rem] truncate">{agent?.unit?.name ?? 'Minha unidade'}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
            <Button
              variant="outline" size="sm"
              aria-label="Dividir ou reprogramar a ronda"
              className="relative h-7 gap-1.5 border-white/15 bg-white/[0.06] px-2 text-[11px] text-white before:absolute before:-inset-y-2.5 before:-inset-x-1 before:content-[''] hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              onClick={() => setDividerOpen(true)}
            >
              <SplitSquareHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Dividir / reprogramar</span>
            </Button>
            {agentWindows.length > 0 && (
              <ShareScheduleButton
                team={shift.team}
                unitName={agent?.unit?.name}
                rangeStart={shiftStart}
                rangeEnd={shiftEnd}
                windows={agentWindows}
                stats={{ coveragePct: metrics.coverage_pct, openIncidents: metrics.open_incidents }}
              />
            )}
            <Button
              variant="outline" size="sm"
              aria-label="Encerrar ronda"
              className="relative h-7 gap-1.5 border-destructive/50 bg-destructive/15 px-2.5 text-[11px] font-semibold text-destructive-foreground before:absolute before:-inset-y-2.5 before:-inset-x-1 before:content-[''] hover:bg-destructive/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/60"
              onClick={() => setEndConfirmOpen(true)}
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Encerrar</span>
              <span className="hidden sm:inline">&nbsp;ronda</span>
            </Button>
          </div>
        </div>
      </RondasHero>

      <ShiftCountdown startAt={shiftStart} />
      {!isOnline && (
        <div className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-warning">
          <WifiOff className="h-4 w-4" /> Sem conexão. As ações ficam salvas e serão enviadas quando a rede voltar.
        </div>
      )}
      {isOnline && pendingCount > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-warning">
          <Clock3 className="h-4 w-4" /> {pendingCount} ação(ões) aguardando sincronização…
        </div>
      )}
      {!user && (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3.5">
          {teamPosters[team] && (
            <img
              src={teamPosters[team]}
              alt={`Equipe ${team}`}
              className="h-12 w-12 shrink-0 rounded-xl border border-border object-cover grayscale-[35%]"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
              <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              Equipe {team} · {agent?.unit?.name ?? 'unidade selecionada'}
            </p>
            <p className="text-xs text-muted-foreground">
              Equipe e unidade ficam bloqueadas enquanto a ronda estiver ativa, para não perder o acompanhamento.
            </p>
          </div>
        </div>
      )}

      <RoundMetrics metrics={metrics} />

      {/* Linha 1: TIMER PRINCIPAL | AGENTES — as duas ações mais imediatas de
          quem está de fato acompanhando a ronda agora. */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)]">
        {currentAgentSlot && timer ? (
          <section
            className="relative overflow-hidden rounded-xl border-2 bg-card p-4 shadow-lg"
            style={{ borderColor: `${getTeamColors(team).primary}45`, boxShadow: `0 10px 30px -16px ${getTeamColors(team).primary}55` }}
          >
            {/* Emblema da equipe ao fundo — leve (ícone vetorial, não foto),
                só pra dar identidade visual ao card sem pesar. */}
            {getTeamEmblem(team) && (
              <img
                src={getTeamEmblem(team)!}
                alt=""
                aria-hidden
                loading="lazy"
                className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 opacity-[0.07] grayscale"
              />
            )}
            <div className="relative mb-4 flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-foreground">
                <span className="relative flex h-2 w-2">
                  {!lowMotion && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />}
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Ronda em andamento
              </h3>
              <span className="truncate rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground">
                {currentAgentSlot.sector?.name ?? 'Setor não definido'}
              </span>
            </div>

            <div className="flex flex-col items-center gap-5 lg:flex-row lg:items-center lg:gap-6">
              <RoundTimer timer={timer} color={getTeamColors(team).primary} />

              <div className="flex w-full min-w-0 flex-col gap-4">
                <dl className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2.2} />
                    <div className="min-w-0">
                      <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Ronda atual</dt>
                      <dd className="truncate text-[15px] font-bold text-foreground">
                        {currentAgentSlot.sector?.name ?? 'Setor não definido'}
                      </dd>
                      <dd className="text-xs tabular-nums text-muted-foreground">
                        {fmtHm(new Date(currentAgentSlot.scheduled_start))} – {fmtHm(new Date(currentAgentSlot.scheduled_end))}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2.2} />
                    <div className="min-w-0">
                      <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Agente responsável</dt>
                      <dd className="truncate text-[15px] font-bold text-foreground">
                        {currentAgentSlot.agent?.name ?? agent?.name ?? '—'}
                      </dd>
                      <dd className="flex items-center gap-1.5 text-xs text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {timer.isPaused ? 'Pausado' : 'Em ronda'}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2.2} />
                    <div className="min-w-0">
                      <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Turno programado desde</dt>
                      <dd className="truncate text-[13px] font-semibold text-foreground">
                        {shiftStart.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', timeZone: 'America/Rio_Branco' })} · {fmtHm(shiftStart)}
                      </dd>
                    </div>
                  </div>
                </dl>

                <RoundControls
                  slot={currentAgentSlot}
                  isPaused={timer.isPaused}
                  onPause={handlePause}
                  onResume={handleResume}
                  onComplete={handleComplete}
                  onExtend={handleExtend}
                  onIncident={() => setIncidentOpen(true)}
                  canExtend
                />
              </div>
            </div>
          </section>
        ) : (
          <section className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-8 text-center">
            <Clock3 className="h-8 w-8 text-muted-foreground" strokeWidth={1.8} />
            <p className="mt-2 text-sm text-muted-foreground">Você não está em ronda neste momento.</p>
            {slots.some((s) => s.agent_id === agent?.id && s.status === 'pending') && (
              <Button
                className="mt-3"
                onClick={() => {
                  const next = slots.find((s) => s.agent_id === agent?.id && s.status === 'pending');
                  if (next) handleStart(next);
                }}
              >
                Iniciar minha próxima ronda
              </Button>
            )}
          </section>
        )}

        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-foreground">
            Agentes da ronda{' '}
            <span className="font-normal text-muted-foreground">({shiftAgents.length})</span>
          </h3>
          <RoundAgentList agents={shiftAgents} onRemove={user ? handleRemoveShiftAgent : undefined} />
          {user && (
            <AddSupportAgent
              excludeIds={shiftAgents.map((a) => a.agent_id)}
              onAdd={handleAddSupportAgent}
            />
          )}
        </section>
      </div>

      {/* Linha 2: TIMELINE DA RONDA | DISTRIBUIÇÃO DO TEMPO — a antiga tira
          horizontal de pontinhos + o card "Próximas rondas" mostravam a
          mesma informação (setor/agente/horário/status) em formatos
          diferentes; viraram uma única timeline vertical cronológica. */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)]">
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold uppercase tracking-wide text-foreground">Timeline da ronda</h3>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[9.5px] text-muted-foreground">
              {[
                { c: 'bg-emerald-500', l: 'Concluída' },
                { c: 'bg-sky-400', l: 'Em andamento' },
                { c: 'bg-amber-500', l: 'Atraso' },
                { c: 'ring-2 ring-border', l: 'Pendente' },
              ].map((k) => (
                <span key={k.l} className="inline-flex items-center gap-1">
                  <span className={cn('h-2 w-2 rounded-full', k.c)} />
                  {k.l}
                </span>
              ))}
            </div>
          </div>
          <RoundTimeline slots={slots} activeSlotId={currentAgentSlot?.id} />
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <Tabs defaultValue="distribuicao" className="w-full">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold uppercase tracking-wide text-foreground">Distribuição do tempo</h3>
              <TabsList className="h-7 bg-muted/60 p-0.5">
                <TabsTrigger value="distribuicao" className="relative h-6 px-2 text-[10px] before:absolute before:-inset-y-2 before:content-['']">Por agente</TabsTrigger>
                <TabsTrigger value="linha" className="relative h-6 px-2 text-[10px] before:absolute before:-inset-y-2 before:content-['']">Linha do tempo</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="distribuicao" className="m-0">
              <TimeDistributionDonut windows={agentWindows} totalMinutes={(shiftEnd.getTime() - shiftStart.getTime()) / 60_000} />
            </TabsContent>
            <TabsContent value="linha" className="m-0">
              {agentWindows.length > 0 ? (
                <AgentScheduleTimeline
                  rangeStart={shiftStart}
                  rangeEnd={shiftEnd}
                  windows={agentWindows}
                  live
                  highlightKey={currentAgentSlot?.agent_id ?? null}
                  title="Tempo de cada agente"
                />
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum agente escalado neste turno.</p>
              )}
            </TabsContent>
          </Tabs>
        </section>
      </div>

      {/* Programação editável do turno */}
      <ScheduleEditor
        shiftId={shift.id}
        slots={slots}
        agents={shiftAgents}
        sectors={sectors}
        intervalMinutes={shift.interval_minutes}
        onChanged={invalidateAll}
      />

      {/* Linha 3: HISTÓRICO / RELATÓRIOS */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-foreground">
            Atividades recentes
            {metrics.open_incidents > 0 && (
              <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-400">
                {metrics.open_incidents} ocorrência{metrics.open_incidents > 1 ? 's' : ''} em aberto
              </span>
            )}
          </h3>
          {agentWindows.length > 0 && (
            <ShareScheduleButton
              team={shift.team}
              unitName={agent?.unit?.name}
              rangeStart={shiftStart}
              rangeEnd={shiftEnd}
              windows={agentWindows}
              stats={{ coveragePct: metrics.coverage_pct, openIncidents: metrics.open_incidents }}
            />
          )}
        </div>
        <RoundHistory shiftId={shift.id} agentNameById={agentMetaById} />
      </section>

      <IncidentDialog open={incidentOpen} onOpenChange={setIncidentOpen} onSubmit={handleIncident} />
      <ShiftDivider
        open={dividerOpen}
        onOpenChange={setDividerOpen}
        startAt={new Date(shift.start_at)}
        endAt={new Date(shift.end_at)}
        intervalMinutes={shift.interval_minutes}
        agents={shiftAgents}
        sectors={sectors}
        onConfirm={async ({ strategy, agentIds, sectorIds }) => {
          const preview = api.generateSlotPreview({
            shiftId: shift.id, startAt: new Date(shift.start_at), endAt: new Date(shift.end_at),
            intervalMinutes: shift.interval_minutes, sectorIds, agentIds, strategy,
          });
          await api.saveSlots(shift.id, preview);
          invalidateAll();
          toast.success(`${preview.length} slots gerados.`);
        }}
      />

      <AlertDialog open={endConfirmOpen} onOpenChange={(v) => { setEndConfirmOpen(v); setEndPhrase(''); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-destructive" />
              Encerrar este turno?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 text-left">
              <span className="block">
                O turno da Equipe <strong className="text-foreground">{shift.team}</strong> será marcado como concluído.
                {metrics.pending_slots > 0 && (
                  <> Ainda há <strong className="text-foreground">{metrics.pending_slots}</strong> ronda{metrics.pending_slots > 1 ? 's' : ''} pendente{metrics.pending_slots > 1 ? 's' : ''}.</>
                )}
              </span>
              <span className="block font-medium text-destructive">
                Depois de encerrado, o turno não pode ser reaberto — só é possível programar um novo.
              </span>
              <label className="block space-y-1.5 text-foreground">
                <span className="block">Para confirmar, digite <strong>{CANCEL_PHRASE}</strong>:</span>
                <Input autoFocus value={endPhrase} onChange={(e) => setEndPhrase(e.target.value)} placeholder={CANCEL_PHRASE} autoComplete="off" />
              </label>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar ao acompanhamento</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); void handleConfirmEndShift(); }}
              disabled={endingShift || !phraseOk(endPhrase)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {endingShift ? 'Encerrando...' : 'Encerrar turno'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** Turno programado para depois: contagem regressiva até o início. */
function ShiftCountdown({ startAt }: { startAt: Date }) {
  const left = Math.ceil((startAt.getTime() - useServerTime(1000).getTime()) / 1000);
  if (left <= 0) return null;
  const d = Math.floor(left / 86_400);
  return (
    <section className="gr-soon" role="timer" aria-label="Tempo até o início do turno">
      <p>Turno programado<span>Começa {startAt.toLocaleString('pt-BR', { timeZone: 'America/Rio_Branco', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</span></p>
      <b>{d > 0 && <>{d}d </>}{formatClock(left % 86_400)}</b>
    </section>
  );
}

/** Busca compacta para escalar um agente de apoio (BH) — fora do time
 * titular, entrou como reforço/banco de horas. Fecha após adicionar. */
function AddSupportAgent({ excludeIds, onAdd }: { excludeIds: string[]; onAdd: (agentId: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Array<{ id: string; name: string; team: string | null }>>([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) { setResults([]); return; }
    setSearching(true);
    const t = setTimeout(() => {
      api.searchAgentsByName(q, excludeIds)
        .then(setResults)
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, open]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
      >
        <UserPlus className="h-3.5 w-3.5" /> Escalar agente de apoio (BH)
      </button>
    );
  }

  return (
    <div className="mt-2 space-y-1.5 rounded-lg border border-border bg-muted/30 p-2.5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar agente pelo nome..."
          aria-label="Buscar agente de apoio pelo nome"
          className="w-full rounded-md border border-border bg-background py-1.5 pl-7 pr-2 text-xs outline-none focus:border-primary/50"
        />
      </div>
      {searching && <p className="px-1 text-[11px] text-muted-foreground">Buscando...</p>}
      {!searching && query.trim().length >= 2 && results.length === 0 && (
        <p className="px-1 text-[11px] text-muted-foreground">Nenhum agente encontrado.</p>
      )}
      {results.length > 0 && (
        <div className="max-h-36 space-y-0.5 overflow-y-auto">
          {results.map((r) => (
            <button
              key={r.id}
              type="button"
              disabled={adding === r.id}
              onClick={async () => {
                setAdding(r.id);
                await onAdd(r.id);
                setAdding(null);
                setOpen(false);
                setQuery('');
              }}
              className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-background disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <span className="truncate text-foreground">{r.name}</span>
              <span className="flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground">
                {adding === r.id ? <Loader2 className="h-3 w-3 animate-spin" /> : (r.team ?? '—')}
              </span>
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => { setOpen(false); setQuery(''); setResults([]); }}
        className="w-full text-center text-[11px] text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded-sm"
      >
        Cancelar
      </button>
    </div>
  );
}

const DURATION_OPTIONS = [
  { minutes: 6 * 60, label: '6 horas' },
  { minutes: 8 * 60, label: '8 horas' },
  { minutes: 12 * 60, label: '12 horas' },
  { minutes: 24 * 60, label: '24 horas' },
];

const INTERVAL_OPTIONS = [
  { minutes: 15, label: '15 min (quarto de hora)' },
  { minutes: 20, label: '20 min' },
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '60 min' },
];

/**
 * Diálogo de criação de turno (quando não há nenhum ativo). Deixa escolher
 * início, duração e o tamanho dos quartos de hora — em vez do turno fixo de
 * 12h/15min de antes. Ao confirmar, atribui a equipe inteira ao turno e
 * mantém o modal aberto: o componente pai troca automaticamente para o
 * ShiftDivider (mesmo estado `open`) assim que o turno passa a existir,
 * para o usuário já escolher a estratégia de divisão.
 */
function CreateShiftDialog({ open, onOpenChange, unitId, team, createdBy, guestDeviceId, onCreated }: {
  open: boolean; onOpenChange: (v: boolean) => void; unitId: string; team: string; createdBy: string | null; guestDeviceId: string | null; onCreated: () => void;
}) {
  const [startAt, setStartAt] = useState(() => formatAcreDateTimeLocal(getServerDate()));
  const [durationMinutes, setDurationMinutes] = useState(12 * 60);
  const [intervalMinutes, setIntervalMinutes] = useState(15);
  const [saving, setSaving] = useState(false);

  // Detecta automaticamente horário digitado fora do razoável — em vez de
  // deixar o turno nascer torto e só o usuário perceber depois, no meio da
  // ronda. `parseAcreDateTimeLocal` trata os números do campo como hora de
  // PAREDE do Acre (nunca o fuso do aparelho — Seção 41).
  const parsedStart = parseAcreDateTimeLocal(startAt);
  const minutesFromNow = (parsedStart.getTime() - getServerDate().getTime()) / 60_000;
  const isTooFarPast = minutesFromNow < -180; // mais de 3h atrás — provável engano de data
  const isTooFarFuture = minutesFromNow > 60 * 24 * 90; // mais de 90 dias à frente
  const isSlightlyPast = minutesFromNow < 0 && !isTooFarPast;
  const dateError = isTooFarPast
    ? 'Esse horário já passou há mais de 3 horas — confira o dia digitado.'
    : isTooFarFuture
    ? 'Esse horário está a mais de 90 dias de distância — confira o dia digitado.'
    : null;

  const handleCreate = async () => {
    if (dateError) return;
    setSaving(true);
    try {
      const start = parsedStart;
      const end = new Date(start.getTime() + durationMinutes * 60_000);
      const shift = await api.createShift({
        unit_id: unitId, team, start_at: start.toISOString(), end_at: end.toISOString(),
        interval_minutes: intervalMinutes, created_by: createdBy, guest_device_id: guestDeviceId,
      });
      let rosterAssigned = true;
      try {
        const roster = await api.listUnitTeamAgents(unitId, team);
        if (roster.length > 0) await api.assignAgentsToShift(shift.id, roster.map((a) => a.id));
      } catch {
        // Segue sem atribuir automaticamente — dá para escolher agentes na etapa de divisão,
        // mas avisa (ver toast abaixo) em vez de falhar calado.
        rosterAssigned = false;
      }
      onCreated();
      toast.success('Turno criado. Agora escolha como dividir as rondas.');
      if (!rosterAssigned) {
        toast.warning('Não foi possível carregar a equipe automaticamente — selecione os agentes na próxima etapa.');
      }
      // Não fecha: assim que `shift` existir, o pai troca este diálogo pelo ShiftDivider.
    } catch (e: any) {
      toast.error(e?.message ?? 'Não foi possível criar o turno.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-md gap-0 overflow-hidden p-0"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <div className="flex items-center gap-3 border-b border-border bg-primary/[0.06] px-6 py-5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 ring-1 ring-primary/25">
            <CalendarPlus className="h-5 w-5 text-primary" strokeWidth={2} />
          </div>
          <div>
            <DialogTitle className="text-base">Programar turno</DialogTitle>
            <DialogDescription className="text-xs">Defina início, duração e quartos de hora — a divisão entre agentes vem na próxima etapa.</DialogDescription>
          </div>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div className="space-y-1.5">
            <Label htmlFor="shift-start-at" className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5 text-primary" /> Início
            </Label>
            <input
              id="shift-start-at"
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              aria-invalid={!!dateError}
              aria-describedby={dateError ? 'shift-start-at-error' : undefined}
              className={cn(
                'flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                dateError ? 'border-destructive focus-visible:ring-destructive' : 'border-input',
              )}
            />
            {dateError && (
              <p id="shift-start-at-error" className="flex items-center gap-1.5 text-xs font-medium text-destructive">
                <ShieldOff className="h-3.5 w-3.5 shrink-0" /> {dateError}
              </p>
            )}
            {!dateError && isSlightlyPast && (
              <p className="flex items-center gap-1.5 text-xs text-warning">
                <Hourglass className="h-3.5 w-3.5 shrink-0" />
                Esse horário já passou — os quartos de hora vencidos entram automaticamente como concluídos.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Hourglass className="h-3.5 w-3.5 text-primary" /> Duração
              </Label>
              <Select value={String(durationMinutes)} onValueChange={(v) => setDurationMinutes(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DURATION_OPTIONS.map((o) => <SelectItem key={o.minutes} value={String(o.minutes)}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Clock3 className="h-3.5 w-3.5 text-primary" /> Quartos de hora
              </Label>
              <Select value={String(intervalMinutes)} onValueChange={(v) => setIntervalMinutes(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {INTERVAL_OPTIONS.map((o) => <SelectItem key={o.minutes} value={String(o.minutes)}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
            <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span>A equipe inteira é atribuída automaticamente ao criar — você escolhe a estratégia de divisão (blocos, rotativo ou manual) na próxima tela.</span>
          </div>
        </div>

        <DialogFooter className="border-t border-border bg-muted/20 px-6 py-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleCreate} disabled={saving || !!dateError} className="gap-1.5">
            {saving ? 'Criando...' : <>Criar e dividir <SplitSquareHorizontal className="h-4 w-4" /></>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
