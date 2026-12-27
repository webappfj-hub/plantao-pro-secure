import { Share2 } from 'lucide-react';
import { toast } from 'sonner';

/** Páginas estáticas com a imagem e o título que o WhatsApp e as redes mostram; cada uma leva ao seu jogo. */
const SITE = 'https://acplantao.online', GERAL = { url: `${SITE}/convite-jogos.html`, title: 'Jogos do plantão', text: 'Jogos do plantão no PlantãoPro' };
const CORRIDA = { url: `${SITE}/convite-corrida.html`, title: 'Feijó Street Racing', text: 'Corrida de carros e motos nas ruas de Feijó. Quem chega primeiro?' };

export function Compartilhar({ jogo }: { jogo?: string | null }) {
  const data = jogo === 'perseguicao' ? CORRIDA : GERAL;
  const share = async () => {
    try {
      if (navigator.share) return await navigator.share(data);
      await navigator.clipboard.writeText(data.url);
      toast.success('Link copiado', { description: data.url });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.error('Não foi possível compartilhar', { description: data.url });
    }
  };
  return <button type="button" className="jx-share" onClick={share}><Share2 size={17} aria-hidden /><span>Compartilhar</span></button>;
}
