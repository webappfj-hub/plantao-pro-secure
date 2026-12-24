import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <main className="nf">
      <div className="nf-in">
        <svg className="nf-radio" viewBox="0 0 150 230" aria-hidden>
          <path className="nf-wave" d="M62 34a24 24 0 0 0 0-26" /><path className="nf-wave" d="M78 44a42 42 0 0 0 0-46" />
          <rect x="34" y="4" width="13" height="78" rx="6.5" fill="#0A1115" stroke="hsl(var(--border))" strokeWidth="2" />
          <rect x="82" y="58" width="20" height="22" rx="4" fill="hsl(var(--act))" />
          <rect x="22" y="72" width="98" height="154" rx="15" fill="#0F1A20" stroke="hsl(var(--border))" strokeWidth="2.5" />
          <rect x="35" y="88" width="72" height="42" rx="6" fill="#F4EFE2" />
          <text x="71" y="117" textAnchor="middle" fontSize="25" fontWeight="800" fill="#14222A" fontFamily="Archivo, sans-serif">404</text>
          <circle className="nf-led" cx="110" cy="81" r="3.5" />
          {[148, 160, 172, 184, 196, 208].map((y) => <path key={y} d={`M42 ${y}h58`} stroke="hsl(var(--uh) 25% 34%)" strokeWidth="5" strokeLinecap="round" />)}
        </svg>
        <div>
          <h1>Nada neste canal</h1>
          <p>O endereço {location.pathname} não existe ou mudou de lugar.</p>
          <nav aria-label="Continuar em">
            <Link to="/">Ir para o início</Link>
            <Link to="/rondas">Gestor de rondas</Link>
            <Link to="/codigos">Códigos de rádio</Link>
          </nav>
        </div>
      </div>
    </main>
  );
};

export default NotFound;
