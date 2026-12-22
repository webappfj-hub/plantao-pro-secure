import { useEffect, useState } from 'react';
import { pushDiagEvent } from '@/lib/diagLog';
import { getDutyTeam } from '@/lib/dutyTeam';
import { getServerDate } from '@/hooks/useServerTime';
import { MARK } from '@/components/brand/markPaths';
import { DeveloperSignature } from '@/components/DeveloperSignature';
import { useUnit } from '@/lib/unitTheme';
import { TEAM_NAME } from '@/components/landing/schedule';
import fundo from '@/assets/abertura/equipe.webp';

const TOTAL_MS = 2900;
const REDUCED_MS = 1100;
/** Conexão lenta: começa mesmo sem a foto. */
const MAX_WAIT_MS = 900;
const PARTS = ['aro', 'fundo', 'friso', 'campo', 'estrela', 'divisa'] as const;

/** Evita repetir na navegação interna; recarregar ou reabrir zera. */
let shownThisRuntime = false;

/**
 * Abertura: o escudo se monta peça por peça sobre uma foto do plantão, o nome
 * aparece e a tela se dissolve na página. Toca toda vez que o site ou o app abre; um toque ou tecla encerra.
 * É só uma camada por cima: o app carrega embaixo enquanto ela roda.
 */
export function SplashScreen() {
  const [visible, setVisible] = useState(() => !shownThisRuntime);
  const [go, setGo] = useState(false);
  const unit = useUnit();

  useEffect(() => {
    if (!visible) return;
    pushDiagEvent('info', 'splash_mount', { willRender: true });
    shownThisRuntime = true;

    let started = false;
    let end = 0;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const close = () => setVisible(false);
    const start = () => {
      if (started) return;
      started = true;
      setGo(true);
      end = window.setTimeout(close, reduced ? REDUCED_MS : TOTAL_MS);
    };
    const wait = window.setTimeout(start, MAX_WAIT_MS);
    const img = new Image();
    img.src = fundo;
    (img.decode ? img.decode().catch(() => undefined) : new Promise(() => undefined)).then(start);
    window.addEventListener('keydown', close, { once: true });
    return () => {
      started = true;
      window.clearTimeout(wait);
      window.clearTimeout(end);
      window.removeEventListener('keydown', close);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div role="dialog" aria-label="Inicializando PlantãoPro" className={go ? 'sp go' : 'sp'} onClick={() => setVisible(false)}>
      <img className="sp-foto" src={fundo} alt="" draggable={false} aria-hidden />
      <div className="sp-lock">
        <div className="sp-crest" aria-hidden>
          <svg viewBox="0 0 56 64">
            {PARTS.map((part) => (
              <g key={part} className={`sp-${part}`}>{MARK.filter((c) => c.part === part).map((c, i) => <path key={i} d={c.d} fill={c.fill} opacity={c.opacity} />)}</g>
            ))}
            <path className="sp-traco" d={MARK[0].d} pathLength={1} fill="none" />
          </svg>
          <i />
        </div>
        <div className="sp-word">Plantão<em>Pro</em></div>
        <div className="sp-rule" aria-hidden />
        <div className="sp-duty">{unit.name}, equipe <b>{TEAM_NAME[getDutyTeam(getServerDate()).team]}</b> de plantão</div>
      </div>
      <div className="sp-by"><DeveloperSignature compact onDark /></div>
    </div>
  );
}
