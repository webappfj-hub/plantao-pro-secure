import { useEffect, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Safari do iPad só conhece os nomes com prefixo. */
type FsDocument = Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => void };
const isFull = () => !!(document.fullscreenElement ?? (document as FsDocument).webkitFullscreenElement);
async function toggle() {
  const d = document as FsDocument, el = document.documentElement as FsElement;
  try {
    if (isFull()) await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.());
    else await (el.requestFullscreen ? el.requestFullscreen() : el.webkitRequestFullscreen?.());
  } catch { /* o navegador recusou: a tela fica como está */ }
}

/** Botão único de tela cheia: um por tela, sempre este. Some onde o navegador não oferece (iPhone). */
export function FullscreenButton({ className, label = false }: { className?: string; label?: boolean }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(isFull());
    sync();
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => { document.removeEventListener('fullscreenchange', sync); document.removeEventListener('webkitfullscreenchange', sync); };
  }, []);
  if (typeof document === 'undefined' || !(document.fullscreenEnabled || (document as FsDocument).webkitFullscreenEnabled)) return null;
  const text = on ? 'Sair da tela cheia' : 'Tela cheia';
  const Icon = on ? Minimize : Maximize;
  return (
    <button
      type="button"
      onClick={() => void toggle()}
      aria-label={text}
      title={text}
      className={cn('fd-icon', className)}
    >
      <Icon className="h-[18px] w-[18px]" aria-hidden />{label && <span>{text}</span>}
    </button>
  );
}
