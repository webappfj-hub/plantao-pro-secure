/** Câmbio dos carros e das motos: cada marcha tem o seu limite de velocidade, e é a rotação que diz a força do motor e a hora de trocar. */

/** `marchas`: quantas tem (1 é tração direta, 0 é bicicleta sem motor). `mil`: fim da escala do conta-giros, em milhares de rpm. */
export interface Caixa { marchas: number; mil: number }
const CAIXAS: Record<string, Caixa> = {
  gt3: { marchas: 6, mil: 10 }, superesportivo: { marchas: 7, mil: 9 }, serie3: { marchas: 6, mil: 8 }, crossover: { marchas: 6, mil: 7 }, popular: { marchas: 5, mil: 7 }, compacto: { marchas: 5, mil: 7 },
  caminhonete: { marchas: 6, mil: 6 }, van: { marchas: 6, mil: 5 }, suv: { marchas: 6, mil: 7 }, moto: { marchas: 6, mil: 9 },
  naked: { marchas: 6, mil: 11 }, cb650: { marchas: 6, mil: 12 }, bros: { marchas: 5, mil: 9 }, titan: { marchas: 5, mil: 9 }, biz: { marchas: 4, mil: 9 },
  gts: { marchas: 1, mil: 5 }, eletrica: { marchas: 1, mil: 4 }, mtb: { marchas: 0, mil: 0 },
};
export const caixaDe = (id: string): Caixa => CAIXAS[id] ?? { marchas: 5, mil: 8 };

/** Onde a injeção corta, na escala do conta-giros. */
export const CORTE = 0.92;
const LENTA = 0.12, TROCA = 0.11;
/** Rotação dentro da marcha, de 0 a 1 (1 é o corte): boa hora de subir e ponto em que o motor engasga. */
export const SUBA = 0.86, AFOGA = 0.42;

/** Limite de cada marcha, como parte da velocidade máxima com turbo. */
export const limites = (n: number) => Array.from({ length: n }, (_, i) => (n < 2 ? 1 : 0.3 + 0.7 * (i / (n - 1)) ** 0.93));
/** Força conforme a rotação: fraca embaixo, cheia no meio para cima, nenhuma depois do corte. */
export const torque = (u: number) => (u >= 1 ? 0 : u < AFOGA ? 0.2 + 0.45 * (u / AFOGA) : u < 0.62 ? 0.65 + 0.63 * ((u - AFOGA) / (0.62 - AFOGA)) : 1.28);

export type Troca = 'subiu' | 'perfeita' | 'reduziu' | 'alta' | 'ultima' | 'primeira' | 'direta';
export interface Quadro { vel: number; /** Velocidade máxima com turbo. */ topo: number; acelera: boolean; freia: boolean; manual: boolean }

export function criarCambio(id: string) {
  const { marchas, mil } = caixaDe(id), lim = limites(Math.max(1, marchas));
  let u = 0, embreagem = 0;
  const e = {
    marchas, mil, /** De 1 em diante. */ marcha: 1, /** Conta-giros, de 0 a 1. */ giro: LENTA,
    /** Injeção cortando: passou do limite da marcha. */ corta: false, /** Marcha alta demais para a velocidade. */ afoga: false,
    /** Dica para quem troca na mão: 1 sobe, -1 reduz. */ dica: 0 as -1 | 0 | 1,
    /** Calor de quem insiste no corte, de 0 a 1; no 1 o motor perde força até esfriar. */ calor: 0, quente: false,
    /** Acelerador aberto. */ acelera: false,
    /** Multiplica a força do motor. */ forca: 1, /** Velocidade máxima da marcha atual. */ limite: Infinity,
    rpm: () => Math.round((e.giro * mil * 1000) / 50) * 50,
    sobe(): Troca {
      if (marchas < 2) return 'direta'; if (e.marcha >= marchas) return 'ultima';
      const boa = u >= SUBA && u < 1.01 && !e.quente && embreagem <= 0; e.marcha++; embreagem = TROCA; return boa ? 'perfeita' : 'subiu';
    },
    /** Não deixa reduzir quando a marcha de baixo passaria muito do corte. */
    desce(vel: number, topo: number): Troca {
      if (marchas < 2) return 'direta'; if (e.marcha <= 1) return 'primeira'; if (vel > lim[e.marcha - 2] * topo * 1.1) return 'alta';
      e.marcha--; embreagem = TROCA; return 'reduziu';
    },
    primeira() { e.marcha = 1; },
    /** Parado na largada: a rotação segue o acelerador. */
    parado(g: number) { e.giro = g; e.marcha = 1; e.dica = 0; e.acelera = g > 0.35; e.corta = e.afoga = false; },
    passo(dt: number, q: Quadro) {
      const parte = q.vel / Math.max(1, q.topo), manual = q.manual && marchas > 1; embreagem = Math.max(0, embreagem - dt); e.acelera = q.acelera && embreagem <= 0;
      if (!manual) {
        while (e.marcha < marchas && parte > lim[e.marcha - 1] * (q.acelera ? 0.93 : 0.97)) e.marcha++;
        while (e.marcha > 1 && parte < lim[e.marcha - 2] * (q.freia ? 0.82 : 0.72)) e.marcha--;
      } else if (e.marcha > 1 && parte < lim[0] * 0.22) e.marcha = 1; // quase parado, o motor morreria
      u = parte / lim[e.marcha - 1]; e.limite = lim[e.marcha - 1] * q.topo;
      e.corta = manual && u >= 0.995 && (q.acelera || u > 1.02); e.afoga = manual && q.acelera && e.marcha > 1 && u < AFOGA;
      e.calor = Math.max(0, Math.min(1, e.calor + (e.corta ? dt / 4 : -dt / 3))); if (e.calor >= 1) e.quente = true; else if (e.calor < 0.35) e.quente = false;
      e.dica = !manual || embreagem > 0 ? 0 : u >= SUBA && e.marcha < marchas && q.acelera ? 1 : e.afoga ? -1 : 0;
      e.forca = !manual ? 1 : embreagem > 0 ? 0 : torque(u) * (e.quente ? 0.5 : 1);
      const alvo = Math.max(LENTA, Math.min(1, u * CORTE)); e.giro += (alvo - e.giro) * Math.min(1, dt * (embreagem > 0 ? 24 : 15));
    },
  };
  return e;
}
export type Cambio = ReturnType<typeof criarCambio>;
