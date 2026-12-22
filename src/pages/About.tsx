import { AssinaturaQR } from '@/components/AssinaturaQR';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, CalendarDays, ChevronRight, ClipboardList, Clock, Mail, MessageCircle, RadioTower } from 'lucide-react';
import { FullscreenButton } from '@/components/FullscreenButton';
import { DeveloperSignature } from '@/components/DeveloperSignature';
import equipe from '@/assets/home/equipe.webp';

const TOOLS = [
  { icon: ClipboardList, name: 'Gestor de rondas', text: 'Divide o horário, avisa a rendição e guarda o livro de ocorrências.', to: '/rondas' },
  { icon: RadioTower, name: 'Códigos de rádio', text: 'Código Q para consulta rápida no rádio.', to: '/codigos' },
  { icon: CalendarDays, name: 'Escala', text: 'Os plantões de cada equipe, mês a mês.', to: '/?home=1#consulta' },
  { icon: Clock, name: 'Banco de horas', text: 'Créditos, débitos e saldo do agente.', to: '/agent-panel?tab=bh' },
  { icon: ArrowLeftRight, name: 'Permutas e folgas', text: 'Pedidos de troca e dias de folga.', to: '/agent-panel?tab=permutas' },
  { icon: MessageCircle, name: 'Chat da equipe', text: 'Conversa entre os agentes do mesmo plantão.', to: '/agent-panel?tab=chat' },
];

export default function About() {
  const navigate = useNavigate();
  return (
    <div className="ab">
      <header className="ab-top">
        <img src={equipe} alt="" />
        <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}><ArrowLeft size={19} aria-hidden />Voltar</button>
        <FullscreenButton className="ab-full" />
        <div>
          <h1>PlantãoPro</h1>
          <p>Escala, rondas e banco de horas dos agentes socioeducativos do Acre, no celular e no computador.</p>
        </div>
      </header>
      <main className="ab-main">
        <section>
          <h2>O que dá para fazer</h2>
          <ul className="ab-list">
            {TOOLS.map((t) => (
              <li key={t.name}>
                <button type="button" onClick={() => navigate(t.to)}><t.icon size={22} aria-hidden /><span><b>{t.name}</b><span>{t.text}</span></span><ChevronRight size={18} aria-hidden /></button>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Quem desenvolve</h2>
          <p>Franc Denis é agente socioeducativo em Feijó. Criou o PlantãoPro para resolver problemas do próprio plantão: saber quem assume, dividir a ronda e acompanhar as horas.</p>
          <p>Dúvidas e sugestões vão direto para ele.</p>
          <a className="fd-line" href="mailto:plantaopro@proton.me"><Mail size={18} aria-hidden />Enviar e-mail</a>
          <div style={{ marginTop: 28 }}><DeveloperSignature compact /></div>
          <AssinaturaQR />
          <small>Projeto independente e gratuito. Não é um aplicativo oficial do ISE nem do Governo do Acre. As fotos são ilustrativas.</small>
        </section>
      </main>
    </div>
  );
}
