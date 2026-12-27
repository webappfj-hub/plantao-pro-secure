import type { Modelo } from './carros3d';
import type { CenarioId } from './cenarios';
import { EQUIPES } from './circuito';
import type { Local } from './mundo3d';
import type { ModeloMoto } from './motos3d';

/** Fotos do menu, tiradas dos próprios modelos do jogo: `ve-<id>-<cor>.webp`. */
const FOTOS = import.meta.glob<string>('/src/assets/jogos2/ve-*.webp', { eager: true, import: 'default' });
const foto = (id: string, i: number) => FOTOS[`/src/assets/jogos2/ve-${id}-${i}.webp`];

export interface Cor { nome: string; hex: number }
/** Veículo de corrida. `esc` é a velocidade da classe: os rivais escolhidos correm no mesmo ritmo. */
export interface Competidor<M extends string> { id: M; /** Etiqueta do cartão na garagem. */ tipo: string; nome: string; dica: string; esc: number; extra: number; giro: number; nitro: number; /** Velocidade máxima com turbo, em km/h: é o que o velocímetro mostra. */ max: number; /** Só corre com quem é da mesma categoria. */ categoria: string; cores: Cor[]; rivais: M[]; /** Altura dos olhos de quem dirige o carro, em metros. */ olho?: number; /** Roupa comum em vez de macacão. */ passeio?: boolean }
const cor = (nome: string, hex: number): Cor => ({ nome, hex });

export const CARROS: Competidor<Modelo>[] = [
  { id: 'gt3', tipo: 'GT pista', nome: 'Gavião', dica: 'GT de pista, asa grande', esc: 1.5, max: 285, categoria: 'Pista', extra: 0, giro: 1.2, nitro: 1, olho: 1.24, cores: [cor('Azul de equipe', 0x1f56c4), cor('Verde', 0x138a4a)], rivais: ['superesportivo'] },
  { id: 'superesportivo', tipo: 'Hiper', nome: 'Relâmpago', dica: 'Superesportivo', esc: 1.6, max: 320, categoria: 'Pista', extra: 0, giro: 1.14, nitro: 1.1, olho: 1.16, cores: [cor('Azul-turquesa', 0x0d8fae), cor('Laranja', 0xe2620c)], rivais: ['gt3'] },
  { id: 'serie3', tipo: 'Esportivo', nome: 'Imperador', dica: 'Derrapa bem', esc: 1.36, max: 250, categoria: 'Sedã esportivo', extra: 0, giro: 1.08, nitro: 1.05, olho: 1.36, cores: [cor('Branco', 0xe9ecef), cor('Preto', 0x08090a)], rivais: [] },
  { id: 'crossover', tipo: 'SUV sport', nome: 'Jatobá', dica: 'SUV compacto', esc: 1.02, max: 195, categoria: 'Passeio', extra: 0, giro: 0.98, nitro: 1.15, olho: 1.46, cores: [cor('Azul', 0x0f5fc4), cor('Cinza', 0x767d85)], rivais: ['popular', 'compacto'] },
  { id: 'popular', tipo: 'TCR', nome: 'Corisco', dica: 'Hatch leve e ágil', esc: 1.06, max: 205, categoria: 'Passeio', extra: 0, giro: 1.05, nitro: 1.2, olho: 1.32, cores: [cor('Prata', 0xc9ced2), cor('Preto', 0x16181b)], rivais: ['compacto', 'crossover'] },
  { id: 'compacto', tipo: 'Hot hatch', nome: 'Tucano', dica: 'Compacto aventureiro', esc: 0.98, max: 180, categoria: 'Passeio', extra: 0, giro: 1.12, nitro: 1.25, olho: 1.4, cores: [cor('Vermelho', 0xc8141c), cor('Amarelo', 0xe5ab10)], rivais: ['popular', 'crossover'] },
];

export const MOTOS: Competidor<ModeloMoto>[] = [
  { id: 'naked', tipo: 'Supersport', nome: 'Trovão', dica: 'Esportiva 750', esc: 1.34, max: 230, categoria: 'Esportivas', extra: 0, giro: 1.12, nitro: 1.05, cores: [cor('Amarela', 0xe8b400), cor('Branca', 0xeceef0)], rivais: ['cb650'] },
  { id: 'cb650', tipo: 'Naked', nome: 'Carcará', dica: 'Naked 650', esc: 1.28, max: 215, categoria: 'Esportivas', extra: 0, giro: 1.14, nitro: 1, cores: [cor('Vermelha', 0xb5101a), cor('Preta', 0x17191d)], rivais: ['naked'] },
  { id: 'bros', tipo: 'Enduro', nome: 'Onça', dica: 'Trail, boa no barro', esc: 0.94, max: 120, categoria: '160 cc', extra: 0, giro: 1.2, nitro: 1.15, cores: [cor('Branca', 0xf1f3f5), cor('Vermelha', 0xb3141c)], rivais: ['titan'] },
  { id: 'titan', tipo: 'Touring', nome: 'Ligeira', dica: 'Urbana, leve e fácil', esc: 0.92, max: 115, categoria: '160 cc', extra: 0, giro: 1.16, nitro: 1.1, cores: [cor('Cinza', 0x59616a), cor('Preta', 0x17191d)], rivais: ['bros'] },
  { id: 'biz', tipo: 'Moped', nome: 'Formiga', dica: 'Motoneta 125', esc: 0.76, max: 95, categoria: 'Motonetas', extra: 0, giro: 1.08, nitro: 1.3, passeio: true, cores: [cor('Branca', 0xf0efe9), cor('Bege', 0xb9a488)], rivais: [] },
  { id: 'gts', tipo: 'Utilitária', nome: 'Cargueira', dica: 'Leva cesto e carga', esc: 0.6, max: 60, categoria: 'Elétricas', extra: 0, giro: 1.04, nitro: 1.4, passeio: true, cores: [cor('Verde e preta', 0x2ea04c), cor('Azul e preta', 0x2a6fd0)], rivais: [] },
  { id: 'eletrica', tipo: 'E-bike', nome: 'Vaga-lume', dica: 'O motor ajuda', esc: 0.56, max: 38, categoria: 'Bicicletas', extra: 0, giro: 1.12, nitro: 1.35, passeio: true, cores: [cor('Vermelha', 0xc01722), cor('Branca', 0xeceef0)], rivais: ['mtb'] },
  { id: 'mtb', tipo: 'Urbana', nome: 'Cipó', dica: 'Só no fôlego', esc: 0.54, max: 42, categoria: 'Bicicletas', extra: 0, giro: 1.2, nitro: 1.45, passeio: true, cores: [cor('Preta e verde', 0x2aa84a), cor('Vermelha', 0xc8202a)], rivais: ['eletrica'] },
];
/** Modelo em que cada rival corre: o de quem joga e os da mesma categoria, revezando. */
export const modelosRivais = <M extends string>(q: Competidor<M>, leve: boolean): M[] => [q.id, ...q.rivais.slice(0, leve ? 1 : 2)];
/** Nome de cada rival: o do veículo com o número pintado nele, como `Corisco 27`. */
export const nomesRivais = (lista: Competidor<string>[], q: Competidor<string>, leve: boolean) => { const m = modelosRivais(q, leve); return EQUIPES.map((e, i) => `${lista.find((c) => c.id === m[i % m.length])!.nome} ${e.numero}`); };
const PAISAGENS = import.meta.glob<string>('/src/assets/jogos2/pi-*.webp', { eager: true, import: 'default' });
/** Foto de cada pista, tirada do próprio jogo. */
export const paisagem = (i: number) => PAISAGENS[`/src/assets/jogos2/pi-${i}.webp`];
export const fotoDe = (id: string, i: number) => foto(id, i);

/** Única cidade que aparece nas corridas: a da placa de boas-vindas. */
export const CIDADE = 'Feijó';
/** Provas do campeonato, uma por lugar. */
export interface Prova { unidade: string; nome: string; cena: CenarioId; lados: Local['lados']; tema: NonNullable<Local['tema']>; brasil?: boolean; setores?: Local['setores']; transito: number; vel: number; curva: number }
/** Onde começam os circuitos das ruas de Feijó, no fim da lista para não trocar as marcas já salvas. */
export const FEIJO = 10;
/** Quanto a corrida anda além da velocidade base das provas. */
export const RITMO = 1.28;
export const PROVAS: Prova[] = [
  { unidade: 'Grande Prêmio', nome: 'Autódromo de dia', cena: 'dia', lados: 'mata', tema: 'gp', transito: 1, vel: 34, curva: 0.6 },
  { unidade: 'Costa Azul', nome: 'Pista à beira-mar', cena: 'dia', lados: 'mata', tema: 'litoral', transito: 1, vel: 35, curva: 0.8 },
  { unidade: 'Rua em Festa', nome: 'Centro da cidade fechado', cena: 'dia', lados: 'vila', tema: 'rua', transito: 1, vel: 35, curva: 0.75 },
  { unidade: 'Trilha da Mata', nome: 'Barro e mata fechada', cena: 'amanhecer', lados: 'mata', tema: 'trilha', transito: 1, vel: 35, curva: 1.05 },
  { unidade: 'Avenida Neon', nome: 'Centro à noite', cena: 'luar', lados: 'cidade', tema: 'neon', transito: 1, vel: 37, curva: 0.75 },
  { unidade: 'Pôr do Sol', nome: 'Serra, túnel e mar', cena: 'rio', lados: 'mata', tema: 'serra', transito: 1, vel: 38, curva: 0.95 },
  { unidade: 'Costa Molhada', nome: 'Chuva à beira-mar', cena: 'temporal', lados: 'mata', tema: 'litoral', transito: 1, vel: 39, curva: 1 },
  { unidade: 'Verde e Amarelo', nome: 'Autódromo de zebra brasileira', cena: 'ramal', lados: 'mata', tema: 'gp', brasil: true, transito: 1, vel: 40, curva: 1.15 },
  { unidade: 'Neon na Chuva', nome: 'Avenida molhada', cena: 'noite', lados: 'cidade', tema: 'neon', transito: 1, vel: 41, curva: 1.05 },
  { unidade: 'Final Noturna', nome: 'Autódromo sob os refletores', cena: 'estrelas', lados: 'mata', tema: 'gp', transito: 1, vel: 42, curva: 1.3 },
  { unidade: 'Capital do Açaí', nome: 'Centro, mercado e igreja', cena: 'nublado', lados: 'vila', tema: 'feijo', setores: ['centro', 'mercado', 'igreja', 'posto', 'vila', 'rodoviaria'], transito: 1, vel: 34, curva: 0.6 },
  { unidade: 'Etapa Prefeitura', nome: 'Praça, avenida e estádio', cena: 'dia', lados: 'vila', tema: 'feijo', setores: ['prefeitura', 'avenida', 'escola', 'estadio', 'igreja', 'vila'], transito: 1, vel: 35, curva: 0.7 },
  { unidade: 'Centro Comercial', nome: 'Centro e avenida à noite', cena: 'luar', lados: 'vila', tema: 'feijo', setores: ['centro', 'avenida', 'rodoviaria', 'posto', 'mercado', 'galpoes'], transito: 1, vel: 36, curva: 0.8 },
  { unidade: 'Rua de Tijolo', nome: 'Bairro antigo de manhã', cena: 'amanhecer', lados: 'vila', tema: 'feijo', setores: ['bairro', 'vila', 'escola', 'palafitas', 'estadio', 'ramal'], transito: 1, vel: 36, curva: 0.9 },
  { unidade: 'Beira do Rio', nome: 'Porto e ponte ao pôr do sol', cena: 'rio', lados: 'vila', tema: 'feijo', setores: ['rio', 'ponte', 'palafitas', 'mercado', 'bairro', 'saida'], transito: 1, vel: 38, curva: 1 },
  { unidade: 'Volta da Cidade', nome: 'Doze lugares de Feijó', cena: 'nublado', lados: 'vila', tema: 'feijo', setores: ['prefeitura', 'centro', 'mercado', 'igreja', 'avenida', 'posto', 'rodoviaria', 'estadio', 'escola', 'bairro', 'rio', 'ponte'], transito: 1, vel: 40, curva: 1.1 },
  { unidade: 'Ramal do Interior', nome: 'Terra, ponte e mata', cena: 'ramal', lados: 'vila', tema: 'feijo', setores: ['ramal', 'palafitas', 'ponte', 'saida', 'bairro', 'galpoes'], transito: 1, vel: 38, curva: 1.15 },
  { unidade: 'Temporal na Cidade', nome: 'Avenida, posto e estrada', cena: 'temporal', lados: 'vila', tema: 'feijo', setores: ['avenida', 'posto', 'saida', 'centro', 'galpoes', 'rodoviaria'], transito: 1, vel: 40, curva: 1.05 },
];
const TONS = ['verde', 'azul', 'laranja', 'vermelh', 'amarel', 'bege', 'cinza', 'prata', 'branc', 'pret'];
/** Família da cor, para dois jogadores não ficarem parecidos na pista. Prata conta como branco. */
export const familia = (nome: string) => { const t = TONS.find((q) => nome.toLowerCase().includes(q)) ?? nome; return t === 'prata' ? 'branc' : t; };
export const mesmaCor = (a: string, b: string) => familia(a) === familia(b);
