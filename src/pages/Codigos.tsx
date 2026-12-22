import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { FullscreenButton } from '@/components/FullscreenButton';
import { RadioCodes } from '@/features/codigos/RadioCodes';

export default function Codigos() {
  const navigate = useNavigate();
  return (
    <main className="rc-page">
      <div>
        <header className="rc-head">
          <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}><ArrowLeft size={18} aria-hidden />Voltar</button>
          <h1>Códigos de rádio</h1>
          <FullscreenButton />
        </header>
        <RadioCodes />
      </div>
    </main>
  );
}
