import { useState } from 'react';
import { durationLabel, splitRounds } from './schedule';

/** Simulador: divide o período da ronda igualmente entre os agentes. */
export function RoundSplitter() {
  const [agents, setAgents] = useState(4);
  const [start, setStart] = useState('22:00');
  const [end, setEnd] = useState('06:00');
  const r = splitRounds(start, end, agents);
  return (
    <div className="ph-tool">
      <div className="ph-ctl">
        <div>
          <span className="lb" id="ph-agents">Agentes na ronda</span>
          <div className="ph-step" role="group" aria-labelledby="ph-agents">
            <button type="button" aria-label="Menos um agente" disabled={agents <= 1} onClick={() => setAgents((n) => n - 1)}>−</button>
            <output className="ph-num" aria-live="polite">{agents}</output>
            <button type="button" aria-label="Mais um agente" disabled={agents >= 12} onClick={() => setAgents((n) => n + 1)}>+</button>
          </div>
        </div>
        <label>Início<input type="time" value={start} onChange={(e) => setStart(e.target.value)} style={{ marginTop: 6 }} /></label>
        <label>Fim<input type="time" value={end} onChange={(e) => setEnd(e.target.value)} style={{ marginTop: 6 }} /></label>
      </div>
      {r ? (
        <>
          <p className="ph-each" aria-live="polite">{durationLabel(r.each)} para cada agente</p>
          <div className="ph-slices" aria-hidden>{r.slots.map((s) => <i key={s.from} />)}</div>
          <ol className="ph-slots">
            {r.slots.map((s, i) => (
              <li key={s.from}><span>Agente {i + 1}</span><b className="ph-num">{s.from} às {s.to}</b></li>
            ))}
          </ol>
        </>
      ) : (
        <p className="ph-note" role="status">Preencha o início e o fim para ver a divisão.</p>
      )}
    </div>
  );
}
