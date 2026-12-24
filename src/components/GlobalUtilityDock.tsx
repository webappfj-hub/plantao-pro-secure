import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ColorModeToggle } from './ColorModeToggle';
import { RadioPlayerWidget } from './RadioPlayerWidget';
import { FullscreenButton } from "./FullscreenButton";
import { AgentQuickServicesMenu } from './AgentQuickServicesMenu';

/**
 * Dock flutuante global — presente em toda a aplicação (renderizado uma
 * única vez fora do <Routes>, ao lado do PWAInstallPrompt). Reúne:
 * alternador de modo claro/escuro, player de rádio (Jovem Pan) e, para
 * agentes autenticados, o menu de serviços úteis.
 *
 * Na rota "/" esses mesmos controles já aparecem no header (banner público
 * ou painel do agente), então o dock fica oculto lá para não duplicar.
 */
export function GlobalUtilityDock() {
  const { user, masterSession } = useAuth();
  const { pathname } = useLocation();
  const isAuthed = !!user || !!masterSession;
  const hasHeaderControls = ['/', '/rondas', '/about', '/agent-panel', '/jogo', '/jogos', '/codigos', '/master', '/admin'].includes(pathname);

  if (hasHeaderControls) return null;

  // Páginas com menu lateral: no computador os controles ficam no pé do menu, sem cobrir a página.
  const inSidebar = /^\/(dashboard|agents|overtime|units|settings|unit)(\/|$)/.test(pathname);

  return (
    <div
      data-in-sidebar={inSidebar || undefined}
      className="gs-dock fixed right-4 z-[65] flex flex-col items-center gap-2.5 sm:right-6"
      style={{ bottom: 'calc(76px + env(safe-area-inset-bottom))' }}
    >
      {isAuthed && <AgentQuickServicesMenu />}
      <RadioPlayerWidget />
      <ColorModeToggle />
      <FullscreenButton className="fd-icon-float" />
    </div>
  );
}
