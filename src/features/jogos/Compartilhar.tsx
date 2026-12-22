import { Share2 } from 'lucide-react';
import { toast } from 'sonner';

/** Página estática com a imagem e o título que o WhatsApp e as redes mostram; ela leva a /jogos. */
const LINK = 'https://acplantao.online/convite-jogos.html';

export function Compartilhar() {
  const share = async () => {
    const data = { title: 'Jogos do plantão', text: 'Jogos do plantão no PlantãoPro', url: LINK };
    try {
      if (navigator.share) return await navigator.share(data);
      await navigator.clipboard.writeText(LINK);
      toast.success('Link copiado', { description: LINK });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.error('Não foi possível compartilhar', { description: LINK });
    }
  };
  return <button type="button" className="jx-share" onClick={share}><Share2 size={17} aria-hidden /><span>Compartilhar</span></button>;
}
