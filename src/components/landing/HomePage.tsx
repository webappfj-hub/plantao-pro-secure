import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, CalendarDays, CalendarOff, ClipboardList, Clock, Lock, LogIn, LogOut, MessageCircle, User, Users } from 'lucide-react';
import { PlantaoMark } from '@/components/brand/PlantaoMark';
import { DeveloperSignature } from '@/components/DeveloperSignature';
import { HomeAgentInfoBanner } from '@/components/HomeAgentInfoBanner';
import { HomeRoundAlert } from '@/components/home/HomeRoundAlert';
import { OperatorHeaderControls } from '@/components/layout/OperatorHeaderControls';
import { useOperationalMetrics } from '@/hooks/useOperationalMetrics';
import { useServerTime } from '@/hooks/useServerTime';
import { useVisitorPresence } from '@/hooks/useVisitorPresence';
import { getDutyTeam } from '@/lib/dutyTeam';
import type { TeamKey } from '@/lib/teamColors';
import { RoundSplitter } from './RoundSplitter';
import { ScaleCalendar } from './ScaleCalendar';
import { UnitsRoad } from './UnitsRoad';
import { TEAM_NAME, TZ, rotationFrom } from './schedule';

import rondaPhoto from '@/assets/midias/ronda-noturna.webp';
import alfa from '@/assets/midias/turma-alfa.webp';
import bravo from '@/assets/midias/turma-bravo.webp';
import charlie from '@/assets/midias/turma-charlie.webp';
import delta from '@/assets/midias/turma-delta.webp';

const PHOTOS: Record<TeamKey, string> = { ALFA: alfa, BRAVO: bravo, CHARLIE: charlie, DELTA: delta };
const STARTS = ['De plantão agora', 'Assume às 07:00', 'Assume em 2 dias', 'Assume em 3 dias'];

const SHORTCUTS = [
  { name: 'Banco de horas', icon: Clock, to: '/agent-panel?tab=bh' },
  { name: 'Permutas', icon: ArrowLeftRight, to: '/agent-panel?tab=permutas' },
  { name: 'Folgas', icon: CalendarOff, to: '/agent-panel?tab=folgas' },
  { name: 'Chat da equipe', icon: MessageCircle, to: '/agent-panel?tab=chat' },
];
const TABS = [
  { id: 'escala', label: 'Escala do mês' },
  { id: 'divisao', label: 'Dividir ronda' },
  { id: 'unidades', label: 'Unidades' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const hourFmt = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });

function goTo(id: string) {
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
}

interface Props {
  loggedIn: boolean;
  firstName?: string;
  agentTeam?: string | null;
  onOpenPanel: () => void;
  onLogout: () => void;
  loggingOut: boolean;
  onTeamClick: (team: string) => void;
  /** Entrada direta pela matrícula; a equipe é reconhecida pelo cadastro. */
  onAccess: (matricula: string) => void;
  checking: boolean;
  onRestricted: (feature: string) => void;
  onMaster: () => void;
  quickAccess?: ReactNode;
}

export function HomePage(p: Props) {
  const navigate = useNavigate();
  const now = useServerTime(15_000);
  const duty = getDutyTeam(now);
  const metrics = useOperationalMetrics();
  const online = useVisitorPresence();
  const order = rotationFrom(duty.team);
  const mins = Math.max(1, Math.ceil(duty.msToChange / 60_000));
  const left = mins >= 60 ? `${Math.floor(mins / 60)}h${String(mins % 60).padStart(2, '0')}` : `${mins} min`;
  const mine = (p.agentTeam ?? '').toUpperCase() as TeamKey;

  const [openTeam, setOpenTeam] = useState<TeamKey | null>(null);
  const shownTeam = openTeam ?? duty.team;
  const [tab, setTab] = useState<TabId>('escala');
  const openTab = (id: TabId) => { setTab(id); goTo('consulta'); };

  const [matricula, setMatricula] = useState('');
  const [error, setError] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const hero = useRef<HTMLElement>(null);
  const sign = useRef<HTMLDivElement>(null);
  const [heroSeen, setHeroSeen] = useState(true);
  const [endSeen, setEndSeen] = useState(false);
  // Some na abertura (já tem a entrada) e no rodapé (para não cobrir a assinatura).
  const dock = !heroSeen && !endSeen;

  useEffect(() => {
    if (!hero.current || !sign.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.target === hero.current) setHeroSeen(e.isIntersecting);
      else setEndSeen(e.isIntersecting);
    }), { rootMargin: '-320px 0px 0px' });
    io.observe(hero.current);
    io.observe(sign.current);
    return () => io.disconnect();
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (matricula.length !== 6) {
      setError('Digite os 6 primeiros números da sua matrícula.');
      field.current?.focus();
      return;
    }
    setError('');
    p.onAccess(matricula);
  };
  const enter = () => {
    if (p.loggedIn) return p.onOpenPanel();
    goTo('inicio');
    window.setTimeout(() => field.current?.focus({ preventScroll: true }), 450);
  };

  const people = metrics.agentsRegistered
    ? `São ${metrics.agentsRegistered} agentes cadastrados${online > 1 ? ` e ${online} pessoas no site agora` : ''}.`
    : null;

  return (
    <div className="ph">
      <header className="ph-head ph-night">
        <div className="ph-wrap">
          <button type="button" className="ph-brand" onClick={() => goTo('inicio')} aria-label="PlantãoPro, voltar ao início">
            <PlantaoMark size={34} />
            <span className="ph-word">PlantãoPro</span>
          </button>
          <nav className="ph-nav" aria-label="Seções da página">
            <button type="button" onClick={() => goTo('inicio')}>Equipes</button>
            <button type="button" onClick={() => navigate('/rondas')}>Rondas</button>
            <button type="button" onClick={() => openTab('escala')}>Escala</button>
            <button type="button" onClick={() => openTab('unidades')}>Unidades</button>
          </nav>
          <span className="ph-clock"><b className="ph-num">{hourFmt.format(now)}</b> no Acre</span>
          <OperatorHeaderControls />
          <button type="button" className="ph-btn ph-btn-main" onClick={enter}>{p.loggedIn ? 'Meu painel' : 'Entrar'}</button>
        </div>
      </header>

      <section className="ph-start ph-night" id="inicio" ref={hero}>
        <div className="ph-wrap">
          <h1>{p.loggedIn ? 'Equipes de plantão' : 'Toque na sua equipe para entrar'}</h1>
          <div className="ph-teams">
            {order.map((t, i) => (
              <button
                key={t}
                type="button"
                className="ph-team"
                data-team={t}
                data-open={t === shownTeam}
                data-duty={i === 0}
                onMouseEnter={() => setOpenTeam(t)}
                onFocus={() => setOpenTeam(t)}
                onClick={() => (p.loggedIn ? p.onOpenPanel() : p.onTeamClick(t))}
              >
                <img src={PHOTOS[t]} alt="" />
                <span><b>{TEAM_NAME[t]}</b><small className="ph-num">{i === 0 ? `De plantão, troca em ${left}` : STARTS[i]}</small><em>{p.loggedIn ? 'Abrir painel' : 'Entrar'}</em></span>
              </button>
            ))}
          </div>
          <div className="ph-quick">
            <div className="ph-box">
            {p.loggedIn ? (
              <div>
                {p.firstName && <p style={{ margin: '0 0 14px', fontSize: '1.125rem' }}>Olá, {p.firstName}.</p>}
                <HomeAgentInfoBanner />
                <div className="ph-row" style={{ marginTop: 22 }}>
                  <button type="button" className="ph-btn ph-btn-main" onClick={p.onOpenPanel}><User size={19} aria-hidden />Abrir meu painel</button>
                  <button type="button" className="ph-link" data-testid="home-logout-button" disabled={p.loggingOut} onClick={p.onLogout}>
                    <LogOut size={16} aria-hidden style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />{p.loggingOut ? 'Saindo…' : 'Sair'}
                  </button>
                </div>
              </div>
            ) : (
              <form className="ph-access" onSubmit={submit} noValidate>
                <label htmlFor="ph-matricula">Ou digite a sua matrícula</label>
                <div className="ph-access-row">
                  <input
                    ref={field}
                    id="ph-matricula"
                    className="ph-field"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="000000"
                    maxLength={6}
                    value={matricula}
                    aria-invalid={!!error}
                    aria-describedby="ph-matricula-note"
                    onChange={(e) => { setMatricula(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                  />
                  <button type="submit" className="ph-btn ph-btn-main" disabled={p.checking}>{p.checking ? 'Verificando…' : 'Continuar'}</button>
                </div>
                <p id="ph-matricula-note" className={`ph-note${error ? ' ph-err' : ''}`} role={error ? 'alert' : undefined}>
                  {error || 'Os 6 primeiros números.'}
                </p>
                {p.quickAccess && <div style={{ marginTop: 22 }}>{p.quickAccess}</div>}
              </form>
            )}
            </div>
            <button type="button" className="ph-tile ph-tile-main" onClick={() => navigate('/rondas')}>
              <img src={rondaPhoto} alt="" />
              <ClipboardList size={26} aria-hidden /><b>Gestor de rondas</b><small>Abre sem matrícula</small>
            </button>
            {SHORTCUTS.map((x) => (
              <button key={x.name} type="button" className="ph-tile" onClick={() => (p.loggedIn ? navigate(x.to) : p.onRestricted(x.name))}>
                <x.icon size={24} aria-hidden /><b>{x.name}</b>
                {!p.loggedIn && <Lock size={14} aria-label="Exige matrícula" className="ph-tile-lock" />}
              </button>
            ))}
          </div>
          <HomeRoundAlert className="mt-3" />
        </div>
      </section>

      <section className="ph-consult" id="consulta">
        <div className="ph-wrap">
          <div className="ph-tabbar" role="tablist" aria-label="Consultas sem matrícula">
            {TABS.map((x) => <button key={x.id} type="button" role="tab" id={`tab-${x.id}`} aria-selected={tab === x.id} aria-controls="ph-panel" onClick={() => setTab(x.id)}>{x.label}</button>)}
          </div>
          <div id="ph-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === 'escala' && <ScaleCalendar now={now} initialTeam={TEAM_NAME[mine] ? mine : duty.team} />}
            {tab === 'divisao' && <RoundSplitter />}
            {tab === 'unidades' && <UnitsRoad people={people} />}
          </div>
        </div>
      </section>

      <footer className="ph-end ph-night">
        <div className="ph-wrap" ref={sign}>
          <div className="ph-foot">
            <DeveloperSignature onDark compact />
            <button type="button" onClick={() => navigate('/about')}>Sobre</button>
            <button type="button" onClick={() => navigate('/install')}>Instalar no celular</button>
            <button type="button" onClick={p.onMaster} aria-label="Acesso Administrador Master"><Lock size={15} aria-hidden />Administração</button>
            <span className="ph-legal">Projeto independente. Não é um aplicativo oficial do ISE nem do Governo do Acre.</span>
          </div>
        </div>
      </footer>

      <nav className="ph-dock" aria-label="Atalhos" data-show={dock} data-authed={p.loggedIn}>
        <button type="button" onClick={() => goTo('inicio')}><Users size={19} aria-hidden />Equipes</button>
        <button type="button" onClick={() => openTab('escala')}><CalendarDays size={19} aria-hidden />Escala</button>
        <button type="button" onClick={() => navigate('/rondas')}><ClipboardList size={19} aria-hidden />Rondas</button>
        <button type="button" className="on" onClick={enter}><LogIn size={19} aria-hidden />{p.loggedIn ? 'Painel' : 'Entrar'}</button>
      </nav>
    </div>
  );
}
