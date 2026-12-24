import { useEffect, useState, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useBackNavigation } from '@/hooks/useBackNavigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { PanelSkeleton } from '@/components/ui/panel-skeleton';
import { SystemOverviewCard } from '@/components/dashboard/SystemOverviewCard';
import { ActivityLogsCard } from '@/components/dashboard/ActivityLogsCard';
import { SecurityAuditCard } from '@/components/dashboard/SecurityAuditCard';
import { UnitsManagementCard } from '@/components/dashboard/UnitsManagementCard';
import { BHControlCard } from '@/components/dashboard/BHControlCard';
import { AnnouncementsCard } from '@/components/dashboard/AnnouncementsCard';
import { TeamShiftsPanel } from '@/components/dashboard/TeamShiftsPanel';
const OvertimeChart = lazy(() => import('@/components/dashboard/OvertimeChart').then(m => ({ default: m.OvertimeChart })));
import { ShiftConflictsBanner } from '@/components/dashboard/ShiftConflictsBanner';

import { useShiftConflictDetection } from '@/hooks/useShiftConflictDetection';
import { StaffBoardLive } from '@/components/manage/StaffBoardLive';
import { LogOut } from 'lucide-react';
import { useConfirm } from '@/components/ui/confirm-provider';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  const { user, isLoading, isAdmin, masterSession, signOut, setMasterSession } = useAuth();
  const navigate = useNavigate();

  const confirm = useConfirm();
  const handleExit = async () => {
    if (!await confirm({ title: 'Sair do PlantãoPro?', description: 'Sua sessão será encerrada neste aparelho.', confirmText: 'Sair', destructive: true })) return;
    if (masterSession) {
      setMasterSession(null);
      localStorage.removeItem('master_token');
      sessionStorage.removeItem('master_session');
    } else {
      await signOut();
    }
    navigate('/', { replace: true });
  };

  // Shift conflict detection for admins
  const {
    conflicts,
    isChecking: isCheckingConflicts,
    checkForConflicts,
    dismissConflict,
  } = useShiftConflictDetection({
    enabled: true,
    isAdmin: isAdmin || !!masterSession,
    unitId: null, // Global view
  });

  // ESC key navigation - goes back to previous page or home
  useBackNavigation({ enabled: true, fallbackPath: '/' });

  // Redirect only after loading is complete and we're sure there's no session
  useEffect(() => {
    if (isLoading) return;
    
    // Only allow admin or master
    if (!isAdmin && !masterSession) {
      navigate('/agent-panel', { replace: true });
      return;
    }
    
    if (!user && !masterSession) {
      navigate('/auth', { replace: true });
    }
  }, [user, isLoading, navigate, masterSession, isAdmin]);

  if (isLoading) {
    return (
      <div className="gs gs-page">
        <Sidebar />
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          <div className="max-w-7xl mx-auto">
            <PanelSkeleton rows={5} />
          </div>
        </main>
      </div>
    );
  }

  // Only allow admin or master
  if (!isAdmin && !masterSession) {
    return null;
  }

  return (
    <>
      <div className="gs gs-page">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          {/* Header is rendered by AppShell layout */}
          <main className="flex-1 p-3 md:p-4 overflow-auto">
            <div className="max-w-7xl mx-auto space-y-4 animate-fade-in">
              <header className="gs-head">
                <div><h1>Painel geral</h1><p>Efetivo, pendências, horas e avisos em uma tela.</p></div>
                <Button variant="outline" onClick={() => void handleExit()}><LogOut className="h-4 w-4 mr-2" aria-hidden />Sair</Button>
              </header>

              {/* Shift Conflicts Banner */}
              {conflicts.length > 0 && (
                <ShiftConflictsBanner
                  conflicts={conflicts}
                  isChecking={isCheckingConflicts}
                  onRefresh={checkForConflicts}
                  onDismiss={dismissConflict}
                />
              )}

              <StaffBoardLive />

              {/* Main Content Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* System Overview */}
                <SystemOverviewCard />

                {/* Units Management */}
                <UnitsManagementCard />
              </div>

              {/* BH Control and Announcements */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <BHControlCard />
                <AnnouncementsCard />
              </div>

              {/* Security Audit - Full Width */}
              <SecurityAuditCard />

              {/* Activity Logs - Full Width */}
              <ActivityLogsCard />

              {/* Team Shifts Panel */}
              <TeamShiftsPanel />

              {/* Overtime Chart */}
              <Suspense fallback={<div className="h-64 rounded-lg bg-muted/20 animate-pulse" />}>
                <OvertimeChart />
              </Suspense>

            </div>
          </main>
        </div>
      </div>
    </>
  );
}
