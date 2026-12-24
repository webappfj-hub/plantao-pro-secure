import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useBackNavigation } from '@/hooks/useBackNavigation';
import { ManageShell, type ManageGroup } from '@/components/manage/ManageShell';
import { StaffBoardLive } from '@/components/manage/StaffBoardLive';
import { PanelSkeleton } from '@/components/ui/panel-skeleton';
import { SectionBoundary } from '@/components/ui/section-boundary';
import { lazyRetry } from '@/lib/lazyRetry';
import { MASTER_EXPIRED_EVENT } from '@/lib/adminClient';
import { useConfirm } from '@/components/ui/confirm-provider';
import { ShiftConflictsBanner } from '@/components/dashboard/ShiftConflictsBanner';
import { useShiftConflictDetection } from '@/hooks/useShiftConflictDetection';

const UnitsManagementCard = lazyRetry(() => import('@/components/dashboard/UnitsManagementCard').then(m => ({ default: m.UnitsManagementCard })));
const TeamShiftsPanel = lazyRetry(() => import('@/components/dashboard/TeamShiftsPanel').then(m => ({ default: m.TeamShiftsPanel })));
const BHControlCard = lazyRetry(() => import('@/components/dashboard/BHControlCard').then(m => ({ default: m.BHControlCard })));
const AnnouncementsCard = lazyRetry(() => import('@/components/dashboard/AnnouncementsCard').then(m => ({ default: m.AnnouncementsCard })));
const ActivityLogsCard = lazyRetry(() => import('@/components/dashboard/ActivityLogsCard').then(m => ({ default: m.ActivityLogsCard })));
const SystemOverviewCard = lazyRetry(() => import('@/components/dashboard/SystemOverviewCard').then(m => ({ default: m.SystemOverviewCard })));
const RegistrationsToggleCard = lazyRetry(() => import('@/components/admin/RegistrationsToggleCard').then(m => ({ default: m.RegistrationsToggleCard })));
const RoundsAccessToggleCard = lazyRetry(() => import('@/components/admin/RoundsAccessToggleCard').then(m => ({ default: m.RoundsAccessToggleCard })));
const AdvertisementsManager = lazyRetry(() => import('@/components/admin/AdvertisementsManager').then(m => ({ default: m.AdvertisementsManager })));
const DynamicScreensManager = lazyRetry(() => import('@/components/admin/DynamicScreensManager').then(m => ({ default: m.DynamicScreensManager })));
const AccessAuditPanel = lazyRetry(() => import('@/components/admin/AccessAuditPanel').then(m => ({ default: m.AccessAuditPanel })));
const ScheduledRoundsManager = lazyRetry(() => import('@/components/admin/ScheduledRoundsManager').then(m => ({ default: m.ScheduledRoundsManager })));
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ThemeSelector } from '@/components/ThemeSelector';
import { useTheme } from '@/contexts/ThemeContext';
import { toast } from '@/hooks/use-toast';
import { setMasterToken } from '@/lib/masterSession';
import { Bell, Building2, CalendarClock, Check, Clock, LayoutDashboard, Loader2, Megaphone, Minus, Monitor, Palette, ScrollText, Users } from 'lucide-react';

interface AdminPermissions {
  can_manage_agents: boolean;
  can_manage_units: boolean;
  can_manage_licenses: boolean;
  can_manage_screens: boolean;
  can_manage_ads: boolean;
  can_view_analytics: boolean;
  can_manage_roles: boolean;
  can_delete_agents: boolean;
  can_manage_announcements: boolean;
  can_approve_transfers: boolean;
}

const PERMISSIONS: [keyof AdminPermissions, string][] = [
  ['can_manage_agents', 'Cadastrar e editar agentes'],
  ['can_delete_agents', 'Excluir agentes'],
  ['can_approve_transfers', 'Aprovar transferências'],
  ['can_manage_units', 'Editar unidades'],
  ['can_manage_announcements', 'Publicar avisos'],
  ['can_manage_ads', 'Gerenciar propagandas'],
  ['can_manage_screens', 'Gerenciar telas dinâmicas'],
  ['can_view_analytics', 'Ver estatísticas'],
  ['can_manage_licenses', 'Controlar licenças'],
  ['can_manage_roles', 'Alterar funções de usuário'],
];

export default function Admin() {
  const { user, isLoading, signOut, userRole, masterSession, setMasterSession } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [permissions, setPermissions] = useState<AdminPermissions | null>(null);
  const [loadingPermissions, setLoadingPermissions] = useState(true);
  // Depois de 8 s validando a sessão, oferece saída em vez de girar para sempre.
  const [slowLoading, setSlowLoading] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setSlowLoading(true), 8000);
    return () => window.clearTimeout(t);
  }, []);
  
  // Accept either Supabase auth user OR master session
  const hasMasterAccess = !!masterSession;
  const isRoleResolved = !!userRole || hasMasterAccess;
  
  const { conflicts, hasConflicts, isChecking, checkForConflicts, dismissConflict } = useShiftConflictDetection({
    enabled: true,
    isAdmin: true,
  });
  
  useBackNavigation({ enabled: true, fallbackPath: '/' });

  // Sessão master recusada pelo servidor (token vencido): avisa e volta à home
  // pelo roteador — sem recarregar a página nem ficar preso em "carregando".
  useEffect(() => {
    const onExpired = () => {
      setMasterSession(null);
      toast({
        title: 'Sessão master expirada',
        description: 'Entre novamente para continuar no painel administrativo.',
        variant: 'destructive',
      });
      navigate('/', { replace: true });
    };
    window.addEventListener(MASTER_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(MASTER_EXPIRED_EVENT, onExpired);
  }, [navigate, setMasterSession]);

  // Fetch admin permissions - skip if master session (master has all permissions)
  useEffect(() => {
    if (hasMasterAccess) {
      // Master has full permissions
      setPermissions({
        can_manage_agents: true,
        can_manage_units: true,
        can_manage_licenses: true,
        can_manage_screens: true,
        can_manage_ads: true,
        can_view_analytics: true,
        can_manage_roles: true,
        can_delete_agents: true,
        can_manage_announcements: true,
        can_approve_transfers: true,
      });
      setLoadingPermissions(false);
      return;
    }
    
    if (!user?.id) {
      setLoadingPermissions(false);
      return;
    }
    
    const fetchPermissions = async () => {
      setLoadingPermissions(true);
      try {
        const { data, error } = await supabase
          .from('admin_permissions')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();
          
        if (error) throw error;
        
        if (data) {
          setPermissions(data as AdminPermissions);
        } else {
          // Default permissions for admin role without explicit permissions
          setPermissions({
            can_manage_agents: true,
            can_manage_units: true,
            can_manage_licenses: false,
            can_manage_screens: true,
            can_manage_ads: true,
            can_view_analytics: true,
            can_manage_roles: false,
            can_delete_agents: false,
            can_manage_announcements: true,
            can_approve_transfers: true,
          });
        }
      } catch (error) {
        console.error('Error fetching permissions:', error);
      } finally {
        setLoadingPermissions(false);
      }
    };
    
    fetchPermissions();
  }, [user?.id, hasMasterAccess]);

  // Auth and role check - Accept master session OR admin role
  useEffect(() => {
    // Master session is valid - don't redirect
    if (hasMasterAccess) return;
    
    // Still loading - don't do anything
    if (isLoading) return;
    
    // Give time for userRole to load
    const timer = setTimeout(() => {
      // No user and no master session after timeout
      if (!user && !hasMasterAccess) {
        navigate('/', { replace: true });
        return;
      }
      
      // Role still loading - wait more
      if (!userRole && !hasMasterAccess) {
        return;
      }
      
      // Not admin and no master access - redirect to agent panel
      if (!hasMasterAccess && userRole !== 'admin' && userRole !== 'master') {
        toast({
          title: 'Acesso negado',
          description: 'Você não tem permissão para acessar o painel administrativo.',
          variant: 'destructive',
        });
        navigate('/agent-panel', { replace: true });
      }
    }, 1500);
    
    return () => clearTimeout(timer);
  }, [user, userRole, isLoading, navigate, hasMasterAccess]);

  const confirm = useConfirm();
  const handleExit = useCallback(async () => {
    const ok = await confirm({
      title: 'Sair do painel administrativo?',
      description: 'Você será desconectado e voltará para a página inicial.',
      confirmText: 'Sair',
      destructive: true,
    });
    if (!ok) return;
    // Clear master session if exists
    if (hasMasterAccess) {
      setMasterToken(null);
      setMasterSession(null);
    }
    await signOut();
    navigate('/', { replace: true });
  }, [confirm, hasMasterAccess, setMasterSession, signOut, navigate]);

  // Show loading only when truly loading (not when we have master access)
  if (!hasMasterAccess && (isLoading || loadingPermissions || (!!user && !isRoleResolved))) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-900 px-6 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        {slowLoading && (
          <div role="status" className="max-w-sm space-y-3">
            <p className="text-sm text-slate-300">
              Está demorando mais que o normal para validar a sua sessão. Verifique a conexão e tente novamente.
            </p>
            <div className="flex justify-center gap-2">
              <Button size="sm" onClick={() => window.location.reload()}>Tentar novamente</Button>
              <Button size="sm" variant="outline" onClick={() => navigate('/', { replace: true })}>Voltar ao início</Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Allow access if master session OR valid admin role
  const hasAccess = hasMasterAccess || (user && (userRole === 'admin' || userRole === 'master'));
  
  if (!hasAccess) {
    return null;
  }

  const can = (key: keyof AdminPermissions) => !!permissions?.[key];
  const groups: ManageGroup[] = [
    { tabs: [{ value: 'overview', label: 'Início', hint: 'Efetivo, pendências e atividade recente', icon: LayoutDashboard }] },
    { label: 'Pessoas e unidades', tabs: [
      ...(can('can_manage_agents') ? [{ value: 'agents', label: 'Agentes', hint: 'Cadastro, equipe e transferência', icon: Users }] : []),
      ...(can('can_manage_units') ? [{ value: 'units', label: 'Unidades', hint: 'Nomes, direção e contato', icon: Building2 }] : []),
    ] },
    { label: 'Serviço', tabs: [
      { value: 'bh', label: 'Banco de horas', hint: 'Valor da hora, limite e bloqueio por unidade', icon: Clock },
      { value: 'rondas', label: 'Rondas', hint: 'Rondas programadas', icon: CalendarClock },
      ...(can('can_manage_announcements') ? [{ value: 'announcements', label: 'Avisos', hint: 'Mensagens que os agentes veem no painel', icon: Bell }] : []),
    ] },
    { label: 'Sistema', tabs: [
      ...(can('can_manage_ads') ? [{ value: 'ads', label: 'Propagandas', hint: 'Anúncios exibidos no aplicativo', icon: Megaphone }] : []),
      ...(can('can_manage_screens') ? [{ value: 'screens', label: 'Telas', hint: 'Telas dinâmicas', icon: Monitor }] : []),
      { value: 'logs', label: 'Acessos', hint: 'Entradas e saídas registradas', icon: ScrollText },
      { value: 'appearance', label: 'Aparência', hint: 'Tema aplicado a todos os usuários', icon: Palette },
    ] },
  ].filter((g) => g.tabs.length);

  return (
    <ManageShell role="Administração" who={hasMasterAccess ? masterSession! : 'Administrador'} groups={groups} active={activeTab} onChange={(v) => (v === 'agents' ? navigate('/agents') : setActiveTab(v))} onLogout={() => void handleExit()}>
              {/* Conflicts Banner */}
              {hasConflicts && conflicts.length > 0 && (
                <ShiftConflictsBanner 
                  conflicts={conflicts}
                  isChecking={isChecking}
                  onRefresh={checkForConflicts}
                  onDismiss={dismissConflict}
                />
              )}

              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsContent value="overview" className="space-y-4 mt-4">
                  <SectionBoundary label="painel-admin" fallback={<PanelSkeleton />}>
                    <div className="gs-two">
                      <SystemOverviewCard />
                      <ActivityLogsCard />
                    </div>
                    <StaffBoardLive />
                    <div className="gs-two" data-even>
                      <RegistrationsToggleCard />
                      <RoundsAccessToggleCard />
                    </div>
                    <TeamShiftsPanel />
                    {permissions && (
                      <section className="mg-perm" aria-label="Suas permissões">
                        <h2>O que esta conta pode fazer</h2>
                        <ul>{PERMISSIONS.map(([key, label]) => <li key={key} data-on={permissions[key]}>{permissions[key] ? <Check size={17} aria-hidden /> : <Minus size={17} aria-hidden />}<span>{label}{!permissions[key] && <span className="sr-only"> (sem permissão)</span>}</span></li>)}</ul>
                      </section>
                    )}
                  </SectionBoundary>
                </TabsContent>

                {permissions?.can_manage_units && (
                  <TabsContent value="units" className="mt-4">
                    <SectionBoundary label="painel-admin" fallback={<PanelSkeleton />}>
                      <UnitsManagementCard />
                    </SectionBoundary>
                  </TabsContent>
                )}

                <TabsContent value="bh" className="mt-4">
                  <SectionBoundary label="painel-admin" fallback={<PanelSkeleton />}>
                    <BHControlCard />
                  </SectionBoundary>
                </TabsContent>

                {permissions?.can_manage_announcements && (
                  <TabsContent value="announcements" className="mt-4">
                    <SectionBoundary label="painel-admin" fallback={<PanelSkeleton />}>
                      <AnnouncementsCard />
                    </SectionBoundary>
                  </TabsContent>
                )}

                {permissions?.can_manage_ads && (
                  <TabsContent value="ads" className="mt-4">
                    <SectionBoundary label="painel-admin" fallback={<PanelSkeleton />}>
                      <AdvertisementsManager />
                    </SectionBoundary>
                  </TabsContent>
                )}

                {permissions?.can_manage_screens && (
                  <TabsContent value="screens" className="mt-4">
                    <SectionBoundary label="painel-admin" fallback={<PanelSkeleton />}>
                      <DynamicScreensManager />
                    </SectionBoundary>
                  </TabsContent>
                )}

                <TabsContent value="rondas" className="mt-4">
                  <SectionBoundary label="painel-admin" fallback={<PanelSkeleton />}>
                    <ScheduledRoundsManager />
                  </SectionBoundary>
                </TabsContent>

                <TabsContent value="logs" className="mt-4">
                  <SectionBoundary label="logs-acesso" fallback={<PanelSkeleton />}>
                    {/* Inclui "Apagar tudo", "Apagar filtrados" e por agente — todos com confirmação. */}
                    <AccessAuditPanel />
                  </SectionBoundary>
                </TabsContent>

                <TabsContent value="appearance" className="mt-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>
                        Tema visual do sistema
                      </CardTitle>
                      <CardDescription>
                        Vale para todos os usuários. Só a administração pode trocar.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ThemeSelector />
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
    </ManageShell>
  );
}
