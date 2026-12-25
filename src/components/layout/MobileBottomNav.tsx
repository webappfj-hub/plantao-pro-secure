import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, CalendarDays, ShieldCheck, ArrowLeftRight, UserCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

interface BottomNavItem {
  icon: typeof Home;
  label: string;
  href: string;
  match: (pathname: string) => boolean;
  /** Exige agente cadastrado — visitante vê aviso discreto e não navega. */
  requiresAuth?: boolean;
}

const ITEMS: BottomNavItem[] = [
  { icon: Home, label: 'Início', href: '/', match: (p) => p === '/' },
  { icon: CalendarDays, label: 'Escala', href: '/agent-panel?tab=plantoes', match: (p) => p.includes('tab=plantoes'), requiresAuth: true },
  { icon: ShieldCheck, label: 'Rondas', href: '/rondas', match: (p) => p.startsWith('/rondas') },
  { icon: ArrowLeftRight, label: 'Permutas', href: '/agent-panel?tab=permutas', match: (p) => p.startsWith('/agent-panel') && p.includes('permutas'), requiresAuth: true },
  { icon: UserCircle, label: 'Ficha', href: '/agent-profile', match: (p) => p.startsWith('/agent-profile'), requiresAuth: true },
];

/**
 * Navegação inferior mobile (Seção 10). Substitui a sidebar em telas
 * pequenas — nada de versão desktop apenas encolhida. Respeita a safe-area
 * do dispositivo e alvos de toque >= 44px.
 */
export function MobileBottomNav() {
  const { pathname, search } = useLocation();
  const { user, masterSession } = useAuth();
  const navigate = useNavigate();
  const isAuthed = !!user || !!masterSession;
  const fullPath = pathname + search;
  // O painel master e o geral já trazem a própria navegação embaixo.
  if (pathname === '/master' || pathname === '/dashboard') return null;

  return (
    <nav
      className="sticky bottom-0 z-40 flex w-full flex-none border-t border-border bg-background lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Navegação principal"
    >
      {ITEMS.map((item) => {
        const isActive = item.match(item.href.includes('?') ? fullPath : pathname);
        const locked = item.requiresAuth && !isAuthed;
        return (
          <Link
            key={item.href}
            to={item.href}
            onClick={(e) => {
              if (locked) {
                e.preventDefault();
                // A escala do mês é aberta a todos; o resto pede a matrícula.
                navigate(item.label === 'Escala' ? '/?area=escala' : `/?login=1&feature=${encodeURIComponent(item.label)}`);
              }
            }}
            className={cn(
              'flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[13px] font-semibold transition-colors',
              isActive ? 'text-primary' : 'text-muted-foreground',
            )}
            aria-current={isActive ? 'page' : undefined}
          >
            <item.icon className="h-6 w-6" strokeWidth={isActive ? 2.4 : 2} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
