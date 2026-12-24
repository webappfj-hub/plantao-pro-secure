import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Copy, Download, EllipsisVertical, MonitorDown, Share, SquarePlus } from 'lucide-react';
import { toast } from 'sonner';
import { PlantaoMark } from '@/components/brand/PlantaoMark';
import { usePWAInstall } from '@/hooks/usePWAInstall';

type Os = 'android' | 'ios' | 'pc';
const OS: { id: Os; label: string; steps: [string, string, string] }[] = [
  { id: 'android', label: 'Android', steps: ['No Chrome, toque nos três pontos, no alto da tela.', 'Escolha “Adicionar à tela inicial” ou “Instalar app”.', 'Confirme. O escudo aparece junto dos seus aplicativos.'] },
  { id: 'ios', label: 'iPhone', steps: ['No Safari, toque no botão Compartilhar.', 'Role a lista e escolha “Adicionar à Tela de Início”.', 'Toque em Adicionar. O escudo aparece na tela de início.'] },
  { id: 'pc', label: 'Computador', steps: ['No Chrome ou no Edge, procure o ícone de instalar na barra de endereço.', 'Clique em Instalar.', 'O PlantãoPro abre em janela própria, com atalho no computador.'] },
];

/** Aparelho desenhado que mostra a tela de cada passo. */
function Phone({ os, step }: { os: Os; step: number }) {
  const ios = os === 'ios';
  return (
    <div className="in-phone" data-os={os} aria-hidden>
      <div className="in-screen">
        {step === 2 ? (
          <div className="in-home">
            {Array.from({ length: 6 }, (_, i) => <span key={i} />)}
            <div className="in-app"><img src="/icon-192.png" alt="" /><small>PlantãoPro</small></div>
          </div>
        ) : (
          <>
            <div className="in-bar" data-at="top"><span>PlantãoPro</span>{!ios && <span className="in-hot" data-hot={step === 0}>{os === 'pc' ? <MonitorDown size={19} /> : <EllipsisVertical size={19} />}</span>}</div>
            <div className="in-site"><PlantaoMark size={86} />PlantãoPro</div>
            {ios && <div className="in-bar" data-at="bottom"><span className="in-hot" data-hot={step === 0}><Share size={19} /></span></div>}
            {step === 1 && (
              <div className="in-sheet">
                <p data-off="true"><Copy size={18} />Copiar</p>
                <p data-hot="true">{os === 'pc' ? <Download size={18} /> : <SquarePlus size={18} />}{ios ? 'Adicionar à Tela de Início' : os === 'pc' ? 'Instalar' : 'Adicionar à tela inicial'}</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function Install() {
  const navigate = useNavigate();
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [os, setOs] = useState<Os>(() => (/android/i.test(navigator.userAgent) ? 'android' : /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'pc'));
  const [step, setStep] = useState(0);
  // Depois do primeiro toque, quem manda no passo é a pessoa.
  const [auto, setAuto] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (!auto || step === 2) return;
    const t = window.setTimeout(() => setStep((s) => Math.min(2, s + 1)), 3600);
    return () => window.clearTimeout(t);
  }, [auto, step]);

  const install = async () => {
    if (await promptInstall()) toast.success('PlantãoPro instalado', { description: 'O atalho já está na sua tela inicial.' });
  };
  const current = OS.find((o) => o.id === os)!;

  return (
    <div className="in">
      <main className="in-wrap">
        <button type="button" className="in-back" onClick={() => navigate('/')}><ArrowLeft size={20} aria-hidden />Início</button>
        <div className="in-grid">
          <div>
            <h1>Deixe a escala a um toque</h1>
            <p className="in-lead">Instalado, o PlantãoPro abre direto da tela inicial, em tela cheia e sem a barra do navegador.</p>
            {isInstalled ? (
              <>
                <p className="in-ok"><CheckCircle2 size={26} aria-hidden />Já está instalado neste aparelho.</p>
                <button type="button" className="in-go" onClick={() => navigate('/agent-panel')}>Abrir meu painel</button>
              </>
            ) : (
              <>
                <div className="in-os" role="tablist" aria-label="Seu aparelho">
                  {OS.map((o) => <button key={o.id} type="button" role="tab" aria-selected={o.id === os} onClick={() => { setOs(o.id); setStep(0); setAuto(false); }}>{o.label}</button>)}
                </div>
                <ol className="in-steps">
                  {current.steps.map((s, i) => (
                    <li key={s}><button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => { setStep(i); setAuto(false); }}><i>{i + 1}</i>{s}</button></li>
                  ))}
                </ol>
                {isInstallable && !isIOS && <button type="button" className="in-go" onClick={install}><Download size={20} aria-hidden />Instalar agora</button>}
              </>
            )}
          </div>
          <Phone key={`${os}-${step}`} os={os} step={isInstalled ? 2 : step} />
        </div>
      </main>
    </div>
  );
}
