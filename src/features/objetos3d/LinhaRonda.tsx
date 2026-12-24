import { Check, Footprints } from 'lucide-react';
import type { CSSProperties } from 'react';

interface Props {
  nomes: string[];
  /** Minuto do dia em que a ronda começa e quantos minutos dura. */
  inicio: number; duracao: number;
  /** Parte já cumprida da ronda inteira, de 0 a 1. */
  feito: number;
  /** Falso enquanto a ronda ainda não começou. */
  andando: boolean;
  /** Texto à direita: quanto falta para encerrar. */
  falta: string;
  ativo?: number; aoPassar?: (i: number) => void;
}
const hm = (m: number) => { const v = Math.round(m) % 1440; return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; };

/** Linha do tempo da ronda: um trecho por agente, que enche conforme o turno dele passa. */
export function LinhaRonda({ nomes, inicio, duracao, feito, andando, falta, ativo = -1, aoPassar }: Props) {
  const n = nomes.length; if (!n) return null;
  const p = Math.min(1, Math.max(0, feito)), vez = !andando ? -1 : p >= 1 ? n : Math.min(n - 1, Math.floor(p * n + 1e-6)), pct = Math.floor(p * 100 + 1e-6);
  const texto = !andando ? `Ronda de ${n} ${n === 1 ? 'agente' : 'agentes'}` : vez >= n ? 'Ronda concluída' : `Agente ${vez + 1} de ${n}`;
  return (
    <div className="lr" style={{ '--lr': `${p * 100}%` } as CSSProperties}>
      <p className="lr-topo">{andando && <b>{pct}%</b>}<span>{texto}</span><span className="lr-falta">{falta}</span></p>
      <div className="lr-trilho" role="progressbar" aria-label="Progresso da ronda" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={`${pct}%. ${texto}. ${falta}`}>
        {nomes.map((nome, i) => {
          const s = i < vez ? 'feito' : i === vez ? 'agora' : 'depois', a = inicio + (i * duracao) / n;
          return (
            <div key={`${nome}-${i}`} className="lr-trecho" data-s={s} data-ativo={i === ativo} title={`${nome}, ${hm(a)} às ${hm(a + duracao / n)}`} onMouseEnter={() => aoPassar?.(i)} onMouseLeave={() => aoPassar?.(-1)}>
              <span className="lr-nome">{s === 'feito' ? <Check size={14} strokeWidth={3} aria-hidden /> : <i>{i + 1}</i>}<em>{nome}</em></span>
              <span className="lr-barra"><u style={{ transform: `scaleX(${Math.min(1, Math.max(0, p * n - i))})` }} /></span>
              <span className="lr-hora">{hm(a)}</span>
            </div>
          );
        })}
        {andando && vez < n && <span className="lr-pino" aria-hidden><Footprints size={15} /></span>}
        <span className="lr-fim">{hm(inicio + duracao)}</span>
      </div>
    </div>
  );
}
