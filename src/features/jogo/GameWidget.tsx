import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Gamepad2 } from 'lucide-react';
import { LEVELS, readStars } from './maze';

const KEY = 'plantaopro_jogo_recolhido';
/** Telas em que o convite atrapalharia: o próprio jogo, o gestor (que já tem o botão) e a administração. */
const HIDDEN = ['/jogo', '/rondas', '/master', '/admin'];

/** Convite discreto para o jogo: flutua na borda, abre por alguns segundos e se recolhe sozinho. */
export function GameWidget() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [tucked, setTucked] = useState(() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } });
  const [open, setOpen] = useState(false);
  const hidden = HIDDEN.some((p) => pathname.startsWith(p));
  useEffect(() => {
    if (tucked || hidden) return;
    const a = window.setTimeout(() => setOpen(true), 6000), b = window.setTimeout(() => setOpen(false), 11000);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [tucked, hidden]);
  if (hidden) return null;
  const tuck = (v: boolean) => { setTucked(v); setOpen(!v); try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* vale até fechar */ } };
  const level = Math.min(LEVELS, readStars().filter((s) => s > 0).length + 1);

  if (tucked) return <button type="button" className="gw-tab" aria-label="Mostrar o jogo Ronda Noturna" title="Jogo Ronda Noturna" onClick={() => tuck(false)}><Gamepad2 size={15} aria-hidden /></button>;
  return (
    <div className="gw" data-open={open} onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)} onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>
      <button type="button" className="gw-go" aria-label={`Jogar Ronda Noturna, nível ${level}`} onClick={() => navigate('/jogo')}>
        <i aria-hidden><Gamepad2 size={22} /></i><span><b>Ronda Noturna</b><small>Jogar o nível {level}</small></span>
      </button>
      <button type="button" className="gw-x" aria-label="Recolher o convite do jogo" onClick={() => tuck(true)} tabIndex={open ? 0 : -1}><ChevronRight size={18} /></button>
    </div>
  );
}
