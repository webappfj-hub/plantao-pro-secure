import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, LogOut, RefreshCw, WifiOff, type LucideIcon } from 'lucide-react';
import { AgentQuickServicesMenu } from '@/components/AgentQuickServicesMenu';
import { ColorModeToggle } from '@/components/ColorModeToggle';
import { FullscreenButton } from '@/components/FullscreenButton';
import { RadioPlayerWidget } from '@/components/RadioPlayerWidget';
import { PlantaoMark } from '@/components/brand/PlantaoMark';
import { DeveloperSignature } from '@/components/DeveloperSignature';
import { NotificationsPanel } from '@/components/agent-panel/NotificationsPanel';
import { TEAM_PHOTO } from '@/components/landing/TeamCall';
import { TEAM_NAME } from '@/components/landing/schedule';
import { useAuth } from '@/contexts/AuthContext';
import { TEAM_COLORS, type TeamKey } from '@/lib/teamColors';

export interface PanelTab { value: string; label: string; title: string; icon: LucideIcon }

interface Props {
  agent: { id: string; name: string; team: string | null; avatar_url?: string | null; unitName?: string | null };
  tabs: PanelTab[];
  active: string;
  onChange: (value: string) => void;
  /** Carrega a aba antes do clique. */
  onHint: (value: string) => void;
  isOnline: boolean;
  children: ReactNode;
}

const titleCase = (s: string) => s.toLocaleLowerCase('pt-BR').replace(/(^|\s)(?!d[aeo]s?\s)\S/g, (c) => c.toLocaleUpperCase('pt-BR'));

/** Estrutura da área do agente: menu fixo, barra fina e uma área por vez, do tamanho da janela. */
export function PanelShell({ agent, tabs, active, onChange, onHint, isOnline, children }: Props) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const team = (agent.team ?? '').toUpperCase() as TeamKey;
  const known = team in TEAM_COLORS;
  const name = titleCase(agent.name);
  const [first, ...rest] = name.split(' ');
  const current = tabs.find((t) => t.value === active) ?? tabs[0];

  // No celular as abas rolam de lado: a ativa fica sempre à vista.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => { nav.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [active]);

  const logout = async () => {
    if (leaving) return;
    setLeaving(true);
    try { await Promise.race([signOut(), new Promise((r) => setTimeout(r, 1200))]); } catch { /* segue para o início */ }
    // Recarrega para descartar qualquer estado em memória.
    window.location.replace('/');
  };

  return (
    <div className="pn" style={known ? ({ '--t': TEAM_COLORS[team].hex } as CSSProperties) : undefined}>
      <aside className="pn-side">
        <button type="button" className="pn-brand" onClick={() => navigate('/?home=1')} aria-label="PlantãoPro, página inicial"><PlantaoMark size={30} /><b>PlantãoPro</b></button>
        <button type="button" className="pn-me" onClick={() => navigate('/agent-profile')} aria-label={`Abrir perfil de ${name}`}>
          {known && <img src={TEAM_PHOTO[team]} alt="" className="pn-me-bg" />}
          <span className="pn-ava">{agent.avatar_url ? <img src={agent.avatar_url} alt="" /> : first?.[0]}</span>
          <span><b>{first} {rest[rest.length - 1] ?? ''}</b><small>{known ? `Equipe ${TEAM_NAME[team]}` : 'Sem equipe'}</small></span>
        </button>
        <nav ref={nav} role="tablist" aria-label="Áreas do painel" aria-orientation="vertical">
          {tabs.map((t) => (
            <button key={t.value} type="button" role="tab" aria-selected={t.value === active} title={t.title} onPointerEnter={() => onHint(t.value)} onFocus={() => onHint(t.value)} onClick={() => onChange(t.value)}>
              <t.icon size={20} aria-hidden /><span>{t.label}</span>
            </button>
          ))}
        </nav>
        <div className="pn-side-end">
          <button type="button" onClick={() => navigate('/?home=1')}><Home size={19} aria-hidden /><span>Página inicial</span></button>
          <button type="button" onClick={() => void logout()} disabled={leaving} data-testid="logout-button"><LogOut size={19} aria-hidden /><span>{leaving ? 'Saindo…' : 'Sair'}</span></button>
          <DeveloperSignature compact onDark />
        </div>
      </aside>

      <div className="pn-main">
        <header className="pn-top">
          <div><h1>{current.title}</h1><p>{[agent.unitName, known && `Equipe ${TEAM_NAME[team]}`].filter(Boolean).join(', ')}</p></div>
          {!isOnline && <span className="pn-off"><WifiOff size={16} aria-hidden />Sem internet</span>}
          <div className="pn-tools">
            <NotificationsPanel agentId={agent.id} />
            <button type="button" className="fd-icon pn-wide" onClick={() => window.location.reload()} aria-label="Atualizar dados" title="Atualizar dados"><RefreshCw size={18} aria-hidden /></button>
            <span className="pn-wide"><RadioPlayerWidget variant="header" /></span>
            <ColorModeToggle variant="header" />
            <span className="pn-wide"><FullscreenButton /></span>
            <AgentQuickServicesMenu variant="header" />
            <button type="button" className="fd-icon pn-narrow" onClick={() => void logout()} disabled={leaving} aria-label="Sair"><LogOut size={18} aria-hidden /></button>
          </div>
        </header>
        <div className="pn-body" data-tab={active}>{children}</div>
        {known && <img src={TEAM_PHOTO[team]} alt="" className="pn-scene" />}
      </div>
    </div>
  );
}
