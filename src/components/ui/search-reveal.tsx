import { useRef, useState } from 'react';
import { Search, X } from 'lucide-react';

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}

/** Busca que abre a partir da lupa. Com texto digitado, continua aberta. */
export function SearchReveal({ value, onChange, placeholder }: Props) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const shown = open || value !== '';
  return (
    <div className="mi-search" data-open={shown} role="search">
      <button
        type="button"
        aria-label={shown ? 'Fechar busca' : placeholder}
        aria-expanded={shown}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (shown) { onChange(''); setOpen(false); input.current?.blur(); } else { setOpen(true); input.current?.focus(); }
        }}
      >
        {shown ? <X size={16} aria-hidden /> : <Search size={16} aria-hidden />}
      </button>
      <input
        ref={input}
        type="search"
        value={value}
        tabIndex={shown ? 0 : -1}
        aria-hidden={!shown}
        aria-label={placeholder}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => { if (e.key === 'Escape') { onChange(''); setOpen(false); e.currentTarget.blur(); } }}
      />
    </div>
  );
}
