import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Compass, Pause, Play, Scan } from 'lucide-react';
import { Objeto3D } from './Objeto3D';
import { LinhaRonda } from './LinhaRonda';
import { fmtDuration } from '@/features/rondas/quickSession';
import { useUnit } from '@/lib/unitTheme';
import type { AvisosMaquete, EstadoMaquete, Maquete } from './maquete';

type Props = Omit<EstadoMaquete, 'unidade'> & { unidade?: string | null } & Pick<AvisosMaquete, 'aoHorario' | 'aoTrocar' | 'aoPassar'> & { rotulo: string; reserva: ReactNode; children?: ReactNode };
const hm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

/** Maquete 3D da unidade usada para montar e acompanhar a ronda. */
export function MaqueteRonda({ rotulo, reserva, children, aoHorario, aoTrocar, aoPassar, ...dados }: Props) {
  const { name } = useUnit(); // visitante: a unidade escolhida no topo
  const e: EstadoMaquete = { ...dados, unidade: dados.unidade || name };
  const peca = useRef<Maquete | null>(null);
  const [tela, setTela] = useState<{ min: number; i: number; tocando: boolean }>({ min: e.inicio, i: 0, tocando: false });
  const [cima, setCima] = useState(false);
  const estado = useRef<EstadoMaquete>(e); estado.current = e;
  const avisos = useRef<AvisosMaquete>({}); avisos.current = { aoHorario, aoTrocar, aoPassar, aoHora: (min, i, tocando) => setTela({ min, i, tocando }) };
  const quem = e.nomes[tela.i], prox = e.nomes[tela.i + 1];
  const trajeto = tela.i < 0 && tela.tocando ? 'Ronda concluída' : !quem ? 'Puxe o agente pela rua' : prox ? `${quem} anda até ${prox}` : e.nomes.length > 1 ? `${quem} fecha a volta` : `${quem} dá a volta`;
  const feito = tela.i < 0 ? 1 : ((((tela.min - e.inicio) % 1440) + 1440) % 1440) / e.duracao, resta = Math.ceil((1 - Math.min(1, feito)) * e.duracao);
  const nomes = e.nomes.join('\u0001');
  useEffect(() => { peca.current?.atualizar(estado.current); }, [e.inicio, e.duracao, nomes, e.ativo, e.agora, e.unidade, e.vivo]);

  return (
    <Objeto3D<Maquete>
      className="mq" rotulo={rotulo} reserva={<div className="mq-reserva">{reserva}{children}</div>}
      montar={(cv) => import('./maquete').then((m) => m.montarMaquete(cv, () => avisos.current, estado.current))}
      aoMontar={(p) => { peca.current = p; p?.atualizar(estado.current); }}
    >
      <div className="mq-topo">
        {aoHorario && <>
          <p className="mq-hora"><b>{hm(tela.min)}</b><span>{trajeto}</span></p>
          <button type="button" className="mq-tocar" aria-pressed={tela.tocando} onClick={() => peca.current?.simular(!tela.tocando)}>{tela.tocando ? <Pause size={17} fill="currentColor" aria-hidden /> : <Play size={17} fill="currentColor" aria-hidden />}{tela.tocando ? 'Parar' : 'Simular'}</button>
        </>}
        <button type="button" className="mq-vista" aria-label={cima ? 'Ver a maquete de lado' : 'Ver a maquete de cima'} title={cima ? 'Ver de lado' : 'Ver de cima'} onClick={() => { peca.current?.vista(!cima); setCima(!cima); }}>{cima ? <Compass size={20} aria-hidden /> : <Scan size={20} aria-hidden />}</button>
      </div>
      {aoHorario && tela.tocando && <LinhaRonda nomes={e.nomes} inicio={e.inicio} duracao={e.duracao} feito={feito} andando falta={resta > 0 ? `Faltam ${fmtDuration(resta * 60_000)}` : `Encerrada às ${hm((e.inicio + e.duracao) % 1440)}`} aoPassar={aoPassar} />}
      {children}
    </Objeto3D>
  );
}
