/** Tela de abertura das corridas. A arte já traz o título; o botão fica no lugar do aviso de começar. */
export function Abertura({ arte, titulo, comecar }: { arte: string; titulo: string; comecar: () => void }) {
  return (
    <section className="ga" aria-label={titulo}>
      <img className="ga-fundo" src={arte} alt="" aria-hidden />
      <div className="ga-quadro">
        <img src={arte} alt={titulo} />
        <button type="button" className="ga-ir" autoFocus onClick={comecar}>Começar</button>
        <p>Desenvolvido por Franc Denis</p>
      </div>
    </section>
  );
}
