import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUp, CalendarDays, ChevronRight, ClipboardList, Lock, LogIn, LogOut, User, Users } from 'lucide-react';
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
import { DayTimeline } from './DayTimeline';
import { RoundSplitter } from './RoundSplitter';
import { ScaleCalendar } from './ScaleCalendar';
import { UnitsRoad } from './UnitsRoad';
import { TEAM_NAME, TZ, rotationFrom } from './schedule';

import equipePhoto from '@/assets/home/equipe-viatura.webp';
import rondaPhoto from '@/assets/midias/ronda-noturna.webp';
import fimPhoto from '@/assets/home/anoitecer.webp';
import alfa from '@/assets/midias/turma-alfa.webp';
import bravo from '@/assets/midias/turma-bravo.webp';
import charlie from '@/assets/midias/turma-charlie.webp';
import delta from '@/assets/midias/turma-delta.webp';

const PHOTOS: Record<TeamKey, string> = { ALFA: alfa, BRAVO: bravo, CHARLIE: charlie, DELTA: delta };
const STARTS = ['Até as 07:00', 'Assume às 07:00', 'Daqui a duas trocas', 'Daqui a três trocas'];

const PANEL = [
  { name: 'Banco de horas', text: 'Saldo, extrato e horas extras de cada plantão registrado.', to: '/agent-panel?tab=bh' },
  { name: 'Permutas', text: 'Peça uma troca de plantão e acompanhe a aprovação.', to: '/agent-panel?tab=permutas' },
  { name: 'Folgas', text: 'Marque, edite e consulte suas folgas do mês.', to: '/agent-panel?tab=folgas' },
  { name: 'Agenda', text: 'Compromissos e lembretes ao lado da sua escala.', to: '/agenda' },
];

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
    }), { rootMargin: '-200px 0px 0px' });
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
            <button type="button" onClick={() => goTo('plantao')}>O plantão</button>
            <button type="button" onClick={() => goTo('escala')}>Escala</button>
            <button type="button" onClick={() => goTo('equipes')}>Equipes</button>
            <button type="button" onClick={() => goTo('rondas')}>Rondas</button>
            <button type="button" onClick={() => goTo('unidades')}>Unidades</button>
          </nav>
          <span className="ph-clock"><b className="ph-num">{hourFmt.format(now)}</b> no Acre</span>
          <OperatorHeaderControls />
          <button type="button" className="ph-btn ph-btn-main" onClick={enter}>{p.loggedIn ? 'Meu painel' : 'Entrar'}</button>
        </div>
      </header>

      <section className="ph-hero ph-night" id="inicio" ref={hero}>
        <img src={equipePhoto} alt="Quatro agentes socioeducativos, de farda caqui e azul-marinho, ao lado da viatura" width={1672} height={941} fetchPriority="high" />
        <div className="ph-wrap">
          <div>
            <h1>Plantão organizado, unidade segura</h1>
            <p className="ph-hero-sub">Escala, rondas, banco de horas e permutas dos agentes socioeducativos do Acre, no celular e no computador.</p>
          </div>
          <div className="ph-box">
            {p.loggedIn ? (
              <div>
                {p.firstName && <p style={{ margin: '0 0 14px', fontSize: '1.125rem' }}>Olá, {p.firstName}.</p>}
                <HomeAgentInfoBanner />
                <div className="ph-row" style={{ marginTop: 22 }}>
                  <button type="button" className="ph-btn ph-btn-main" onClick={p.onOpenPanel}><User size={19} aria-hidden />Abrir meu painel</button>
                  <button type="button" className="ph-btn ph-btn-line" onClick={() => navigate('/rondas')}><ClipboardList size={19} aria-hidden />Gestor de rondas</button>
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
                  <button type="submit" className="ph-btn ph-btn-main" disabled={p.checking}>{p.checking ? 'Verificando…' : 'Continuar'}</button>
                </div>
                <p id="ph-matricula-note" className={`ph-note${error ? ' ph-err' : ''}`} role={error ? 'alert' : undefined}>
                  {error || 'São os 6 primeiros números. A senha vem no próximo passo.'}
                </p>
                <button type="button" className="ph-link" onClick={() => navigate('/rondas')} style={{ marginTop: 14 }}>Abrir o gestor de rondas sem entrar</button>
                {p.quickAccess && <div style={{ marginTop: 22 }}>{p.quickAccess}</div>}
              </form>
            )}
            <HomeRoundAlert className="mt-5" />
          </div>
        </div>
      </section>

      <section className="ph-night" aria-label="Equipe de plantão agora">
        <div className="ph-wrap">
          <div className="ph-now">
            {order.map((t, i) => (
              <div key={t} data-team={t}>
                <div className="bar" aria-hidden><i style={{ width: i === 0 ? `${100 - duty.msToChange / 864_000}%` : 0 }} /></div>
                <b><i aria-hidden />{TEAM_NAME[t]}{i === 0 ? ' de plantão' : ''}</b>
                <span className="ph-num">{i === 0 ? `Troca em ${left}` : STARTS[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <DayTimeline now={now} />

      <section className="ph-sec" id="escala">
        <div className="ph-wrap">
          <h2>Quando é o seu próximo plantão?</h2>
          <p className="ph-lead">Escolha a equipe e veja o mês inteiro. Cada plantão vai das 07:00 às 07:00 do dia seguinte, no horário do Acre.</p>
          <ScaleCalendar now={now} initialTeam={TEAM_NAME[mine] ? mine : duty.team} />
        </div>
      </section>

      <section className="ph-sec" id="equipes" style={{ paddingTop: 0 }}>
        <div className="ph-wrap">
          <h2>Quatro equipes, uma troca por dia</h2>
          <p className="ph-lead">Estão na ordem em que assumem o plantão. Escolha a sua para entrar.</p>
          <div className="ph-teams">
            {order.map((t, i) => (
              <button
                key={t}
                type="button"
                className="ph-team"
                data-team={t}
                data-open={t === shownTeam}
                onMouseEnter={() => setOpenTeam(t)}
                onFocus={() => setOpenTeam(t)}
                onClick={() => (p.loggedIn ? p.onOpenPanel() : p.onTeamClick(t))}
              >
                <img src={PHOTOS[t]} alt="" loading="lazy" />
                <span><b>{TEAM_NAME[t]}</b><small>{i === 0 ? 'De plantão agora' : STARTS[i]}</small><em>{p.loggedIn ? 'Abrir meu painel' : 'Entrar com esta equipe'}</em></span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="ph-sec ph-night" id="rondas">
        <img src={rondaPhoto} alt="" loading="lazy" />
        <div className="ph-wrap ph-round">
          <div>
            <h2>Divida a ronda sem fazer conta</h2>
            <p className="ph-lead">Diga quantos agentes e o horário. No gestor, cada um recebe o seu quarto com nome, cronômetro, ocorrências e histórico do turno.</p>
            <button type="button" className="ph-btn ph-btn-main" style={{ marginTop: 28 }} onClick={() => navigate('/rondas')}>
              <ClipboardList size={19} aria-hidden />Abrir gestor de rondas
            </button>
          </div>
          <RoundSplitter />
        </div>
      </section>

      <section className="ph-sec">
        <div className="ph-wrap ph-panel">
          <div>
            <h2>O resto está no seu painel</h2>
            <p className="ph-lead">{p.loggedIn ? 'Abra direto o que você precisa.' : 'Para abrir, informe a sua matrícula.'}</p>
          </div>
          <ul className="ph-list">
            {PANEL.map((f) => (
              <li key={f.name}>
                <button type="button" onClick={() => (p.loggedIn ? navigate(f.to) : p.onRestricted(f.name))}>
                  <b>{f.name}</b><span>{f.text}</span>
                  {p.loggedIn ? <ChevronRight size={20} aria-hidden /> : <Lock size={18} aria-hidden />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ph-sec" id="unidades" style={{ paddingTop: 0 }}>
        <div className="ph-wrap"><UnitsRoad people={people} /></div>
      </section>

      <footer className="ph-end ph-night">
        <img className="ph-end-pic" src={fimPhoto} alt="Agente socioeducativo observa a unidade ao anoitecer, com a bandeira do Acre ao lado" loading="lazy" />
        <div className="ph-wrap">
          <div className="ph-end-grid" ref={sign}>
            <div>
              <h2>Do início ao fim do turno</h2>
              <p className="ph-lead">
                PlantãoPro é um projeto independente, criado por um agente socioeducativo de Feijó. Não é um aplicativo oficial do ISE nem do Governo do Acre.
              </p>
              <button type="button" className="ph-link" style={{ marginTop: 14 }} onClick={() => navigate('/about')}>Conhecer o projeto</button>
            </div>
            <DeveloperSignature onDark className="ph-sign" />
          </div>
          <div className="ph-foot">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'hsl(var(--foreground))' }}><PlantaoMark size={22} />PlantãoPro, {new Date().getFullYear()}</span>
            <button type="button" onClick={() => navigate('/install')}>Instalar no celular</button>
            <button type="button" onClick={p.onMaster} aria-label="Acesso Administrador Master"><Lock size={15} aria-hidden />Administração</button>
            <button type="button" onClick={() => goTo('inicio')} style={{ marginLeft: 'auto' }}><ArrowUp size={16} aria-hidden />Voltar ao topo</button>
          </div>
        </div>
      </footer>

      <nav className="ph-dock" aria-label="Atalhos" data-show={dock} data-authed={p.loggedIn}>
        <button type="button" onClick={() => goTo('escala')}><CalendarDays size={19} aria-hidden />Escala</button>
        <button type="button" onClick={() => goTo('equipes')}><Users size={19} aria-hidden />Equipes</button>
        <button type="button" onClick={() => navigate('/rondas')}><ClipboardList size={19} aria-hidden />Rondas</button>
        <button type="button" className="on" onClick={enter}><LogIn size={19} aria-hidden />{p.loggedIn ? 'Painel' : 'Entrar'}</button>
      </nav>
    </div>
  );
}
