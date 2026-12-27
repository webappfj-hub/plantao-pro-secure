import { caixaDe } from './cambio';

/** Voz de cada motor. `queima` é uma explosão por vez; `eletrico` é o zumbido do motor sem combustão; `pedal` é bicicleta, só corrente e catraca. */
export interface Ronco {
  tipo: 'queima' | 'eletrico' | 'pedal';
  /** Cilindros: quantos disparam a cada duas voltas do motor. É o que faz um monocilíndrico bater e um seis cilindros cantar. */ cil: number;
  /** Rotação em marcha lenta. */ lenta: number;
  /** Volume geral, acertado para todos soarem parecidos no fone e na caixa. */ vol: number;
  /** Batida separada de cada explosão, de 0 a 1. */ batida: number;
  /** Desafinação entre as bancadas; perto de 1.5 dá o ronco quebrado de V. */ banco: number;
  /** Caixa do escapamento: frequência que ressoa e ganho em dB. */ caixa: [number, number];
  /** Quanto do agudo passa. */ aberto: number;
  /** Aspereza do escapamento. */ rasga: number;
  /** Ruído mecânico: frequência e volume (diesel, corrente, engrenagem). */ metal?: [number, number];
  /** Assobio da turbina. */ turbina?: number;
  /** Zumbido elétrico: frequência parado e no fim. */ zumbe?: [number, number];
  /** Quanto as engrenagens do câmbio cantam. */ engrena?: number;
  /** Pipocos no escapamento por segundo, ao tirar o pé em giro alto. */ pipoca?: number;
  buzina: 'carro' | 'pesado' | 'moto' | 'bip' | 'sino';
}
const q = (r: Partial<Ronco> & Pick<Ronco, 'cil' | 'caixa' | 'buzina'>): Ronco => ({ tipo: 'queima', lenta: 900, vol: 1, batida: 0.3, banco: 1.012, aberto: 4, rasga: 1.8, ...r });
export const RONCOS: Record<string, Ronco> = {
  // Pista: seis cilindros aberto e rasgado; o central é um V8 que grita com turbina.
  gt3: q({ cil: 6, lenta: 1400, vol: 0.89, caixa: [210, 8], aberto: 5.2, rasga: 3.4, metal: [3100, 0.012], engrena: 0.16, pipoca: 9, buzina: 'carro' }),
  superesportivo: q({ cil: 8, lenta: 1100, vol: 0.92, batida: 0.16, banco: 1.5, caixa: [290, 7], aberto: 4.4, rasga: 2.6, turbina: 0.012, engrena: 0.05, pipoca: 7, buzina: 'carro' }),
  serie3: q({ cil: 6, lenta: 850, vol: 0.96, batida: 0.22, caixa: [165, 8], aberto: 3.6, rasga: 2.2, turbina: 0.007, pipoca: 6, buzina: 'carro' }),
  crossover: q({ cil: 4, lenta: 800, vol: 0.82, batida: 0.24, caixa: [125, 6], aberto: 2.9, rasga: 1.4, turbina: 0.004, buzina: 'carro' }),
  popular: q({ cil: 4, lenta: 850, vol: 0.78, batida: 0.32, caixa: [145, 7], aberto: 3.5, rasga: 1.8, turbina: 0.005, pipoca: 4, buzina: 'carro' }),
  compacto: q({ cil: 3, lenta: 900, vol: 0.81, batida: 0.42, banco: 1.33, caixa: [118, 7], aberto: 3.6, rasga: 1.7, buzina: 'carro' }),
  // Frota: a caminhonete e a van são diesel, com o batido das válvulas.
  caminhonete: q({ cil: 4, lenta: 750, vol: 0.99, batida: 0.6, caixa: [92, 9], aberto: 2.8, rasga: 2.4, metal: [1700, 0.02], turbina: 0.008, buzina: 'pesado' }),
  van: q({ cil: 4, lenta: 720, vol: 1, batida: 0.68, caixa: [78, 9], aberto: 2.4, rasga: 2.1, metal: [1450, 0.024], turbina: 0.006, buzina: 'pesado' }),
  suv: q({ cil: 4, lenta: 800, vol: 0.81, batida: 0.3, caixa: [120, 7], aberto: 3.1, rasga: 1.7, buzina: 'carro' }),
  moto: q({ cil: 2, lenta: 1200, vol: 0.87, batida: 0.5, banco: 1.46, caixa: [150, 8], aberto: 4.4, rasga: 2.2, pipoca: 3, buzina: 'moto' }),
  // Motos: quatro em linha que canta agudo, monocilíndricas que batem.
  naked: q({ cil: 4, lenta: 1100, vol: 0.98, batida: 0.24, caixa: [235, 8], aberto: 4.8, rasga: 3, engrena: 0.05, pipoca: 7, buzina: 'moto' }),
  cb650: q({ cil: 4, lenta: 1300, vol: 0.9, batida: 0.18, caixa: [330, 8], aberto: 4.3, rasga: 2.2, metal: [3800, 0.006], engrena: 0.06, pipoca: 4, buzina: 'moto' }),
  bros: q({ cil: 1, lenta: 1400, vol: 0.8, batida: 0.82, banco: 2.01, caixa: [170, 9], aberto: 8.5, rasga: 3.2, metal: [2300, 0.008], pipoca: 3, buzina: 'moto' }),
  titan: q({ cil: 1, lenta: 1350, vol: 0.86, batida: 0.7, banco: 2.01, caixa: [205, 7], aberto: 7, rasga: 2, metal: [2700, 0.009], buzina: 'moto' }),
  biz: q({ cil: 1, lenta: 1500, vol: 0.81, batida: 0.58, banco: 3.01, caixa: [265, 6], aberto: 6.4, rasga: 1.5, metal: [3200, 0.012], buzina: 'bip' }),
  // Sem combustão: cada uma com o seu zumbido, e a bicicleta só com corrente, catraca e pneu.
  gts: { tipo: 'eletrico', cil: 0, lenta: 0, vol: 0.9, batida: 0, banco: 1.5, caixa: [600, 0], aberto: 1, rasga: 1, metal: [2100, 0.006], zumbe: [130, 720], buzina: 'bip' },
  eletrica: { tipo: 'eletrico', cil: 0, lenta: 0, vol: 0.5, batida: 0, banco: 2.02, caixa: [900, 0], aberto: 1, rasga: 1, metal: [3400, 0.007], zumbe: [240, 1180], buzina: 'sino' },
  mtb: { tipo: 'pedal', cil: 0, lenta: 0, vol: 0, batida: 0, banco: 1, caixa: [900, 0], aberto: 1, rasga: 1, metal: [2900, 0.012], buzina: 'sino' },
};
export const roncoDe = (id: string): Ronco => RONCOS[id] ?? RONCOS.suv;

/** Explosões por segundo no giro pedido (0 a 1 do conta-giros): rotação ÷ 60 × cilindros ÷ 2. */
export function disparos(id: string, giro: number) { const r = roncoDe(id); return (Math.max(r.lenta, giro * caixaDe(id).mil * 1000) / 60) * (r.cil / 2); }
