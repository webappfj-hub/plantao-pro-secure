import { useNavigate } from 'react-router-dom';
import RondaNoturna from '@/features/jogo/RondaNoturna';

/** Página do jogo. Fechar volta para a tela de onde a pessoa veio. */
export default function Jogo() {
  const navigate = useNavigate();
  return <RondaNoturna open onOpenChange={(v) => { if (!v) { if (window.history.state?.idx > 0) navigate(-1); else navigate('/?home=1', { replace: true }); } }} />;
}
