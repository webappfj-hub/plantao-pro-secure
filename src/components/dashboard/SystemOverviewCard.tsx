import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface SystemStats {
  totalAgents: number;
  activeAgents: number;
  totalUnits: number;
  todayShifts: number;
  pendingLeaves: number;
  pendingTransfers: number;
  totalOvertimeHours: number;
  expiredLicenses: number;
}

export function SystemOverviewCard() {
  const [stats, setStats] = useState<SystemStats>({
    totalAgents: 0,
    activeAgents: 0,
    totalUnits: 0,
    todayShifts: 0,
    pendingLeaves: 0,
    pendingTransfers: 0,
    totalOvertimeHours: 0,
    expiredLicenses: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Total agents
        const { count: totalAgents } = await supabase
          .from('agents')
          .select('*', { count: 'exact', head: true });

        // Active agents - APENAS conta agentes ativos E aprovados
        const { count: activeAgents } = await supabase
          .from('agents')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true)
          .eq('approval_status', 'approved');

        // Total units
        const { count: totalUnits } = await supabase
          .from('units')
          .select('*', { count: 'exact', head: true });

        // Today's shifts
        const today = new Date().toISOString().split('T')[0];
        const { count: todayShifts } = await supabase
          .from('agent_shifts')
          .select('*', { count: 'exact', head: true })
          .eq('shift_date', today);

        // Pending leaves
        const { count: pendingLeaves } = await supabase
          .from('agent_leaves')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'pending');

        // Pending transfers
        const { count: pendingTransfers } = await supabase
          .from('transfer_requests')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'pending');

        // Total overtime hours
        const { data: overtimeData } = await supabase
          .from('overtime_bank')
          .select('hours, operation_type');

        let totalOvertimeHours = 0;
        if (overtimeData) {
          totalOvertimeHours = overtimeData.reduce((acc, item) => {
            return item.operation_type === 'credit' 
              ? acc + Number(item.hours) 
              : acc - Number(item.hours);
          }, 0);
        }

        // Expired licenses
        const { count: expiredLicenses } = await supabase
          .from('agents')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true)
          .or('license_status.eq.expired,license_status.eq.frozen');

        setStats({
          totalAgents: totalAgents || 0,
          activeAgents: activeAgents || 0,
          totalUnits: totalUnits || 0,
          todayShifts: todayShifts || 0,
          pendingLeaves: pendingLeaves || 0,
          pendingTransfers: pendingTransfers || 0,
          totalOvertimeHours,
          expiredLicenses: expiredLicenses || 0,
        });
      } catch (err) {
        console.error('Error fetching system stats:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  const agentActivePercentage = stats.totalAgents > 0 
    ? Math.round((stats.activeAgents / stats.totalAgents) * 100) 
    : 0;

  const pending: [number, string, string][] = [
    [stats.pendingLeaves, 'folga para aprovar', 'folgas para aprovar'],
    [stats.pendingTransfers, 'transferência para decidir', 'transferências para decidir'],
    [stats.expiredLicenses, 'licença vencida', 'licenças vencidas'],
  ];
  const waiting = pending.filter(([n]) => n > 0);

  return (
    <section className="so" aria-label="Resumo do sistema">
      <h2>{waiting.length ? 'Espera uma decisão' : 'Nada espera uma decisão'}</h2>
      {waiting.length > 0 && <ul>{waiting.map(([n, one, many]) => <li key={one}><b>{n}</b>{n === 1 ? one : many}</li>)}</ul>}
      <dl>
        <div><dt>Agentes ativos</dt><dd>{stats.activeAgents} de {stats.totalAgents}</dd><i aria-hidden><i style={{ transform: `scaleX(${agentActivePercentage / 100})` }} /></i></div>
        <div><dt>Plantões hoje</dt><dd>{stats.todayShifts}</dd></div>
        <div><dt>Saldo de horas da equipe toda</dt><dd>{stats.totalOvertimeHours > 0 ? '+' : ''}{stats.totalOvertimeHours.toFixed(0)}h</dd></div>
        <div><dt>Unidades</dt><dd>{stats.totalUnits}</dd></div>
      </dl>
    </section>
  );
}
