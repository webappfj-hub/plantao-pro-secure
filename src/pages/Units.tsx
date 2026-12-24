import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAgentProfile } from '@/hooks/useAgentProfile';
import { supabase } from '@/integrations/supabase/client';
import { Sidebar } from '@/components/layout/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin, Loader2, Users, Building2, ChevronRight, Phone, Mail, MapPinned, Search, X } from 'lucide-react';
import { PanelHero } from '@/components/panel/PanelHero';
import { TeamPatch } from '@/components/landing/TeamPatch';
import { TEAM_NAME } from '@/components/landing/schedule';
import { TEAM_KEYS, type TeamKey } from '@/lib/teamColors';
import { formatUnitName } from '@/lib/unitNames';
import { unitFromName, useUnit } from '@/lib/unitTheme';


interface Unit {
  id: string;
  name: string;
  municipality: string;
  director_name?: string;
  coordinator_name?: string;
  address?: string;
  email?: string;
  phone?: string;
}

interface UnitStats {
  unit_id: string;
  total: number;
  alfa: number;
  bravo: number;
  charlie: number;
  delta: number;
}

const countOf = (s: UnitStats | undefined, t: TeamKey) => s?.[t.toLowerCase() as 'alfa' | 'bravo' | 'charlie' | 'delta'] ?? 0;

export default function Units() {
  const { user, isLoading, masterSession, isAdmin } = useAuth();
  const { agent, isLoading: isLoadingAgent } = useAgentProfile();
  const navigate = useNavigate();
  const theme = useUnit();
  const [units, setUnits] = useState<Unit[]>([]);
  const [unitStats, setUnitStats] = useState<Record<string, UnitStats>>({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'with' | 'without'>('all');

  // Check if user is admin or master (can see all units)
  const canSeeAllUnits = isAdmin || !!masterSession;


  // Redirect only after loading is complete
  useEffect(() => {
    if (isLoading) return;
    
    // Don't redirect if we have any valid session
    if (user || masterSession) return;
    
    // Small delay to ensure state is settled
    const timer = setTimeout(() => {
      navigate('/auth', { replace: true });
    }, 200);
    
    return () => clearTimeout(timer);
  }, [user, isLoading, masterSession, navigate]);

  useEffect(() => {
    if ((user || masterSession) && !isLoadingAgent) {
      fetchUnitsAndStats();
    }
  }, [user, masterSession, isLoadingAgent, agent]);

  const fetchUnitsAndStats = async () => {
    try {
      // If agent (not admin/master), only fetch their own unit
      if (!canSeeAllUnits && agent?.unit_id) {
        const { data: unitData, error: unitError } = await supabase
          .from('units')
          .select('*')
          .eq('id', agent.unit_id)
          .single();

        if (unitError) throw unitError;
        setUnits(unitData ? [unitData] : []);

        // Fetch agents for this unit
        const { data: agentsData, error: agentsError } = await supabase
          .from('agents')
          .select('unit_id, team')
          .eq('unit_id', agent.unit_id)
          .eq('is_active', true);

        if (agentsError) throw agentsError;

        // Calculate stats for this unit
        const stats: Record<string, UnitStats> = {};
        if (unitData) {
          stats[unitData.id] = {
            unit_id: unitData.id,
            total: 0,
            alfa: 0,
            bravo: 0,
            charlie: 0,
            delta: 0,
          };

          (agentsData || []).forEach(agentItem => {
            if (agentItem.unit_id && stats[agentItem.unit_id]) {
              stats[agentItem.unit_id].total++;
              if (agentItem.team === 'ALFA') stats[agentItem.unit_id].alfa++;
              else if (agentItem.team === 'BRAVO') stats[agentItem.unit_id].bravo++;
              else if (agentItem.team === 'CHARLIE') stats[agentItem.unit_id].charlie++;
              else if (agentItem.team === 'DELTA') stats[agentItem.unit_id].delta++;
            }
          });
        }
        setUnitStats(stats);
      } else {
        // Admin/Master: fetch all units
        const { data: unitsData, error: unitsError } = await supabase
          .from('units')
          .select('*')
          .order('municipality, name');

        if (unitsError) throw unitsError;
        setUnits(unitsData || []);

        // Fetch all agents to calculate stats
        const { data: agentsData, error: agentsError } = await supabase
          .from('agents')
          .select('unit_id, team')
          .eq('is_active', true);

        if (agentsError) throw agentsError;

        // Calculate stats per unit
        const stats: Record<string, UnitStats> = {};
        
        (unitsData || []).forEach(unit => {
          stats[unit.id] = {
            unit_id: unit.id,
            total: 0,
            alfa: 0,
            bravo: 0,
            charlie: 0,
            delta: 0,
          };
        });

        (agentsData || []).forEach(agentItem => {
          if (agentItem.unit_id && stats[agentItem.unit_id]) {
            stats[agentItem.unit_id].total++;
            if (agentItem.team === 'ALFA') stats[agentItem.unit_id].alfa++;
            else if (agentItem.team === 'BRAVO') stats[agentItem.unit_id].bravo++;
            else if (agentItem.team === 'CHARLIE') stats[agentItem.unit_id].charlie++;
            else if (agentItem.team === 'DELTA') stats[agentItem.unit_id].delta++;
          }
        });

        setUnitStats(stats);
      }
    } catch (error) {
      console.error('Error fetching units:', error);
    } finally {
      setLoading(false);
    }
  };

  // Lista única de municípios (para o filtro)
  const cityOptions = useMemo(() => {
    const set = new Set(units.map((u) => u.municipality).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [units]);

  // Aplica busca + filtros
  const filteredUnits = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return units.filter((u) => {
      if (cityFilter !== 'all' && u.municipality !== cityFilter) return false;
      const total = unitStats[u.id]?.total ?? 0;
      if (statusFilter === 'with' && total <= 0) return false;
      if (statusFilter === 'without' && total > 0) return false;
      if (!term) return true;
      const haystack = [
        u.name,
        u.municipality,
        u.director_name,
        u.coordinator_name,
        u.address,
        u.email,
        u.phone,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [units, unitStats, searchTerm, cityFilter, statusFilter]);

  // Group filtered units by municipality
  const shownUnits = [...filteredUnits].sort((a, b) => formatUnitName(a.name).localeCompare(formatUnitName(b.name), 'pt-BR'));

  const hasActiveFilters = !!searchTerm || cityFilter !== 'all' || statusFilter !== 'all';
  const clearFilters = () => {
    setSearchTerm('');
    setCityFilter('all');
    setStatusFilter('all');
  };


  if (isLoading || isLoadingAgent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user && !masterSession) return null;

  // For regular agents - show a more detailed view of their own unit
  if (!canSeeAllUnits && units.length === 1) {
    const myUnit = units[0];
    const stats = unitStats[myUnit.id] || { total: 0, alfa: 0, bravo: 0, charlie: 0, delta: 0 };

    return (
      <div className="gs gs-page">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          <main className="flex-1 p-6 overflow-auto">
            <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
              <PanelHero photo={(unitFromName(myUnit.name) ?? theme).photo} title={formatUnitName(myUnit.name)} subtitle={`Sua unidade, em ${myUnit.municipality}`} />

              {/* Unit Details Card */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle>Endereço e contato</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Location */}
                  <div className="flex items-center gap-3 text-slate-300">
                    <MapPin className="h-5 w-5 text-primary" />
                    <span>{myUnit.municipality}</span>
                  </div>


                  {/* Address */}
                  {myUnit.address && (
                    <div className="flex items-center gap-3 text-slate-300">
                      <MapPinned className="h-5 w-5 text-purple-400" />
                      <span>{myUnit.address}</span>
                    </div>
                  )}

                  {/* Contact */}
                  <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-700">
                    {myUnit.phone && (
                      <div className="flex items-center gap-2 text-slate-300">
                        <Phone className="h-4 w-4 text-primary" />
                        <span className="text-sm">{myUnit.phone}</span>
                      </div>
                    )}
                    {myUnit.email && (
                      <div className="flex items-center gap-2 text-slate-300">
                        <Mail className="h-4 w-4 text-primary" />
                        <span className="text-sm">{myUnit.email}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Team Stats Card */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-primary" />
                      Equipes
                    </span>
                    <Badge className="bg-primary/20 text-primary">
                      {stats.total} Agentes
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="gs-teams">
                    {TEAM_KEYS.map((t) => <li key={t} data-me={agent?.team === t || undefined}><TeamPatch team={t} size={44} /><span><b>{countOf(stats as UnitStats, t)}</b>{TEAM_NAME[t]}{agent?.team === t && <small>Sua equipe</small>}</span></li>)}
                  </ul>
                </CardContent>
              </Card>

            </div>
          </main>
        </div>
      </div>
    );
  }

  // Admin/Master view - show all units
  return (
    <div className="gs gs-page">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-3 md:p-6 overflow-auto">
          <div className="max-w-7xl mx-auto space-y-4 md:space-y-6 animate-fade-in">
            <PanelHero photo={theme.photo} title="Unidades" subtitle="Abra uma unidade para ver as equipes, os agentes e o histórico." />

            {/* Barra de busca + filtros — sticky em mobile para ficar sempre acessível */}
            <div>
              <div className="gs-bar flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por nome, cidade, diretor, e-mail…"
                    className="h-11 pl-9 pr-9 bg-slate-900/60 border-slate-700 text-sm text-white placeholder:text-slate-500"
                    autoComplete="new-password"
                    inputMode="search"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-800 text-slate-400"
                      aria-label="Limpar busca"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 md:flex md:items-center gap-2">
                  <Select value={cityFilter} onValueChange={setCityFilter}>
                    <SelectTrigger className="h-11 md:w-[190px] bg-slate-900/60 border-slate-700 text-sm text-white">
                      <MapPin className="h-3.5 w-3.5 mr-1.5 text-primary" />
                      <SelectValue placeholder="Cidade" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700 text-slate-100">
                      <SelectItem value="all">Todas as cidades</SelectItem>
                      {cityOptions.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
                    <SelectTrigger className="h-11 md:w-[170px] bg-slate-900/60 border-slate-700 text-sm text-white">
                      <Users className="h-3.5 w-3.5 mr-1.5 text-primary" />
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700 text-slate-100">
                      <SelectItem value="all">Todas</SelectItem>
                      <SelectItem value="with">Com agentes ativos</SelectItem>
                      <SelectItem value="without">Sem agentes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="h-9 md:h-11 text-xs text-slate-300 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5 mr-1" /> Limpar
                  </Button>
                )}
              </div>

              <p className="mt-2 text-[11px] text-slate-400 tabular-nums px-1">
                Exibindo <span className="text-primary font-semibold">{filteredUnits.length}</span> de {units.length} unidades
              </p>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredUnits.length === 0 ? (
              <div className="hud-card p-8 text-center space-y-2">
                <Building2 className="h-10 w-10 mx-auto text-slate-500" />
                <p className="text-sm text-slate-300">Nenhuma unidade encontrada com os filtros atuais.</p>
                <Button variant="outline" size="sm" onClick={clearFilters}>Limpar filtros</Button>
              </div>
            ) : (
              <div className="space-y-6 md:space-y-8">
                    <div className="mi-list gs-units">
                      {shownUnits.map((unit) => {
                        const stats = unitStats[unit.id];
                        const total = stats?.total ?? 0;
                        const photo = unitFromName(unit.name)?.photo;
                        return (
                          <button key={unit.id} type="button" className="gs-unit" onClick={() => navigate(`/unit/${unit.id}`)}>
                            <span className="gs-unit-top">{photo && <img src={photo} alt="" loading="lazy" />}<b>{formatUnitName(unit.name)}<small>{unit.municipality}</small></b></span>
                            <span className="gs-unit-n">{total === 0 ? 'Nenhum agente ativo' : total === 1 ? '1 agente ativo' : `${total} agentes ativos`}<ChevronRight size={20} aria-hidden /></span>
                            <span className="gs-unit-t">{TEAM_KEYS.map((t) => <span key={t} data-none={!countOf(stats, t) || undefined}><TeamPatch team={t} size={24} /><b>{countOf(stats, t)}</b><span className="sr-only"> na equipe {TEAM_NAME[t]}</span></span>)}</span>
                          </button>
                        );
                      })}
                    </div>
              </div>
            )}


          </div>
        </main>
      </div>
    </div>
  );
}
