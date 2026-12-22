import { useNavigate } from 'react-router-dom';
import { Jogos } from '@/features/jogos/Jogos';

/** Área de jogos. Fechar volta para a tela de onde a pessoa veio. */
export default function Jogo() {
  const navigate = useNavigate();
  return <Jogos onClose={() => { if (window.history.state?.idx > 0) navigate(-1); else navigate('/?home=1', { replace: true }); }} />;
}
