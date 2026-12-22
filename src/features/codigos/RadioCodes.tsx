import { useState } from 'react';
import { GROUPS, type Code } from './codes';
import './codigos.css';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Consulta de rádio: passe o mouse, toque ou navegue pelo teclado para ler no visor. */
export function RadioCodes() {
  const [active, setActive] = useState<Code>(GROUPS[0].codes[0]);
  const [query, setQuery] = useState('');
  const q = plain(query.trim());
  const groups = GROUPS.map((g) => ({ ...g, codes: g.codes.filter((c) => !q || plain(`${c.code} ${c.meaning}`).includes(q)) })).filter((g) => g.codes.length);
  const show = (c: Code) => ({ onMouseEnter: () => setActive(c), onFocus: () => setActive(c), onClick: () => setActive(c), 'aria-pressed': active.code === c.code });

  return (
    <div className="rc">
      <div className="rc-visor" aria-live="polite">
        <b>{active.code}</b>
        <p>{active.meaning}</p>
        <span>“{active.say}”</span>
      </div>
      <div className="rc-main">
        <div className="rc-bar">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar código ou situação" aria-label="Buscar código ou situação" />
        </div>
        <div className="rc-groups">
          {groups.map((g) => (
            <section key={g.id} data-group={g.id}>
              <h3>{g.name}</h3>
              <div>{g.codes.map((c) => <button type="button" key={c.code} {...show(c)} title={c.meaning}>{c.code}</button>)}</div>
            </section>
          ))}
          {!groups.length && <p className="rc-empty">Nenhum código com “{query}”.</p>}
        </div>
        <p className="rc-note">O uso de alguns códigos muda entre corporações. Siga o padrão adotado na sua unidade.</p>
      </div>
    </div>
  );
}
