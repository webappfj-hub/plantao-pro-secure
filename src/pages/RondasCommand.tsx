import { useNavigate } from 'react-router-dom';
import ronda from '@/assets/midias/ronda-noturna.webp';
import { RoundsDashboard } from '@/features/rondas/components/RoundsDashboard';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { useAuth } from '@/contexts/AuthContext';
import { useRoundsRequireAuth } from '@/hooks/useRoundsRequireAuth';
import { BrasaoSentinela } from '@/components/BrasaoSentinela';
import { Button } from '@/components/ui/button';
import { Loader2, LogIn } from 'lucide-react';

function RoundsAccessRestricted() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 py-12 text-center">
      <BrasaoSentinela size={56} title="PlantãoPro" className="mb-5" />
      <h1 className="mb-2 text-xl font-bold text-foreground md:text-2xl">
        O Gestor de Rondas exige login
      </h1>
      <p className="mb-6 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Por decisão administrativa, esta ferramenta agora é exclusiva para agentes autenticados.
        Entre com sua matrícula para acompanhar e registrar rondas normalmente.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={() => navigate('/')} className="gap-1.5">
          <LogIn className="h-4 w-4" /> Entrar no sistema
        </Button>
        <Button variant="outline" onClick={() => navigate(-1)}>
          Voltar
        </Button>
      </div>
    </div>
  );
}

export default function RondasCommand() {
  const { user, masterSession, isLoading: authLoading } = useAuth();
  const { requireAuth, loading: settingLoading } = useRoundsRequireAuth();

  const isAuthed = !!user || !!masterSession;
  const checkingAccess = authLoading || settingLoading;
  const blocked = !checkingAccess && requireAuth && !isAuthed;

  return (
    // h-[var(--tela,100dvh)] flex-col + overflow-y-auto no <main> — o body do site fica
    // travado em position:fixed/overflow:hidden no mobile (index.html), então
    // toda página fora do AppShell precisa da própria rolagem interna, senão
    // conteúdo abaixo da dobra fica inacessível (era exatamente o bug: a
    // tela "travava" sem dar pra navegar até os controles/formulário).
    <div className="rounds-command-shell flex h-[var(--tela,100dvh)] flex-col overflow-hidden bg-background">
      <img src={ronda} alt="" className="gr-page-bg" />
      <main
        className="gr-page"
      >
        {checkingAccess ? (
          <div className="flex min-h-[70dvh] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : blocked ? (
          <RoundsAccessRestricted />
        ) : (
          <RoundsDashboard />
        )}
      </main>
      <MobileBottomNav />
    </div>
  );
}
