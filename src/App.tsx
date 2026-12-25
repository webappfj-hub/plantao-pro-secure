import { PresenceSync } from '@/components/PresenceSync';
import { RouteFade } from '@/components/RouteFade';
import { MagneticCta } from '@/components/MagneticCta';
import { UnitNotice } from "@/components/UnitNotice";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { FontSizeProvider } from "@/contexts/FontSizeContext";
import { useGlobalNavigation } from "@/hooks/useGlobalNavigation";
import { useLowMotion } from "@/hooks/useLowMotion";
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt";
import { GlobalUtilityDock } from "@/components/GlobalUtilityDock";
import { GameWidget } from "@/features/jogo/GameWidget";
import { GlobalOfflineBanner } from "@/components/OfflineIndicator";
import { OfflineFullScreen } from "@/components/OfflineFullScreen";
import { ReconnectingGuard } from "@/components/ReconnectingGuard";
import Index from "./pages/Index"; // eager: LCP route
import { AppShell } from "@/components/layout/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ConfirmProvider } from "@/components/ui/confirm-provider";
import { SingleDeviceGuard } from "@/components/SingleDeviceGuard";
import { SingleTabGuard } from "@/components/SingleTabGuard";
import { SplashScreen } from "@/components/SplashScreen";

import { PanelSkeleton } from "@/components/ui/panel-skeleton";
import { InactivityGuard } from "@/components/InactivityGuard";


// Lazy-loaded routes — split into async chunks to shrink initial bundle
const Dashboard = lazy(() => import("./pages/Dashboard"));
const UnitDashboard = lazy(() => import("./pages/UnitDashboard"));
const Agents = lazy(() => import("./pages/Agents"));
const AgentProfile = lazy(() => import("./pages/AgentProfile"));
const AgentPanel = lazy(() => import("./pages/AgentPanel"));
const AgentProfileEdit = lazy(() => import("./pages/AgentProfileEdit"));
const Admin = lazy(() => import("./pages/Admin"));
const Overtime = lazy(() => import("./pages/Overtime"));
const RondasCommand = lazy(() => import("./pages/RondasCommand"));
const Units = lazy(() => import("./pages/Units"));
const UnitsAudit = lazy(() => import("./pages/UnitsAudit"));
const Settings = lazy(() => import("./pages/Settings"));
const Master = lazy(() => import("./pages/Master"));
const Install = lazy(() => import("./pages/Install"));
const Codigos = lazy(() => import("./pages/Codigos"));
const Jogo = lazy(() => import("./pages/Jogo"));
const About = lazy(() => import("./pages/About"));

const NotFound = lazy(() => import("./pages/NotFound"));
const Diretorio = lazy(() => import("./pages/Diretorio"));
const DebugAuth = lazy(() => import("./pages/DebugAuth"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Wrapper component to handle global navigation (ESC key and logout redirect)
function GlobalNavigationHandler({ children }: { children: React.ReactNode }) {
  useGlobalNavigation({ enabled: true });
  // Pause CSS animations while the tab is hidden — big CPU/GPU saver.
  useEffect(() => {
    const html = document.documentElement;
    const sync = () => html.classList.toggle('tab-hidden', document.hidden);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  return <>{children}</>;
}

// Keyboard-only "pular para o conteúdo" link (WCAG 2.4.1 Bypass Blocks).
// Targets the page's <main> landmark directly instead of a per-page id,
// since most routes render their own standalone <main> without going
// through a shared layout.
function SkipToContentLink() {
  const handleSkip = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const main = document.querySelector('main');
    if (!main) return;
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    (main as HTMLElement).focus();
    main.scrollIntoView({ block: 'start' });
  };
  return (
    <a
      href="#main-content"
      onClick={handleSkip}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[9999] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-primary-foreground/60"
    >
      Pular para o conteúdo
    </a>
  );
}

// Mirrors useLowMotion()'s state (OS preference + slow-device heuristic +
// manual override) onto <body class="rm-low-motion">, so the blanket
// .animate-pulse/.animate-ping/.animate-spin kill-switch in index.css
// applies app-wide — not just inside the handful of components that call
// the hook directly.
function LowMotionSync() {
  const { lowMotion } = useLowMotion();
  useEffect(() => {
    document.body.classList.toggle('rm-low-motion', lowMotion);
  }, [lowMotion]);
  return null;
}

// Prefetch the most likely next-routes while browser is idle, so
// authenticated users open the panel/admin instantly on weak links.
// Visitantes (a maioria na home) não baixam páginas que não podem abrir, e
// conexões com economia de dados/2G não pré-carregam nada.
function RoutePrefetcher() {
  const { user, masterSession, isAdmin, isMaster } = useAuth();
  const loggedIn = !!user || !!masterSession;
  useEffect(() => {
    if (!loggedIn) return;
    const conn = (navigator as any).connection;
    if (conn?.saveData || /2g/.test(conn?.effectiveType ?? '')) return;
    const idle =
      (window as any).requestIdleCallback ||
      ((cb: () => void) => setTimeout(cb, 1200));
    const cancel =
      (window as any).cancelIdleCallback || ((id: number) => clearTimeout(id));
    const handle = idle(() => {
      // Fire-and-forget dynamic imports; Vite will fetch the chunks.
      import("./pages/AgentPanel");
      if (isAdmin) { import("./pages/Dashboard"); import("./pages/Admin"); import("./pages/Agents"); }
      if (isMaster || masterSession) import("./pages/Master");
    });
    return () => cancel(handle);
  }, [loggedIn, isAdmin, isMaster, masterSession]);
  return null;
}

const App = () => (
  <SingleTabGuard>
  <SplashScreen />
  <SkipToContentLink />
  <QueryClientProvider client={queryClient}>
    <FontSizeProvider>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <UnitNotice />
          <BrowserRouter>
            <AuthProvider>
              <ConfirmProvider>
              <GlobalNavigationHandler>
                <LowMotionSync />
                <PresenceSync />
                <RouteFade />
                <MagneticCta />
                <RoutePrefetcher />
                <SingleDeviceGuard />
                <InactivityGuard />
                {/* Global Offline Banner */}
                <GlobalOfflineBanner />
                <OfflineFullScreen />



                {/* Reconnecting Guard - Shows recovery screen instead of redirecting */}
                <ReconnectingGuard maxWaitTime={15000}>
                  <Suspense fallback={<PanelSkeleton className="min-h-[var(--tela,100dvh)]" />}>
                    <Routes>
                      {/* Shared shell: Header rendered globally on these routes */}
                      <Route element={<AppShell />}>
                        <Route path="/" element={<Index />} />
                        <Route
                          path="/dashboard"
                          element={
                            <RequireAuth mode="block">
                              <Dashboard />
                            </RequireAuth>
                          }
                        />
                        <Route
                          path="/master"
                          element={
                            <RequireAuth mode="block" requireMaster>
                              <Master />
                            </RequireAuth>
                          }
                        />
                      </Route>

                      <Route path="/auth" element={<Navigate to="/" replace />} />
                      <Route
                        path="/admin"
                        element={
                          <RequireAuth mode="block">
                            <Admin />
                          </RequireAuth>
                        }
                      />
                      <Route
                        path="/agent-panel"
                        element={
                          <RequireAuth mode="redirect" redirectTo="/">
                            <AgentPanel />
                          </RequireAuth>
                        }
                      />

                      <Route path="/agent-profile" element={<AgentProfileEdit />} />
                      <Route path="/agent-profile-edit" element={<AgentProfileEdit />} />
                      <Route path="/unit/:unitId" element={<UnitDashboard />} />
                      <Route path="/agents" element={<Agents />} />
                      <Route path="/agents/:id" element={<AgentProfile />} />

                      <Route path="/overtime" element={<Overtime />} />
                      <Route path="/rondas" element={<RondasCommand />} />
                      <Route path="/units" element={<Units />} />
                      <Route
                        path="/admin/units-audit"
                        element={
                          <RequireAuth mode="block" requireMaster>
                            <UnitsAudit />
                          </RequireAuth>
                        }
                      />
                      <Route
                        path="/settings"
                        element={
                          <RequireAuth mode="block">
                            <Settings />
                          </RequireAuth>
                        }
                      />

                      <Route path="/install" element={<Install />} />
                      <Route path="/codigos" element={<Codigos />} />
                      <Route path="/jogo" element={<Jogo />} />
                      <Route path="/jogos" element={<Jogo />} />
                      <Route path="/about" element={<About />} />
                      <Route path="/agenda" element={<Navigate to="/agent-panel?tab=agenda" replace />} />
                      <Route
                        path="/diretorio"
                        element={
                          <RequireAuth mode="redirect" redirectTo="/">
                            <Diretorio />
                          </RequireAuth>
                        }
                      />



                      {/* Debug */}
                      <Route path="/debug/auth" element={<DebugAuth />} />

                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </ReconnectingGuard>
                {/* PWA Install Prompt - Shows on all pages when installable */}
                <PWAInstallPrompt />
                {/* Global dock: color mode toggle, radio player, agent services menu */}
                <GlobalUtilityDock />
                <GameWidget />
              </GlobalNavigationHandler>
              </ConfirmProvider>
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </ThemeProvider>
    </FontSizeProvider>
  </QueryClientProvider>
  </SingleTabGuard>
);

export default App;
