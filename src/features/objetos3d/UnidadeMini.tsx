import './objetos3d.css';
import type { ReactNode } from 'react';
import { Maximize2 } from 'lucide-react';
import foto from '@/assets/midias/maquete-unidade.webp';
import { useUnit } from '@/lib/unitTheme';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

/** Cartão pequeno da unidade: mostra só uma imagem. A maquete 3D é baixada e desenhada apenas enquanto a janela está aberta. */
export function UnidadeMini({ unidade, descricao, children }: { unidade?: string | null; descricao: string; children: ReactNode }) {
  const { name } = useUnit(), titulo = unidade || name || 'Maquete da unidade';
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="um"><img src={foto} alt="" width={560} height={366} loading="lazy" decoding="async" /><span><b>{titulo}</b><small>Abrir maquete em 3D</small></span><Maximize2 size={17} aria-hidden /></button>
      </DialogTrigger>
      <DialogContent className="gr um-janela">
        <DialogTitle>{titulo}</DialogTitle>
        <DialogDescription>{descricao}</DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}
