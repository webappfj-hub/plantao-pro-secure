import { useState } from 'react';
import { acreDay, shiftStart } from './schedule';
import anoitecer from '@/assets/home/anoitecer.webp';
import comando from '@/assets/home/comando.webp';
import equipe from '@/assets/home/equipe-viatura.webp';
import madrugada from '@/assets/home/madrugada.webp';
import unidade from '@/assets/home/unidade.webp';
import ronda from '@/assets/midias/ronda-noturna.webp';

/** `at` = horas desde as 07:00. */
const MOMENTS = [
  { at: 0, img: equipe, title: 'Troca de plantão', text: 'A equipe que chega confere a escala do dia e recebe as pendências de quem sai.' },
  { at: 3, img: comando, title: 'Turno em andamento', text: 'Folgas, permutas e banco de horas ficam registrados no painel de cada agente.' },
  { at: 10, img: unidade, title: 'Fim de tarde', text: 'Hora de montar a ronda da noite: nomes, horário e ordem definidos com antecedência.' },
  { at: 13, img: anoitecer, title: 'Começo da noite', text: 'A escala da ronda já pode ser compartilhada com a equipe inteira.' },
  { at: 15, img: ronda, title: 'Ronda noturna', text: 'O cronômetro mostra quem está na ronda, avisa a troca e guarda o livro de ronda.' },
  { at: 19, img: madrugada, title: 'Madrugada', text: 'Cada agente assume no seu horário. Ocorrências entram com hora e nome.' },
  { at: 23, img: equipe, title: 'Fechamento do turno', text: 'Baixe o relatório da ronda e entregue o plantão à próxima equipe.' },
];
const p2 = (n: number) => String(n).padStart(2, '0');
const clock = (h: number) => { const m = Math.round(h * 60) + 420; return `${p2(Math.floor(m / 60) % 24)}:${p2(m % 60)}`; };

/** Um plantão de 24 horas para percorrer com o controle; abre na hora atual do Acre. */
export function DayTimeline({ now }: { now: Date }) {
  const [picked, setPicked] = useState<number | null>(null);
  const { y, m, d } = acreDay(now);
  const since = (now.getTime() - shiftStart(y, m, d).getTime()) / 3_600_000;
  const live = (since + 24) % 24;
  const h = picked ?? live;
  const k = MOMENTS.reduce((acc, x, i) => (h >= x.at ? i : acc), 0);
  const cur = MOMENTS[k];
  const pics = [...new Set(MOMENTS.map((x) => x.img))];

  return (
    <section className="ph-day24" id="plantao">
      <div className="ph-day24-pics" aria-hidden>{pics.map((src) => <img key={src} src={src} alt="" loading="lazy" data-on={src === cur.img} />)}</div>
      <div className="ph-wrap">
        <h2>Um plantão de 24 horas, hora a hora</h2>
        <div className="ph-day24-now" aria-live="polite">
          <time>{clock(h)}</time>
          <h3>{cur.title}</h3>
          <p>{cur.text}</p>
          {picked !== null && <button type="button" className="ph-link" onClick={() => setPicked(null)}>Voltar para agora</button>}
        </div>
        <div>
          <input
            className="ph-range" type="range" min={0} max={23.75} step={0.25} value={Math.min(23.75, h)}
            aria-label="Hora do plantão" aria-valuetext={`${clock(h)}, ${cur.title}`}
            style={{ ['--v' as string]: `calc(15px + (100% - 30px) * ${h / 23.75})` }}
            onChange={(e) => setPicked(Number(e.target.value))}
          />
          <div className="ph-hours">
            {MOMENTS.map((x, i) => (
              <button key={x.at} type="button" aria-pressed={i === k} onClick={() => setPicked(x.at)} style={{ left: `calc(15px + (100% - 30px) * ${x.at / 23.75})` }}>{clock(x.at)}</button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
