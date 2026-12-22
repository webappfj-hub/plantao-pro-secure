import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, CalendarDays, ClipboardList, Clock, ExternalLink, IdCard, Lock, LogIn, Menu, MessageCircle, Settings, type LucideIcon } from 'lucide-react';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { PlantaoMark } from '@/components/brand/PlantaoMark';
import { useAuth } from '@/contexts/AuthContext';
import { getServerDate } from '@/hooks/useServerTime';
import { getDutyTeam } from '@/lib/dutyTeam';
import { TEAM_COLORS } from '@/lib/teamColors';
import { TEAM_NAME } from '@/components/landing/schedule';
import { cn } from '@/lib/utils';
import equipe from '@/assets/abertura/equipe.webp';

interface Shortcut { label: string; icon: LucideIcon; href: string; open?: boolean }

const TOOLS: Shortcut[] = [
  { label: 'Minha escala', icon: CalendarDays, href: '/agenda' },
  { label: 'Banco de horas', icon: Clock, href: '/overtime' },
  { label: 'Permutas', icon: ArrowLeftRight, href: '/agent-panel?tab=permutas' },
  { label: 'Chat da equipe', icon: MessageCircle, href: '/agent-panel?tab=chat' },
  { label: 'Meus contatos', icon: IdCard, href: '/agent-profile' },
  { label: 'Configurações', icon: Settings, href: '/settings' },
];
const EMERGENCY = [
  { n: '190', label: 'Polícia Militar' }, { n: '192', label: 'SAMU' }, { n: '193', label: 'Bombeiros' },
  { n: '100', label: 'Direitos Humanos' }, { n: '188', label: 'CVV, apoio emocional' },
];
const LAWS = [
  { label: 'Estatuto da Criança e do Adolescente', href: 'https://www.planalto.gov.br/ccivil_03/leis/l8069.htm' },
  { label: 'Lei do SINASE', href: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12594.htm' },
  { label: 'Portal do ISE Acre', href: 'https://ise.ac.gov.br/' },
];

/** Menu lateral: atalhos do app, telefones de emergência e legislação. */
export function AgentQuickServicesMenu({ className, variant = 'floating' }: { className?: string; variant?: 'floating' | 'header' }) {
  const navigate = useNavigate();
  const { user, masterSession } = useAuth();
  const isAuthed = !!user || !!masterSession;
  const duty = getDutyTeam(getServerDate());
  // Visitante vê tudo; o que exige cadastro leva à identificação por matrícula.
  const go = (s: Shortcut) => navigate(isAuthed || s.open ? s.href : `/?login=1&feature=${encodeURIComponent(s.label)}`);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button type="button" aria-label="Abrir menu" title="Menu" className={cn('fd-icon', variant === 'floating' && 'fd-icon-float', className)}>
          <Menu className="h-5 w-5" aria-hidden />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="fd-drawer">
        <div className="fd-drawer-top">
          <img src={equipe} alt="" />
          <div>
            <PlantaoMark size={30} />
            <SheetTitle className="fd-drawer-title">PlantãoPro</SheetTitle>
            <SheetDescription className="fd-drawer-duty">
              <i aria-hidden style={{ background: TEAM_COLORS[duty.team].hex }} />Equipe {TEAM_NAME[duty.team]} de plantão
            </SheetDescription>
          </div>
        </div>

        <SheetClose asChild>
          <button type="button" className="fd-drawer-main" onClick={() => navigate('/rondas')}>
            <ClipboardList size={22} aria-hidden />
            <span><b>Gestor de rondas</b>Montar e acompanhar a ronda</span>
          </button>
        </SheetClose>

        <div className="fd-tiles">
          {TOOLS.map((s) => (
            <SheetClose asChild key={s.label}>
              <button type="button" onClick={() => go(s)}>
                <s.icon size={20} aria-hidden />
                <span>{s.label}</span>
                {!isAuthed && <Lock size={13} aria-label="Exige matrícula" className="fd-lock" />}
              </button>
            </SheetClose>
          ))}
        </div>

        <h3>Emergência</h3>
        <div className="fd-calls">
          {EMERGENCY.map((e) => <a key={e.n} href={`tel:${e.n}`} aria-label={`Ligar para ${e.label}, ${e.n}`}><b>{e.n}</b>{e.label}</a>)}
        </div>

        <h3>Legislação</h3>
        <ul className="fd-laws">
          {LAWS.map((l) => <li key={l.href}><a href={l.href} target="_blank" rel="noopener noreferrer">{l.label}<ExternalLink size={15} aria-hidden /></a></li>)}
        </ul>

        {!isAuthed && (
          <SheetClose asChild>
            <button type="button" className="fd-drawer-login" onClick={() => navigate(`/?login=1&feature=${encodeURIComponent('Seu painel')}`)}>
              <LogIn size={18} aria-hidden />Entrar com a matrícula
            </button>
          </SheetClose>
        )}
      </SheetContent>
    </Sheet>
  );
}
