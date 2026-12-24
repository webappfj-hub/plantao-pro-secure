import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { StaffBoard } from './StaffBoard';

/** Quadro de efetivo que busca os próprios dados, para as telas de administração. */
export function StaffBoardLive() {
  const navigate = useNavigate();
  const { data, isError, refetch } = useQuery({
    queryKey: ['staff-board'],
    queryFn: async () => {
      const [units, agents] = await Promise.all([
        supabase.from('units').select('id, name, municipality').order('name'),
        supabase.from('agents').select('id, name, team, unit_id, is_active, matricula').eq('is_active', true).order('name'),
      ]);
      if (units.error) throw units.error;
      if (agents.error) throw agents.error;
      return { units: units.data ?? [], agents: agents.data ?? [] };
    },
  });
  if (isError) return <p className="mg-alert" role="alert">Não foi possível carregar o efetivo. <button type="button" onClick={() => void refetch()}>Tentar novamente</button></p>;
  if (!data) return <div className="sb sb-wait" aria-busy="true"><p>Carregando o efetivo…</p></div>;
  return <StaffBoard units={data.units} agents={data.agents} onOpenAgent={(id) => navigate(`/agents/${id}`)} />;
}
