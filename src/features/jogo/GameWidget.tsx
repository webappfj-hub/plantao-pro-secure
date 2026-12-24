import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Gamepad2 } from 'lucide-react';

const KEY = 'plantaopro_jogo_recolhido';
/** Telas em que o convite atrapalharia: o próprio jogo, o gestor (que já tem o botão), os códigos (cobria a lista) e a administração. */
const HIDDEN = ['/jogo', '/rondas', '/codigos', '/master', '/admin', '/agents', '/overtime', '/units', '/unit/', '/settings', '/dashboard'];

/** Convite discreto para o jogo: flutua na borda, abre por alguns segundos e se recolhe sozinho. */
export function GameWidget() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [tucked, setTucked] = useState(() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } });
  const [open, setOpen] = useState(false);
  const hidden = HIDDEN.some((p) => pathname.startsWith(p)) || search.includes('tab=chat'); // no chat cobria o botão de enviar
  useEffect(() => {
    if (tucked || hidden) return;
    const a = window.setTimeout(() => setOpen(true), 6000), b = window.setTimeout(() => setOpen(false), 11000);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [tucked, hidden]);
  if (hidden) return null;
  const tuck = (v: boolean) => { setTucked(v); setOpen(!v); try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* vale até fechar */ } };

  if (tucked) return <button type="button" className="gw-tab" data-home={pathname === '/'} aria-label="Mostrar os jogos" title="Jogos" onClick={() => tuck(false)}><Gamepad2 size={15} aria-hidden /></button>;
  return (
    <div className="gw" data-home={pathname === '/'} data-open={open} onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)} onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>
      <button type="button" className="gw-go" aria-label="Abrir os jogos do plantão" onClick={() => navigate('/jogos')}>
        <i aria-hidden><Gamepad2 size={22} /></i><span><b>Jogos do plantão</b><small>Perseguição e evasão</small></span>
      </button>
      <button type="button" className="gw-x" aria-label="Recolher o convite do jogo" onClick={() => tuck(true)} tabIndex={open ? 0 : -1}><ChevronRight size={18} /></button>
    </div>
  );
}
