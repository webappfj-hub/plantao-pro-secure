import { useState, type FormEvent } from 'react';
import { AlertTriangle, Check, Copy, Download, PencilLine, X } from 'lucide-react';
import { toast } from 'sonner';
import { getServerDate } from '@/hooks/useServerTime';
import { fmtClockTime } from '../quickSession';
import { LOG_LABEL, buildRoundReport, readRoundLog, roundLogId, writeRoundLog, type LogKind } from '../roundTools';

/** Pontos conferidos em cada passagem. */
const POINTS = ['Portão principal', 'Alojamentos', 'Pátio', 'Muro e perímetro', 'Salas e corredores', 'Cozinha'];
const ICON = { ok: Check, ocorrencia: AlertTriangle, observacao: PencilLine };

interface Props { team: string | null; unit?: string | null; names: string[]; triggerMs: number; perAgentMs: number; agent: string; readOnly?: boolean;
  /** Início da passagem atual: os pontos marcados antes disso voltam a ficar abertos. */
  slotStart?: number }

/** Livro de ocorrências: registro rápido do que aconteceu, com hora e agente, e relatório pronto. */
export function RoundLogbook({ team, unit, names, triggerMs, perAgentMs, agent, readOnly, slotStart = 0 }: Props) {
  const id = roundLogId(team, triggerMs);
  const [rows, setRows] = useState(() => readRoundLog(id));
  const [kind, setKind] = useState<Exclude<LogKind, 'ok'> | null>(null);
  const [text, setText] = useState('');

  const save = (next: typeof rows) => {
    setRows(next);
    if (!writeRoundLog(id, next)) toast.error('Este aparelho não deixou guardar o registro. Copie o relatório antes de fechar.');
  };
  const add = (k: LogKind, t = '') => save([{ at: getServerDate().getTime(), kind: k, agent, text: t.trim() }, ...rows]);
  const checked = (p: string) => rows.some((r) => r.kind === 'ok' && r.text === p && r.agent === agent && r.at >= slotStart);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!kind || !text.trim()) return;
    add(kind, text);
    setText('');
    setKind(null);
  };
  const report = () => buildRoundReport({ team, unit, names, triggerMs, perAgentMs, log: rows });
  const copy = async () => {
    try { await navigator.clipboard.writeText(report()); toast.success('Relatório copiado.'); }
    catch { toast.error('Não foi possível copiar. Use Baixar.'); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([report()], { type: 'text/plain;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `ronda-${(team ?? 'equipe').toLowerCase()}-${new Date(triggerMs).toISOString().slice(0, 10)}.txt` });
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="gr-panel gr-log-card" aria-label="Livro de ocorrências">
      <header className="gr-card-h">
        <h2>Livro de ocorrências</h2>
        <div>
          <button type="button" className="gr-mini" onClick={() => void copy()}><Copy size={16} aria-hidden />Copiar</button>
          <button type="button" className="gr-mini" onClick={download}><Download size={16} aria-hidden />Baixar</button>
        </div>
      </header>
      {!readOnly && (
        <>
          <div className="gr-log-btns">
            <button type="button" data-k="ok" onClick={() => { add('ok'); toast.success('Passagem registrada.'); }}><Check size={18} aria-hidden />Sem alteração</button>
            <button type="button" data-k="ocorrencia" aria-pressed={kind === 'ocorrencia'} onClick={() => setKind('ocorrencia')}><AlertTriangle size={18} aria-hidden />Ocorrência</button>
            <button type="button" data-k="observacao" aria-pressed={kind === 'observacao'} onClick={() => setKind('observacao')}><PencilLine size={18} aria-hidden />Observação</button>
          </div>
          {kind && (
            <form className="gr-log-form" onSubmit={submit}>
              <input autoFocus value={text} onChange={(e) => setText(e.target.value)} maxLength={280} aria-label={`Descreva: ${LOG_LABEL[kind]}`} placeholder={kind === 'ocorrencia' ? 'O que aconteceu e onde' : 'O que precisa ficar anotado'} />
              <button type="submit" className="gr-btn" disabled={!text.trim()}>Registrar</button>
              <button type="button" className="gr-ico" aria-label="Cancelar registro" onClick={() => { setKind(null); setText(''); }}><X size={18} /></button>
            </form>
          )}
        </>
      )}
      {!readOnly && (
        <div className="gr-points">
          <p>Pontos desta passagem<span>{POINTS.filter(checked).length} de {POINTS.length}</span></p>
          <div>{POINTS.map((p) => <button key={p} type="button" aria-pressed={checked(p)} disabled={checked(p)} onClick={() => add('ok', p)}><i aria-hidden><Check size={14} /></i>{p}</button>)}</div>
        </div>
      )}
      {rows.length === 0 ? (
        <p className="gr-empty">{readOnly ? 'Nenhum registro nesta ronda.' : 'Toque em um ponto ou registre a passagem. Hora e agente entram sozinhos.'}</p>
      ) : (
        <ul className="gr-log gr-scroll">
          {rows.map((r) => {
            const I = ICON[r.kind];
            return (
              <li key={`${r.at}-${r.kind}`} data-k={r.kind}>
                <time>{fmtClockTime(r.at)}</time><I size={16} aria-hidden />
                <span><b>{LOG_LABEL[r.kind]}</b> {r.agent}{r.text && <em>{r.text}</em>}</span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="gr-foot">Guardado só neste aparelho. Baixe o relatório no fim.</p>
    </section>
  );
}
