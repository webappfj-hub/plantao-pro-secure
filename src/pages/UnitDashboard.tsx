import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAgentProfile } from '@/hooks/useAgentProfile';
import { supabase } from '@/integrations/supabase/client';
import { Sidebar } from '@/components/layout/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useWelcomeHintEnabled } from '@/hooks/useWelcomeHintEnabled';
import { PanelHero } from '@/components/panel/PanelHero';
import { TeamPatch } from '@/components/landing/TeamPatch';
import { TEAM_NAME } from '@/components/landing/schedule';
import type { TeamKey } from '@/lib/teamColors';
import { formatUnitName } from '@/lib/unitNames';
import { unitFromName, useUnit } from '@/lib/unitTheme';
import {
  Loader2,
  MapPin,
  Users,
  Shield,
  Sword,
  Target,
  Calendar,
  Building2,
  User,
  Clock,
  History,
  ArrowLeft,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';


interface Unit {
  id: string;
  name: string;
  municipality: string;
}

interface Agent {
  id: string;
  name: string;
  team: string | null;
  is_active: boolean | null;
  matricula: string | null;
}

interface TeamStats {
  name: string;
  agents: Agent[];
  icon: any;
  color: string;
  bgColor: string;
}

const teamConfigs: Record<string, { icon: any; color: string; bgColor: string }> = {
  ALFA: { icon: Shield, color: 'text-emerald-400', bgColor: 'bg-emerald-500/20' },
  BRAVO: { icon: Sword, color: 'text-orange-400', bgColor: 'bg-orange-500/20' },
  CHARLIE: { icon: Target, color: 'text-blue-400', bgColor: 'bg-blue-500/20' },
  DELTA: { icon: Users, color: 'text-amber-300', bgColor: 'bg-amber-400/20' },
};

interface UnitHistoryEntry {
  id: string;
  action: string;
  agent_name: string | null;
  details: any;
  created_at: string;
}

export default function UnitDashboard() {
  const { unitId } = useParams<{ unitId: string }>();
  const { user, isLoading: authLoading, masterSession, isAdmin } = useAuth();
  const { agent: currentAgent } = useAgentProfile();
  const navigate = useNavigate();

  const theme = useUnit();
  const [unit, setUnit] = useState<Unit | null>(null);
  const [teamStats, setTeamStats] = useState<TeamStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showWelcomeDialog, setShowWelcomeDialog] = useState(false);
  const [welcomeName, setWelcomeName] = useState('');
  const [history, setHistory] = useState<UnitHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const canSeeHistory = !!masterSession || isAdmin;


  // Redirect only after loading is complete
  useEffect(() => {
    if (authLoading) return;
    
    // Don't redirect if we have any valid session
    if (user || masterSession) return;
    
    // Small delay to ensure state is settled
    const timer = setTimeout(() => {
      navigate('/auth', { replace: true });
    }, 200);
    
    return () => clearTimeout(timer);
  }, [user, authLoading, masterSession, navigate]);

  // Check for first access welcome dialog
  const { enabled: welcomeHintEnabled, loading: welcomeHintLoading } = useWelcomeHintEnabled();

  useEffect(() => {
    if (welcomeHintLoading || !welcomeHintEnabled) return;
    const firstAccessData = localStorage.getItem('plantaopro_first_access');
    if (firstAccessData) {
      try {
        const data = JSON.parse(firstAccessData);
        if (!data.shown) {
          const timeSinceRegistration = Date.now() - data.timestamp;
          const DELAY_MS = 60 * 1000; // 1 minute
          
          if (timeSinceRegistration >= DELAY_MS) {
            // Show immediately if 1 minute has passed
            setWelcomeName(data.name);
            setShowWelcomeDialog(true);
            localStorage.setItem('plantaopro_first_access', JSON.stringify({ ...data, shown: true }));
          } else {
            // Schedule to show after remaining time
            const remainingTime = DELAY_MS - timeSinceRegistration;
            const timer = setTimeout(() => {
              setWelcomeName(data.name);
              setShowWelcomeDialog(true);
              localStorage.setItem('plantaopro_first_access', JSON.stringify({ ...data, shown: true }));
            }, remainingTime);
            return () => clearTimeout(timer);
          }
        }
      } catch (e) {
        console.error('Error parsing first access data:', e);
      }
    }
  }, [welcomeHintEnabled, welcomeHintLoading]);

  useEffect(() => {
    if (unitId && (user || masterSession)) {
      fetchUnitData();
    }
  }, [unitId, user, masterSession]);

  const fetchUnitData = async () => {
    try {
      setIsLoading(true);

      // Fetch unit info
      const { data: unitData, error: unitError } = await supabase
        .from('units')
        .select('*')
        .eq('id', unitId)
        .single();

      if (unitError) throw unitError;
      setUnit(unitData);

      // Fetch agents for this unit
      const { data: agentsData, error: agentsError } = await supabase
        .from('agents')
        .select('id, name, team, is_active, matricula')
        .eq('unit_id', unitId)
        .eq('is_active', true)
        .order('team, name');

      if (agentsError) throw agentsError;

      // Group agents by team
      const teams = ['ALFA', 'BRAVO', 'CHARLIE', 'DELTA'];
      const stats: TeamStats[] = teams.map(team => ({
        name: team,
        agents: agentsData?.filter(a => a.team === team) || [],
        ...teamConfigs[team],
      }));

      setTeamStats(stats);
    } catch (error) {
      console.error('Error fetching unit data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Histórico de alterações (admin/master apenas)
  useEffect(() => {
    if (!unitId || !canSeeHistory) return;
    let cancelled = false;
    (async () => {
      try {
        setHistoryLoading(true);
        // Busca logs relacionados a esta unidade (resource_type='unit' + detalhes contendo unit_id)
        const { data, error } = await supabase
          .from('activity_logs')
          .select('id, action, agent_name, details, created_at')
          .or(`and(resource_type.eq.unit,resource_id.eq.${unitId}),details->>unit_id.eq.${unitId}`)
          .order('created_at', { ascending: false })
          .limit(30);
        if (error) throw error;
        if (!cancelled) setHistory((data || []) as UnitHistoryEntry[]);
      } catch (e) {
        console.error('Error fetching unit history:', e);
        if (!cancelled) setHistory([]);
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [unitId, canSeeHistory]);

  const actionLabel = (action: string) => {
    const map: Record<string, string> = {
      unit_created: 'Unidade criada',
      unit_updated: 'Unidade atualizada',
      unit_deleted: 'Unidade removida',
      agent_transferred: 'Agente transferido',
      agent_created: 'Agente cadastrado',
      agent_updated: 'Agente atualizado',
      agent_deleted: 'Agente excluído',
    };
    return map[action] || action.replace(/_/g, ' ');
  };


  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user && !masterSession) {
    return null;
  }

  const vacant = teamStats.filter((t) => !t.agents.length).length;
  const totalAgents = teamStats.reduce((acc, team) => acc + team.agents.length, 0);

  return (
    <div className="gs gs-page">
      {/* WelcomeTrialDialog removido — sistema gratuito */}

      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 p-3 md:p-5 overflow-auto">
          <div className="max-w-6xl mx-auto space-y-4 animate-fade-in">
            {canSeeHistory && (
              <button
                type="button"
                onClick={() => navigate('/units')}
                className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-primary transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Voltar para Unidades
              </button>
            )}
            <PanelHero
              photo={(unitFromName(unit?.name) ?? theme).photo}
              title={unit?.name ? formatUnitName(unit.name) : 'Unidade socioeducativa'}
              subtitle={`${unit?.municipality ? `${unit.municipality}. ` : ''}${totalAgents === 1 ? '1 agente ativo' : `${totalAgents} agentes ativos`}${vacant ? `, ${vacant === 1 ? '1 equipe vaga' : `${vacant} equipes vagas`}` : ''}`}
            />

            <div className="gs-rosters">
              {teamStats.map((team) => {
                const key = team.name as TeamKey;
                return (
                  <section key={team.name} className="gs-roster" data-me={(currentAgent?.unit_id === unitId && currentAgent?.team === team.name) || undefined}>
                    <header><TeamPatch team={key} size={40} /><h2>{TEAM_NAME[key]}</h2><span>{team.agents.length === 1 ? '1 agente' : `${team.agents.length} agentes`}</span></header>
                    {team.agents.length ? (
                      <ul>{team.agents.map((a) => <li key={a.id}><button type="button" onClick={() => navigate(`/agents/${a.id}`)}><b>{a.name}{a.id === currentAgent?.id && <em>Você</em>}</b><small>{a.matricula || 'Sem matrícula'}</small></button></li>)}</ul>
                    ) : <p>Equipe vaga nesta unidade.</p>}
                  </section>
                );
              })}
            </div>

            <nav className="gs-links" aria-label="Atalhos">
              <button type="button" onClick={() => navigate('/overtime')}><Clock size={20} aria-hidden />Banco de horas</button>
              <button type="button" onClick={() => navigate('/agents')}><Users size={20} aria-hidden />Todos os agentes</button>
            </nav>

            {/* Histórico de alterações — Admin/Master */}
            {canSeeHistory && (
              <Card className="bg-slate-800/40 border-slate-700/50 tactical-card relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                <CardHeader className="p-3 pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm text-white">
                    <History className="h-4 w-4 text-primary" />
                    Histórico de alterações
                    <Badge variant="secondary" className="ml-auto text-[10px] h-5">
                      {history.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  {historyLoading ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    </div>
                  ) : history.length === 0 ? (
                    <div className="text-center py-6 space-y-1">
                      <p className="text-xs text-slate-400">Nenhuma alteração registrada para esta unidade.</p>
                      <p className="text-[10px] text-slate-500">
                        Ações administrativas (edições, transferências, cadastros) aparecerão aqui automaticamente.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                      {history.map((h) => (
                        <div
                          key={h.id}
                          className="flex items-start gap-2 p-2 rounded bg-slate-900/40 border border-slate-800/60 text-xs"
                        >
                          <div className="h-6 w-6 shrink-0 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center">
                            <History className="h-3 w-3 text-primary" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-slate-100 font-medium truncate">{actionLabel(h.action)}</p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {h.agent_name || 'Sistema'} · {formatDistanceToNow(new Date(h.created_at), { locale: ptBR, addSuffix: true })}
                            </p>
                            {h.details && typeof h.details === 'object' && (
                              <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                {Object.entries(h.details)
                                  .filter(([k]) => !['unit_id', 'agent_id'].includes(k))
                                  .slice(0, 3)
                                  .map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

        </main>
      </div>
    </div>
  );
}
