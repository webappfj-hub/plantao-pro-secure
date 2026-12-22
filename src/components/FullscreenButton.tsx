import { useEffect, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Alterna tela cheia. Some onde o navegador não oferece (iPhone, app instalado). */
export function FullscreenButton({ className, label = false }: { className?: string; label?: boolean }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(!!document.fullscreenElement);
    sync();
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  if (typeof document === 'undefined' || !document.fullscreenEnabled) return null;
  const text = on ? 'Sair da tela cheia' : 'Tela cheia';
  const Icon = on ? Minimize : Maximize;
  return (
    <button
      type="button"
      onClick={() => { void (on ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined); }}
      aria-label={text}
      title={text}
      className={cn('fd-icon', className)}
    >
      <Icon className="h-[18px] w-[18px]" aria-hidden />{label && <span>{text}</span>}
    </button>
  );
}
