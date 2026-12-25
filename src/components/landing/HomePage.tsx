import { LiveOnline } from './LiveOnline';
import { AssinaturaQR } from '@/components/AssinaturaQR';
import { useSlidingTab } from '@/hooks/useSlidingTab';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarDays, ClipboardList, Gamepad2, Lock, LogIn, LogOut, QrCode, User, Users } from 'lucide-react';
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
import { ScaleCalendar } from './ScaleCalendar';
import { UnitsRoad } from './UnitsRoad';
import { RadioCodes } from '@/features/codigos/RadioCodes';
import { TeamCall } from './TeamCall';
import { DutyObject, type DutyObjectId } from './DutyObjects';
import { TEAM_NAME, TZ, rotationFrom } from './schedule';

import { UnitSwitcher } from '@/components/UnitSwitcher';
import { useUnit } from '@/lib/unitTheme';

const SHORTCUTS: { name: string; id: DutyObjectId; note: string }[] = [
  { name: 'Banco de horas', id: 'bh', note: 'Lance e confira as suas horas' },
  { name: 'Permutas', id: 'permutas', note: 'Troque com um colega' },
  { name: 'Folgas', id: 'folgas', note: 'Peça e acompanhe os dias' },
  { name: 'Chat da equipe', id: 'chat', note: 'Fale com quem está no turno' },
];
const TABS = [
  { id: 'escala', label: 'Escala do mês' },
  { id: 'codigos', label: 'Códigos de rádio' },
  { id: 'unidades', label: 'Unidades' },
] as const;
type TabId = (typeof TABS)[number]['id'];
type Area = 'inicio' | TabId;

const hourFmt = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });

interface Props {
  loggedIn: boolean;
  firstName?: string;
  agentTeam?: string | null;
  onOpenPanel: () => void;
  onLogout: () => void;
  loggingOut: boolean;
  /** Função bloqueada que o visitante tentou abrir. */
  pedido?: { nome: string } | null;
  /** Entrada direta pela matrícula; a equipe é reconhecida pelo cadastro. */
  onAccess: (matricula: string) => void;
  checking: boolean;
  onRestricted: (feature: string) => void;
  onMaster: () => void;
  quickAccess?: ReactNode;
}

export function HomePage(p: Props) {
  const navigate = useNavigate();
  const unit = useUnit();
  const now = useServerTime(15_000);
  const duty = getDutyTeam(now);
  const metrics = useOperationalMetrics();
  const online = useVisitorPresence();
  const mine = (p.agentTeam ?? '').toUpperCase() as TeamKey;

  // Cada item do menu abre só a sua área. O endereço guarda qual é, para o Voltar do navegador funcionar.
  const [busca, setBusca] = useSearchParams();
  const area: Area = TABS.find((t) => t.id === busca.get('area'))?.id ?? 'inicio';
  const abrir = (id: Area) => {
    if (id !== area) setBusca((q) => { const n = new URLSearchParams(q); n.delete('equipe'); if (id === 'inicio') n.delete('area'); else n.set('area', id); return n; });
    raiz.current?.scrollIntoView({ block: 'start' });
  };

  const [matricula, setMatricula] = useState('');
  const [error, setError] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const tabbar = useRef<HTMLDivElement>(null);
  useSlidingTab(tabbar);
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
  const campo = () => window.setTimeout(() => { field.current?.scrollIntoView({ block: 'center' }); field.current?.focus({ preventScroll: true }); }, 80);
  const enter = () => {
    if (p.loggedIn) return p.onOpenPanel();
    abrir('inicio');
    campo();
  };
  useEffect(() => { if (p.pedido) { const t = campo(); return () => window.clearTimeout(t); } }, [p.pedido]);
  // Visitante que toca na equipe vê a escala dela; login é só pelo campo da matrícula.
  const verEscala = (t: TeamKey) => {
    setBusca((q) => { const n = new URLSearchParams(q); n.set('area', 'escala'); n.set('equipe', t); return n; });
    raiz.current?.scrollIntoView({ block: 'start' });
  };
  const pedida = (busca.get('equipe') ?? '') as TeamKey;

  const people = metrics.agentsRegistered
    ? `São ${metrics.agentsRegistered} agentes cadastrados${online > 1 ? ` e ${online} pessoas no site agora` : ''}.`
    : null;

  return (
    <div ref={raiz} className="ph" data-area={area}>
      <header className="ph-head ph-night">
        <div className="ph-wrap">
          <button type="button" className="ph-brand" onClick={() => abrir('inicio')} aria-label="PlantãoPro, voltar ao início">
            <PlantaoMark size={34} />
            <span className="ph-word">PlantãoPro</span>
          </button>
          {/* Celular: ocupa o meio da barra com o nome e o relógio do Acre. */}
          <p className="ph-live">
            <b>Plantão<em>Pro</em></b>
            <span><i aria-hidden />Equipe {TEAM_NAME[duty.team]} <time className="ph-num">{hourFmt.format(now)}</time></span>
          </p>
          <UnitSwitcher className="ph-head-unit" />
          <nav className="ph-nav" aria-label="Áreas do site">
            <button type="button" aria-current={area === 'inicio' ? 'page' : undefined} onClick={() => abrir('inicio')}>Equipes</button>
            <button type="button" className="ph-nav-gestor" onClick={() => navigate('/rondas')}><ClipboardList size={17} aria-hidden />Gestor de rondas</button>
            <button type="button" aria-current={area === 'escala' ? 'page' : undefined} onClick={() => abrir('escala')}>Escala</button>
            <button type="button" aria-current={area === 'unidades' ? 'page' : undefined} onClick={() => abrir('unidades')}>Unidades</button>
            <button type="button" aria-current={area === 'codigos' ? 'page' : undefined} onClick={() => abrir('codigos')}>Códigos</button>
            <button type="button" onClick={() => navigate('/jogos')}>Jogos</button>
          </nav>
          <button type="button" className="ph-gestor-mini" onClick={() => navigate('/rondas')} aria-label="Gestor de rondas"><ClipboardList size={18} aria-hidden /><span>Rondas</span></button>
          <span className="ph-clock"><b className="ph-num">{hourFmt.format(now)}</b> no Acre</span>
          <OperatorHeaderControls />
          <button type="button" className="ph-btn ph-btn-main" onClick={enter}>{p.loggedIn ? 'Meu painel' : 'Entrar'}</button>
        </div>
      </header>

      <HomeRoundAlert />

      {area === 'inicio' ? (
        <section className="ph-start ph-night" id="inicio">
          <img key={unit.slug} src={unit.photo} alt="" className="ph-bg" />
          <div className="ph-wrap">
            <div className="ph-top"><UnitSwitcher variant="hero" /><LiveOnline /></div>
            <TeamCall loggedIn={p.loggedIn} onPick={(t) => (p.loggedIn ? p.onOpenPanel() : verEscala(t))} />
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
                  <label htmlFor="ph-matricula">Entre com a sua matrícula</label>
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
                    <span className="ph-digits" aria-hidden>{Array.from({ length: 6 }, (_, i) => <i key={i} data-on={i < matricula.length} />)}</span>
                    <button type="submit" className="ph-btn ph-btn-main" data-ready={matricula.length === 6} disabled={p.checking}>{p.checking ? 'Verificando…' : 'Continuar'}</button>
                  </div>
                  <p id="ph-matricula-note" className={`ph-note${error ? ' ph-err' : ''}`} role={error ? 'alert' : undefined}>
                    {error || (p.pedido ? `Para abrir ${p.pedido.nome}, digite os 6 primeiros números.` : 'Os 6 primeiros números.')}
                  </p>
                  {p.quickAccess && <div style={{ marginTop: 22 }}>{p.quickAccess}</div>}
                </form>
              )}
              </div>
              {SHORTCUTS.map((x) => (
                <button key={x.name} type="button" className="ph-tile" onClick={() => (p.loggedIn ? navigate(`/agent-panel?tab=${x.id}`) : p.onRestricted(x.name))}>
                  <DutyObject id={x.id} now={now} order={rotationFrom(duty.team)} />
                  <b>{x.name}</b>
                  <small>{x.note}</small>
                  {!p.loggedIn && <Lock size={14} aria-label="Exige matrícula" className="ph-tile-lock" />}
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section className="ph-consult" id="consulta">
          <div className="ph-wrap">
            <div ref={tabbar} className="ph-tabbar" role="tablist" aria-label="Consultas sem matrícula">
              {TABS.map((x) => <button key={x.id} type="button" role="tab" id={`tab-${x.id}`} aria-selected={area === x.id} aria-controls="ph-panel" onClick={() => abrir(x.id)}>{x.label}</button>)}
            </div>
            <div id="ph-panel" role="tabpanel" aria-labelledby={`tab-${area}`}>
              {area === 'escala' && <ScaleCalendar key={unit.slug + pedida} now={now} initialTeam={TEAM_NAME[pedida] ? pedida : TEAM_NAME[mine] ? mine : duty.team} />}
              {area === 'codigos' && <RadioCodes />}
              {area === 'unidades' && <><img key={unit.slug} src={unit.photo} alt="" className="ph-scene" /><UnitsRoad people={people} /></>}
            </div>
          </div>
        </section>
      )}

      <footer className="ph-end ph-night">
        <div className="ph-wrap">
          <div className="ph-foot">
            <DeveloperSignature onDark compact />
            <button type="button" onClick={() => navigate('/about')}>Sobre</button>
            <button type="button" onClick={() => navigate('/install')}>Instalar no celular</button>
            <button type="button" onClick={p.onMaster} aria-label="Acesso Administrador Master"><Lock size={15} aria-hidden />Administração</button>
            <details className="ph-sobreqr"><summary><QrCode size={16} aria-hidden />QR code</summary><AssinaturaQR className="ph-qr" /></details>
            <span className="ph-legal">Projeto independente. Não é um aplicativo oficial do ISE nem do Governo do Acre.</span>
          </div>
        </div>
      </footer>

      {/* Barra do aplicativo (celular): fica no body para nunca sair do lugar na rolagem. */}
      {createPortal(
        <nav className="ph-dock" aria-label="Atalhos">
          <button type="button" aria-current={area === 'inicio' ? 'page' : undefined} onClick={() => abrir('inicio')}><Users size={21} aria-hidden />Equipes</button>
          <button type="button" aria-current={area === 'escala' ? 'page' : undefined} onClick={() => abrir('escala')}><CalendarDays size={21} aria-hidden />Escala</button>
          <button type="button" className="ph-dock-main" onClick={() => navigate('/rondas')}><i><ClipboardList size={24} aria-hidden /></i>Rondas</button>
          <button type="button" onClick={() => navigate('/jogos')}><Gamepad2 size={21} aria-hidden />Jogos</button>
          <button type="button" onClick={enter}>{p.loggedIn ? <User size={21} aria-hidden /> : <LogIn size={21} aria-hidden />}{p.loggedIn ? 'Painel' : 'Entrar'}</button>
        </nav>,
        document.body,
      )}
    </div>
  );
}
