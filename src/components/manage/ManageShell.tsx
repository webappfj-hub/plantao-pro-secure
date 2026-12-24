import { useEffect, useRef, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, LogOut, RefreshCw, type LucideIcon } from 'lucide-react';
import { AgentQuickServicesMenu } from '@/components/AgentQuickServicesMenu';
import { ColorModeToggle } from '@/components/ColorModeToggle';
import { FullscreenButton } from '@/components/FullscreenButton';
import { RadioPlayerWidget } from '@/components/RadioPlayerWidget';
import { DeveloperSignature } from '@/components/DeveloperSignature';
import { PlantaoMark } from '@/components/brand/PlantaoMark';
import { cn } from '@/lib/utils';

export interface ManageTab { value: string; label: string; hint: string; icon: LucideIcon; count?: number }
export interface ManageGroup { label?: string; tabs: ManageTab[] }

interface Props {
  /** Nome do painel, no topo do menu. */
  role: string;
  /** Quem está usando. */
  who: string;
  groups: ManageGroup[];
  active: string;
  onChange: (value: string) => void;
  onLogout: () => void;
  leaving?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  tools?: ReactNode;
  children: ReactNode;
}

/** Estrutura dos painéis de gestão: a mesma do agente, com o menu separado por assunto. */
export function ManageShell({ role, who, groups, active, onChange, onLogout, leaving, onRefresh, refreshing, tools, children }: Props) {
  const navigate = useNavigate();
  const current = groups.flatMap((g) => g.tabs).find((t) => t.value === active);

  const nav = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    nav.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    body.current?.scrollTo(0, 0);
  }, [active]);

  return (
    <div className="pn mg">
      <aside className="pn-side">
        <button type="button" className="pn-brand" onClick={() => navigate('/?home=1')} aria-label="PlantãoPro, página inicial"><PlantaoMark size={30} /><b>PlantãoPro</b></button>
        <p className="mg-who"><b>{role}</b><span>{who}</span></p>
        <nav ref={nav} role="tablist" aria-label={`Áreas do painel ${role}`} aria-orientation="vertical">
          {groups.map((g, i) => (
            <div key={g.label ?? i} className="mg-group" role="presentation">
              {g.label && <p>{g.label}</p>}
              {g.tabs.map((t) => (
                <button key={t.value} type="button" role="tab" aria-selected={t.value === active} onClick={() => onChange(t.value)}>
                  <t.icon size={19} aria-hidden /><span>{t.label}</span>
                  {!!t.count && <em aria-label={`${t.count} pendentes`}>{t.count}</em>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="pn-side-end">
          <button type="button" onClick={() => navigate('/?home=1')}><Home size={19} aria-hidden /><span>Página inicial</span></button>
          <button type="button" onClick={onLogout} disabled={leaving}><LogOut size={19} aria-hidden /><span>{leaving ? 'Saindo…' : 'Sair'}</span></button>
          <DeveloperSignature compact onDark />
        </div>
      </aside>

      <div className="pn-main">
        <header className="pn-top">
          <div><h1>{current?.label ?? role}</h1><p>{current?.hint}</p></div>
          <div className="pn-tools">
            {onRefresh && <button type="button" className="fd-icon" onClick={onRefresh} disabled={refreshing} aria-label="Atualizar dados" title="Atualizar dados"><RefreshCw size={18} aria-hidden className={cn(refreshing && 'animate-spin')} /></button>}
            {tools}
            <span className="pn-wide"><RadioPlayerWidget variant="header" /></span>
            <ColorModeToggle variant="header" />
            <span className="pn-wide"><FullscreenButton /></span>
            <span className="pn-wide"><AgentQuickServicesMenu variant="header" /></span>
            <button type="button" className="fd-icon pn-narrow" onClick={() => navigate('/?home=1')} aria-label="Página inicial"><Home size={18} aria-hidden /></button>
            <button type="button" className="fd-icon pn-narrow" onClick={onLogout} disabled={leaving} aria-label="Sair"><LogOut size={18} aria-hidden /></button>
          </div>
        </header>
        <div ref={body} className="mg-body gs" role="tabpanel" aria-label={current?.label}>{children}</div>
      </div>
    </div>
  );
}
