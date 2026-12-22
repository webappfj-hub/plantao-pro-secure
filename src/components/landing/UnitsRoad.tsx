import { useEffect, useMemo, useState } from 'react';
import { fetchUnits } from '@/lib/units';
import { setUnit as applyUnit, unitFromName, useUnit } from '@/lib/unitTheme';
import acre from '@/assets/home/cs-acre.webp';
import aquiri from '@/assets/home/cs-aquiri.webp';
import feijo from '@/assets/home/cs-feijo.webp';
import jurua from '@/assets/home/cs-jurua.webp';
import juliana from '@/assets/home/cs-juliana.webp';
import mocinha from '@/assets/home/cs-mocinha.webp';

/** Purus e Brasiléia ficam sem foto: a arte do Purus traz a cidade errada e Brasiléia não tem. */
const PHOTO: Record<string, string> = {
  'CS Acre': acre, 'CS Aquiri': aquiri, 'CS Feijó': feijo, 'CS Juruá': jurua, 'CS Mocinha Magalhães': mocinha, 'CS Santa Juliana': juliana,
};

/** Posição aproximada de cada cidade (longitude/latitude projetadas em 640x460). */
const CITIES = [
  { name: 'Cruzeiro do Sul', x: 57, y: 44, side: 't' as const },
  { name: 'Feijó', x: 309, y: 103, side: 't' as const },
  { name: 'Sena Madureira', x: 492, y: 203, side: 'l' as const },
  { name: 'Rio Branco', x: 575, y: 302, side: 'l' as const },
  { name: 'Brasiléia', x: 484, y: 416, side: 'l' as const },
];
// Lista de reserva para quando o banco não responde.
const FALLBACK: Record<string, string[]> = {
  'Cruzeiro do Sul': ['CS Juruá'], 'Feijó': ['CS Feijó'], 'Sena Madureira': ['CS Purus'],
  'Rio Branco': ['CS Acre', 'CS Aquiri', 'CS Mocinha Magalhães', 'CS Santa Juliana'], 'Brasiléia': ['CS Brasiléia'],
};

export function UnitsRoad({ people }: { people: string | null }) {
  const [rows, setRows] = useState<{ name: string; municipality?: string | null }[]>([]);
  const current = useUnit();
  const [city, setCity] = useState(current.city);
  const [unit, setUnit] = useState('');
  useEffect(() => {
    let alive = true;
    fetchUnits({ scope: 'home' }).then((r) => { if (alive) setRows(r); });
    return () => { alive = false; };
  }, []);
  const byCity = useMemo(() => {
    if (!rows.length) return FALLBACK;
    return rows.reduce<Record<string, string[]>>((acc, u) => {
      const k = u.municipality ?? 'Outras';
      (acc[k] ??= []).push(u.name);
      return acc;
    }, {});
  }, [rows]);
  const total = Object.values(byCity).flat().length;
  const here = byCity[city] ?? [];
  const shown = here.includes(unit) ? unit : here[0];

  return (
    <>
      <p className="ph-lead" style={{ margin: 0 }}>{total} unidades. Toque em uma cidade.{people ? ` ${people}` : ''}</p>
      <div className="ph-units">
        <div className="ph-map">
          <svg viewBox="0 0 640 460" aria-hidden>
            <path d="M57 44C130 40 150 92 214 88S280 96 309 103C370 117 410 134 440 160S478 192 492 203S560 262 575 302" fill="none" stroke="hsl(var(--foreground) / .3)" strokeWidth="5" strokeLinecap="round" />
            <path d="M575 302C560 340 548 350 530 366S500 402 484 416" fill="none" stroke="hsl(var(--foreground) / .3)" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 11" />
            <text x="176" y="76" fill="hsl(var(--muted-foreground))" fontSize="15">BR-364</text>
            <text x="556" y="368" fill="hsl(var(--muted-foreground))" fontSize="15">BR-317</text>
          </svg>
          {CITIES.map((c) => (
            <button
              key={c.name}
              type="button"
              className="ph-city"
              data-side={c.side}
              aria-pressed={city === c.name}
              onClick={() => setCity(c.name)}
              style={{ left: `${(c.x / 640) * 100}%`, top: `${(c.y / 460) * 100}%` }}
            >
              <i aria-hidden />{c.name}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {PHOTO[shown] && <div className="ph-unitpic"><img key={shown} src={PHOTO[shown]} alt={`Fachada ilustrativa: ${shown}`} loading="lazy" /></div>}
          <h3 style={{ fontSize: '1.75rem' }}>{city}</h3>
          {(() => {
            const t = unitFromName(shown);
            if (!t) return null;
            return t.slug === current.slug ? <p className="ph-note">Você está usando esta unidade.</p> : <button type="button" className="ph-btn ph-btn-main" style={{ margin: '8px 0 14px' }} onClick={(e) => applyUnit(t.slug, { x: e.clientX, y: e.clientY })}><t.icon size={19} aria-hidden />Usar {t.name}</button>;
          })()}
          <ul className="ph-unitlist">
            {here.map((u) => <li key={u}><button type="button" aria-pressed={u === shown} onClick={() => setUnit(u)}>{u}</button></li>)}
          </ul>
        </div>
      </div>
    </>
  );
}
