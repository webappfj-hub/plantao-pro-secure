import { useNavigate } from 'react-router-dom';
import { ClipboardList, LogIn } from 'lucide-react';
import unidade from '@/assets/midias/hero-agentes-viatura.webp';

interface RestrictedAreaProps { title?: string; message?: string }

/** Tela para quem tenta abrir uma área do sistema sem ter entrado. */
export function RestrictedArea({ title = 'Área restrita', message = 'Entre com a sua matrícula para abrir esta página.' }: RestrictedAreaProps) {
  const navigate = useNavigate();
  return (
    <main role="alert" aria-labelledby="restricted-title" className="fd-lock-page">
      <img src={unidade} alt="" />
      <div>
        <h1 id="restricted-title">{title}</h1>
        <p>{message}</p>
        <div>
          <button type="button" className="fd-submit" onClick={() => navigate('/')}><LogIn size={19} aria-hidden />Entrar</button>
          <button type="button" className="fd-line" onClick={() => navigate('/rondas')}><ClipboardList size={19} aria-hidden />Gestor de rondas</button>
        </div>
      </div>
    </main>
  );
}

export default RestrictedArea;
