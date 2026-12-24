import { useEffect, useState, useCallback, useRef, Suspense, type ReactNode } from 'react';
import { lazyRetry } from '@/lib/lazyRetry';
import { LoadingBackdrop } from '@/components/ui/loading-backdrop';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAgentProfile } from '@/hooks/useAgentProfile';
import { useBackNavigation } from '@/hooks/useBackNavigation';
import { useSessionPersistence } from '@/hooks/useSessionPersistence';
import { useShiftNotifications } from '@/hooks/useShiftNotifications';
import { useBHReminder } from '@/hooks/useBHReminder';
import { useBHReminderHour } from '@/components/agent-panel/BHReminderSettings';
import { useAlarmNotifications } from '@/hooks/useAlarmNotifications';
import { useShiftLifecycleNotifications } from '@/hooks/useShiftLifecycleNotifications';
import { useTrackAgentPresence } from '@/hooks/useOnlineAgents';

const TeamMembersCard = lazyRetry(() => import('@/components/agent-panel/TeamMembersCard').then(m => ({ default: m.TeamMembersCard })));
import { OnDutyOverlay } from '@/components/agent-panel/OnDutyOverlay';
const ShiftOperationsCenter = lazyRetry(() => import('@/components/agent-panel/ShiftOperationsCenter').then(m => ({ default: m.ShiftOperationsCenter })));
const ShiftBriefingCard = lazyRetry(() => import('@/components/agent-panel/ShiftBriefingCard').then(m => ({ default: m.ShiftBriefingCard })));
import { NotificationsPanel } from '@/components/agent-panel/NotificationsPanel';
import { AgentRoleSelector } from '@/components/agent-panel/AgentRoleSelector';
import { ShiftSetupPrompt } from '@/components/agent-panel/ShiftSetupPrompt';
import { ShiftAlertsBanner, useShiftAlertsBanner } from '@/components/agent-panel/ShiftAlertsBanner';
import { BHReminderSettings } from '@/components/agent-panel/BHReminderSettings';
import { BirthdayCard } from '@/components/agent-panel/BirthdayCard';
import { ProfileCompletionAlert } from '@/components/agent-panel/ProfileCompletionAlert';
// TacticalRadar removido do painel: agora vive apenas em /dashboard e /diretorio para eliminar duplicidade com TeamMembersCard.
import { SessionMonitorBanner } from '@/components/SessionMonitorBanner';
const DiagnosticReportButton = lazyRetry(() => import('@/components/DiagnosticReportButton').then(m => ({ default: m.DiagnosticReportButton })));
import { SafeModeToggle } from '@/components/SafeModeToggle';
import { CopyrightFooter } from '@/components/CopyrightFooter';
import { AnnouncementsMural } from '@/components/AnnouncementsMural';
import { ThemedPanelBackground } from '@/components/ThemedPanelBackground';
import { PublicSecurityBackdrop } from '@/components/agent-panel/PublicSecurityBackdrop';
import { NetworkStatusPill } from '@/components/agent-panel/NetworkStatusPill';
import { useQueryClient } from '@tanstack/react-query';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { useNetworkStatus } from '@/hooks/useOfflineCache';
import { AgentPanelHeader } from '@/components/agent-panel/AgentPanelHeader';
import { UnitSummaryCard } from '@/components/agent-panel/UnitSummaryCard';
import { AdminAnnouncementsPanel } from '@/components/agent-panel/AdminAnnouncementsPanel';
const AdDisplaySystem = lazyRetry(() => import('@/components/agent-panel/AdDisplaySystem').then(m => ({ default: m.AdDisplaySystem })));
import { usePromosEnabled } from '@/hooks/usePromosEnabled';
import { AgentHeroPanel } from '@/components/agent-panel/AgentHeroPanel';
import { setUnit, unitFromName } from '@/lib/unitTheme';
import { PanelHome } from '@/components/agent-panel/PanelHome';
import { PanelShell, type PanelTab } from '@/components/agent-panel/PanelShell';
import { FontSizeControl } from '@/components/FontSizeControl';
import rondaPhoto from '@/assets/midias/ronda-noturna.webp';
import { AutoRoundBanner } from '@/components/rounds/AutoRoundBanner';
import { useCompactMode } from '@/hooks/useCompactMode';
import { cn } from '@/lib/utils';

// Lazy-loaded tab-specific components (code-splitting por aba interna)
const ProfessionalShiftTimer = lazyRetry(() => import('@/components/agent-panel/ProfessionalShiftTimer').then(m => ({ default: m.ProfessionalShiftTimer })));
const BHTracker = lazyRetry(() => import('@/components/agent-panel/BHTracker').then(m => ({ default: m.BHTracker })));
const ShiftScheduleCard = lazyRetry(() => import('@/components/agent-panel/ShiftScheduleCard').then(m => ({ default: m.ShiftScheduleCard })));
const NextShiftCountdown = lazyRetry(() => import('@/components/agent-panel/NextShiftCountdown').then(m => ({ default: m.NextShiftCountdown })));
const ChatPanel = lazyRetry(() => import('@/components/agent-panel/ChatPanel').then(m => ({ default: m.ChatPanel })));
const SwapRequestsCard = lazyRetry(() => import('@/components/agent-panel/SwapRequestsCard').then(m => ({ default: m.SwapRequestsCard })));
const LeaveRequestCard = lazyRetry(() => import('@/components/agent-panel/LeaveRequestCard').then(m => ({ default: m.LeaveRequestCard })));
const NotificationsAndAlertsCard = lazyRetry(() => import('@/components/agent-panel/NotificationsAndAlertsCard').then(m => ({ default: m.NotificationsAndAlertsCard })));
const AgentSettingsCard = lazyRetry(() => import('@/components/agent-panel/AgentSettingsCard').then(m => ({ default: m.AgentSettingsCard })));
const AgentEventsCard = lazyRetry(() => import('@/components/agent-panel/AgentEventsCard').then(m => ({ default: m.AgentEventsCard })));


const ShiftCalendarOverview = lazyRetry(() => import('@/components/agent-panel/ShiftCalendarOverview').then(m => ({ default: m.ShiftCalendarOverview })));
const RecentShiftCyclesCard = lazyRetry(() => import('@/components/agent-panel/RecentShiftCyclesCard').then(m => ({ default: m.RecentShiftCyclesCard })));
const BHEvolutionChart = lazyRetry(() => import('@/components/agent-panel/BHEvolutionChart').then(m => ({ default: m.BHEvolutionChart })));
const BHHistoryTracker = lazyRetry(() => import('@/components/agent-panel/BHHistoryTracker').then(m => ({ default: m.BHHistoryTracker })));

const PasswordChangeRequest = lazyRetry(() => import('@/components/agent-panel/PasswordChangeRequest').then(m => ({ default: m.PasswordChangeRequest })));
const SmartAlarmClock = lazyRetry(() => import('@/components/agent-panel/SmartAlarmClock').then(m => ({ default: m.SmartAlarmClock })));
const RoundsHistoryCard = lazyRetry(() => import('@/components/agent-panel/RoundsHistoryCard').then(m => ({ default: m.RoundsHistoryCard })));
// AgentsDirectoryCard agora vive somente na rota /diretorio (abas Equipe/Unidade/Sistema).
import { supabase } from '@/integrations/supabase/client';
import { ClipboardList, Home, Loader2, Users, MessageCircle, Calendar, Clock, ArrowRightLeft, CalendarOff, Settings, User, CalendarDays, Shield, Zap, Key, Bell, BellRing, Megaphone, Radio, ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { notify } from '@/lib/notify';
import { SectionBoundary } from '@/components/ui/section-boundary';
import { LoadingState } from '@/components/ui/data-states';

const PANEL_TABS: PanelTab[] = [
  { value: 'equipe', label: 'Início', title: 'Início', icon: Home },
  { value: 'plantoes', label: 'Plantões', title: 'Meus plantões', icon: Calendar },
  { value: 'bh', label: 'Banco de horas', title: 'Banco de horas', icon: Clock },
  { value: 'folgas', label: 'Folgas', title: 'Folgas e férias', icon: CalendarOff },
  { value: 'agenda', label: 'Agenda', title: 'Agenda pessoal', icon: CalendarDays },
  { value: 'permutas', label: 'Permutas', title: 'Permutas de plantão', icon: ArrowRightLeft },
  { value: 'rondas', label: 'Rondas', title: 'Rondas', icon: ClipboardList },
  { value: 'chat', label: 'Chat', title: 'Chat', icon: MessageCircle },
  { value: 'config', label: 'Ajustes', title: 'Configurações', icon: Settings },
];

function ModuleFallback({ compact = false }: { compact?: boolean }) {
  return (
    <div
      aria-busy="true"
      className={cn(
        'w-full rounded-xl border border-primary/20 bg-slate-900/60',
        compact ? 'min-h-[120px]' : 'min-h-[160px]',
      )}
    >
      <LoadingState label="Carregando módulo" compact={compact} />
    </div>
  );
}

export default function AgentPanel() {
  const { user, isLoading, masterSession, isAdmin } = useAuth();
  const { agent, isLoading: isLoadingAgent } = useAgentProfile();
  const navigate = useNavigate();
  // ?tab=bh abre direto a aba (atalhos da home e do app instalado).
  const [activeTab, setActiveTab] = useState(() => {
    const tab = new URLSearchParams(window.location.search).get('tab') ?? '';
    return PANEL_TABS.some((t) => t.value === tab) ? tab : 'equipe';
  });
  const [homeView, setHomeView] = useState<'resumo' | 'equipe' | 'passagem'>('resumo');
  const [configView, setConfigView] = useState<'conta' | 'avisos' | 'lembretes' | 'ajuda'>('conta');
  const [shiftsFilter, setShiftsFilter] = useState<'hoje' | 'semana' | 'mes'>('mes');

  const [mountedTabs, setMountedTabs] = useState<Set<string>>(() => new Set(['equipe', activeTab]));
  const { compact, toggle: toggleCompact } = useCompactMode();
  const [hasShifts, setHasShifts] = useState(true);
  const { enabled: promosEnabled } = usePromosEnabled();
  const [isVerifyingSession, setIsVerifyingSession] = useState(false);
  const [sessionMissing, setSessionMissing] = useState(false);

  // Shift alerts banner control
  const { isDismissed: isShiftBannerDismissed, setIsDismissed: setShiftBannerDismissed, forceShow: forceShowShiftBanner, reactivateBanner: reactivateShiftBanner } = useShiftAlertsBanner();

  // ESC key navigation - goes back to previous page or home
  useBackNavigation({ enabled: true, fallbackPath: '/' });

  // Session persistence with retry logic
  const { 
    isOnline, 
    isRetrying, 
    retryCount, 
    maxRetries,
    manualRetry 
  } = useSessionPersistence({
    onConnectionLost: () => {
      notify.warning('Conexão perdida', {
        description: 'Tentando reconectar automaticamente...',
      });
    },
    onConnectionRestored: () => {
      notify.success('Conexão restaurada', {
        description: 'Sua sessão foi recuperada com sucesso.',
      });
    },
    onMaxRetriesReached: () => {
      notify.error('Falha na reconexão', {
        description: 'Não foi possível restaurar a sessão. Por favor, faça login novamente.',
      });
    },
  });



  // Auto-sync on reconnect: when the device comes back online, refresh only
  // ACTIVE React Query caches (mounted hooks) so stale data updates instantly
  // and previous error states clear — without triggering a heavy refetch
  // storm across every inactive query.
  const queryClient = useQueryClient();
  const wasOfflineRef = useRef(false);
  const handleTabChange = useCallback((value: string) => {
    setActiveTab(value);
    setMountedTabs((current) => {
      if (current.has(value)) return current;
      const next = new Set(current);
      next.add(value);
      return next;
    });
  }, []);
  // Atalhos do menu lateral trocam a aba mesmo com o painel já aberto.
  const { search } = useLocation();
  useEffect(() => {
    const tab = new URLSearchParams(search).get('tab');
    if (tab && PANEL_TABS.some((t) => t.value === tab)) handleTabChange(tab);
  }, [search, handleTabChange]);

  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
      return;
    }
    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      notify.info('Sincronizando dados', {
        description: 'Atualizando informações após reconexão...',
      });
      // Only refetch queries currently mounted — light on CPU/network
      queryClient.invalidateQueries({ refetchType: 'active' });
      // Clear stale errors from mutations so buttons re-enable cleanly
      queryClient.getMutationCache().clear();
    }
  }, [isOnline, queryClient]);







  // Start perf monitor (LCP/CLS/INP/long tasks). No-op in prod unless
  // localStorage.perf_logs === '1'. Logs surface in the browser console.
  useEffect(() => {
    void import('@/lib/perfMonitor').then((m) => m.startPerfMonitor());
  }, []);

  // Idle-time prefetch: warm up the heaviest lazy chunks so switching to
  // any tab is instant. Uses requestIdleCallback with a setTimeout fallback.
  // Also pre-mounts all tabs (hidden) so clicks never trigger a Suspense
  // fallback — the DOM já está pronto, apenas alterna visibilidade.
  const ALL_TAB_KEYS = ['equipe', 'plantoes', 'bh', 'folgas', 'agenda', 'permutas', 'rondas', 'chat', 'config'] as const;
  useEffect(() => {
    const preloadNextTabs = () => {
      // Fire and forget — Vite dedupes and browser cache handles re-entry.
      void import('@/components/agent-panel/ProfessionalShiftTimer');
      void import('@/components/agent-panel/NextShiftCountdown');
      void import('@/components/agent-panel/ShiftScheduleCard');
      void import('@/components/agent-panel/ShiftCalendarOverview');
      void import('@/components/agent-panel/RecentShiftCyclesCard');
      void import('@/components/agent-panel/ChatPanel');
      void import('@/components/agent-panel/LeaveRequestCard');
      void import('@/components/agent-panel/AgentEventsCard');
      void import('@/components/agent-panel/BHTracker');
      void import('@/components/agent-panel/BHEvolutionChart');
      void import('@/components/agent-panel/BHHistoryTracker');

      void import('@/components/agent-panel/SwapRequestsCard');
      void import('@/components/agent-panel/NotificationsAndAlertsCard');
      void import('@/components/agent-panel/AgentSettingsCard');
      void import('@/components/agent-panel/PasswordChangeRequest');
      void import('@/components/agent-panel/SmartAlarmClock');
      void import('@/components/agent-panel/RoundsHistoryCard');
      void import('@/components/agent-panel/ShiftOperationsCenter');
      void import('@/components/agent-panel/ShiftBriefingCard');
      void import('@/components/DiagnosticReportButton');
    };

    // Mount everything immediately (hidden via `data-[state=inactive]:hidden`)
    // so any subsequent tab click is instant — no chunk fetch, no fallback.
    const mountAllTabs = () => {
      setMountedTabs((current) => {
        if (ALL_TAB_KEYS.every((k) => current.has(k))) return current;
        return new Set(ALL_TAB_KEYS);
      });
    };

    const ric = (window as any).requestIdleCallback as
      | ((cb: () => void, opts?: { timeout: number }) => number)
      | undefined;
    if (ric) {
      const id1 = ric(preloadNextTabs, { timeout: 400 });
      const id2 = ric(mountAllTabs, { timeout: 1200 });
      return () => {
        (window as any).cancelIdleCallback?.(id1);
        (window as any).cancelIdleCallback?.(id2);
      };
    }
    const t1 = window.setTimeout(preloadNextTabs, 120);
    const t2 = window.setTimeout(mountAllTabs, 400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // Hover/pointerdown prefetch: se o usuário aponta uma aba antes do
  // idle callback disparar, montamos aquela aba imediatamente para
  // eliminar qualquer flash de loading.
  const handleTabPointerEnter = useCallback((value: string) => {
    setMountedTabs((current) => {
      if (current.has(value)) return current;
      const next = new Set(current);
      next.add(value);
      return next;
    });
  }, []);



  // Shift notifications - checks for upcoming shifts and sends reminders
  useShiftNotifications({
    agentId: agent?.id || '',
    enabled: !!agent?.id,
    reminderHoursBefore: [24, 1], // 24h and 1h before
  });

  // Get saved BH reminder hour preference
  const bhReminderHour = useBHReminderHour(agent?.id || '');

  // BH daily reminder - reminds to register BH if not done today
  useBHReminder({
    agentId: agent?.id || '',
    enabled: !!agent?.id,
    reminderHour: bhReminderHour, // Use saved preference
  });

  // Alarm notifications for shifts
  useAlarmNotifications({
    agentId: agent?.id || '',
    enabled: !!agent?.id,
    alarmBeforeMinutes: 60, // 1 hour before shift
  });

  // Web push: 1h antes + fim do plantão
  useShiftLifecycleNotifications({ agentId: agent?.id, enabled: !!agent?.id });

  // Publica presença do agente em tempo real
  useTrackAgentPresence(agent?.id, {
    unit_id: (agent as any)?.unit_id,
    team: agent?.team,
    name: agent?.name,
  });



  useEffect(() => {
    if (agent?.id) {
      checkAgentShifts();
    }
  }, [agent?.id]);

  // Na primeira entrada de cada agente, o tema acompanha a unidade do cadastro.
  useEffect(() => {
    const u = unitFromName(agent?.unit?.name);
    if (!u || !agent) return;
    try {
      if (localStorage.getItem('plantaopro_unit_agent') === agent.id) return;
      localStorage.setItem('plantaopro_unit_agent', agent.id);
    } catch { return; }
    setUnit(u.slug);
  }, [agent]);

  const checkAgentShifts = async () => {
    if (!agent?.id) return;
    try {
      const { count, error } = await (supabase as any)
        .from('agent_shifts')
        .select('*', { count: 'exact', head: true })
        .eq('agent_id', agent.id);

      if (!error) {
        setHasShifts((count || 0) > 0);
      }
    } catch (error) {
      console.error('Error checking shifts:', error);
    }
  };

  // Track if we had a valid session to prevent aggressive redirects during hydration
  const hadSessionRef = useRef(false);
  
  // Mark that we had a session once user/agent loads successfully
  useEffect(() => {
    if (user || agent) {
      hadSessionRef.current = true;
    }
  }, [user, agent]);

  // Redirect only if master session is accessing agent panel (not allowed)
  // IMPORTANT: Do NOT redirect to home when user is temporarily null - this causes session loops
  useEffect(() => {
    if (isLoading || isLoadingAgent) return;

    // Master session must never access the agent panel
    if (masterSession && !user) {
      navigate('/master', { replace: true });
    }
  }, [user, masterSession, isLoading, isLoadingAgent, navigate]);

  // CRÍTICO: Só redireciona para home se NUNCA teve sessão válida neste ciclo.
  // Isso previne logout durante hidratação/refresh de token.
  useEffect(() => {
    if (isLoading || isLoadingAgent) return;
    
    // Se já teve sessão válida, NÃO redireciona - permite tempo de recuperação
    if (hadSessionRef.current) return;
    
    // Se não há user/master, fazemos UMA verificação de sessão.
    // Importante: não redirecionar automaticamente (evita loop infinito); deixa o usuário decidir.
    if (!user && !masterSession) {
      let cancelled = false;
      setIsVerifyingSession(true);
      setSessionMissing(false);

      const timer = window.setTimeout(async () => {
        try {
          const { data } = await supabase.auth.getSession();
          const hasSession = !!data?.session;

          if (cancelled) return;
          if (hasSession || hadSessionRef.current) {
            setSessionMissing(false);
            return;
          }

          setSessionMissing(true);
        } finally {
          if (!cancelled) setIsVerifyingSession(false);
        }
      }, 2500);

      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    // Reset se recuperou user/master
    setSessionMissing(false);
    setIsVerifyingSession(false);
  }, [user, masterSession, isLoading, isLoadingAgent, navigate]);

  // If an admin account lands here (no linked agent profile), route to the admin area instead
  useEffect(() => {
    if (isLoading || isLoadingAgent) return;
    if (user && isAdmin && !agent) {
      navigate('/admin', { replace: true });
    }
  }, [user, isAdmin, agent, isLoading, isLoadingAgent, navigate]);


  // Loading state - mostrar indicador profissional durante carregamento
  if (isLoading || isLoadingAgent) {
    return (
      <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <LoadingBackdrop />
        <div className="relative flex flex-col items-center gap-4">
          <div className="relative">
            <div className="p-4 bg-primary/10 border border-primary/30 rounded-2xl animate-pulse">
              <Shield className="h-10 w-10 text-primary" />
            </div>
            <Loader2 className="absolute -bottom-1 -right-1 h-5 w-5 text-primary animate-spin" />
          </div>
          <p className="text-zinc-300 text-sm tracking-wide">Carregando painel...</p>
        </div>
      </div>
    );
  }

  // Sem sessão - mostrar loading enquanto verifica
  if (!user && !masterSession) {
    // Se está verificando sessão, mostra loading
    if (isVerifyingSession) {
      return (
        <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
          <LoadingBackdrop />
          <div className="relative flex flex-col items-center gap-4">
            <div className="p-4 bg-primary/10 border border-primary/30 rounded-2xl">
              <Shield className="h-10 w-10 text-primary animate-pulse" />
            </div>
            <p className="text-zinc-300 text-sm tracking-wide">Verificando sessão...</p>
          </div>
        </div>
      );
    }
    
    // Se sessão realmente não existe, redireciona para home
    if (sessionMissing) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 p-4">
          <div className="max-w-md w-full bg-zinc-900/80 backdrop-blur-xl rounded-2xl border border-primary/30 p-8 shadow-2xl">
            <div className="flex flex-col items-center gap-6">
              <div className="p-4 bg-primary/10 border border-primary/30 rounded-2xl">
                <Shield className="h-10 w-10 text-primary" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold text-zinc-100">Sessão não encontrada</h3>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  Por favor, faça login novamente para acessar seu painel.
                </p>
              </div>
              <Button
                onClick={() => navigate('/')}
                className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl"
              >
                Ir para Login
              </Button>
            </div>
          </div>
        </div>
      );
    }
    
    // Retornar loading enquanto ainda não determinou o estado
    return (
      <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <LoadingBackdrop />
        <div className="relative flex flex-col items-center gap-4">
          <div className="p-4 bg-primary/10 border border-primary/30 rounded-2xl">
            <Shield className="h-10 w-10 text-primary animate-pulse" />
          </div>
          <p className="text-zinc-300 text-sm tracking-wide">Conectando...</p>
        </div>
      </div>
    );
  }

  // CRÍTICO: Se é admin sem perfil de agente, mostrar loading enquanto redireciona
  // para evitar flash da tela de erro
  if (user && isAdmin && !agent) {
    return (
      <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <LoadingBackdrop />
        <div className="relative flex flex-col items-center gap-5">
          <div className="p-4 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl">
            <Shield className="h-10 w-10 text-indigo-400" />
          </div>
          <div className="text-center space-y-1">
            <p className="text-zinc-100 font-medium">Acesso Administrativo</p>
            <p className="text-zinc-400 text-sm">Redirecionando para o painel...</p>
          </div>
        </div>
      </div>
    );
  }

  // Apenas bloquear se o cadastro foi rejeitado ou se is_active=false
  // REMOVIDO: Verificação de approval_status='pending' - usuários entram direto após cadastro
  if (agent && (agent.approval_status === 'rejected' || agent.is_active === false)) {
    const isRejected = agent.approval_status === 'rejected';

    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 p-4">
        <div className="max-w-md w-full bg-zinc-900/80 backdrop-blur-xl rounded-2xl border border-rose-500/30 p-8 shadow-2xl">
          <div className="flex flex-col items-center gap-6">
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl">
              <Shield className="h-10 w-10 text-rose-400" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-xl font-bold text-zinc-100">
                {isRejected ? 'Cadastro Rejeitado' : 'Acesso Bloqueado'}
              </h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                {isRejected
                  ? 'Seu cadastro foi rejeitado pela administração. Entre em contato com a coordenação.'
                  : 'Seu acesso está temporariamente desativado. Procure a administração.'}
              </p>
            </div>
            <div className="flex flex-col w-full gap-3 pt-2">
              <Button
                onClick={() => window.location.reload()}
                className="w-full h-12 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium rounded-xl border border-zinc-700"
              >
                Recarregar Página
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  try { await supabase.auth.signOut(); } catch { /* ignore */ }
                  window.location.replace('/');
                }}
                className="w-full h-12 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl"
              >
                Encerrar Sessão
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show error state if no agent - AFTER all hooks
  // Mas apenas para usuários normais, não admins
  if (!agent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 p-4">
        <div className="max-w-md w-full bg-zinc-900/80 backdrop-blur-xl rounded-2xl border border-primary/30 p-8 shadow-2xl">
          <div className="flex flex-col items-center gap-6">
            <div className="p-4 bg-primary/10 border border-primary/30 rounded-2xl">
              <User className="h-10 w-10 text-primary" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-xl font-bold text-zinc-100">Perfil Não Encontrado</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Não foi possível carregar seus dados. O sistema está tentando reconectar automaticamente.
              </p>
            </div>
            <div className="flex flex-col w-full gap-3 pt-2">
              <Button
                onClick={() => window.location.reload()}
                className="w-full h-12 bg-primary hover:bg-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20"
              >
                Tentar Novamente
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  try { await supabase.auth.signOut(); } catch { /* ignore */ }
                  window.location.replace('/');
                }}
                className="w-full h-12 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-xl"
              >
                Encerrar Sessão
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <SessionMonitorBanner />
      <AutoRoundBanner />
      <NetworkStatusPill />
      <PanelShell
        agent={{ id: agent.id, name: agent.name, team: agent.team, avatar_url: agent.avatar_url, unitName: agent.unit?.name }}
        tabs={PANEL_TABS} active={activeTab} onChange={handleTabChange} onHint={handleTabPointerEnter} isOnline={isOnline}
      >
            <Tabs value={activeTab} onValueChange={handleTabChange} className="contents">
              <TabsContent value="equipe" forceMount hidden={activeTab !== 'equipe'} className="pn-tab data-[state=inactive]:hidden">
                {mountedTabs.has('equipe') && <>
                <div className="pn-seg" role="group" aria-label="Partes do início">
                  {([['resumo', 'Resumo'], ['equipe', 'Equipe'], ['passagem', 'Passagem de plantão']] as const).map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={homeView === id} onClick={() => setHomeView(id)}>{label}</button>
                  ))}
                </div>
                {homeView === 'resumo' && (
                  <PanelHome
                    agent={agent} onOpen={handleTabChange} onTeam={() => setHomeView('equipe')}
                    notices={<div className="pn-notices">
                      <ShiftAlertsBanner agentId={agent.id} onDismissedChange={setShiftBannerDismissed} forceShow={forceShowShiftBanner} />
                      <ProfileCompletionAlert agentId={agent.id} agentName={agent.name} />
                      <ShiftSetupPrompt agentId={agent.id} agentName={agent.name} hasShifts={hasShifts} onComplete={checkAgentShifts} />
                      <AdminAnnouncementsPanel agentId={agent.id} agentUnitId={agent.unit_id} agentTeam={agent.team} />
                      {promosEnabled && <Suspense fallback={null}><AdDisplaySystem /></Suspense>}
                    </div>}
                  />
                )}
                {homeView === 'equipe' && (
                  <div className="pn-cols">
                    <div className="pn-pane">
                      <TeamMembersCard unitId={agent.unit_id} team={agent.team} currentAgentId={agent.id} currentAgentName={agent.name} unitName={agent.unit?.name} onOpenChat={() => handleTabChange('chat')} />
                    </div>
                    <div className="pn-pane">
                      <BirthdayCard agentId={agent.id} team={agent.team} unitId={agent.unit_id} />
                      <UnitSummaryCard unitId={agent.unit_id} />
                      <button type="button" className="fd-line" onClick={() => navigate('/diretorio')}><Users size={18} aria-hidden />Todos os agentes e unidades</button>
                    </div>
                  </div>
                )}
                {homeView === 'passagem' && (
                  <Suspense fallback={<ModuleFallback />}>
                    <div className="pn-cols">
                      <div className="pn-pane">
                        <OnDutyOverlay agentId={agent.id} />
                        <ShiftOperationsCenter agentId={agent.id} agentName={agent.name} agentTeam={agent.team} unitId={agent.unit_id} />
                      </div>
                      <div className="pn-pane">
                        <ShiftBriefingCard agentId={agent.id} agentName={agent.name} agentTeam={agent.team} unitId={agent.unit_id} agentRole={agent.role} />
                      </div>
                    </div>
                  </Suspense>
                )}
                </>}
              </TabsContent>

              <TabsContent value="plantoes" forceMount hidden={activeTab !== 'plantoes'} className="pn-tab data-[state=inactive]:hidden">
                {mountedTabs.has('plantoes') && <SectionBoundary label="plantoes" loadingLabel="Carregando plantões" fallback={<ModuleFallback compact={compact} />}>
                <div className="pn-cols">
                  <div className="pn-pane">
                    <ProfessionalShiftTimer agentId={agent.id} team={agent.team} />
                    <NextShiftCountdown agentId={agent.id} agentName={agent.name} agentUnitId={agent.unit_id} agentTeam={agent.team} />
                  </div>
                  <div className="pn-pane">
                    <div className="pn-seg" role="group" aria-label="Período">
                      {([['mes', 'Calendário'], ['semana', 'Lista e edição'], ['hoje', 'Histórico']] as const).map(([id, label]) => (
                        <button key={id} type="button" aria-pressed={shiftsFilter === id} onClick={() => setShiftsFilter(id)}>{label}</button>
                      ))}
                    </div>
                    {shiftsFilter === 'semana' && <ShiftScheduleCard agentId={agent.id} />}
                    {shiftsFilter === 'mes' && <ShiftCalendarOverview agentId={agent.id} />}
                    {shiftsFilter === 'hoje' && <RecentShiftCyclesCard agentId={agent.id} />}
                  </div>
                </div>
                </SectionBoundary>}
              </TabsContent>


              <TabsContent value="bh" forceMount hidden={activeTab !== 'bh'} className="pn-tab data-[state=inactive]:hidden">
                {mountedTabs.has('bh') && <SectionBoundary label="bh" loadingLabel="Carregando bh" fallback={<ModuleFallback compact={compact} />}>
                <div className="pn-cols">
                  <div className="pn-pane"><BHTracker agentId={agent.id} /></div>
                  <div className="pn-pane"><BHEvolutionChart agentId={agent.id} /><BHHistoryTracker agentId={agent.id} /></div>
                </div>
                </SectionBoundary>}
              </TabsContent>

              <TabsContent value="folgas" forceMount hidden={activeTab !== 'folgas'} className="pn-tab data-[state=inactive]:hidden">
                {mountedTabs.has('folgas') && <SectionBoundary label="folgas" loadingLabel="Carregando folgas" fallback={<ModuleFallback compact={compact} />}>
                <div className="pn-pane"><LeaveRequestCard agentId={agent.id} agentTeam={agent.team} agentUnitId={agent.unit_id} /></div>
                </SectionBoundary>}
              </TabsContent>

              <TabsContent value="agenda" forceMount hidden={activeTab !== 'agenda'} className="pn-tab data-[state=inactive]:hidden">
                {mountedTabs.has('agenda') && <SectionBoundary label="agenda" loadingLabel="Carregando agenda" fallback={<ModuleFallback compact={compact} />}>
                <div className="pn-pane"><AgentEventsCard agentId={agent.id} /></div>
                </SectionBoundary>}
              </TabsContent>


              <TabsContent value="permutas" forceMount hidden={activeTab !== 'permutas'} className="pn-tab data-[state=inactive]:hidden">
                {mountedTabs.has('permutas') && <SectionBoundary label="permutas" loadingLabel="Carregando permutas" fallback={<ModuleFallback compact={compact} />}>
                <div className="pn-pane"><SwapRequestsCard agentId={agent.id} unitId={agent.unit_id} team={agent.team} /></div>
                </SectionBoundary>}
              </TabsContent>

              <TabsContent value="rondas" forceMount hidden={activeTab !== 'rondas'} className="pn-tab data-[state=inactive]:hidden">
                {mountedTabs.has('rondas') && <SectionBoundary label="rondas" loadingLabel="Carregando rondas" fallback={<ModuleFallback compact={compact} />}>
                <div className="pn-cols" data-ratio="round">
                  <button type="button" className="pn-round" onClick={() => navigate('/rondas')}>
                    <img src={rondaPhoto} alt="" />
                    <span><b>Gestor de rondas</b>Monte a escala da ronda, acompanhe a rendição e registre o livro.<em>Abrir gestor</em></span>
                  </button>
                  <div className="pn-pane"><RoundsHistoryCard agentId={agent.id} /></div>
                </div>
                </SectionBoundary>}
              </TabsContent>




              <TabsContent value="chat" forceMount hidden={activeTab !== 'chat'} className="pn-tab data-[state=inactive]:hidden">
                {mountedTabs.has('chat') && <SectionBoundary label="chat" loadingLabel="Carregando chat" fallback={<ModuleFallback compact={compact} />}>
                <div className="pn-pane pn-chat">
                <ChatPanel 
                  agentId={agent.id} 
                  unitId={agent.unit_id}
                  team={agent.team}
                  agentName={agent.name}
                  agentRole={(agent as any).role}
                  agentAvatarUrl={(agent as any).avatar_url}
                />
                </div>
                </SectionBoundary>}
              </TabsContent>

              <TabsContent value="config" forceMount hidden={activeTab !== 'config'} className="pn-tab data-[state=inactive]:hidden">
                {mountedTabs.has('config') && <SectionBoundary label="config" loadingLabel="Carregando configurações" fallback={<ModuleFallback compact={compact} />}>
                <div className="pn-seg" role="group" aria-label="Partes das configurações">
                  {([['conta', 'Conta'], ['avisos', 'Avisos'], ['lembretes', 'Lembretes'], ['ajuda', 'Ajuda técnica']] as const).map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={configView === id} onClick={() => setConfigView(id)}>{label}</button>
                  ))}
                </div>
                {configView === 'conta' && (
                  <div className="pn-cols">
                    <div className="pn-pane">
                      <AgentSettingsCard agentId={agent.id} agentName={agent.name} currentEmail={agent.email} currentAvatarUrl={agent.avatar_url} onUpdate={() => window.location.reload()} />
                    </div>
                    <div className="pn-pane pn-set">
                      <section><h3>Senha</h3><p>A troca passa pela aprovação da administração.</p><PasswordChangeRequest agentId={agent.id} agentName={agent.name} /></section>
                      <section><h3>Função na equipe</h3><p>Define o que aparece na passagem de plantão.</p><AgentRoleSelector agentId={agent.id} currentRole={agent.role || 'agent'} /></section>
                      <section><h3>Tamanho do texto</h3><p>Vale para todo o aplicativo neste aparelho.</p><FontSizeControl /></section>
                    </div>
                  </div>
                )}
                {configView === 'avisos' && <div className="pn-pane"><NotificationsAndAlertsCard agentId={agent.id} /></div>}
                {configView === 'lembretes' && <div className="pn-cols"><div className="pn-pane"><SmartAlarmClock agentId={agent.id} /></div><div className="pn-pane"><BHReminderSettings agentId={agent.id} /></div></div>}
                {configView === 'ajuda' && (
                  <div className="pn-pane pn-set">
                    <section><h3>Relatório de diagnóstico</h3><p>Envie para o suporte quando algo não carregar.</p><DiagnosticReportButton /></section>
                    <section><h3>Modo de segurança</h3><p>Desliga efeitos e recursos extras em aparelhos lentos.</p><SafeModeToggle variant="compact" /></section>
                  </div>
                )}
                </SectionBoundary>}
              </TabsContent>

            </Tabs>

      </PanelShell>

    </>
  );
}
