import { Outlet } from 'react-router-dom';

import { FirstLoginPasswordHint } from '@/components/onboarding/FirstLoginPasswordHint';
import { MobileBottomNav } from './MobileBottomNav';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Shared shell that guarantees the global Header is rendered on every
 * route wrapped by it. Use for /, /dashboard, /master (and future pages)
 * to eliminate divergent header implementations.
 */
export function AppShell() {
  const { user, masterSession } = useAuth();
  const isAuthed = !!user || !!masterSession;

  return (
    <div className="typoclear min-h-[var(--tela,100dvh)] sm:h-auto max-sm:h-[var(--tela,100dvh)] flex flex-col bg-background overflow-x-clip max-sm:overflow-x-hidden">
      {/* A barra inferior é irmã do <main> dentro de uma coluna de var(--tela,100dvh): só o <main> rola, a barra não sai do lugar. */}
      <main
        className="flex-1 min-h-0 min-w-0 overflow-x-clip max-sm:overflow-x-hidden max-sm:overflow-y-auto"
      >
        <Outlet />
      </main>
      {isAuthed && <MobileBottomNav />}
      <FirstLoginPasswordHint />
    </div>
  );
}


