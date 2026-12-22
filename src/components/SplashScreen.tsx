import { useEffect, useState, type CSSProperties } from 'react';
import { pushDiagEvent } from '@/lib/diagLog';
import { getDutyTeam } from '@/lib/dutyTeam';
import { getServerDate } from '@/hooks/useServerTime';
import { MARK_ARCS, MARK_STEM } from '@/components/brand/markPaths';
import { DeveloperSignature } from '@/components/DeveloperSignature';
import { TEAM_NAME } from '@/components/landing/schedule';
import alfa from '@/assets/abertura/alfa.webp';
import bandeira from '@/assets/abertura/bandeira.webp';
import bravo from '@/assets/abertura/bravo.webp';
import charlie from '@/assets/abertura/charlie.webp';
import comando from '@/assets/abertura/comando.webp';
import equipe from '@/assets/abertura/equipe.webp';
import ronda from '@/assets/abertura/ronda.webp';
import viatura from '@/assets/abertura/viatura.webp';

const SEEN_KEY = 'plantaopro_splash_shown';
const TOTAL_MS = 3850;
const REDUCED_MS = 1100;
/** Conexão lenta: começa mesmo sem todas as fotos. */
const MAX_WAIT_MS = 1400;

/** Posições em % da tela. d = deitada [x, largura]; m = em pé [x, linha, largura]. i = ordem de abertura. */
const SCENES: { src: string; row: 0 | 1; d: [number, number]; m: [number, number, number]; i: number; p?: string }[] = [
  { src: ronda, row: 0, d: [-6, 28], m: [-10, 0, 62], i: 0, p: '60% 40%' },
  { src: alfa, row: 0, d: [22, 21], m: [52, 0, 60], i: 3, p: '50% 12%' },
  { src: bandeira, row: 0, d: [43, 33], m: [-10, 1, 72], i: 5, p: '50% 10%' },
  { src: charlie, row: 0, d: [76, 32], m: [62, 1, 50], i: 2, p: '50% 14%' },
  { src: equipe, row: 1, d: [-6, 41], m: [-10, 2, 66], i: 4, p: '50% 20%' },
  { src: comando, row: 1, d: [35, 21], m: [56, 2, 56], i: 1, p: '16% 40%' },
  { src: viatura, row: 1, d: [56, 27], m: [-10, 3, 66], i: 6, p: '60% 50%' },
  { src: bravo, row: 1, d: [83, 25], m: [56, 3, 56], i: 7, p: '30% 30%' },
];

let shownThisRuntime = false;

function alreadyShown() {
  if (shownThisRuntime) return true;
  try { return sessionStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
}

/**
 * Abertura: mosaico de cenas do plantão, a marca cruza a tela e os painéis se
 * retiram revelando a página. Uma vez por aba; um toque ou tecla encerra.
 * É só uma camada por cima: o app carrega embaixo enquanto ela roda.
 */
export function SplashScreen() {
  const [visible, setVisible] = useState(() => !alreadyShown());
  const [go, setGo] = useState(false);

  useEffect(() => {
    if (!visible) return;
    pushDiagEvent('info', 'splash_mount', { willRender: true });
    shownThisRuntime = true;
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* modo privado */ }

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
    Promise.all(SCENES.map(({ src }) => {
      const img = new Image();
      img.src = src;
      return img.decode ? img.decode().catch(() => undefined) : new Promise(() => undefined);
    })).then(start);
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
      {SCENES.map((s) => (
        <div
          key={s.src}
          aria-hidden
          className={s.i % 2 ? 'sp-t up' : 'sp-t'}
          style={{
            '--x': s.d[0], '--w': s.d[1], '--y': s.row ? 52 : 0, '--h': s.row ? 48 : 52,
            '--mx': s.m[0], '--my': s.m[1] * 25, '--mw': s.m[2], '--i': s.i, '--p': s.p,
          } as CSSProperties}
        >
          <img src={s.src} alt="" draggable={false} />
        </div>
      ))}
      <div className="sp-band" aria-hidden>
        <div className="sp-lock">
          <svg viewBox="4 0 54 64">
            <mask id="sp-arcs" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
              <g fill="none" stroke="#fff" strokeWidth="14">
                <path pathLength={1} d="M18.2 24A14.3 14.3 0 0 1 42.6 13.7" />
                <path pathLength={1} d="M42.6 13.7A14.3 14.3 0 0 1 42.6 34.3" />
                <path pathLength={1} d="M42.6 34.3A14.3 14.3 0 0 1 18.2 24" />
              </g>
            </mask>
            <path className="stem" d={MARK_STEM} fill="#CDB07C" />
            <g mask="url(#sp-arcs)" fill="currentColor">
              {MARK_ARCS.map((d) => <path key={d} d={d} />)}
            </g>
          </svg>
          <div>
            <div className="sp-word">PlantãoPro</div>
            <div className="sp-duty">Equipe <b>{TEAM_NAME[getDutyTeam(getServerDate()).team]}</b> de plantão</div>
          </div>
        </div>
      </div>
      <div className="sp-by"><DeveloperSignature compact onDark /></div>
    </div>
  );
}
