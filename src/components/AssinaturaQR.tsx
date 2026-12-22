import qr from '@/assets/qr-assinatura.svg';

/** Assinatura do projeto: o QR abre a página que conta quem fez e onde. */
export function AssinaturaQR({ className = '' }: { className?: string }) {
  return (
    <figure className={`qr-sig ${className}`}>
      <img src={qr} alt="QR code que abre a página sobre o PlantãoPro em acplantao.online/about" width={104} height={104} />
      <figcaption>
        <b>Feito na Unidade Socioeducativa de Feijó</b>
        <span>Desenvolvido por Franc Denis, agente socioeducativo. Aponte a câmera para saber mais.</span>
      </figcaption>
    </figure>
  );
}
