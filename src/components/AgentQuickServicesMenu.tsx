import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, CalendarDays, ChevronRight, ClipboardList, Clock, IdCard, Lock, LogIn, Menu, MessageCircle, Settings, type LucideIcon } from 'lucide-react';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { UnitSwitcher } from '@/components/UnitSwitcher';
import { PlantaoMark } from '@/components/brand/PlantaoMark';
import { useAuth } from '@/contexts/AuthContext';
import { getServerDate } from '@/hooks/useServerTime';
import { getDutyTeam } from '@/lib/dutyTeam';
import { TEAM_COLORS } from '@/lib/teamColors';
import { TEAM_NAME } from '@/components/landing/schedule';
import { cn } from '@/lib/utils';
import { TEAM_PHOTO } from '@/components/landing/TeamCall';

interface Shortcut { label: string; icon: LucideIcon; href: string; open?: boolean; visitante?: string }

const TOOLS: Shortcut[] = [
  { label: 'Minha escala', icon: CalendarDays, href: '/agent-panel?tab=plantoes', visitante: '/?area=escala' },
  { label: 'Banco de horas', icon: Clock, href: '/agent-panel?tab=bh' },
  { label: 'Permutas', icon: ArrowLeftRight, href: '/agent-panel?tab=permutas' },
  { label: 'Chat da equipe', icon: MessageCircle, href: '/agent-panel?tab=chat' },
  { label: 'Meus contatos', icon: IdCard, href: '/agent-profile' },
  { label: 'Configurações', icon: Settings, href: '/agent-panel?tab=config' },
];
const EMERGENCY = [
  { n: '190', label: 'Polícia' }, { n: '192', label: 'SAMU' }, { n: '193', label: 'Bombeiros' },
  { n: '100', label: 'Direitos' }, { n: '188', label: 'CVV' },
];
const LAWS = [
  { label: 'ECA', href: 'https://www.planalto.gov.br/ccivil_03/leis/l8069.htm' },
  { label: 'SINASE', href: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12594.htm' },
  { label: 'Portal do ISE', href: 'https://ise.ac.gov.br/' },
];

/** Menu lateral: atalhos do app, telefones de emergência e legislação. */
export function AgentQuickServicesMenu({ className, variant = 'floating' }: { className?: string; variant?: 'floating' | 'header' }) {
  const navigate = useNavigate();
  const { user, masterSession } = useAuth();
  const isAuthed = !!user || !!masterSession;
  const duty = getDutyTeam(getServerDate());
  // Visitante vê tudo; o que exige cadastro leva à identificação por matrícula.
  const go = (s: Shortcut) => navigate(isAuthed || s.open ? s.href : s.visitante ?? `/?login=1&feature=${encodeURIComponent(s.label)}`);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button type="button" aria-label="Abrir menu" title="Menu" className={cn('fd-icon', variant === 'floating' && 'fd-icon-float', className)}>
          <Menu className="h-5 w-5" aria-hidden />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="fd-drawer" style={{ ['--t' as string]: TEAM_COLORS[duty.team].hex }}>
        <img src={TEAM_PHOTO[duty.team]} alt="" className="fd-drawer-bg" />
        <div className="fd-drawer-in">
          <header>
            <SheetTitle className="fd-drawer-title"><PlantaoMark size={30} />PlantãoPro</SheetTitle>
            <SheetDescription className="fd-drawer-duty"><b>{TEAM_NAME[duty.team]}</b>de plantão agora</SheetDescription>
          </header>
          <SheetClose asChild>
            <button type="button" className="fd-drawer-main" onClick={() => navigate('/rondas')}><ClipboardList size={22} aria-hidden /><b>Gestor de rondas</b><ChevronRight size={20} aria-hidden /></button>
          </SheetClose>
          <UnitSwitcher className="fd-unit" />
          <nav className="fd-rows" aria-label="Ferramentas">
            {TOOLS.map((s) => (
              <SheetClose asChild key={s.label}>
                <button type="button" onClick={() => go(s)}><s.icon size={20} aria-hidden /><span>{s.label}</span>{isAuthed || s.visitante ? <ChevronRight size={17} aria-hidden /> : <Lock size={14} aria-label="Exige matrícula" />}</button>
              </SheetClose>
            ))}
          </nav>
          <section aria-label="Telefones de emergência">
            <h3>Emergência</h3>
            <div className="fd-calls">{EMERGENCY.map((e) => <a key={e.n} href={`tel:${e.n}`} aria-label={`Ligar para ${e.label}, ${e.n}`}><b>{e.n}</b>{e.label}</a>)}</div>
          </section>
          <div className="fd-links">{LAWS.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>)}</div>
          {!isAuthed && (
            <SheetClose asChild>
              <button type="button" className="fd-drawer-login" onClick={() => navigate(`/?login=1&feature=${encodeURIComponent('Seu painel')}`)}><LogIn size={18} aria-hidden />Entrar com a matrícula</button>
            </SheetClose>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
