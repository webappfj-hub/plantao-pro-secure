import type { Timbre } from './timbres';

/** Correção de cada timbre em dB, medida para que cada família saia na mesma força: impacto ≈ −19 LUFS, aviso ≈ −21, alarme ≈ −16, passo ≈ −28, botão ≈ −32. */
export const NIVEIS: Record<Timbre, number> = {
  card: -6.4, place: -10.6, move: -9.3, take: -9.9, no: -9.5, target: -11.6, win: -11.7, dama: -11.7, lose: -11.8,
  flip: -11.1, bumper: -8.3, sling: -7.1, launch: -9.6, drain: -8.2, siren: -4.7, uivo: -15.6, urro: -5,
  chiado: -4.4, assombro: -15.9, sumiu: -5.5, tombo: -11.9, pancada: -5.4, bloqueio: -2.4, dor: -9.9, jato: -4.9,
  passoTerra: -13.5, passoPiso: -12.4, respira: -7.8, solta: -6.9, pulo: -2.3, tropeco: -11.5, golpe: -0.4, metal: -5.4,
  foguete: -7.1, explosao: -15.4, estouro: -4.3, algema: -6.8, latido: -3.7,
  radio: -2.7, marcha: -12.6, batida: -4.4, contagem: -7.6, largada: -8.4, clique: -10, passar: -13.4, escolher: -12.8,
  tema: -15.4, aviso: -10.2, sucesso: -10.8, erro: -10.7, negado: -10.6, inicio: -12.3, fim: -13.2, estado: -10.6,
  tique: -11.5, squelch: -1.1, tatico: -4.8, chamado: -7, sino: -12.3, alerta: -8.1, urgente: -2.3, ronda: -4.2,
  sirene: 0.9,
};
