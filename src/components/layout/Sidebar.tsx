import React, { forwardRef, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useAgentProfile } from '@/hooks/useAgentProfile';
import { PlantaoMark } from '@/components/brand/PlantaoMark';

import {
  Users,
  Clock,
  LayoutDashboard,
  Settings,
  Shield,
  MapPin,
  UserCircle,
  ClipboardCheck,
  Home,
  Building2,
  ShieldCheck,
  CalendarDays,
  ArrowLeftRight,
  IdCard,
} from 'lucide-react';
import type { NavItemDef } from './SidebarNav';

const navItems: NavItemDef[] = [
  { icon: Home, label: 'Início', href: '/?home=1' },
  { icon: LayoutDashboard, label: 'Dashboard', href: '/dashboard' },
  { icon: UserCircle, label: 'Meu Painel', href: '/agent-panel' },
  { icon: CalendarDays, label: 'Agenda', href: '/agenda' },
  { icon: ShieldCheck, label: 'Rondas', href: '/rondas' },
  { icon: ArrowLeftRight, label: 'Permutas', href: '/agent-panel?tab=permutas' },
  { icon: IdCard, label: 'Meus Contatos', href: '/agent-profile' },
  { icon: Users, label: 'Agentes', href: '/agents' },
  { icon: Clock, label: 'Banco de Horas', href: '/overtime' },
  { icon: MapPin, label: 'Unidades', href: '/units' },
  { icon: Settings, label: 'Configurações', href: '/settings' },
];

const adminItems: NavItemDef[] = [
  { icon: Building2, label: 'Administração', href: '/admin' },
  { icon: ClipboardCheck, label: 'Auditoria de Unidades', href: '/admin/units-audit' },
];

const masterItems: NavItemDef[] = [
  { icon: Shield, label: 'Painel Master', href: '/master' },
  { icon: ClipboardCheck, label: 'Auditoria de Unidades', href: '/admin/units-audit' },
];

function SideLink({ item, onClick }: { item: NavItemDef; onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void }) {
  const { pathname } = useLocation();
  const here = pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`)) || (item.href === '/units' && pathname.startsWith('/unit/'));
  return <Link to={item.href} onClick={onClick} aria-current={here ? 'page' : undefined}><item.icon size={19} aria-hidden /><span>{item.label}</span></Link>;
}

export const Sidebar = forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  (props, ref) => {
    const { masterSession, user, isAdmin } = useAuth();
    const { agent } = useAgentProfile();
    const navigate = useNavigate();
    const isAuthed = !!user || !!masterSession;
    const { pathname } = useLocation();
    const navRef = useRef<HTMLElement>(null);

    // No celular o menu vira uma barra que rola: a página atual precisa aparecer nela.
    useEffect(() => {
      const nav = navRef.current;
      const here = nav?.querySelector<HTMLElement>('[aria-current]');
      if (nav && here) nav.scrollLeft = here.offsetLeft - (nav.clientWidth - here.offsetWidth) / 2;
    }, [pathname, isAdmin, masterSession]);

    // Visitante clicando em função bloqueada: leva direto pra tela de
    // identificação por matrícula (não um aviso solto) — se ele já for
    // agente, entra em dois passos; se não for, recebe a mensagem lá.
    const guard = (label: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (!isAuthed) {
        e.preventDefault();
        navigate(`/?login=1&feature=${encodeURIComponent(label)}`);
      }
    };

    return (
      <aside ref={ref} {...props} className={cn('pn-side gs-side', props.className)}>
        <Link to="/dashboard" className="pn-brand" aria-label="PlantãoPro"><PlantaoMark size={30} /><b>PlantãoPro</b></Link>
        {(agent || masterSession) && (
          <p className="mg-who"><b>{masterSession ? 'Master' : agent?.name}</b><span>{masterSession ?? agent?.unit?.name ?? 'Sem unidade'}</span></p>
        )}
        <nav ref={navRef} aria-label="Navegação">
          <div className="mg-group">
            {navItems.map((item) => <SideLink key={item.href} item={item} onClick={item.label === 'Início' || item.label === 'Rondas' ? undefined : guard(item.label)} />)}
          </div>
          {(masterSession || isAdmin) && (
            <div className="mg-group">
              <p>{masterSession ? 'Master' : 'Administração'}</p>
              {(masterSession ? masterItems : adminItems).map((item) => <SideLink key={item.href} item={item} />)}
            </div>
          )}
        </nav>
      </aside>
    );
  },
);

Sidebar.displayName = 'Sidebar';
