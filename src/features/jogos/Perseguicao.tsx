import { useEffect, useRef, useState } from 'react';
import { Bike, Car, Check, ChevronLeft, ChevronRight, ChevronsUp, CircleHelp, Ellipsis, ListOrdered, Gauge, Eye, Megaphone, Music2, Flag, Footprints, Hand, OctagonMinus, Minus, Plus, Rocket, RotateCcw, Siren, Star, Trophy, X, Zap } from 'lucide-react';
import garagemCarro from '@/assets/jogos2/garagem-carro.webp';
import garagemMoto from '@/assets/jogos2/garagem-moto.webp';
import caminhonete from '@/assets/jogos2/of-caminhonete.webp';
import van from '@/assets/jogos2/of-van.webp';
import suv from '@/assets/jogos2/of-suv.webp';
import motoPolicia from '@/assets/jogos2/mt-policia.webp';
import retrato from '@/assets/jogos2/franc-bracos.webp';
import naPista from '@/assets/jogos2/franc-pista.webp';
import { CENARIOS, type CenarioId } from './cenarios';
import abreFeijo from '@/assets/jogos2/abre-feijo.webp';
import abrePrefeitura from '@/assets/jogos2/abre-prefeitura.webp';
import { Abertura } from './Abertura';
import { CARROS, CIDADE, FEIJO, fotoDe, mesmaCor, modelosRivais, MOTOS, nomesRivais, paisagem, PROVAS, RITMO } from './garagem';
import type { Leitura } from './lcd';
import { LEVE, T, criarPalco, pintar } from './tres';
import { montarMundo, type Local } from './mundo3d';
import { carregarCarro, reflexos, type Carro, type Modelo } from './carros3d';
import { INTERIORES } from './interiores';
import { criarCabine } from './cabine';
import { DOBRA, paraFora, volanteDoMouse } from './tracados';
import { carregarMoto } from './motos3d';
import { bracoNaJanela, carregarBracos, guiar, type BracoFora, type Bracos } from './bracos';
import { FESTA, comemorar, criarEmpinada, criarGestos, type Gesto } from './festa';
import type { Postura } from './piloto';
import { emPe, type Quem } from './piloto';
import { ABORDAGEM, FECHA, criarPrisao } from './prisao3d';
import { criarCao, prepararCao } from './cao3d';
import { AGENTES, FUGITIVOS, criarAgente, criarFugitivo } from './personagens';
import { play } from './sfx';
import { amostra, calarAmostra } from './amostra';
import { caixaDe, criarCambio, type Troca } from './cambio';
import { BEIRA, MOTONETA, FAIXA, guiarTransito, MOTO, novoVeic, sobra, type Obra, type Veic } from './transito';
import { roncoDe } from './roncos';
import { SIRENES, criarMotor } from './motor';
import { abalo, balanco, criarRelogio, emPassos, criarTurbo } from './passo';
import { criarPista } from './pista';
import { aoPausar, emPausa, quieto, useJogando } from './pausa';
import { criarProva, duracaoPadrao, DURACOES, nomeDuracao } from './prova';
import { FORA, julgar, tempoFora, voltasDe, emVoltas } from './derrota';
import { CREDITOS, LICENCA } from './creditos';
import { CONTATO, criarDuelo, LEVANTA, poseChute, TOMBO, tranco, type Lance } from './duelo';
import { criarCombate, MUNICAO, type Evento } from './combate';
import { criarEfeitos } from './efeitos3d';
import { acabouCopa, classificacao, CORRIDAS, novaCopa, somar, type Copa } from './copa';
import { CorridaDupla } from './CorridaDupla';
import { apartar, contato, criarDisputa, forcaDe, machucar, rodopio, sofrer } from './disputa';
import { carregarMeu, carregarRivais, criarPortico, etiqueta, type Escolha } from './frotaCorrida';
import { guardarNomes, lerNomes, MAX_NOME, nomear } from './jogadores';
import { cronometro, DIFICULDADE, EQUIPES, guiarRivais, largar, LINHA, mapa, naVolta, PONTOS, posicao, relogio, tabela, rumo, tracado, VOLTA, type Rival } from './circuito';

/** Uma missão por unidade socioeducativa do Acre e duas estradas, cada uma com cenário próprio. */
const MISSOES: { unidade: string; cidade: string; nome: string; cena: CenarioId; lados: Local['lados']; transito: number; vel: number; curva: number }[] = [
  { unidade: 'CS Feijó', cidade: 'Feijó', nome: 'Saída de Feijó à noite', cena: 'noite', lados: 'vila', transito: 1.5, vel: 34, curva: 0.5 },
  { unidade: 'CS Brasiléia', cidade: 'Brasiléia', nome: 'Estrada da fronteira', cena: 'dia', lados: 'mata', transito: 1.35, vel: 35, curva: 0.7 },
  { unidade: 'CS Purus', cidade: 'Sena Madureira', nome: 'Neblina em Sena Madureira', cena: 'neblina', lados: 'mata', transito: 1.2, vel: 36, curva: 1 },
  { unidade: 'CS Juruá', cidade: 'Cruzeiro do Sul', nome: 'Beira do rio em Cruzeiro do Sul', cena: 'rio', lados: 'vila', transito: 1.05, vel: 37, curva: 0.8 },
  { unidade: 'CS Acre', cidade: 'Rio Branco', nome: 'Entardecer em Rio Branco', cena: 'cidade', lados: 'cidade', transito: 1, vel: 38, curva: 0.7 },
  { unidade: 'CS Aquiri', cidade: 'Bujari', nome: 'Temporal na estrada', cena: 'temporal', lados: 'mata', transito: 0.95, vel: 39, curva: 1.3 },
  { unidade: 'CS Mocinha Magalhães', cidade: 'Rio Branco', nome: 'Via Verde ao luar', cena: 'luar', lados: 'cidade', transito: 0.9, vel: 40, curva: 1 },
  { unidade: 'CS Santa Juliana', cidade: 'Tarauacá', nome: 'BR-364 sob as estrelas', cena: 'estrelas', lados: 'mata', transito: 0.86, vel: 41, curva: 1.2 },
  { unidade: 'Transacreana', cidade: 'Rio Branco', nome: 'Terra vermelha na Transacreana', cena: 'ramal', lados: 'vila', transito: 0.84, vel: 41, curva: 1.3 },
  { unidade: 'Serra do Divisor', cidade: 'Mâncio Lima', nome: 'Amanhecer na serra', cena: 'amanhecer', lados: 'mata', transito: 0.82, vel: 42, curva: 1.4 },
];

const VEICULOS = [
  { id: 'caminhonete', tipo: 'Patrulha', nome: 'Caminhonete', dica: 'Equilibrada', src: caminhonete, corte: 0.8, lant: 0.48, extra: 0, giro: 1, nitro: 1, max: 175 },
  { id: 'van', tipo: 'Transporte', nome: 'Van de transporte', dica: 'Firme e com mais turbo', src: van, corte: 0.86, lant: 0.56, extra: -0.8, giro: 0.86, nitro: 1.45, max: 155 },
  { id: 'suv', tipo: 'Socioeducativo', nome: 'Utilitário', dica: 'Mais rápido, turbo curto', src: suv, corte: 0.81, lant: 0.455, extra: 1.4, giro: 1.12, nitro: 0.8, max: 180 },
  { id: 'moto', tipo: 'Patrulha moto', nome: 'Moto oficial', dica: 'Passa em qualquer vão', src: motoPolicia, corte: 0, lant: 0, extra: 2, giro: 1.2, nitro: 0.9, max: 205 },
] as const;
const TEMPO: Record<CenarioId, string> = { noite: 'À noite, com chuva', dia: 'De dia, pista seca', amanhecer: 'Ao amanhecer', rio: 'Ao pôr do sol', cidade: 'Ao entardecer', neblina: 'Manhã de neblina', nublado: 'Dia nublado', temporal: 'Temporal, pista molhada', estrelas: 'Noite estrelada', ramal: 'Fim de tarde, terra vermelha', luar: 'Noite de lua' };
type Modo = 'perseguicao' | 'corrida' | 'motos';
/** Quem foge muda a cada missão. */
const ALVOS = [{ tipo: 'serie3', nome: 'o sedã vermelho' }, { tipo: 'moto', nome: 'a moto amarela' }, { tipo: 'popular', nome: 'o hatch preto' }] as const;
const alvoDa = (k: number) => ALVOS[k % 3], fugitivoDa = (k: number) => FUGITIVOS[[0, 3, 5, 1, 4, 2][k % 6]];
/** Gente do trânsito: adultos na moto e na motoneta. Todos de capacete. */
const NA_MOTO: Quem[] = [{ corpo: 'camisa', capacete: 0xc8202a, cores: { camisa: 0xe8e4da, calca: 0x2f3e58 } }, { corpo: 'moletom', capacete: 0x17181a, cores: { moletom: 0x2f3d2c, bermuda: 0x3b3f47 } }, { corpo: 'camisa', capacete: 0xf1f0ec, cores: { camisa: 0xd97a2b, calca: 0x23252b } }];
const NA_MOTONETA: Quem[] = [{ corpo: 'moletom', altura: 0.97, capacete: 0xffc22e, cores: { moletom: 0x2f6fb8, bermuda: 0x23252b } }, { corpo: 'camisa', capacete: 0xf1f0ec, cores: { camisa: 0x2f6a58, calca: 0x6b5f4c } }, { corpo: 'moletom', altura: 0.95, capacete: 0xe0508a, cores: { moletom: 0xe9e4dc, bermuda: 0x3c4a66 } }, { corpo: 'camisa', altura: 0.96, capacete: 0x2fae7a, cores: { camisa: 0xb23a48, calca: 0x2b3448 } }];

const KEY = 'plantaopro_perseguicao_v1', KEY_CARRO = 'plantaopro_perseguicao_carro', KEY_VISAO = 'plantaopro_perseguicao_visao', KEY_ACELERA = 'plantaopro_perseguicao_aceleracao', KEY_CAMBIO = 'plantaopro_perseguicao_cambio', KEY_CORRIDA = 'plantaopro_corrida_v2', KEY_MODO = 'plantaopro_perseguicao_modo';
const chaveMarcas = (modo: Modo, classe: number) => `${KEY_CORRIDA}_${(modo === 'motos' ? MOTOS : CARROS)[classe].id}`;
type Marca = { pos: number; volta: number } | null;
const lerMarcas = (chave: string): Marca[] => { try { return JSON.parse(localStorage.getItem(chave) || '[]'); } catch { return []; } };
const lerModo = (): Modo => { try { const v = localStorage.getItem(KEY_MODO); return v === 'perseguicao' || v === 'motos' ? v : 'corrida'; } catch { return 'corrida'; } };
const lerManual = () => { try { return localStorage.getItem(KEY_ACELERA) === 'manual'; } catch { return false; } };
const lerCambio = () => { try { return localStorage.getItem(KEY_CAMBIO) === 'manual'; } catch { return false; } };
/** Câmeras da corrida, na ordem do botão. As duas últimas mostram o veículo de frente, com uma janela do que vem adiante. */
const VISOES = [['dentro', 'Dentro'], ['fora', 'Fora'], ['frente', 'Frente'], ['pista', 'Curva']] as const;
/** Tela limpa: na corrida só fica o essencial. O placar completo é uma escolha. */
const KEY_PLACAR = 'plantaopro_perseguicao_placar', lerLimpa = () => { try { return localStorage.getItem(KEY_PLACAR) !== 'completo'; } catch { return true; } };
const lerVisao = () => { try { return Math.max(0, VISOES.findIndex(([k]) => k === localStorage.getItem(KEY_VISAO))); } catch { return 0; } };
/** Janela do que vem adiante: esquerda, base, largura e altura, em partes da tela. */
const adianteDe = (retrato: boolean) => (retrato ? [0.33, 0.185, 0.64, 0.155] : [0.37, 0.03, 0.27, 0.27]);
const ler = (): number[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const lerCarro = () => { try { return Math.max(0, VEICULOS.findIndex((v) => v.id === localStorage.getItem(KEY_CARRO))); } catch { return 0; } };

type Fim = { venceu: boolean; estrelas: number; motivo: string; fora?: boolean; corrida?: { linhas: ReturnType<typeof tabela>; volta: number; recorde: boolean } };
const AVISO = { tacha: 'Tachinhas na pista: troque de faixa', gas: 'Gás: segure firme, a visão vai fechar', bomba: 'Bomba: saia do círculo vermelho' } as const;

const TOQUE = matchMedia('(pointer: coarse)').matches;
const AVISE_MARCHA = TOQUE ? 'Acelere e troque a marcha nos botões Subir e Reduzir' : 'Acelere e troque a marcha: X sobe, Z reduz';
const DICA_MARCHA = TOQUE ? 'Manual' : 'Z reduz, X sobe';
const AVISE_GAS = TOQUE ? 'Segure o acelerador para andar' : 'Segure a seta para cima para acelerar';
const SOLTO = { esq: false, dir: false, nitro: false, freio: false, gas: false, ultima: 0 };
const MEIA = 7.4; // três faixas e dois acostamentos
const LIMITE = 7; // a defensa
/** Pinturas do trânsito, multiplicadas pela luz da lataria. */
const TINTAS = {
  serie3: [[0.09, 0.1, 0.12], [0.82, 0.83, 0.85], [0.05, 0.13, 0.36]],
  popular: [[0.6, 0.62, 0.64], [0.02, 0.022, 0.026], [0.42, 0.05, 0.05]],
  compacto: [null, [0.8, 0.81, 0.82], [0.72, 0.36, 0.01]], crossover: [null, [0.09, 0.1, 0.11], [0.42, 0.44, 0.46]], superesportivo: [null, [0.72, 0.16, 0.01], [0.07, 0.075, 0.085]],
  caminhao: [null, [0.9, 0.9, 0.9], [0.1, 0.24, 0.52]], onibus: [null], kombi: [null, [0.8, 0.78, 0.7]],
} satisfies Partial<Record<Modelo, ([number, number, number] | null)[]>>;
/** Trânsito de cada missão: além do hatch e do sedã, um carro pequeno, um maior e um pesado, que se revezam. */
const transitoDe = (k: number) => ({ pequeno: (['compacto', 'superesportivo'] as const)[k % 2], maior: (['crossover', 'kombi'] as const)[k % 2], pesado: (['caminhao', 'onibus'] as const)[k % 2], beira: (['biz', 'eletrica', 'gts'] as const)[k % 3] });

/** Alavanca de câmbio em H. */
const Alavanca = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M5 7v10M12 7v10M19 7v5H5" /><circle cx="5" cy="4.6" r="1.9" /><circle cx="12" cy="4.6" r="1.9" /><circle cx="19" cy="4.6" r="1.9" /><circle cx="5" cy="19.4" r="1.9" /><circle cx="12" cy="19.4" r="1.9" /></svg>;
/** Trecho do aro do conta-giros, de 0 a 1. */
const arco = (a: number, b: number) => { const p = (u: number) => { const q = ((-210 + u * 240) * Math.PI) / 180; return `${(80 + Math.cos(q) * 71).toFixed(2)} ${(80 + Math.sin(q) * 71).toFixed(2)}`; }; return `M${p(a)}A71 71 0 ${b - a > 0.75 ? 1 : 0} 1 ${p(b)}`; };

export function Perseguicao() {
  const [fase, setFase] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const [fim, setFim] = useState<Fim | null>(null);
  const [estrelas, setEstrelas] = useState<number[]>(ler);
  // Perseguição (três fases) ou corrida (voltas contra cinco rivais).
  const [modo, setModo] = useState(lerModo), [classe, setClasse] = useState(0), [pintura, setPintura] = useState(0), corrida = modo !== 'perseguicao', motos = modo === 'motos', [voltas, setVoltas] = useState(duracaoPadrao), [marcas, setMarcas] = useState<Marca[]>(() => lerMarcas(chaveMarcas(lerModo(), 0)));
  const trocarModo = (v: Modo) => { setVez(0); setEscolha2(null); setModo(v); setCircuito(v === 'perseguicao' ? 0 : FEIJO); setClasse(0); setPintura(0); setMarcas(lerMarcas(chaveMarcas(v, 0))); try { localStorage.setItem(KEY_MODO, v); } catch { /* vale até fechar */ } };
  const trocarClasse = (i: number) => { setClasse(i); setPintura(0); setMarcas(lerMarcas(chaveMarcas(modo, i))); };
  const [circuito, setCircuito] = useState(() => (lerModo() === 'perseguicao' ? 0 : FEIJO)), [abertura, setAbertura] = useState(true), capa = motos ? abreFeijo : abrePrefeitura;
  // Disputa: força dos rivais, corrida avulsa ou copa de quatro corridas, um ou dois jogadores.
  const [nivel, setNivel] = useState(1), [emCopa, setEmCopa] = useState(false), [dupla, setDupla] = useState(false), [escolha2, setEscolha2] = useState<{ i: number; cor: number } | null>(null), [vez, setVez] = useState<0 | 1>(0), [digitado, setDigitado] = useState(lerNomes), nomes = nomear(digitado, corrida && dupla, corrida ? nomesRivais(motos ? MOTOS : CARROS, (motos ? MOTOS : CARROS)[classe], LEVE) : []), [copa, setCopa] = useState<Copa | null>(null), copaRef = useRef<Copa | null>(null);
  const fecharCorrida = (linhas: { nome: string }[]) => { if (copaRef.current) { copaRef.current = somar(copaRef.current, linhas.map((l) => l.nome)); setCopa(copaRef.current); } };
  const gasRef = useRef<HTMLDivElement>(null), fogoRef = useRef<HTMLButtonElement>(null), palcoRef = useRef<HTMLDivElement>(null);
  // Mouse: a posição na tela é a posição na pista. Vale até alguém usar as setas.
  const mouse = useRef({ on: false, x: 0, turboAte: 0 });
  const aviso = useRef<HTMLDivElement>(null);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState(false);
  useJogando(fase !== null && !fim && !erro && (pronto || (corrida && dupla)), true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLDivElement>(null), ajudaRef = useRef<HTMLDialogElement>(null);
  const comando = useRef({ ...SOLTO });
  const [toque, setToque] = useState(0);
  const acao = useRef<{ buzina: () => void; sirene: (n: number) => void; alternar: () => void; foguete: () => void; gesto: () => void }>({ gesto: () => {}, buzina: () => {}, sirene: () => {}, alternar: () => {}, foguete: () => {} });
  const [ligada, setLigada] = useState(true);
  const recadoRef = useRef<HTMLParagraphElement>(null), toqueRef = useRef(0); toqueRef.current = toque;
  // De dentro, na visão de quem dirige, de fora, de frente ou da beira da pista.
  const [limpa, setLimpa] = useState(lerLimpa), limpaRef = useRef(limpa), [mais, setMais] = useState(false); limpaRef.current = limpa;
  const trocarPlacar = useRef(() => {}); trocarPlacar.current = () => { setLimpa(!limpa); try { localStorage.setItem(KEY_PLACAR, limpa ? 'completo' : 'limpo'); } catch { /* vale até fechar */ } };
  const [visao, setVisao] = useState(lerVisao), visaoRef = useRef(visao); visaoRef.current = visao; const adianteRef = useRef<HTMLDivElement>(null);
  const [carroEscolhido, setCarro] = useState(lerCarro);
  // Aceleração automática (só dirigir) ou manual (segurar para acelerar).
  const [manual, setManual] = useState(lerManual), manualRef = useRef(manual);
  const trocarManual = useRef((_: boolean) => {});
  trocarManual.current = (v) => { if (maoNaMarcha) return; setManual(v); manualRef.current = v; comando.current = { ...comando.current, gas: false, nitro: false, freio: false }; try { localStorage.setItem(KEY_ACELERA, v ? 'manual' : 'automatica'); } catch { /* vale até fechar */ } };
  // Câmbio automático ou manual: no manual, quem dirige sobe e reduz as marchas pelo giro do motor.
  const [cambio, setCambio] = useState(lerCambio), cambioRef = useRef(cambio); cambioRef.current = cambio;
  const trocarCambio = useRef((_: boolean) => {}), marchaRef = useRef((_: 1 | -1) => {});
  // Marcha na mão pede pé no acelerador: sem acelerar, o veículo fica parado. Só no automático ele anda sozinho.
  const maoNaMarcha = cambio && caixaDe(corrida ? (motos ? MOTOS : CARROS)[classe].id : VEICULOS[carroEscolhido].id).marchas > 1, gasNaMao = manual || maoNaMarcha; manualRef.current = gasNaMao;
  trocarCambio.current = (v) => { setCambio(v); cambioRef.current = v; comando.current = { ...comando.current, gas: false, nitro: false }; try { localStorage.setItem(KEY_CAMBIO, v ? 'manual' : 'automatico'); } catch { /* vale até fechar */ } };
  const trocarVisao = useRef(() => {});
  trocarVisao.current = () => { const n = (visao + 1) % VISOES.length; setVisao(n); try { localStorage.setItem(KEY_VISAO, VISOES[n][0]); } catch { /* vale até fechar */ } };
  const trocarSirene = useRef(() => {});
  trocarSirene.current = () => { const n = (toque + 1) % 3; setToque(n); acao.current.sirene(n); };
  const escolher = (i: number) => { setCarro(i); try { localStorage.setItem(KEY_CARRO, VEICULOS[i].id); } catch { /* vale até fechar */ } };
  const comecar = (k: number, segue = false) => { calarAmostra(); if (!segue) { copaRef.current = corrida && emCopa ? novaCopa() : null; setCopa(copaRef.current); } comando.current = { ...SOLTO }; setFim(null); setPronto(false); setToque(0); setLigada(!corrida); setCircuito(k); mouse.current = { on: false, x: 0, turboAte: 0 }; setFase(k); setRun((r) => r + 1); };

  useEffect(() => calarAmostra, []);
  useEffect(() => {
    if (fase === null || (corrida && dupla)) return;
    const cv = canvas.current!;
    const mt0 = motos ? MOTOS[classe] : null, cr0 = modo === 'corrida' ? CARROS[classe] : null, comp = mt0 ?? cr0, esc = comp?.esc ?? 1, ve = comp ?? VEICULOS[carroEscolhido], duas = ve.id === 'moto' || !!mt0, prova = corrida ? PROVAS[fase] : null, base = prova ?? MISSOES[fase], m = { ...base, vel: base.vel * esc * (prova ? RITMO : 1), curva: base.curva * (motos ? 1.35 : 1) }, alvo = alvoDa(fase), alvoMoto = !corrida && alvo.tipo === 'moto';
    let palco: ReturnType<typeof criarPalco>;
    try { palco = criarPalco(cv); } catch { setErro(true); return; }
    const { r, cena, camera } = palco;
    const mundo = montarMundo(cena, r, { cena: m.cena, chao: prova?.tema === 'trilha' ? 'terra' : 'asfalto', meia: MEIA, lados: m.lados, rodovia: !corrida, autodromo: prova?.tema === 'gp', tema: prova?.tema, brasil: prova?.brasil, setores: prova?.setores, prova: prova?.unidade.toUpperCase(), nome: m.unidade.replace('CS ', ''), cidade: prova ? CIDADE : MISSOES[fase].cidade }), { cn, escuro } = mundo;
    const semReflexo = reflexos(r, cena, escuro ? 0.42 : 0.62), cabine = duas ? null : criarCabine(cr0 ? 'corrida' : (ve.id as (typeof VEICULOS)[0 | 1 | 2]['id']), escuro, !!cn.chuva, m.unidade, cr0?.cores[pintura].hex, cr0?.id); if (cabine) { cabine.cena.environment = cena.environment; cabine.cena.environmentIntensity = escuro ? 0.16 : 0.45; }
    const motor = criarMotor(ve.id, { viatura: !corrida }), pista = corrida ? criarPista(modelosRivais<string>(comp!, LEVE), [0], cn.chuva, m.vel) : null;
    type Rodante = Omit<Carro, 'rodas'> & { rodas: { e: T.Object3D; w: T.Object3D; frente: boolean }[]; quem?: T.Mesh | null; painel?: ((k: Leitura) => void) | null; chutar?: (lado: number, arma: number, estica: number) => void; soPerna?: (v: boolean) => void; erguer?: (esq: number, dir: number, balanca?: number, tipo?: Gesto['tipo']) => void; postura?: Postura; pender?: (lado: number, baixo: number) => void; corrente?: { anda: (d: number, raio: number) => void } | null };
    let bracos: Bracos | null = null, chama: T.Sprite | null = null, gas = 0, aperta2 = 0, troca = 0, marchaAntes = 1;
    let vivo = true, eu: Rodante | null = null, alvoC: Rodante | null = null;
    // Quem aparece na abordagem: agente, parceiro, quem fugia e o cão.
    let gente: { agente: Awaited<ReturnType<typeof criarAgente>>; parceiro: Awaited<ReturnType<typeof criarAgente>>; fuga: Awaited<ReturnType<typeof criarFugitivo>>; cao: ReturnType<typeof criarCao>; prisao: ReturnType<typeof criarPrisao> } | null = null;
    const frota: Rodante[][] = [], frotaR: Rodante[] = [], rivais: Rival[] = corrida ? largar(m.vel, fase, DIFICULDADE[nivel].pericia, comp ? nomesRivais(motos ? MOTOS : CARROS, comp, LEVE) : [], esc) : [], duracao = criarProva(voltas);
    const duelo = motos ? criarDuelo(fase) : null, disputa = corrida && !motos ? criarDisputa(nivel) : null, combate = corrida ? null : criarCombate(fase), efeitos = criarEfeitos(cena, escuro);
    // Luz de cinema: um preenchimento atrás da câmera para a traseira dos carros não ficar preta.
    const enche = new T.DirectionalLight(escuro ? 0xa9c0ff : 0xffffff, (escuro ? 0.8 : 1.1) * (duas ? 1.7 : 1)); enche.position.set(3, duas ? 3.4 : 5, 12); cena.add(enche);
    const luzR = new T.PointLight(0xff2b22, 0, 24, 1.5), luzB = new T.PointLight(0x2a6bff, 0, 24, 1.5); cena.add(luzR, luzB);
    const farol = new T.SpotLight(0xfff2d8, escuro ? (motos ? 260 : 520) : 0, 80, 0.46, 0.85, 1.45); cena.add(farol, farol.target);
    const flashes: { f: T.Sprite; l: T.Mesh; m: T.MeshBasicMaterial; cor: T.Color }[] = [], piscas: T.Sprite[][][] = [];
    const vf = fugitivoDa(fase);
    const minha = comp ? ({ moto: motos, q: comp, cor: pintura } as Escolha) : null, daVez = transitoDe(fase), tracadoMapa = corrida ? mapa(fase) : [];
    void Promise.all([
      minha ? carregarMeu(minha, false, nomes[0] === 'Você' ? undefined : nomes[0]) : duas ? carregarMoto('policia', [{ tinta: 0x24406e }], [{ corpo: 'agente', capacete: 0xf1f3f5 }], false, true) : carregarCarro(ve.id as Modelo, undefined, ['1']),
      minha ? carregarRivais(minha) as Promise<Rodante[]> : null,
      corrida ? null : Promise.all([carregarCarro('serie3', [[0.42, 0.02, 0.02], ...TINTAS.serie3]), carregarCarro('popular', TINTAS.popular), carregarCarro(daVez.pequeno, TINTAS[daVez.pequeno]), carregarCarro(daVez.maior, TINTAS[daVez.maior]), carregarCarro(daVez.pesado, TINTAS[daVez.pesado])]),
      alvoMoto ? carregarMoto('naked', [{ tinta: 0xe8b400 }], [{ corpo: vf.m ? 'camisa' : 'moletom', capacete: 0x0e0f12, cores: vf.c }]) : null,
      corrida ? null : carregarMoto('titan', [{ tinta: 0xb3141c }, { tinta: 0x59616a }, { tinta: 0x1a1c20 }], NA_MOTO, true), corrida ? null : carregarMoto(daVez.beira, [{ tinta: 0xc01722 }, { tinta: 0xf1f0ec }, { tinta: 0x3a78c8 }, { tinta: 0x2fae7a }], NA_MOTONETA, true),
      corrida ? null : Promise.all(([{ corpo: 'camisa' }, { corpo: 'moletom', altura: 0.9 }, { corpo: 'camisa', cores: { camisa: 0xffc22e, calca: 0x23252b } }] as Quem[]).map((q) => emPe(q))),
      corrida ? null : new Promise((ok) => { setTimeout(() => ok(prepararCao()), 0); }),
      // Braços de quem dirige; sem eles o jogo abre do mesmo jeito.
      duas ? carregarBracos(mt0 && !mt0.passeio ? 0xc98f08 : mt0 ? 0x1d2a44 : 0x101f42).then((b) => { if (vivo) bracos = b; else b.fechar(); }).catch(() => undefined) : cabine?.pronta,
    ]).then(([a, dasEquipes, civis, am, mr, el, povo]) => {
      if (!vivo) return;
      eu = a.novo() as Rodante; cena.add(eu.no); if (roncoDe(ve.id).tipo === 'queima') { chama = new T.Sprite(new T.SpriteMaterial({ map: eu.brilho, color: 0xff8a2a, blending: T.AdditiveBlending, depthWrite: false })); chama.position.set(duas ? 0.16 : 0.52, duas ? 0.42 : 0.34, eu.h.L / 2 - (duas ? 0.12 : 0.02)); chama.visible = false; eu.casca.add(chama); } if (bracos) { bracos.material.envMapIntensity = escuro ? 0.35 : 0.8; eu.casca.add((bracos as Bracos).no); } if (!corrida) { alvoC = (am ?? civis![alvo.tipo === 'popular' ? 1 : 0]).novo(alvo.tipo === 'popular' ? 1 : 0) as Rodante; cena.add(alvoC.no); }
      // Gente na beira da estrada, do lado de fora da defensa.
      if (povo) { const mg = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }); [[-1, -18, 0], [-1, -18.9, 1], [1, -47, 2], [1, -63, 0], [1, -63.8, 1], [-1, -97, 2]].forEach(([s, z, q], i) => { const o = new T.Mesh(povo[q], mg); o.position.set(s * (MEIA + 1.9 + (i % 3) * 0.25), 0, z); o.rotation.y = s * (Math.PI / 2) + (i % 2 ? 0.5 : -0.4); o.castShadow = true; mundo.encostar(o); }); }
      if (!corrida) {
      const placa = pintar(320, 110, (x) => { x.fillStyle = '#eef0f3'; x.fillRect(0, 0, 320, 110); x.strokeStyle = '#12203f'; x.lineWidth = 6; x.strokeRect(5, 5, 310, 100); x.fillStyle = '#12203f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '850 58px Archivo, Arial, sans-serif'; x.fillText((/^CS /.test(m.unidade) ? m.unidade : 'Socioeducativo').toUpperCase(), 160, 58, 290); });
      const pl = new T.Mesh(new T.PlaneGeometry(0.46, 0.158), new T.MeshStandardMaterial({ map: placa, roughness: 0.5 })); pl.position.set(0, a.h.placa[0], a.h.placa[1]); if (duas) pl.scale.setScalar(0.5); eu.casca.add(pl); const [gy, gz] = a.h.giro;
      for (const [sx, hex] of [[-0.4, 0xff2b22], [0.4, 0x2a6bff]] as const) {
        const f = new T.Sprite(new T.SpriteMaterial({ map: eu.brilho, color: hex, blending: T.AdditiveBlending, depthWrite: false })), mt = new T.MeshBasicMaterial({ color: hex, toneMapped: false }), l = new T.Mesh(new T.CapsuleGeometry(duas ? 0.035 : 0.055, duas ? 0.1 : 0.42, 6, 14).rotateZ(Math.PI / 2), mt);
        const k = duas ? 0.34 : 0.8; l.position.set(sx * k, gy + (duas ? 0.03 : 0), gz); f.position.set(sx * k, gy + 0.03, gz + 0.12); eu.casca.add(f, l); flashes.push({ f, l, m: mt, cor: new T.Color(hex) });
      }
      }
      const monta = (q: { novo: (i?: number) => Rodante }, n: number, de: number) => Array.from({ length: n }, (_, i) => { const k = q.novo(de + i); k.no.visible = false; cena.add(k.no); return k; });
      if (dasEquipes) for (const [i, q] of EQUIPES.entries()) {
        const k = dasEquipes[i]; k.no.add(etiqueta(rivais[i].nome, q.css)); cena.add(k.no); frotaR.push(k);
      } else {
      const [sedan, hatch, pequeno, maior, pesado] = civis!;
      frota.push([...monta(hatch, 3, 0), ...monta(pequeno, 3, 0)], [...monta(sedan, 2, 1), ...monta(maior, 2, 0)], monta(pesado, 3, 0), monta(mr!, 3, 0), monta(el!, 4, 0));
      frota.slice(0, 3).forEach((l, t) => { piscas[t] = l.map((k) => [-1, 1].map((q) => { const z = new T.Sprite(new T.SpriteMaterial({ map: k.brilho, color: 0xffa020, blending: T.AdditiveBlending, depthWrite: false })); z.position.set(q * k.h.Lg * 0.44, k.h.A * (t === 2 ? 0.16 : 0.44), k.h.L / 2 + 0.1); z.scale.setScalar(1.15); k.casca.add(z); return z; })); });
      }
      // No celular, só o veículo de quem joga projeta sombra; os outros já têm a mancha no chão.
      if (LEVE) for (const k of [...frota.flat(), ...frotaR]) k.no.traverse((o) => { o.castShadow = false; });
      // Os efeitos são preparados aqui, para a primeira explosão não travar a imagem.
      r.compile(cena, camera);
      setPronto(true);
      if (!corrida) void Promise.all([criarAgente(AGENTES[0]), criarAgente(AGENTES[1]), criarFugitivo(vf)]).then(([agente, parceiro, fuga]) => { if (!vivo) return; const cao = criarCao(); gente = { agente, parceiro, fuga, cao, prisao: criarPrisao(cena) }; for (const o of [agente.no, parceiro.no, fuga.no, cao.no]) { o.visible = false; cena.add(o); } }).catch(() => { /* sem a cena, a missão termina direto */ });
    }).catch(() => { if (vivo) setErro(true); });
    const fumaca = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    const nuvem = Array.from({ length: 60 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: fumaca, color: cn.chuva ? 0xb9c6da : 0xb8aea2, transparent: true, depthWrite: false, opacity: 0 })); p.visible = false; cena.add(p); return { p, t: 0, v: new T.Vector3() }; });
    const fagulhas = Array.from({ length: 50 }, () => { const p = new T.Mesh(new T.BoxGeometry(0.025, 0.025, 0.32), new T.MeshBasicMaterial({ color: Math.random() < 0.7 ? 0xffc65a : 0xffffff, toneMapped: false })); p.visible = false; cena.add(p); return { p, t: 0, v: new T.Vector3() }; });
    const seta = new T.Mesh(new T.ConeGeometry(0.34, 0.62, 4), new T.MeshBasicMaterial({ color: 0xff5a4f, fog: false })); seta.rotation.x = Math.PI; cena.add(seta);

    // Obras: cones, cavalete e placa. Recargas: turbo e reparo, girando sobre a pista.
    const lar = new T.MeshStandardMaterial({ color: 0xf0641c, roughness: 0.6 }), bra = new T.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 });
    const cone = () => { const g = new T.Group(); g.add(new T.Mesh(new T.ConeGeometry(0.2, 0.74, 20).translate(0, 0.4, 0), lar), new T.Mesh(new T.CylinderGeometry(0.1, 0.135, 0.15, 20, 1, true).translate(0, 0.42, 0), bra), new T.Mesh(new T.BoxGeometry(0.46, 0.05, 0.46).translate(0, 0.025, 0), lar)); return g; };
    const zebra = pintar(256, 48, (c) => { c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, 256, 48); c.fillStyle = '#e4581a'; for (let i = -1; i < 8; i++) { c.beginPath(); c.moveTo(i * 40, 48); c.lineTo(i * 40 + 20, 48); c.lineTo(i * 40 + 48, 0); c.lineTo(i * 40 + 28, 0); c.fill(); } });
    const canteiros = Array.from({ length: 2 }, () => { const g = new T.Group(), cones = [[-1.5, 9], [-0.8, 5.5], [0, 2.8], [0.9, 0.6], [1.5, -3], [-1.5, -3], [1.5, -7], [-1.5, -7]].map(([x, z]) => { const c = cone(); c.position.set(x, 0, z); g.add(c); return c; }); const cav = new T.Group(); for (const y of [0.6, 1]) { const t = new T.Mesh(new T.BoxGeometry(2.4, 0.24, 0.05), new T.MeshStandardMaterial({ map: zebra, roughness: 0.5 })); t.position.y = y; cav.add(t); } for (const x of [-1, 1]) { const t = new T.Mesh(new T.BoxGeometry(0.07, 1.2, 0.5), bra); t.position.set(x, 0.6, -0.05); cav.add(t); const l = new T.Mesh(new T.SphereGeometry(0.09, 14, 10), new T.MeshBasicMaterial({ color: 0xffb020, toneMapped: false })); l.position.set(x, 1.25, 0); cav.add(l); } cav.position.z = -1; g.add(cav); g.traverse((o) => { o.castShadow = true; }); g.visible = false; cena.add(g); return { g, cones, cav }; });
    const bonus = ([0x3aa0ff, 0x35d07f] as const).map((cor, i) => { const g = new T.Group(), mt = new T.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.75, roughness: 0.3 }); g.add(new T.Mesh(new T.TorusGeometry(0.72, 0.065, 12, 40), mt)); if (i) g.add(new T.Mesh(new T.BoxGeometry(0.72, 0.22, 0.14), mt), new T.Mesh(new T.BoxGeometry(0.22, 0.72, 0.14), mt)); else { const f = new T.Shape([[0.1, 0.46], [-0.3, -0.06], [-0.03, -0.06], [-0.1, -0.46], [0.3, 0.08], [0.03, 0.08]].map(([x, y]) => new T.Vector2(x, y))); g.add(new T.Mesh(new T.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06), mt)); } g.visible = false; cena.add(g); return { g, z: -99, x: 0 }; });

    // Largada e chegada: pórtico e faixa quadriculada que voltam a cada volta.
    const portico = corrida ? criarPortico(MEIA, m.unidade, prova?.tema === 'feijo') : new T.Group(); cena.add(portico);
    /** Quanto a moto está deitada, de 0 a 1, conforme o tempo desde o tombo. */
    const deita = (t: number) => (!t ? 0 : t < 0.4 ? (t / 0.4) ** 2 : t < TOMBO ? 1 : Math.max(0, 1 - (t - TOMBO) / (LEVANTA - TOMBO)));
    let quadro = 0, antes = performance.now();
    /** Finas seguidas e a janela para emendar a próxima; carga da derrapagem e o embalo que ela solta. */
    let serie = 0, serieT = 0, maiorSerie = 0, desliza = 0, carga = 0, embalo = 0;
    let x = 0, vx = 0, vel = 0, vida = 100, nitro = 1, tempo = 0, andou = 0, tremor = 0, curva = 0, alvoCurva = 0, acabou = false, largada = 3.2, contagem = 4;
    let placar = 0, estouro = 0, corteT = 0, rodaT = 0;
    const cx = criarCambio(ve.id);
    /** Troca na mão, com o resultado de cada tentativa. */
    marchaRef.current = (s) => {
      if (!cambioRef.current || acabou || largada > 0 || prende > 0 || algema >= 0 || chegou > 0 || duelo?.tombo) return;
      const alto = cx.giro > 0.78, topoT = m.vel + ve.extra + 15 * esc, r: Troca = s > 0 ? cx.sobe() : cx.desce(vel, topoT);
      if (r === 'perfeita') { vel += 1.3 * esc; nitro = Math.min(1, nitro + 0.05); estouro = 0.16; motor.estalo(); navigator.vibrate?.(18); detalhe('Troca perfeita: +5% de turbo', 'bom'); }
      else if (r === 'subiu') { if (alto) { estouro = 0.12; motor.estalo(0.7); } navigator.vibrate?.(10); }
      else if (r === 'reduziu') { if (vel > cx.limite * 0.6 && topoT) motor.estalo(0.5); navigator.vibrate?.(10); }
      else if (r === 'alta') { motor.arranha(); navigator.vibrate?.(60); dizer('Rápido demais para reduzir: freie antes', 'alerta'); }
      else if (r === 'direta') dizer('Este veículo não tem marcha');
    };
    const sopra = criarTurbo(); let ligado = false, /** Corpo de quem dirige indo para a frente na freada e para trás no turbo, aos poucos. */ recua = 0, mergulha = 0, camX = 0, rolagem = 0, rolagemV = 0, salto = 0, saltoV = 0, sirene = !corrida, protege = 0, raspa = 0, sai = 0, giroE = 0;
    let deita2 = 0, empina = 0, inclina = 0, inclinaF = 0, algema = -1, rodada = 0, ladoRodada = 1, semDano = 0, proxBike = 60, leme = 0, furo = 0, puxa = 1, giraF = 0, chegou = 0, voltaAntes = 1, inicioVolta = 0, melhorVolta = 0, posAntes = 6, colado = 0, motivo = '';
    let ensina = 2, semAndar = 0, voltasLevadas = 0, /** Para onde a curva está levando, em metros por segundo: soma com `vx`. */ saida = 0;
    /** Gestos, empinadas e a comemoração de quem vence. `festa` conta os segundos desde a bandeirada; negativo é sem festa. */
    const gestos = criarGestos(), empinar = criarEmpinada(); let festa = -1, noFim: ReturnType<typeof tabela> | null = null, bracoFora: BracoFora | null = null, pedido = false;
    let prox = 8, proxObra = 420 + Math.random() * 200, proxBonus = 260, cerco = 0, prende = 0, recado = 0, avisouPerto = false, semBuzina = 0;
    const carros: Veic[] = [], obras: Obra[] = [];
    const f = { d: corrida ? 1 : 125, x: corrida ? 0 : FAIXA, alvoX: FAIXA, v: 30, arranca: 0, pensa: 1, giro: 0, esquiva: 0, desvio: 0, tonto: 0, escudo: 0 };
    const cam = new T.Vector3(4.5, 1.4, 6), olhar = new T.Vector3(0, 1, -4), pCam = new T.Vector3(), pOl = new T.Vector3();
    const dizer = (t: string, tom = '') => { const e = recadoRef.current; if (!e) return; e.textContent = t; e.dataset.tom = tom; e.dataset.on = 'true'; recado = 1.7; };
    /** Aviso que só enfeita: aparece apenas com o placar completo. */
    const detalhe = (t: string, tom = '') => { if (!limpaRef.current) dizer(t, tom); };
    const tecla = (e: KeyboardEvent, v: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') { comando.current.esq = v; if (v) { comando.current.ultima = -1; mouse.current.on = false; } }
      else if (k === 'arrowright' || k === 'd') { comando.current.dir = v; if (v) { comando.current.ultima = 1; mouse.current.on = false; } }
      else if (k === 'arrowup' || k === 'w') { if (manualRef.current) comando.current.gas = v; else comando.current.nitro = v; }
      else if (k === ' ' || k === 'shift') comando.current.nitro = v;
      else if (k === 'arrowdown' || k === 's') comando.current.freio = v;
      else if (k === 't') { if (v && !e.repeat) trocarPlacar.current(); }
      else if (k === 'h') { if (v && !e.repeat) acao.current.buzina(); }
      else if (k === 'b') { if (v && !e.repeat) acao.current.gesto(); }
      else if (cambioRef.current && (k === 'x' || (corrida && k === 'e') || k === 'pageup')) { if (v && !e.repeat) marchaRef.current(1); }
      else if (cambioRef.current && (k === 'z' || (corrida && k === 'q') || k === 'pagedown')) { if (v && !e.repeat) marchaRef.current(-1); }
      else if (k === 'g') { if (v && !e.repeat) { trocarCambio.current(!cambioRef.current); dizer(cambioRef.current ? 'Câmbio manual: Z reduz, X sobe, você acelera' : 'Câmbio automático'); } }
      else if (k === 'e') { if (v && !e.repeat) acao.current.alternar(); }
      else if (k === 'f' || k === 'x' || k === 'control') { if (v && !e.repeat) acao.current.foguete(); }
      else if (k === 'm') { if (v && !e.repeat) { trocarManual.current(!manualRef.current); dizer(cambioRef.current && cx.marchas > 1 ? 'No câmbio manual, quem acelera é você' : !manualRef.current ? 'Aceleração manual: segure para acelerar' : 'Aceleração automática'); } }
      else if (k === 'c' || k === 'v') { if (v && !e.repeat) trocarVisao.current(); }
      else if (k === 'q') { if (v && !e.repeat) trocarSirene.current(); }
      else return;
      e.preventDefault();
    };
    const down = (e: KeyboardEvent) => tecla(e, true), up = (e: KeyboardEvent) => tecla(e, false);
    const soltar = () => { comando.current = { ...SOLTO }; };
    const oculto = () => motor.atualizar(0, false, 0), soltaPausa = aoPausar(() => { if (!emPausa()) return; soltar(); oculto(); pista?.calar(); });
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', soltar); document.addEventListener('visibilitychange', oculto);

    // Mouse: mover dirige, botão esquerdo dispara (ou solta o turbo na corrida), direito freia, roda dá um empurrão de turbo.
    const palcoEl = palcoRef.current!, naTela = (e: Event) => !(e.target as Element).closest('button, .pg-over');
    const mexe = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const b = palcoEl.getBoundingClientRect(), nx = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1)); if (!mouse.current.on && Math.abs(e.movementX) + Math.abs(e.movementY) < 2) return; mouse.current.on = naTela(e); mouse.current.x = nx; };
    const aperta = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || !naTela(e)) return; e.preventDefault(); if (e.button === 2) comando.current.freio = true; else if (e.button === 0) { if (corrida && !motos) comando.current[manualRef.current ? 'gas' : 'nitro'] = true; else acao.current.foguete(); } };
    const larga = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; if (e.button === 2) comando.current.freio = false; else if (e.button === 0 && corrida) comando.current.nitro = comando.current.gas = false; };
    const roda = (e: WheelEvent) => { e.preventDefault(); if (cambioRef.current && cx.marchas > 1) { const agora = performance.now(); if (agora > rodaT && Math.abs(e.deltaY) > 3) { rodaT = agora + 180; marchaRef.current(e.deltaY < 0 ? 1 : -1); } return; } if (e.deltaY < 0) mouse.current.turboAte = performance.now() + 700; else mouse.current.turboAte = 0; }, menu = (e: Event) => e.preventDefault(), saiu = () => { mouse.current.on = false; };
    palcoEl.addEventListener('pointermove', mexe); palcoEl.addEventListener('pointerdown', aperta); window.addEventListener('pointerup', larga); palcoEl.addEventListener('wheel', roda, { passive: false }); palcoEl.addEventListener('contextmenu', menu); palcoEl.addEventListener('pointerleave', saiu);

    delete palcoEl.dataset.festa;
    acao.current = {
      gesto: () => { if (!acabou && largada <= 0 && chegou <= 0 && prende <= 0 && algema < 0 && !duelo?.tombo) gestos.faz(); },
      foguete: () => {
        if (duelo) { if (acabou || chegou > 0 || largada > 0) return; if (duelo.recarga <= 0 && !duelo.tombo) play('jato'); lances([duelo.empurrar(rivais, x)]); return; }
        if (!combate || acabou || prende > 0 || largada > 0) return;
        if (!combate.disparar(x)) { dizer('Recarregando foguetes', 'alerta'); return; }
        play('foguete'); efeitos.disparo(x); tremor = Math.max(tremor, 0.18); navigator.vibrate?.(30);
      },
      sirene: (n) => { if (sirene) motor.sirene(n); },
      alternar: () => {
        if (acabou || prende > 0 || corrida) return;
        sirene = !sirene; setLigada(sirene); motor.sirene(sirene ? toqueRef.current : 3); for (const o of carros) o.reage = 0.2 + Math.random() * 0.5;
        dizer(sirene ? 'Sirene ligada: o trânsito abre, mas ele acelera' : 'Sirene desligada: ele relaxa, mas o trânsito fecha');
      },
      // Buzinar tira só o carro logo à frente.
      buzina: () => {
        if (semBuzina > 0 || acabou) return;
        semBuzina = 0.9; motor.buzina();
        const o = carros.filter((b) => b.z > 5 && b.z < 45 && Math.abs(b.x - x) < 2 && !b.batido).sort((p, q) => p.z - q.z)[0];
        if (o) { o.alvoX = Math.max(-FAIXA, Math.min(FAIXA, o.x + (o.x > 1 ? -FAIXA : o.x < -1 ? FAIXA : Math.random() < 0.5 ? -FAIXA : FAIXA))); o.pisca = 1; o.reage = 2.5; }
      },
    };
    if (!corrida) { motor.sirene(toqueRef.current); motor.radio(); }

    const terminar = (venceu: boolean, motivo: string) => {
      acabou = true; motor.parar();
      const n = venceu ? (vida > 70 ? 3 : vida > 35 ? 2 : 1) : 0;
      if (venceu) setEstrelas((v) => { const novo = v.slice(); novo[fase] = Math.max(novo[fase] ?? 0, n); try { localStorage.setItem(KEY, JSON.stringify(novo)); } catch { /* vale até fechar */ } return Array.from(novo, (s) => s ?? 0); });
      play(venceu ? 'win' : 'lose');
      setFim({ venceu, estrelas: n, motivo });
    };
    /** Bandeirada: guarda a posição e a melhor volta e mostra a tabela. */
    const bandeirada = () => {
      acabou = true; motor.parar(); pista?.parar(); const linhas = noFim ?? tabela(rivais, tempo, duracao.fim, [{ nome: nomes[0], tempo }]), pos = 1 + linhas.findIndex((l) => l.eu), antes = lerMarcas(chaveMarcas(modo, classe)), velha = antes[fase], recorde = !velha || melhorVolta < velha.volta;
      const novas = Array.from({ length: PROVAS.length }, (_, i) => antes[i] ?? null); novas[fase] = { pos: Math.min(pos, velha?.pos ?? 6), volta: recorde ? melhorVolta : velha!.volta }; setMarcas(novas); try { localStorage.setItem(chaveMarcas(modo, classe), JSON.stringify(novas)); } catch { /* vale até fechar */ }
      fecharCorrida(linhas); play(pos <= 3 ? 'win' : 'lose'); setFim({ venceu: pos <= 3, estrelas: Math.max(0, 4 - pos), motivo: `${pos}º lugar, ${PONTOS[pos - 1]} pontos.${duelo?.derrubados ? ` ${duelo.derrubados} derrubado${duelo.derrubados > 1 ? 's' : ''}.` : ''}`, corrida: { linhas, volta: melhorVolta, recorde } });
    };
    const naFrente = () => rivais.reduce((a, b) => (b.s > a.s ? b : a)), chegada = () => { const l = naFrente(); return duracao.previsto(tempo, Math.max(l.s, andou), Math.max(12, l.ritmo)); };
    /** Não dá mais para alcançar ninguém: a corrida termina com o aviso, sem marcar tempo. */
    const perder = (motivo: string) => {
      acabou = true; motor.parar(); pista?.parar(); const fimS = chegada(), linhas = tabela(rivais, tempo, fimS, [{ nome: nomes[0], tempo: tempoFora(fimS - andou) }]);
      fecharCorrida(linhas); play('lose'); setFim({ venceu: false, estrelas: 0, motivo, fora: true, corrida: { linhas, volta: melhorVolta, recorde: false } });
    };
    const reagir = (ev: Evento[]) => {
      for (const v of ev) {
        if (v.que === 'fase') { motor.radio(); if (combate!.etapa === 3) { f.arranca = 2.2; dizer('Fase 3: cole nele ou acerte o último foguete', 'bom'); } else dizer(`Fase 2: acerte ${combate!.defesa} foguetes`, 'bom'); }
        else if (v.que === 'largou') { play(v.tipo === 'gas' ? 'jato' : v.tipo === 'bomba' ? 'launch' : 'metal'); dizer(AVISO[v.tipo], 'alerta'); }
        else if (v.que === 'esquivou') dizer('Ele desviou. Chegue mais perto', 'alerta');
        else if (v.que === 'errou') { efeitos.estalo(v.x, v.z); play('batida'); }
        else if (v.que === 'carro') { efeitos.explodir(v.x, v.z, 0.7); play('explosao'); v.carro.batido = 1; detalhe('Acertou o trânsito. Espere a faixa abrir', 'alerta'); }
        else if (v.que === 'furou') { furo = 4; puxa = Math.random() < 0.5 ? -1 : 1; vida = Math.max(0, vida - 6); tremor = 0.4; play('estouro'); navigator.vibrate?.(160); dizer('Pneu furado: compense a direção', 'alerta'); }
        else if (v.que === 'bomba') { efeitos.explodir(v.x, v.z, 0.85); play('explosao'); tremor = v.dano ? 0.9 : 0.4; if (v.dano) { bater(v.dano, Math.sign(v.x - x) || 1); vel *= 0.7; } else dizer('Escapou da bomba', 'bom'); }
        else { efeitos.explodir(v.x, v.z, v.que === 'abatido' ? 1.25 : 1); play('explosao'); tremor = 0.55; giraF = v.que === 'abatido' ? 1.5 : 0.55; if (v.que === 'acerto' && combate!.etapa === 2) f.arranca = 5.5; if (v.que === 'abatido') { motivo = 'Foguete certeiro.'; prender(); } else if (combate!.etapa === 2) dizer(`Acertou. Falta${combate!.resta > 1 ? 'm' : ''} ${combate!.resta}`, 'bom'); }
      }
    };
    const prender = () => { prende = 3.4; sirene = true; setLigada(true); motor.sirene(toqueRef.current); motor.radio(); dizer('Cercado. Encostando', 'bom'); combate!.armadilhas.length = combate!.foguetes.length = 0; furo = 0; for (const o of carros) { o.abrindo = true; if (Math.abs(o.x - 5) < 4 && o.z < 40) o.z = Math.min(o.z, -14); } obras.length = 0; };
    const faisca = (lado: number, n = 50) => { for (const g of fagulhas.slice(0, n)) { g.t = 0.4 + Math.random() * 0.6; g.p.visible = true; g.p.position.set(x + lado * 0.95, 0.5 + Math.random() * 0.6, -2 + Math.random() * 2); g.v.set((Math.random() - 0.5) * 9 - lado * 2, Math.random() * 6, Math.random() * 14); } };
    const bater = (dano: number, lado: number) => { if (!corrida) vida = Math.max(0, vida - dano); protege = 0.9; vx = -lado * 5; saltoV = -90; rolagemV -= lado * 1.6; tremor = 0.7; motor.batida(); navigator.vibrate?.(120); faisca(lado); };

    /** O som, a faísca e o tremor esperam o pé encostar. */
    const noContato = (f2: () => void) => window.setTimeout(() => { if (vivo && !quieto()) f2(); }, CONTATO * 1000);
    const lances = (l: (Lance | null)[]) => {
      for (const v of l) {
        if (!v) continue; const nome = v.quem?.nome ?? '';
        if (v.que === 'mira') { dizer(`${nome} vai te empurrar: saia ou revide`, 'alerta'); motor.buzina(); }
        else if (v.que === 'acertou') { noContato(() => { play('batida'); tremor = 0.3; faisca(v.lado, 8); }); nitro = Math.min(1, nitro + 0.08); }
        else if (v.que === 'derrubou') { noContato(() => { play('batida'); play('win'); tremor = 0.45; faisca(v.lado, 18); }); nitro = Math.min(1, nitro + 0.4); navigator.vibrate?.(60); dizer(`Você derrubou ${nome}: +40% de turbo`, 'bom'); }
        else if (v.que === 'levou') { play('batida'); vx += v.lado * 7; rolagemV -= v.lado * 2; tremor = 0.6; navigator.vibrate?.(140); faisca(-v.lado, 10); vida = sofrer(vida, 5); semDano = 0; rodada = 0.5; ladoRodada = v.lado; detalhe(`${nome} te acertou: força em ${Math.round(vida)}%`, 'alerta'); }
        else if (v.que === 'caiu') { play('batida'); play('lose'); tremor = 0.9; carga = desliza = embalo = 0; vida = sofrer(vida, 10); semDano = 0; navigator.vibrate?.([120, 60, 200]); faisca(-v.lado, 40); dizer(nome ? `${nome} te derrubou` : 'Você caiu', 'alerta'); }
        else detalhe('Escapou do empurrão', 'bom');
      }
    };
    /** Pancada de um competidor, a única coisa que tira força: pouca, e a traseira sai do lugar. */
    const ferir = (nome: string, dano: number, lado: number) => { vida = sofrer(vida, dano); semDano = 0; protege = 1.3; rodada = duas ? 0.6 : 1; ladoRodada = lado; vx += lado * 5; vel *= 0.94; carga = 0; detalhe(`${nome} bateu em você: força em ${Math.round(vida)}%`, 'alerta'); navigator.vibrate?.(120); };
    const passo = (dt: number) => {
      if (!eu || acabou) return;
      pista?.passo([{ s: andou, x, v: vel }], rivais);
      if (largada > 0) {
        largada -= dt; const n = Math.ceil(largada);
        if (n < contagem) { contagem = n; motor.bip(n <= 0); if (n <= 0) pista?.vibrar(); }
        cx.parado(0.2 + Math.abs(Math.sin(largada * 7)) * 0.3); motor.atualizar(0.12 + Math.max(0, Math.sin(largada * 7)) * 0.1, false, 0, 0, cx); if (largada <= 0) { vel = manualRef.current ? 0 : 14 * esc; if (cambioRef.current && cx.marchas > 1) dizer(AVISE_MARCHA); else if (manualRef.current && !comando.current.gas) dizer(AVISE_GAS, 'alerta'); } return;
      }
      semBuzina -= dt; protege -= dt; tremor = Math.max(0, tremor - dt);
      if (recado > 0) { recado -= dt; if (recado <= 0 && recadoRef.current) recadoRef.current.dataset.on = 'false'; }
      // Interceptado: os dois encostam e param, com a câmera dando a volta.
      if (algema >= 0) {
        const antesA = algema; algema += dt; for (const o of carros) o.z += o.v * dt; motor.atualizar(0, false, 0);
        if (antesA < FECHA && algema >= FECHA) { play('algema'); dizer('Algemado. Situação controlada', 'bom'); }
        if (antesA < 0.25 && algema >= 0.25) { play('latido'); dizer('Mãos na cabeça. Vire de costas', 'alerta'); }
        if (algema > ABORDAGEM + 0.5) terminar(true, `${motivo || 'Cerco fechado.'} Fugitivo algemado em ${relogio(tempo)}, com a viatura em ${Math.round(vida)}%.`); return;
      }
      if (prende > 0) {
        prende -= dt; vel = Math.max(0, vel - 15 * dt); f.v = Math.max(0, f.v - 15 * dt); f.d += (((eu.h.L + (alvoC?.h.L ?? 4.6)) / 2 + 4.1) - f.d) * dt * 2.2; const antesX = f.x; f.x += (5.7 - f.x) * dt * 1.8; f.giro = (f.x - antesX) / Math.max(dt, 0.001); const ax = x; x += (4.4 - x) * dt * 1.6; vx = (x - ax) / Math.max(dt, 0.001);
        andou += vel * dt; for (const o of carros) o.z += (o.v - vel) * dt; for (const o of obras) o.z -= vel * dt; motor.atualizar(vel / 60, false, 0, vel > 4 ? 0.6 : 0);
        if (prende <= 0) { if (gente) { algema = 0; vel = f.v = 0; if (recadoRef.current) recadoRef.current.dataset.on = 'false'; } else terminar(true, `${motivo || 'Cerco fechado.'} Veículo preso em ${relogio(tempo)}, com a viatura em ${Math.round(vida)}%.${maiorSerie > 1 ? ` Maior sequência: ${maiorSerie} finas.` : ''}`); } return;
      }
      if (chegou > 0) { chegou -= dt; const mb = festa >= 0 ? comemorar((festa += dt), duas) : null; if (mb) vel += (mb.vel - vel) * Math.min(1, dt * 3); else vel = Math.max(9, vel - 11 * dt); andou += vel * dt; x += (0 - x) * dt; vx = -x; guiarRivais(rivais, { s: andou, x, v: vel }, obras, duracao.fim, tempo + 2.6 - chegou, dt); f.x = x; f.d = 1; for (const o of obras) o.z -= vel * dt; if (mb) rivais.forEach((o, i) => { const s = andou - 15 - i * 6; if (o.s > s) { o.s = s; o.v = Math.min(o.v, vel); } o.z = o.s - andou; }); motor.atualizar(mb ? 0.22 + mb.fumaca * 0.3 + mb.empina * 0.25 : vel / 60, false, mb ? mb.fumaca * 0.6 : 0, mb ? 0 : 0.3); if (chegou <= 0) bandeirada(); return; }
      const caido = !!duelo?.tombo, v0 = vel, c = caido ? SOLTO : comando.current, empurra = !caido && performance.now() < mouse.current.turboAte, turbo = ligado = sopra(c.nitro || empurra, nitro) && !c.freio, solto = manualRef.current && !turbo && (!c.gas || c.freio), topo = (m.vel + ve.extra) * (corrida ? forcaDe(vida) : 1);
      rodada = Math.max(0, rodada - dt); semDano += dt; if (corrida && semDano > 6) vida = Math.min(100, vida + dt * 1.2);
      nitro = Math.max(0, Math.min(1, nitro + (turbo ? (-dt * 0.36) / ve.nitro : dt * 0.055)));
      const fora = !corrida && Math.abs(x) > 5.5;
      // Derrapagem: freio com a direção virada solta a traseira. Quanto mais longa, mais forte o embalo na saída.
      const deriva = c.freio && Math.abs(leme) > 0.34 && vel > 19 * esc && !fora && protege <= 0.9; serieT -= dt; if (serieT <= 0) serie = 0; embalo -= dt;
      desliza += ((deriva ? Math.sign(leme) : 0) - desliza) * Math.min(1, dt * (deriva ? 6 : 8));
      if (deriva) { const antes = carga; carga = Math.min(1, carga + dt * 0.95); if (carga >= 0.45 && antes < 0.45) detalhe('Derrapando: solte o freio para embalar', 'bom'); if (Math.random() < dt * 22) faisca(-Math.sign(leme), 2); }
      else if (carga > 0) { if (carga >= 0.45 && !c.freio) { embalo = 0.5 + carga * 0.9; nitro = Math.min(1, nitro + carga * 0.24); play('target'); detalhe(carga > 0.95 ? 'Embalo máximo' : 'Embalo', 'bom'); } carga = 0; }
      const naMao = cambioRef.current && cx.marchas > 1, buscaT = deriva ? topo * 0.84 : topo; if (caido) cx.primeira();
      cx.passo(dt, { vel, topo: topo + 15 * esc, acelera: !c.freio && !solto, freia: c.freio, manual: naMao });
      const puxaM = naMao && !c.freio && !deriva && vel < buscaT + 20 ? cx.forca : c.freio && naMao && !deriva ? 1 + cx.giro * 0.18 : 1;
      vel += ((deriva ? topo * 0.84 : c.freio ? 15 * esc : topo + ((turbo ? 15 : 0) + (embalo > 0 ? 9 : 0) - (fora ? 9 : 0) - (furo > 0 ? 9 : 0)) * esc) - vel) * Math.min(1, dt * (solto && !deriva ? 0 : deriva ? 0.7 : c.freio ? 1.9 : embalo > 0 ? 1.8 : turbo ? 1.1 : corrida ? (vel > topo ? 0.5 : 1.05) : 0.75) * puxaM);
      // Passou do limite da marcha: o próprio motor segura. No corte, o escapamento estala.
      if (naMao && !caido && vel > cx.limite) vel += (cx.limite - vel) * Math.min(1, dt * 3);
      if (cx.corta) { corteT -= dt; if (corteT <= 0) { corteT = 0.13 + Math.random() * 0.1; estouro = 0.07; motor.estalo(0.55); } } estouro = Math.max(0, estouro - dt);
      // No manual, sem acelerador o motor segura o carro, e o freio leva até parar.
      if (solto && !caido && vel < 2 && recado <= 0) dizer(AVISE_GAS, 'alerta');
      if (solto && !deriva) vel = Math.max(0, vel - (c.freio ? 17 : 2.4 + vel * 0.06) * dt);
      // Tombo: a moto escorrega até parar, quem pilota levanta e volta com um instante de proteção.
      if (caido) { vel = Math.max(0, v0 - 17 * dt); leme = 0; duelo!.tombo += dt; if (Math.abs(x) < 6) x += duelo!.ladoTombo * vel * 0.12 * dt; if (vel > 3 && Math.random() < dt * 30) faisca(-duelo!.ladoTombo, 3); if (duelo!.tombo >= LEVANTA) { duelo!.tombo = 0; duelo!.equil = 1; duelo!.imune = 3; protege = 2; vel = 9 * esc; detalhe('De volta à corrida', 'bom'); } }
      andou += vel * dt; tempo += dt; furo -= dt;
      if (corrida) curva = tracado(andou, fase); else { curva += (alvoCurva - curva) * dt * 0.6; if (Math.random() < dt * 0.3) alvoCurva = (Math.random() * 2 - 1) * m.curva; }
      // Setas: um toque corrige, segurar vira de verdade, e a última tecla apertada manda. Mouse: funciona como volante.
      const tecla = c.esq && c.dir ? c.ultima : (c.dir ? 1 : 0) - (c.esq ? 1 : 0), rato = mouse.current.on && !tecla;
      if (rato) leme += (volanteDoMouse(mouse.current.x) - leme) * Math.min(1, dt * 16);
      else if (duas) leme += (tecla - leme) * Math.min(1, dt * (tecla ? (leme * tecla < 0 ? 9 : 4.6) : 6.5));
      else if (!tecla) leme -= leme * Math.min(1, dt * 14);
      else { if (leme * tecla < 0.5) leme = tecla * 0.5; leme = Math.max(-1, Math.min(1, leme + tecla * dt * 2.6)); }
      const pega = Math.min(1, vel / (22 * esc)) * (cn.chuva ? 0.88 : 1);
      if (!duas) vx += (leme * 10.6 * (1 + Math.abs(desliza) * 0.22) * ve.giro * pega * (1 - rodada * 0.45) * (caido ? 0 : 1) - vx) * Math.min(1, dt * (tecla || rato ? 6.8 : 8.5) * (cn.chuva ? 0.75 : 1));
      if (duas) {
        // Moto vira deitando: o guidão pede uma inclinação, ela chega aos poucos, e é ela que leva a moto para o lado.
        const maxima = mt0?.categoria === 'Bicicletas' ? 0.62 : 0.84;
        deita2 += (leme * maxima * pega * (caido ? 0 : 1) - deita2) * Math.min(1, dt * 6.4 * ve.giro * (cn.chuva ? 0.8 : 1) * (c.freio ? 1.15 : 1));
        vx += (Math.tan(deita2) * (9.2 / Math.tan(maxima)) * ve.giro * (1 + Math.abs(desliza) * 0.22) - vx) * Math.min(1, dt * 11);
      }
      // A curva joga para fora com o quadrado da velocidade: quem guia é quem joga, e sem virar o veículo sai da pista.
      saida = -paraFora(curva, vel / m.vel, corrida);
      x += (vx + saida + (furo > 0 ? puxa * (1.7 + Math.sin(tempo * 17) * 0.7) : 0)) * dt;
      if (Math.abs(x) > LIMITE) { const s = Math.sign(x); x = s * LIMITE; if (raspa <= 0) { raspa = 0.45; if (!corrida) vida = Math.max(0, vida - 3); tremor = 0.3; faisca(s, 18); play('bloqueio'); if (corrida && rodada > 0.2) { vel *= 0.74; tremor = 0.7; motor.batida(); detalhe('Bateu na defensa', 'alerta'); } } vx = -s * 2.2; vel *= 1 - dt * 0.9; if (corrida && !tecla && recado <= 0 && ensina-- > 0) dizer('Vire na curva: quem guia é você', 'alerta'); } raspa -= dt;
      camX += (x * (duas ? 0.94 : 0.74) + (duas ? vx * 0.13 : 0) - camX) * Math.min(1, dt * (duas ? 8 : 4.5));
      rolagemV += ((-vx * 0.13 - rolagem) * 90 - rolagemV * 11) * dt; rolagem += rolagemV * dt;
      if (c.freio && !deriva && vel > 22) saltoV -= dt * 260; saltoV += (-salto * 160 - saltoV * 11) * dt; salto += saltoV * dt;

      // Quem chega na pista: de um a dois por vez, sempre com uma faixa livre.
      prox -= Math.max(6, vel - 18) * dt;
      if (!corrida && prox <= 0 && carros.filter((o) => o.z > -14).length < 11) {
        prox = m.transito * (11 + Math.random() * 10); const l = Math.floor(Math.random() * 3) - 1;
        for (const [q, z] of [[l, 150], ...(Math.random() < 0.45 ? [[((l + 2) % 3) - 1, 158 + Math.random() * 8]] : [])]) { if (obras.some((o) => Math.abs(o.z - z) < 26 && Math.abs(o.x - q * FAIXA) < 2)) continue; const s = Math.random(); carros.push(novoVeic(z, q, 17 + Math.random() * 5 - (s > 0.8 ? 3 : 0), s > 0.84 ? 2 : s > 0.62 ? 1 : s > 0.38 ? MOTO : 0, Math.floor(Math.random() * 12))); }
      }
      // Motonetas passam devagar, sempre rente à defensa.
      proxBike -= vel * dt; if (!corrida && proxBike <= 0) { proxBike = 110 + Math.random() * 130; const s = Math.random() < 0.7 ? 1 : -1, n = Math.random() < 0.35 ? 2 : 1; for (let i = 0; i < n; i++) { const o = novoVeic(150 + i * 4.5, 0, 6.5 + Math.random() * 1.5 - i * 0.2, MOTONETA, Math.floor(Math.random() * 4)); o.x = o.alvoX = s * BEIRA; carros.push(o); } }
      proxObra -= vel * dt; if (fase > 0 && !corrida && proxObra <= 0 && obras.length < 2) { proxObra = 520 - fase * 26 + Math.random() * 260; const q = (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.3 ? 0 : 1) * FAIXA; if (!carros.some((o) => o.z > 135 && Math.abs(o.x - q) < 2)) { obras.push({ z: 165, x: q, batida: false }); const i = obras.length - 1; canteiros[i].cones.forEach((k) => { k.rotation.set(0, 0, 0); k.position.y = 0; }); dizer(`Obra na faixa ${q < -1 ? 'da esquerda' : q > 1 ? 'da direita' : 'do meio'}`, 'alerta'); } }
      proxBonus -= vel * dt; if (proxBonus <= 0) { proxBonus = 330 + Math.random() * 200; const b = bonus[vida < (corrida ? 92 : 60) && Math.random() < 0.7 ? 1 : 0]; if (b.z < -10) { b.z = 150; b.x = (Math.floor(Math.random() * 3) - 1) * FAIXA; } }
      for (const [i, b] of bonus.entries()) { if (b.z < -10) continue; b.z -= vel * dt; if (Math.abs(b.z) < 2.4 && Math.abs(b.x - x) < 1.7) { b.z = -99; play('target'); if (i) { vida = Math.min(100, vida + 25); detalhe(corrida ? 'Reparo: força de volta' : 'Reparo: +25%', 'bom'); } else { nitro = Math.min(1, nitro + 0.5); detalhe('Turbo recarregado', 'bom'); } } }

      guiarTransito(carros, obras, x, sirene, vel, dt);
      for (let i = carros.length - 1; i >= 0; i--) {
        const o = carros[i], dx = o.x - x;
        if (!o.passou && o.z < 0) { o.passou = true; const perto = Math.abs(dx) < 2.75; motor.passagem(dx / 5, perto); if (perto && protege <= 0 && vel > 30) { serie = serieT > 0 ? serie + 1 : 1; serieT = 4.2; maiorSerie = Math.max(maiorSerie, serie); const g = Math.min(0.3, 0.06 + serie * 0.05); nitro = Math.min(1, nitro + g); if (serie > 1) play('target'); detalhe(`${serie > 1 ? `${serie} finas seguidas` : 'Passou raspando'}: +${Math.round(g * 100)}% de turbo`, 'bom'); } }
        if (o.tipo === MOTONETA) { if (protege <= 0 && o.z < 5 && o.z > -3 && Math.abs(dx) < 1.55) { protege = 1.4; vida = Math.max(1, vida - 4); vel *= 0.6; vx = -Math.sign(dx) * 5; dizer('Tem gente na beira: volte para a pista', 'alerta'); motor.buzina(); } if (o.z < -60) carros.splice(i, 1); continue; }
        // Moto no caminho: os dois se desequilibram e quem pilota abre para o lado.
        if (o.tipo === MOTO) { if (protege <= 0 && o.z < 4 && o.z > -3.4 && Math.abs(dx) < (duas ? 1 : 1.42)) { const l = Math.sign(dx) || 1; o.x += l * 0.7; o.alvoX = Math.max(-6.4, Math.min(6.4, x + l * 3.4)); o.v = Math.max(o.v, vel * 0.7); vel *= 0.7; bater(12, l); dizer('Cuidado com quem está de moto', 'alerta'); } }
        else if (protege <= 0 && !o.batido && o.z < 4.6 + sobra(o.tipo) && o.z > -4.3 - sobra(o.tipo) && Math.abs(dx) < (duas ? 1.36 : 1.78)) { o.batido = 1; o.v = Math.max(o.v, vel * 0.75); vel *= 0.55; bater(o.tipo === 2 ? 28 : 20, Math.sign(dx) || 1); }
        if (o.z < (visaoRef.current === 1 ? -16 : -60) || o.z > 230) carros.splice(i, 1);
      }
      for (let i = obras.length - 1; i >= 0; i--) { const o = obras[i]; o.z -= vel * dt; if (!o.batida && protege <= 0 && o.z < 9 && o.z > -7 && Math.abs(o.x - x) < 2.1) { o.batida = true; vel *= 0.7; bater(14, Math.sign(o.x - x) || 1); } if (o.z < -18) { obras.splice(i, 1); canteiros.reverse(); } }

      if (corrida) {
        guiarRivais(rivais, { s: andou, x, v: vel }, obras, duracao.fim, tempo, dt);
        for (const o of rivais) {
          if (o.queda || caido) continue; const volta = o.s - andou - o.z, b = contato({ s: andou, x, vx }, { s: o.s - volta, x: o.x, vx: o.giro }, duas); if (!b) continue; const { lado } = b;
          const eu2 = { s: andou, x, vx, vel }; apartar(eu2, o, b, o.s - volta - andou, duas ? 2.25 : 4.45, dt, protege <= 0); ({ x, vx, vel } = eu2); if (b.tipo === 'tras') o.tonto = 0.5;
          if (protege > 0) continue; protege = 0.6; tremor = b.culpa === 'outro' ? 0.6 : 0.3; motor.batida(); faisca(lado, b.culpa === 'outro' ? 34 : 16);
          if (duelo) lances([duelo.abalar(o, 0.22, lado)]);
          if (b.culpa === 'outro') ferir(o.nome, duas ? 5 : b.tipo === 'tras' ? 6 : 9, -lado);
          else if (!duas && b.tipo === 'lado') { machucar(o, 9); o.tonto = 0.9; o.roda = 1; o.ladoRoda = lado; o.alvoX = Math.max(-6, Math.min(6, o.x + lado * 2.4)); o.reage = 0.8; detalhe(`Você jogou ${o.nome} para fora`, 'bom'); }
          disputa?.bateu(o);
        }
        const vem = disputa?.passo(rivais, dt); if (vem) detalhe(`${vem.nome} vem para cima de você`, 'alerta');
        if (duelo) lances(duelo.passo(rivais, x, dt));
        // Vácuo: colado atrás de um rival, o ar abre caminho e o turbo recarrega.
        const vacuo = rivais.some((o) => o.z > 4 && o.z < 24 && Math.abs(o.x - x) < 1.3); colado = vacuo ? colado + dt : 0; if (vacuo) { nitro = Math.min(1, nitro + dt * 0.24); vel += dt * 1.4; if (colado > 0.6 && colado - dt <= 0.6) detalhe('No vácuo: turbo recarregando', 'bom'); }
        if (duracao.passo(tempo, Math.max(naFrente().s, andou))) { motor.bip(true); dizer('Tempo esgotado: última volta', 'alerta'); }
        const { volta } = duracao.naVolta(andou), chega = andou >= duracao.fim;
        if (volta > voltaAntes || chega) { const t = tempo - inicioVolta, bate = !melhorVolta || t < melhorVolta; if (bate) melhorVolta = t; inicioVolta = tempo; voltaAntes = volta; pista?.vibrar(); if (!chega) { motor.bip(true); if (volta === duracao.voltas) dizer('Última volta', 'bom'); else detalhe(`Volta ${volta}. Anterior: ${cronometro(t)}`, 'bom'); } }
        const pos = posicao(rivais, andou); if (pos !== posAntes) { if (tempo > 1.5) { detalhe(pos < posAntes ? `Você passou para ${pos}º` : `Caiu para ${pos}º`, pos < posAntes ? 'bom' : 'alerta'); if (pos < posAntes) play('target'); } posAntes = pos; }
        const perto = rivais.filter((o) => o.z > 0).sort((a, b) => a.z - b.z)[0]; f.x = perto?.x ?? x; f.d = perto?.z ?? 0;
        // Levou volta: avisa. Sem chance de alcançar ninguém, a corrida acaba para quem joga.
        semAndar = vel < 2 ? semAndar + dt : 0; const lider = naFrente(), levou = voltasDe(lider.s - andou); if (levou > voltasLevadas) dizer(`${lider.nome} abriu ${emVoltas(levou)} sobre você`, 'alerta'); voltasLevadas = levou;
        const derrota = chega ? null : julgar({ s: andou, topo: m.vel + ve.extra + 6 * esc, parado: semAndar }, rivais.map((o) => ({ nome: o.nome, s: o.s, v: o.ritmo, chegou: o.fim !== null })), chegada()); if (derrota) { perder(derrota.motivo); return; }
        if (chega) { chegou = 2.6; if (pos === 1) { chegou = duas ? FESTA.moto : FESTA.carro; festa = 0; palcoEl.dataset.festa = 'true'; noFim = tabela(rivais, tempo, duracao.fim, [{ nome: nomes[0], tempo }]); } obras.length = 0; dizer(pos === 1 ? 'Vitória' : `Bandeirada: ${pos}º lugar`, 'bom'); motor.bip(true); }
      } else {
      // Quem foge: dirige de verdade, desvia do trânsito, arranca quando encurralado.
      const perto = f.d < 24; f.arranca -= dt; f.pensa -= dt;
      const barra = carros.filter((o) => o.z > f.d - 3 && o.z < f.d + 34 && Math.abs(o.x - f.alvoX) < 2.1)[0] ?? obras.filter((o) => o.z > f.d - 6 && o.z < f.d + 40 && Math.abs(o.x - f.alvoX) < 2.1)[0];
      if (f.desvio > 0) { /* já está desviando de um foguete */ } else if (barra) { const op = [-1, 0, 1].map((q) => q * FAIXA).filter((q) => ![...carros, ...obras].some((o) => Math.abs(o.x - q) < 2 && o.z > f.d - 10 && o.z < f.d + 26)).sort((p, q) => Math.abs(p - f.x) - Math.abs(q - f.x)); if (op.length) f.alvoX = op[0]; }
      else if (perto && f.pensa <= 0) { f.pensa = 1.5 + Math.random() * 1.6; const joga = Math.random(); if (joga < 0.38) { f.arranca = 1.1; dizer('Ele arrancou', 'alerta'); } else f.alvoX = Math.max(-1, Math.min(1, Math.round(x / FAIXA))) * FAIXA; }
      const travado = barra && Math.abs(barra.x - f.x) < 2 && barra.z - f.d < 13;
      const quer = m.vel + (sirene ? 1.2 : -3.2) + (f.arranca > 0 ? 12 : 0) - (f.d > 130 ? 5 : 0) + (f.d < 7 ? 2.5 : 0) + Math.sin(andou / 130) * 1.6 - (combate!.etapa === 3 ? 2.4 : combate!.etapa === 2 ? 0.8 : 0) - (f.d > 90 ? 3 : 0) - (f.tonto > 0 ? 9 : 0);
      f.v += ((travado ? 21 : quer) - f.v) * Math.min(1, dt * (travado ? 2.6 : 1.3)); f.d += (f.v - vel) * dt;
      const ax = f.x; f.x += Math.sign(f.alvoX - f.x) * Math.min(Math.abs(f.alvoX - f.x), (f.desvio > 0 ? 6.4 : 5.6) * dt); f.giro += ((f.x - ax) / Math.max(dt, 0.001) - f.giro) * Math.min(1, dt * 7);
      if (f.d < 4.9 && f.d > -4.9 && Math.abs(f.x - x) < (duas || alvoMoto ? 1.4 : 1.95)) { if (f.d >= 0) { f.d = 5; f.v = Math.max(f.v, vel + 2); vel = Math.min(vel, f.v - 1); if (protege <= 0) bater(6, Math.sign(f.x - x) || 1); } else f.d = Math.min(f.d, -5); }
      if (f.d < -9) { f.d = -9; f.v = vel; } if (f.d > 190) { f.d = 190; f.v = Math.min(f.v, vel); }
      reagir(combate!.passo(dt, f, x, vel, carros)); if (prende > 0) return;
      const noCerco = f.d < 15; cerco = Math.max(0, Math.min(1, cerco + (noCerco && combate!.etapa > 1 ? dt / (sirene ? 2.8 : 5) : -dt * 0.22)));
      if (f.d < 45 && !avisouPerto) { avisouPerto = true;  }
      }
      motor.atualizar(Math.min(0.999, vel / (m.vel + 18)), turbo, fora ? 0.6 : rodada > 0 ? 1 : Math.abs(vx) > 7 ? (Math.abs(vx) - 7) * 0.4 : 0, c.freio && vel > 19 ? 1 : 0, cx);
      if (corrida) return;
      if (vida <= 0) terminar(false, `A viatura parou na fase ${combate!.etapa} de 3. Pegue o reparo verde quando o dano subir.`);
      // Na fase 2 o cerco vale como um acerto: ele perde a defesa e arranca. Na fase 3, prende.
      else if (cerco >= 1) { if (combate!.etapa === 3) { motivo = 'Cerco fechado.'; prender(); } else { cerco = 0; f.arranca = 1.8; const ev = combate!.acertar(f); play('batida'); faisca(Math.sign(f.x - x) || 1, 30); dizer(`Pressão no cerco. Falta${combate!.resta > 1 ? 'm' : ''} ${combate!.resta}`, 'bom'); reagir(ev.filter((v) => v.que === 'fase')); } }
    };

    const partes = hud.current ? Object.fromEntries(Array.from(hud.current.querySelectorAll<HTMLElement>('[data-k]')).map((e) => [e.dataset.k!, e])) : {};
    const por = (k: string, t: string) => { const e = partes[k]; if (e && e.textContent !== t) e.textContent = t; };
    const janela = new T.PerspectiveCamera(46, 2, 0.3, camera.far), tamanho = new T.Vector2(); let ladoCam = 1, eraDeFrente = false, corpoG = 0;
    const desenhar = (t: number, dt: number) => {
      const retrato = camera.aspect < 1, bate = Math.floor(t / 110) % 4, vai = largada <= 0, fimCena = prende > 0 || algema >= 0 || chegou > 0 || (acabou && (corrida || vida > 0)), naCabine = visaoRef.current === 0 && largada < 0.75 && !fimCena && !!eu, deFrente = visaoRef.current > 1 && vai && !fimCena, cab = naCabine && !!cabine;
      const turbo = vai && !fimCena && ligado, freia = (comando.current.freio && vai) || fimCena;
      mundo.mover(andou, camX, t, fimCena ? 0 : curva * DOBRA, corrida ? rumo(andou, fase) : undefined);
      const gira = (c: Rodante, v: number, dir = 0) => { for (const k of c.rodas) { k.w.rotation.x -= (v * dt) / c.h.raio; if (k.frente) k.e.rotation.y = dir; } c.corrente?.anda(v * dt, c.h.raio); };
      const mb = festa >= 0 ? comemorar(festa, duas) : null; let gesto: Gesto = gestos.passo(dt); if (mb) gesto = { tipo: 'punho', ergue: mb.bracos[0] * (0.9 + 0.1 * Math.cos(t / 70)), balanca: 0 };
      if (eu) {
        eu.erguer?.(gesto.ergue, mb?.bracos[1] ?? 0, gesto.balanca, gesto.tipo); if (!duas) { if (!bracoFora && !pedido && vai) { pedido = true; void bracoNaJanela(INTERIORES[ve.id as Modelo]?.manga ?? 0x101f42, eu.h).then((b) => { if (!vivo) { b.fechar(); return; } bracoFora = b; eu!.casca.add(b.no); }).catch(() => undefined); } bracoFora?.mostrar(gesto); }
        eu.no.visible = !cab; if (eu.quem) { eu.quem.visible = algema < 0 || !gente; eu.soPerna?.(naCabine); }
        if (duas) {
          const mc = cx.marcha; if (mc !== marchaAntes) { marchaAntes = mc; troca = 1; } troca = Math.max(0, troca - dt * 4.5); gas += ((freia || !vai ? 0 : turbo ? 1 : 0.6) - gas) * Math.min(1, dt * 9); aperta2 += ((freia ? 1 : 0) - aperta2) * Math.min(1, dt * 12);
          const gp = poseChute(duelo?.chute ?? 0), lc = duelo?.ladoChute ?? 1; eu.chutar?.(lc, gp.arma, gp.estica); corpoG = lc * gp.corpo; eu.pender?.(-inclina * 0.3 - corpoG * 0.16, (turbo ? 0.1 : freia ? -0.03 : 0.02) * Math.min(1, vel / 20)); if (bracos) { bracos.no.visible = naCabine; if (naCabine && eu.postura) guiar(bracos, eu.postura, { gas, freio: aperta2, troca: Math.sin(troca * Math.PI), pende: inclina, gesto, salto: salto * 0.0015 + Math.sin(t / 60) * 0.0012 * Math.min(1, vel / 20) }); }
        }
        giroE += (-(vx + (fimCena ? 0 : saida)) * 0.021 - (vai && !fimCena ? desliza * (duas ? 0.2 : 0.36) : 0) - giroE) * Math.min(1, dt * 9); eu.no.position.set(x, 0, 0); eu.no.rotation.y = giroE + (vai && !fimCena ? rodopio(rodada) * ladoRodada * (duas ? 0.5 : 1) : 0); if (mb) { eu.no.position.set(x + mb.x, 0, mb.z); eu.no.rotation.y += mb.giro; }
        const alta = duas ? empinar(vai && !fimCena && !duelo?.tombo && vel > 2 && (turbo || (vel < 15 && !freia)), Math.abs(inclina) < 0.3, dt) * (naCabine ? 0.4 : 1) : 0;
        inclina += ((algema >= 0 || (prende > 0 && vel < 1) ? 0.13 : vai ? Math.max(-0.76, Math.min(0.76, duas ? -deita2 * 0.8 : -vx * 0.055)) : 0) - inclina) * Math.min(1, dt * (duas ? 14 : 7));
        // Turbo levanta a frente e freio forte alivia a traseira, girando sobre a roda que fica no chão.
        empina += ((mb ? mb.empina : !vai || duelo?.tombo ? 0 : alta || (freia && vel > 8 ? -0.05 : turbo ? 0.13 * Math.max(0, 1 - Math.abs(inclina) * 2) : embalo > 0 ? 0.05 : troca * 0.018)) - empina) * Math.min(1, dt * (mb ? 12 : empina > 0.03 && !turbo ? 7 : 4.5));
        eu.casca.rotation.set(duas ? empina : freia && vel > 3 ? -0.026 : turbo ? 0.02 : 0, 0, (duas ? inclina : -rolagem * 0.05) + (mb?.inclina ?? 0)); eu.casca.position.y = (duas ? 0.7 * Math.abs(Math.sin(empina)) : 0) + 0.2 * deita(duelo?.tombo ?? 0) + balanco(t, vel) + salto * 0.002;
        if (duelo) { const q = deita(duelo.tombo); if (q) { inclina = -duelo.ladoTombo * 1.32 * q; eu.casca.rotation.z = inclina; eu.no.rotation.y += duelo.ladoTombo * -0.9 * q; for (const k of eu.rodas) k.e.visible = true; } else eu.casca.rotation.z += corpoG * 0.1; }
        // Chama do escapamento: troca em giro alto e corte de injeção.
        if (chama) { chama.visible = estouro > 0 && !naCabine; if (chama.visible) { chama.scale.set(0.34 + Math.random() * 0.2, 0.3 + Math.random() * 0.16, 1); chama.material.opacity = 0.75 + Math.random() * 0.25; } }
        gira(eu, vai ? vel + (mb?.fumaca ?? 0) * 16 : 0, mb?.fumaca ? 0.5 * mb.fumaca : -vx * 0.032);
        if (mb && mb.fumaca > 0.2 && (sai -= dt) <= 0) { sai = 0.05; const a = eu.no.rotation.y, tr = eu.h.L * 0.33; for (const lado of duas ? [0, 0] : [-1, -0.8, 0.8, 1]) { const g = nuvem.find((q) => q.t <= 0), lx = lado * eu.h.Lg * 0.4; if (g) { g.t = 1.3; g.p.material.color.setHex(0xe9e6e1); g.p.visible = true; g.p.position.set(eu.no.position.x + Math.sin(a) * tr + Math.cos(a) * lx, 0.25, eu.no.position.z + Math.cos(a) * tr - Math.sin(a) * lx); g.p.scale.setScalar(0.9); g.v.set(Math.sin(a) * 1.6 + Math.random() - 0.5, 0.5 + Math.random() * 0.7, Math.cos(a) * 1.6 + Math.random() - 0.5); } } }
        eu.lanternas.forEach((l) => { l.material.opacity = freia ? 1 : 0.4; l.scale.setScalar((freia ? 1.2 : 0.5) * (duas ? 0.45 : 1)); });
        flashes.forEach(({ f: s, m: mt, cor }, i) => { const on = sirene && (i ? bate === 2 || bate === 0 : bate === 1 || bate === 3); s.material.opacity = on ? 0.95 : 0; s.scale.setScalar((on ? 2.1 : 0.6) * (duas ? 0.55 : 1)); mt.color.copy(cor).multiplyScalar(on ? 1.9 : 0.28); });
        const forca = 16 + cn.noite * 60; luzR.position.set(x - 1.6, 2.7, -1.2); luzB.position.set(x + 1.6, 2.7, -1.2); const calma = algema >= 0 ? 0.22 : 1; luzR.intensity = sirene && bate % 2 ? forca * calma : 0; luzB.intensity = sirene && !(bate % 2) ? forca * 1.3 * calma : 0; if (escuro) farol.intensity = algema >= 0 ? 46 : motos ? 260 : 520;
        farol.position.set(x, 0.95, duas ? -0.9 : -2.4); farol.target.position.set(x + vx * 0.5 + curva * 3, 0, -30);
        sai -= dt * (vel / 30); if (vai && !mb && vel > 6 && sai <= 0) { sai = Math.abs(desliza) > 0.4 ? 0.02 : 0.045; for (const lado of [-1, 1]) { const g = nuvem.find((q) => q.t <= 0); if (g) { g.t = 0.55; g.p.visible = true; g.p.position.set(x + lado * eu.h.Lg * 0.43, 0.2, eu.h.L * 0.36); g.p.scale.setScalar(0.35); g.v.set(lado * 0.9 + (Math.random() - 0.5), 1 + Math.random(), 7 + Math.random() * 5); } } }
      }
      for (const g of nuvem) { if (g.t <= 0) continue; g.t -= dt; g.p.position.addScaledVector(g.v, dt); g.p.scale.addScalar(dt * 3); g.p.material.opacity = Math.max(0, g.t) * (cn.chuva ? 0.55 : Math.abs(x) > 5.5 || freia || rodada > 0 || Math.abs(desliza) > 0.4 || Math.abs(vx) > 7 ? 0.6 : 0.08); if (g.t <= 0) g.p.visible = false; }
      for (const g of fagulhas) { if (g.t <= 0) continue; g.t -= dt; g.v.y -= 13 * dt; g.p.position.addScaledVector(g.v, dt); g.p.lookAt(g.p.position.clone().add(g.v)); if (g.t <= 0 || g.p.position.y < 0) { g.t = 0; g.p.visible = false; } }
      efeitos.quadro(dt, t, vai ? vel : 0, combate, f, combate ? (combate.etapa === 3 ? 1 : (combate.defesa - combate.resta) / combate.defesa * 0.8) : 0);
      if (gasRef.current) gasRef.current.style.opacity = String((combate?.cego ?? 0) * 0.97);
      if (corrida) {
        const s = ((andou - LINHA) % VOLTA + VOLTA) % VOLTA; let zp = s < 40 ? -s : VOLTA - s; if (andou < LINHA) zp = LINHA - andou; portico.visible = zp < 150; portico.position.z = -zp;
        frotaR.forEach((c, i) => { const o = rivais[i]; c.no.visible = o.z < 135 && o.z > (naCabine || deFrente ? -60 : duas && Math.abs(o.x - cam.x) < 1.8 ? -1.9 : -15); /* quem vem colado atrás não tapa a câmera */ if (deFrente && Math.hypot(o.x - cam.x, o.z + cam.z) < 3.4) c.no.visible = false; const etiqueta = c.no.getObjectByName('nome') as T.Sprite | undefined; if (etiqueta) etiqueta.material.opacity = Math.max(0, Math.min(1, (o.z - 6) / 5)); c.no.position.set(o.x, 0, -o.z); c.no.rotation.y = -o.giro * 0.03 - curva * 0.03 + rodopio(o.roda) * o.ladoRoda; c.casca.rotation.z = duas ? Math.max(-0.66, Math.min(0.66, -o.giro * 0.085 - curva * 0.2)) : o.giro * 0.008; if (duelo) { const q = deita(o.queda); c.casca.position.y = 0.2 * q; if (q) { c.casca.rotation.z = -o.ladoQueda * 1.32 * q; c.no.rotation.y = -o.ladoQueda * 1.1 * q; } const gp = poseChute(o.chute, o.mira); c.chutar?.(o.ladoChute, gp.arma, gp.estica); if (!q) c.casca.rotation.z += o.ladoChute * gp.corpo * 0.1 + tranco(o.tranco); c.pender?.(-c.casca.rotation.z * 0.2 * (1 - q) - o.ladoChute * gp.corpo * 0.14 - tranco(o.tranco) * 0.35, o.v > 30 ? 0.07 : 0.02); if (etiqueta) etiqueta.material.color.setHex(o.mira > 0 && Math.floor(t / 90) % 2 ? 0xff5a4f : 0xffffff); } gira(c, vai ? o.v : 0, -o.giro * 0.03); const freando = o.tonto > 0 || o.v < o.ritmo - 6; c.lanternas.forEach((q) => { q.material.opacity = freando ? 1 : 0.35 + cn.noite * 0.4; q.scale.setScalar((freando ? 0.95 : 0.5) * (duas ? 0.45 : 1)); }); });
      }
      for (const l of frota) for (const c of l) c.no.visible = false;
      const aceso = Math.floor(t / 280) % 2 === 0;
      if (frota.length) for (const o of carros) {
        const l = frota[o.tipo]; let i = o.cor % l.length; for (let k = 0; k < l.length && l[i].no.visible; k++) i = (i + 1) % l.length; const c = l[i]; if (c.no.visible) continue; o.cor = i;
        c.no.visible = o.z < 125; c.no.position.set(o.x, 0, -o.z); if (o.batido) o.batido += dt; c.no.rotation.y = o.batido ? -Math.sign(o.x) * Math.min(0.75, (o.batido - 1) * 1.5) : -o.giro * 0.028; c.casca.rotation.z = o.tipo > 2 ? -o.giro * 0.075 - curva * 0.1 : o.giro * 0.007; gira(c, o.v, -o.giro * 0.03);
        const freando = o.v < o.vBase * 0.9; c.lanternas.forEach((q) => { q.material.opacity = freando ? 1 : 0.3 + cn.noite * 0.4; q.scale.setScalar((freando ? 0.95 : 0.5) * (o.tipo > 2 ? 0.4 : 1)); });
        piscas[o.tipo]?.[i].forEach((s, q) => { s.visible = aceso && (o.batido > 0 || (o.pisca > 0 && (q ? 1 : -1) === Math.sign(o.alvoX - o.x || (o.abrindo ? o.x : 0)))); });
      }
      canteiros.forEach((k, i) => { const o = obras[i]; k.g.visible = !!o && o.z < 130; if (!o) return; k.g.position.set(o.x, 0, -o.z); k.cav.rotation.x = o.batida ? Math.max(-1.4, k.cav.rotation.x - dt * 6) : 0; if (o.batida) k.cones.forEach((c, j) => { c.rotation.x -= dt * (4 + j); c.position.y = Math.max(0, c.position.y + dt * (j % 2 ? 2 : -1)); }); });
      for (const b of bonus) { b.g.visible = b.z > -8 && b.z < 120; b.g.position.set(b.x, 1.15 + Math.sin(t / 260) * 0.1, -b.z); b.g.rotation.y = t / 500; }
      if (alvoC) {
        const visto = f.d < 125; alvoC.no.visible = visto; alvoC.no.position.set(f.x, 0, -f.d); giraF = Math.max(0, giraF - dt); inclinaF += ((fimCena && f.v < 1 ? 0.13 : -f.giro * 0.075 + Math.sin(giraF * 19) * giraF * 0.35) - inclinaF) * Math.min(1, dt * 8);
        alvoC.no.rotation.y = -f.giro * 0.03 + (alvoMoto ? Math.sin(giraF * 14) * giraF * 0.3 : fimCena ? (giraF / 1.5) ** 2 * Math.PI * 2 : Math.sin(giraF * 22) * giraF * 0.5); alvoC.casca.rotation.z = alvoMoto ? inclinaF : f.giro * 0.009; alvoC.pender?.(-inclinaF * 0.2, 0.05); if (alvoC.quem) alvoC.quem.visible = algema < 0 || !gente; gira(alvoC, vai ? f.v : 0, -f.giro * 0.03);
        const fr = fimCena || f.v < m.vel - 6; alvoC.lanternas.forEach((q) => { q.material.opacity = fr ? 1 : 0.55; q.scale.setScalar((fr ? 1.15 : 0.6) * (alvoMoto ? 0.45 : 1)); });
        seta.visible = vai && !fimCena && !acabou; const zs = Math.min(110, f.d); seta.position.set(f.x, 2.2 + zs * 0.012 + Math.sin(t / 220) * 0.1, -zs); seta.scale.setScalar(1 + zs * 0.013); seta.rotation.y = t / 600;
      } else seta.visible = false;
      // Abordagem entre os dois veículos: quem fugia de costas, o agente atrás, o parceiro e o cão na cobertura.
      const lugar = new T.Vector3(x + 0.1, 0, -(eu?.h.L ?? 4.8) / 2 - 2.5);
      if (gente) { const on = algema >= 0; for (const o of [gente.agente.no, gente.parceiro.no, gente.fuga.no, gente.cao.no]) o.visible = on; if (on) { const ta = Math.min(algema, ABORDAGEM); gente.prisao.quadro(ta, dt, gente.agente, gente.fuga, lugar); gente.parceiro.pose(t / 4000, 0, 1, dt); gente.parceiro.no.position.set(lugar.x + 1.45, 0, lugar.z + 1.0); gente.parceiro.no.rotation.y = 0.75; gente.cao.no.position.set(lugar.x + 1.05, 0, lugar.z - 0.95 + (1 - Math.min(1, ta)) * 0.8); gente.cao.no.rotation.y = 2.1; gente.cao.anima(ta < 0.9 ? 1.4 : 0, dt, ta < 2 ? Math.abs(Math.sin(ta * 9)) : 0.25 + Math.sin(t / 160) * 0.12); } }
      // Câmera baixa e colada, com atraso; abre no turbo e gira na abertura e na interceptação.
      const van = ve.id === 'van', dist = (van ? 8.2 : duas ? 5 : 7) + (retrato ? 3.2 : 0) + (turbo ? 1.2 : 0) - (freia ? 0.7 : 0);
      if (algema >= 0) { const a = -0.75 - Math.min(1, algema / ABORDAGEM) * 1.55, R = retrato ? 4.1 : 3.5; pCam.set(lugar.x + Math.sin(a) * R, 1.6, lugar.z + 0.2 + Math.cos(a) * R); pOl.set(lugar.x + 0.1, retrato ? 1.05 : 1.02, lugar.z + 0.15); }
      else if (mb) { const a = -2.45 + Math.sin(festa * 0.32) * 0.75, R = (duas ? 4.4 : 6.8) + (retrato ? 3.4 : 0); pCam.set(x + Math.sin(a) * R, duas ? 1.35 : 1.9, Math.cos(a) * R); pOl.set(x, duas ? 1.05 : 0.85, 0); }
      else if (fimCena) { const a = t / 2600; pCam.set((x + f.x) / 2 + Math.sin(a) * (retrato ? 15 : 11) - 3, 2.4, -f.d / 2 + Math.cos(a) * (retrato ? 15 : 11)); pOl.set((x + f.x) / 2, 0.9, -f.d / 2); }
      else if (!vai) { const k = Math.max(0, largada - 0.6) / 2.6; pCam.set(x + Math.sin(k * 2.1) * 6.4, 1.1 + (1 - k) * 1.3, Math.cos(k * 2.1) * (dist - 0.4)); pOl.set(x, 1, -8 * (1 - k)); }
      else if (deFrente && visaoRef.current === 2) { pCam.set(x * 0.6, van ? 3.1 : duas ? 1.9 : 2.5, -(van ? 11 : duas ? 6 : 8.6) - (retrato ? 3.4 : 0) - (turbo ? 1 : 0)); pOl.set(x * 0.86, duas ? 0.75 : 0.7, 1.5); }
      else if (deFrente) { if (Math.abs(curva) > 0.25) ladoCam = Math.sign(curva); const r0 = van ? 9.4 : duas ? 4 : 7; pCam.set(x + ladoCam * r0 * 0.62, duas ? 0.72 : 0.92, -r0 - (retrato ? 2.6 : 0) + Math.sin(t / 2300) * 1.5); pOl.set(x + ladoCam * 0.5, duas ? 0.85 : 0.72, 0.4); }
      else { pCam.set(camX, (van ? 3.2 : duas ? 1.72 : 2.35) + (retrato ? 1 : 0), dist); pOl.set(camX * 0.9 + (vx + saida) * 0.13, van ? 1.5 : duas ? 0.6 : 1.25, -13); }
      const q = 1 - Math.exp(-dt * (vai && !fimCena ? (duas ? 12 : 7) : 3.2)); if (deFrente !== eraDeFrente) { eraDeFrente = deFrente; cam.copy(pCam); olhar.copy(pOl); } cam.lerp(pCam, q); olhar.lerp(pOl, q);
      const aos = Math.min(1, dt * 7); recua += ((turbo ? 0.04 : freia ? -0.07 : 0) - recua) * aos; mergulha += ((freia ? -0.35 : 0) + (turbo && !duas ? 0.15 : 0) - mergulha) * aos;
      if (naCabine && !cab) { const o = (eu!.quem!.geometry.userData.olhos as T.Vector3).clone(); eu!.no.updateMatrixWorld(true); eu!.casca.localToWorld(o); cam.copy(o); cam.y += (retrato ? 0.16 : 0.04) + salto * 0.002; cam.z += retrato ? 0.72 : 0.34; olhar.set(cam.x + (vx + saida) * 0.3, cam.y - (retrato ? 6.6 : 7.4) + mergulha, cam.z - 20); }
      else if (naCabine) { const alto = van ? 1.95 : cr0?.olho ?? 1.5; cam.set(x - 0.36 - rolagem * 0.012, alto + salto * 0.003 + balanco(t, vel) * 0.8, -0.2 + recua); olhar.set(cam.x + (vx + saida) * 0.42, cam.y - 2.1 + mergulha, -20.2); }
      camera.position.copy(cam);
      const treme = tremor * (naCabine ? 0.07 : 0.5) + (vai && !fimCena && !naCabine && (cx.corta || cx.afoga) ? 0.028 : 0); if (treme > 0) { camera.position.x += abalo(t, treme); camera.position.y += abalo(t, treme * 0.6, 1); }
      const perto = naCabine && !cab ? 0.08 : 0.3; if (camera.near !== perto) { camera.near = perto; camera.updateProjectionMatrix(); }
      camera.lookAt(olhar); if (vai && !fimCena) camera.rotation.z += deFrente ? 0 : duas ? inclina * (naCabine ? 0.5 : 0.2) : -vx * (naCabine ? 0.0022 : 0.0034);
      const pressa = vai && !fimCena ? Math.min(1, vel / (m.vel + 18)) ** 2 : 0; // a sensação de velocidade cresce aos poucos, não só no turbo
      const fov = algema >= 0 ? (retrato ? 58 : 44) : naCabine ? (retrato ? 80 : cab ? 62 : 74) + (turbo ? 7 : 0) + pressa * 4 : (retrato ? 64 : 53) + (turbo ? 13 : embalo > 0 ? 8 : 0) + pressa * 9; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3.2); camera.updateProjectionMatrix(); }
      const kmh = vai ? Math.round((vel / (m.vel + ve.extra + 15 * esc)) * ve.max) : 0, mc = cx.marcha, rpm = Math.min(1, cx.giro + (cx.corta ? (Math.sin(t / 45) - 1) * 0.02 : cx.afoga ? Math.sin(t / 24) * 0.012 : 0));
      if (cab) {
        cabine!.mover({ metros: andou, marcha: mc, giro: rpm, mil: cx.mil, kmh, volta: leme, vx, vel: vai ? vel : 0, topo: m.vel + 18, nitro, vida, sirene, bate, turbo, freia, x, alvo: { x: f.x, d: f.d }, corrida: corrida ? { pos: posicao(rivais, andou), ...duracao.naVolta(andou), voltas: duracao.limite ? 0 : voltas } : undefined, carros: corrida ? rivais : carros, obras, cerco, salto, rolagem, tremor, aspecto: camera.aspect, fov: camera.fov, gesto }, dt, t);
        cabine!.espelho(r, cena, mundo, x);
      }
      if (deFrente) mundo.olharAtras(true, false);
      r.render(cena, camera);
      if (deFrente) {
        // O veículo aparece de frente; a janela mostra a pista adiante, para dar para dirigir.
        mundo.olharAtras(false, false); const tam = r.getSize(tamanho), [ax, ay, al, aa] = adianteDe(retrato), jx = Math.round(ax * tam.x), jy = Math.round(ay * tam.y), jl = Math.round(al * tam.x), ja = Math.round(aa * tam.y), sombra = r.shadowMap.autoUpdate;
        janela.aspect = jl / ja; janela.updateProjectionMatrix(); janela.position.set(camX, van ? 3.1 : duas ? 1.8 : 2.3, van ? 7 : duas ? 4.4 : 6); janela.lookAt(camX * 0.9 + vx * 0.13, 1, -14);
        r.shadowMap.autoUpdate = false; r.setViewport(jx, jy, jl, ja); r.setScissor(jx, jy, jl, ja); r.setScissorTest(true); r.render(cena, janela); r.setScissorTest(false); r.setViewport(0, 0, tam.x, tam.y); r.shadowMap.autoUpdate = sombra;
      }
      if (adianteRef.current && adianteRef.current.dataset.on !== `${deFrente}${retrato}`) { const e = adianteRef.current, [ax, ay, al, aa] = adianteDe(retrato).map((n) => `${n * 100}%`); e.dataset.on = `${deFrente}${retrato}`; e.hidden = !deFrente; Object.assign(e.style, { left: ax, bottom: ay, width: al, height: aa }); }
      if (cab) { r.autoClear = false; r.clearDepth(); r.render(cabine!.cena, cabine!.camera); r.autoClear = true; }

      const n = Math.ceil(largada), txt = largada > 0 ? `${n > 3 ? 3 : n}|${m.unidade}` : largada > -0.8 ? (corrida ? `Vai|${nomeDuracao(voltas)}` : `Vai|Fase 1: alcance ${alvo.nome}`) : '';
      if (largada <= 0 && largada > -1) largada -= dt;
      const av = aviso.current; if (av && av.dataset.t !== txt) { av.dataset.t = txt; const [a, b] = txt.split('|'); av.replaceChildren(); if (a) { const h = document.createElement('b'), p = document.createElement('span'); h.textContent = a; p.textContent = b; av.append(h, p); } }
      por('dist', `${Math.max(0, Math.round(f.d))} m`); por('tempo', relogio(tempo)); por('municao', String(combate ? Math.floor(combate.municao) : ''));
      if (combate) { por('fase', `Fase ${combate.etapa} de 3`); por('meta', combate.etapa === 1 ? 'Chegue a menos de 50 m' : combate.etapa === 2 ? `Acerte ${combate.resta} foguete${combate.resta > 1 ? 's' : ''}` : 'Prenda: cole nele ou acerte mais um'); if (partes.defesa) { const p = combate.etapa === 3 ? 0 : combate.resta / combate.defesa; partes.defesa.style.transform = `scaleX(${p})`; } const bt = fogoRef.current; if (bt) { bt.dataset.on = String(combate.municao >= 1); bt.style.setProperty('--carga', String(combate.municao >= MUNICAO ? 1 : combate.municao % 1)); const n = bt.querySelector('b')!, s = String(Math.floor(combate.municao)); if (n.textContent !== s) n.textContent = s; } }
      else { const { volta, parte } = duracao.naVolta(andou), pos = posicao(rivais, andou); por('pos', String(pos)); por('volta', String(volta)); if (duracao.limite) { const falta = Math.ceil(duracao.resta(tempo)); por('resta', relogio(falta)); if (partes.resta) partes.resta.dataset.pouco = String(falta <= 30); } por('melhor', melhorVolta ? cronometro(melhorVolta) : '–');
        const noMapa = (k: string, u: number) => { const e = partes[k]; if (!e) return; const n = tracadoMapa.length, i = Math.floor(u * n) % n, [a, b] = tracadoMapa[i], [c, d] = tracadoMapa[(i + 1) % n], w = (u * n) % 1; e.setAttribute('transform', `translate(${(a + (c - a) * w).toFixed(2)} ${(b + (d - b) * w).toFixed(2)})`); }; noMapa('eu', parte); rivais.forEach((o, i) => noMapa(`r${i}`, duracao.naVolta(o.s).parte));
        if (t - placar > 250) { placar = t; const seg = (q?: Rival) => (q ? Math.abs(q.s - andou) / Math.max(12, vel) : 0), af = [...rivais].sort((a, b) => a.s - b.s), fr = af.find((q) => q.s > andou), tr = af.filter((q) => q.s <= andou).pop(); por('setor', mundo.setor(andou)); por('vao', fr ? `+${seg(fr).toFixed(1)} s` : `−${seg(tr).toFixed(1)} s`); if (partes.vao) partes.vao.dataset.lider = String(!fr); const linhas = [...rivais.map((o, i) => ({ nome: o.nome, s: o.s, css: EQUIPES[i].css })), { nome: nomes[0], s: andou, css: '#ffc93c' }].sort((a, b) => b.s - a.s); linhas.forEach((l, i) => { const e = partes[`l${i}`]; if (!e) return; const d = (l.s - andou) / Math.max(12, vel); e.dataset.eu = String(l.nome === nomes[0]); e.dataset.perto = String(Math.abs(i - linhas.findIndex((q) => q.nome === nomes[0])) < 2); e.style.setProperty('--cor', l.css); const txt = `${i + 1} ${l.nome}|${l.nome === nomes[0] ? '' : `${d > 0 ? '−' : '+'}${Math.abs(d).toFixed(1)}`}`; if (e.dataset.t !== txt) { e.dataset.t = txt; const [a, b] = txt.split('|'); e.children[0].textContent = a; e.children[1].textContent = b; } }); } }
      if (partes.forca) { partes.forca.style.transform = `scaleX(${vida / 100})`; partes.forca.dataset.pouco = String(vida < 70); }
      if (duelo) { if (partes.equil) { partes.equil.style.transform = `scaleX(${duelo.equil})`; partes.equil.dataset.pouco = String(duelo.equil < 0.5); } const bt = fogoRef.current; if (bt) { bt.dataset.on = String(duelo.recarga <= 0 && !duelo.tombo); bt.dataset.perto = String(!!duelo.vizinho(rivais, x)); } }
      if (duas && naCabine) eu?.painel?.({ mil: cx.mil, vel: kmh, giro: rpm, marcha: vai ? mc : 0, tanque: nitro, metros: andou, aviso: corrida ? `${posicao(rivais, andou)}º` : `${Math.round(vida)}%`, turbo, freio: freia });
      por('dano', `${Math.round(vida)}%`); por('kmh', String(kmh)); por('marcha', !vai ? 'N' : cx.marchas < 2 ? 'D' : String(mc));
      if (partes.troca) {
        const naMao = cambioRef.current && cx.marchas > 1, sinal = !vai || fimCena ? '' : cx.corta ? 'corte' : cx.dica > 0 ? 'suba' : cx.dica < 0 ? 'reduza' : '', q = partes.troca;
        if (q.dataset.sinal !== sinal) { q.dataset.sinal = sinal; if (palcoRef.current) palcoRef.current.dataset.dica = sinal === 'corte' ? 'suba' : sinal; }
        por('mc', !vai ? 'N' : cx.marchas < 2 ? 'D' : `${mc}ª`); por('rpm', `${(Math.round((rpm * cx.mil * 1000) / 100) * 100).toLocaleString('pt-BR')} rpm`); por('dica', sinal === 'corte' ? 'No limite: suba' : sinal === 'suba' ? 'Suba a marcha' : sinal === 'reduza' ? 'Reduza a marcha' : cx.marchas < 2 ? 'Tração direta' : naMao ? DICA_MARCHA : 'Automático');
        partes.leds.style.clipPath = `inset(0 ${(100 - Math.ceil(rpm * 14) / 14 * 100).toFixed(1)}% 0 0)`;
      }
      if (partes.agulha) { partes.agulha.style.transform = `rotate(${-120 + rpm * 240}deg)`; partes.agulha.parentElement!.dataset.alto = String(rpm > 0.86); } if (partes.nitro) partes.nitro.style.transform = `scaleX(${nitro})`; if (partes.vida) partes.vida.style.transform = `scaleX(${vida / 100})`;
      if (partes.alvo) partes.alvo.style.left = `${Math.max(3, Math.min(97, 8 + (f.d / 200) * 89))}%`; if (partes.cerco) { partes.cerco.parentElement!.dataset.on = String(cerco > 0.01 && !acabou); partes.cerco.style.transform = `scaleX(${cerco})`; }
      if (palcoRef.current) palcoRef.current.dataset.cena = String(algema >= 0);
      if (hud.current) { hud.current.dataset.turbo = String(turbo || embalo > 0); hud.current.dataset.mostrador = String(duas && naCabine && !!eu?.painel); hud.current.style.setProperty('--pressa', (turbo || embalo > 0 ? 1 : Math.max(0, pressa - 0.35) * 0.9).toFixed(2)); if (partes.serie) { const on = serie > 0 && !corrida; partes.serie.dataset.on = String(on); if (on) { por('finas', `×${serie}`); partes.janela.style.transform = `scaleX(${Math.max(0, serieT / 4.2)})`; } } if (partes.deriva) { partes.deriva.dataset.on = String(carga > 0.05); partes.deriva.dataset.cheia = String(carga >= 0.45); partes.carga.style.transform = `scaleX(${carga})`; } hud.current.dataset.cabine = String(cab); hud.current.dataset.pouco = String(!corrida && vida < 30); }
    };

    const relogioLiso = criarRelogio();
    const loop = (t: number) => {
      const seg = relogioLiso((t - antes) / 1000), dt = Math.min(0.12, seg); antes = t;
      if (!quieto()) emPassos(seg, (d) => { if (!acabou) passo(d); });
      if (!emPausa()) desenhar(t, document.hidden ? 0 : dt);
      quadro = requestAnimationFrame(loop);
    };
    quadro = requestAnimationFrame(loop);
    return () => { soltaPausa(); marchaRef.current = () => {}; vivo = false; cancelAnimationFrame(quadro); semReflexo(); cabine?.fechar(); bracos?.fechar(); mundo.fim(); palco.fechar(); motor.parar(); pista?.parar(); bracoFora?.fechar(); acao.current = { gesto: () => {}, buzina: () => {}, sirene: () => {}, alternar: () => {}, foguete: () => {} }; palcoEl.removeEventListener('pointermove', mexe); palcoEl.removeEventListener('pointerdown', aperta); window.removeEventListener('pointerup', larga); palcoEl.removeEventListener('wheel', roda); palcoEl.removeEventListener('contextmenu', menu); palcoEl.removeEventListener('pointerleave', saiu); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', soltar); document.removeEventListener('visibilitychange', oculto); };
    // O carro só muda no menu; `run` reinicia a pista.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, run]);

  const segurar = (k: 'esq' | 'dir' | 'nitro' | 'freio' | 'gas') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); comando.current[k] = true; },
    onPointerUp: () => { comando.current[k] = false; },
    onPointerCancel: () => { comando.current[k] = false; },
    onLostPointerCapture: () => { comando.current[k] = false; },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  // Direcional do toque: uma peça só, para o polegar deslizar de um lado ao outro sem levantar.
  const vira = (e: React.PointerEvent<HTMLDivElement>, ativo: boolean) => { const b = e.currentTarget.getBoundingClientRect(), dir = e.clientX > b.left + b.width / 2; comando.current.esq = ativo && !dir; comando.current.dir = ativo && dir; e.currentTarget.dataset.lado = ativo ? (dir ? 'dir' : 'esq') : ''; if (ativo) mouse.current.on = false; };
  const certo = <i className="gg-certo" aria-hidden><Check size={13} strokeWidth={3.5} /></i>;
  const Estrelas = ({ n, size = 16 }: { n: number; size?: number }) => <span className="pg-stars" aria-label={`${n} de 3 estrelas`}>{[0, 1, 2].map((i) => <Star key={i} size={size} data-on={i < n} />)}</span>;

  // Jogador 2 escolhe qualquer veículo, só não a cor do jogador 1. O primeiro mostrado é da mesma categoria.
  const comps = motos ? MOTOS : CARROS, opcoes2 = (corrida ? comps : []).flatMap((q, i) => q.cores.map((_, cor) => ({ i, cor }))).filter((q) => !mesmaCor(comps[q.i].cores[q.cor].nome, comps[classe].cores[pintura].nome)), seg = (escolha2 && (opcoes2.find((q) => q.i === escolha2.i && q.cor === escolha2.cor) ?? opcoes2.find((q) => q.i === escolha2.i))) || opcoes2.find((q) => q.i !== classe && comps[q.i].categoria === comps[classe].categoria) || opcoes2.find((q) => q.i === classe) || opcoes2[0];
  const campoNome = (i: 0 | 1) => <label className="gg-nome"><span>{corrida && dupla ? `Nome do jogador ${i + 1}` : 'Seu nome'}</span><input type="text" value={digitado[i]} maxLength={MAX_NOME} placeholder={corrida && dupla ? `Jogador ${i + 1}` : 'Escreva aqui'} autoComplete="off" spellCheck={false} onChange={(e) => { const v = [...digitado] as [string, string]; v[i] = e.target.value; setDigitado(v); guardarNomes(v); }} /></label>;
  /** O certo sobre a cor precisa aparecer tanto na pintura clara quanto na escura. */
  const marcaCor = (hex: number) => <Check size={15} strokeWidth={4} aria-hidden style={{ color: ((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11 > 140 ? '#10141a' : '#fff' }} />;
  const opcoes = <V extends string | number | boolean>(nome: string, titulo: string, lista: readonly (readonly [V, string])[], atual: V, muda: (v: V) => void, trava = false) => (
    <fieldset disabled={trava}><legend>{titulo}</legend><div>{lista.map(([n, texto]) => <label key={texto} data-on={atual === n}><input type="radio" name={nome} checked={atual === n} onChange={() => muda(n)} />{atual === n && <Check size={15} strokeWidth={3.5} aria-hidden />}{texto}</label>)}</div></fieldset>
  );
  if (fase === null && corrida && abertura) return <Abertura arte={capa} titulo={motos ? 'Feijó Street Racing, Acre, Brasil' : 'Feijó: Circuito da Capital, Etapa Prefeitura'} comecar={() => { play('sucesso'); setAbertura(false); }} />;
  if (fase === null) {
    const lista = corrida ? PROVAS : MISSOES, m = lista[circuito], frota: { id: string; tipo: string; nome: string; dica: string; src: string; giro: number; nitro: number; max: number }[] = corrida ? comps.map((q, i) => ({ ...q, src: fotoDe(q.id, i === classe ? pintura : 0) })) : [...VEICULOS], qual = corrida ? classe : carroEscolhido, v = frota[qual], dois = corrida && dupla, doSegundo = dois && vez === 1, /** Enquanto o jogador 1 escolhe, o lado do 2 fica como estava. */ outro2 = vez ? seg : escolha2, escolherDe = (j: 0 | 1, i: number) => { amostra(frota[i].id); if (j) setEscolha2({ i, cor: 0 }); else if (corrida) trocarClasse(i); else escolher(i); }, trocar = (i: number) => escolherDe(doSegundo ? 1 : 0, i), confirmar = () => { play('sucesso'); setEscolha2({ i: seg.i, cor: seg.cor }); setVez(1); }, passar = (n: number, j: 0 | 1 = 0) => { if (dois && j !== vez) return; escolherDe(j, ((j ? seg.i : qual) + n + frota.length) % frota.length); }, misto = doSegundo && comps[seg.i].categoria !== comps[classe].categoria, pontos = marcas.reduce((t, q) => t + (q ? PONTOS[q.pos - 1] : 0), 0);
    const faixa = (n: number, de: number, ate: number) => Math.round(28 + ((n - de) / (ate - de)) * 72);
    const dados: [string, number, string?][] = [['Velocidade', corrida ? faixa(comps[classe].max, 0, 330) : faixa(VEICULOS[carroEscolhido].max, 60, 215), `${corrida ? comps[classe].max : VEICULOS[carroEscolhido].max} km/h`], ['Curva', faixa(v.giro, 0.75, 1.2)], ['Turbo', faixa(v.nitro, 0.6, 1.45)]];
    const duasRodas = motos || v.id === 'moto', marchas = caixaDe(v.id).marchas, resumo = !corrida ? `${v.nome}, ${m.unidade}` : dois && !vez ? `${v.nome}, cor ${comps[classe].cores[pintura].nome.toLowerCase()}` : `${dois ? `${v.nome} contra ${comps[seg.i].nome}` : `${v.nome}, ${m.unidade}`}, ${nomeDuracao(voltas)}, nível ${DIFICULDADE[nivel].nome.toLowerCase()}`;
    return (
      <div className="gg" onChange={(e) => { const q = e.target as unknown as HTMLInputElement; if (q.type === 'radio' && q.name !== 'veiculo') play('escolher'); }}>
        <div className="gg-topo">
          <div className="gg-modos" role="radiogroup" aria-label="Modo de jogo">
            {([['corrida', 'Corrida de carros', Car], ['motos', 'Corrida de motos', Bike], ['perseguicao', 'Perseguição', Siren]] as const).map(([k, nome, Icone]) => (
              <label key={k} data-on={modo === k}><input type="radio" name="modo" checked={modo === k} onChange={() => trocarModo(k)} /><Icone size={18} aria-hidden /><span>{nome}</span></label>
            ))}
          </div>
          <p className="gg-pontos">{corrida ? <><Trophy size={18} aria-hidden /><b>{pontos}</b> de {PROVAS.length * PONTOS[0]} pontos</> : <><Star size={18} aria-hidden /><b>{estrelas.reduce((t, n) => t + (n || 0), 0)}</b> de {MISSOES.length * 3} estrelas</>}<button type="button" className="gg-como" onClick={() => ajudaRef.current?.showModal()}><CircleHelp size={18} aria-hidden />Como jogar</button></p>
        </div>

        <section className="gg-palco" data-corrida={corrida} data-noite={CENARIOS[m.cena].noite > 0.4} aria-label="Veículo escolhido">
          {dois ? <img key={`${modo}${circuito}`} className="gg-fundo" src={paisagem(circuito)} alt="" /> : <div className="gg-garagem" data-duas={duasRodas}><div>
            <img src={duasRodas ? garagemMoto : garagemCarro} alt="" /><img key={`${modo}${circuito}`} className="gg-telao" src={corrida ? paisagem(circuito) : CENARIOS[m.cena].fundo} alt="" />
            <img key={v.src} className="gg-veiculo" src={v.src} alt={v.nome} />{corrida && <img className="gg-piloto" src={naPista} alt="Franc D'nis de braços cruzados ao lado do veículo" />}
          </div></div>}
          {dois && <img className="gg-franc" src={retrato} alt="Franc D'nis de braços abertos, com os polegares para cima" />}
          <header><small>{corrida ? m.nome : `${TEMPO[m.cena]}, ${MISSOES[circuito].cidade}`}</small><h2>{m.unidade}</h2><p>{corrida ? `${emCopa ? `Copa de ${CORRIDAS} corridas, ` : ''}${nomeDuracao(voltas)}, ${dupla ? 'dois jogadores e cinco rivais' : 'cinco rivais'}` : `${m.nome}. Alvo: ${alvoDa(circuito).nome.slice(2)}`}</p></header>
          {dois ? <div className="gg-par">{([[0, classe, pintura], [1, outro2?.i, outro2?.cor]] as const).map(([i, n, tom]) => { const q = n === undefined ? null : comps[n], cor = tom ?? 0, meu = vez === i; return (
            <section key={i} data-on={meu} data-j={i + 1} aria-label={nomes[i]}>
              {q ? <img key={`${q.id}${cor}`} src={fotoDe(q.id, cor)} alt={`${q.nome}, ${q.cores[cor].nome}`} /> : <p className="gg-espera">Primeiro {nomes[0]} escolhe. Depois é a vez de {nomes[1]}.</p>}
              <b className="gg-turno">{meu ? 'Escolhendo agora' : i ? 'Aguarde a vez' : 'Escolhido'}</b>
              {meu && <><button type="button" className="gg-lado" data-lado="-1" aria-label={`${nomes[i]}: veículo anterior`} onClick={() => passar(-1, i)}><ChevronLeft size={26} /></button><button type="button" className="gg-lado" data-lado="1" aria-label={`${nomes[i]}: próximo veículo`} onClick={() => passar(1, i)}><ChevronRight size={26} /></button></>}
              <div className="gg-meu">
                {campoNome(i)}
                {q && <p><b>{q.nome}</b><small>{q.max} km/h. {i ? 'W acelera' : 'Seta para cima acelera'}</small></p>}
                {q && <div className="gg-fecha"><fieldset className="gg-cores" disabled={!meu}><legend className="sr-only">Cor</legend>{q.cores.map((c, k) => { const ocupada = i === 1 && meu && mesmaCor(c.nome, comps[classe].cores[pintura].nome); return <label key={c.nome} data-on={k === cor} data-off={ocupada} title={ocupada ? `${c.nome}: ${nomes[0]} já escolheu essa cor` : c.nome}><input type="radio" name={`pintura${i}`} disabled={ocupada} checked={k === cor} onChange={() => (i ? setEscolha2({ i: seg.i, cor: k }) : setPintura(k))} /><i style={{ background: `#${c.hex.toString(16).padStart(6, '0')}` }} />{k === cor && marcaCor(c.hex)}<span className="sr-only">{c.nome}</span></label>; })}</fieldset>
                  {i === 0 && <button type="button" data-forte={meu} onClick={meu ? confirmar : () => { play('escolher'); setVez(0); }}>{meu ? 'Confirmar' : 'Trocar'}</button>}</div>}
              </div>
            </section>); })}</div> : <>
          <button type="button" className="gg-passa" data-lado="-1" aria-label="Veículo anterior" onClick={() => passar(-1)}><ChevronLeft size={26} /></button><button type="button" className="gg-passa" data-lado="1" aria-label="Próximo veículo" onClick={() => passar(1)}><ChevronRight size={26} /></button>
          <div className="gg-ficha">
            {corrida && campoNome(0)}
            <div><b>{v.nome}</b><small>{v.dica}{corrida ? `. Categoria: ${comps[classe].categoria}` : ''}</small></div>
            {corrida && <fieldset className="gg-cores"><legend className="sr-only">Cor</legend>{comps[classe].cores.map((q, i) => <label key={q.nome} data-on={i === pintura} title={q.nome}><input type="radio" name="pintura" checked={i === pintura} onChange={() => setPintura(i)} /><i style={{ background: `#${q.hex.toString(16).padStart(6, '0')}` }} />{i === pintura && marcaCor(q.hex)}<span className="sr-only">{q.nome}</span></label>)}</fieldset>}
            <dl>{dados.map(([nome, n, valor]) => <div key={nome}><dt>{valor ?? nome}{valor && <span className="sr-only"> de velocidade máxima</span>}</dt><dd><i style={{ transform: `scaleX(${n / 100})` }} /><span className="sr-only">{n} de 100</span></dd></div>)}</dl>
          </div></>}
        </section>

        <fieldset className="gg-frota" style={{ '--garagem': `url(${motos ? garagemMoto : garagemCarro})` } as React.CSSProperties} data-vez={dois ? vez + 1 : undefined}>
          <legend className="sr-only">{motos ? 'Escolha a moto ou a bicicleta' : corrida ? 'Escolha o carro' : 'Escolha a viatura'}</legend>
          {frota.map((q, i) => { const meu = doSegundo ? i === seg.i : i === qual; return <label key={q.id} data-on={meu} title={q.dica}><input type="radio" name="veiculo" checked={meu} onChange={() => trocar(i)} onClick={() => { if (meu) amostra(q.id); }} /><img src={q.src} alt="" />{!dois && <em>{q.tipo}</em>}<b>{q.nome}</b><small>{q.max} km/h</small>{meu && certo}{dois && <span className="gg-dono">{i === classe && <i data-j="1">1</i>}{i === outro2?.i && <i data-j="2">2</i>}</span>}</label>; })}
        </fieldset>

        <div className="gg-opcoes">
        <fieldset className="gg-pistas">
          <legend>{corrida ? 'Circuito' : 'Missão'}</legend>
          {corrida && <div className="gg-lugares">{([[FEIJO, 'Ruas de Feijó'], [0, 'Outras pistas']] as const).map(([i, t]) => <button key={t} type="button" aria-pressed={i === (circuito < FEIJO ? 0 : FEIJO)} onClick={() => { play('escolher'); setCircuito(i); }}>{t}</button>)}</div>}
          {lista.map((q, i) => corrida && i < FEIJO !== circuito < FEIJO ? null : (
            <label key={q.unidade} data-on={i === circuito}><input type="radio" name="circuito" checked={i === circuito} onChange={() => setCircuito(i)} />
              <img src={corrida ? paisagem(i) : CENARIOS[q.cena].fundo} alt="" /><span><b>{q.unidade.replace('CS ', '')}</b>{corrida ? <small>{marcas[i] ? `${marcas[i]!.pos}º lugar, ${cronometro(marcas[i]!.volta)}` : q.nome}</small> : <Estrelas n={estrelas[i] ?? 0} size={13} />}</span>{i === circuito && certo}
            </label>
          ))}
        </fieldset>

        <div className="gg-ajustes">
          {corrida && <>
            {opcoes('voltas', 'Duração da corrida', DURACOES, voltas, (n) => setVoltas(n))}
            {opcoes('nivel', 'Rivais', DIFICULDADE.map((q, i) => [i, q.nome] as const), nivel, (n) => setNivel(n))}
            {opcoes('copa', 'Competição', [[false, 'Corrida'], [true, 'Copa']], emCopa, (n) => setEmCopa(n))}
            {opcoes('jogadores', 'Jogadores', [[false, '1'], [true, '2']], dupla, (n) => { setVez(0); setEscolha2(null); setDupla(n); })}
          </>}
          {dois ? <p className="gg-nota">Os dois aceleram na mão: quem não segura o acelerador fica parado. As marchas trocam sozinhas.{misto ? ` Categorias diferentes: os dois correm no ritmo de ${nomes[0]}.` : ''}</p> : <>
            {opcoes('aceleracao', 'Aceleração', [[false, 'Auto'], [true, 'Manual']], gasNaMao, (n) => trocarManual.current(n), maoNaMarcha)}
            {opcoes('cambio', marchas < 2 ? 'Câmbio: sem marcha' : `Câmbio, ${marchas} marchas`, [[false, 'Auto'], [true, 'Manual']], cambio, (n) => trocarCambio.current(n), marchas < 2)}</>}
        </div>
        <button type="button" className="gg-ir" onClick={() => (dois && !vez ? confirmar() : comecar(circuito))}>{dois && !vez ? <ChevronRight size={24} aria-hidden /> : corrida ? <Flag size={24} aria-hidden /> : <Siren size={24} aria-hidden />}<span><b>{dois && !vez ? `Confirmar veículo de ${nomes[0]}` : corrida ? (emCopa ? 'Começar a copa' : 'Correr') : 'Iniciar perseguição'}</b><small>{resumo}</small></span></button>
        </div>

        <dialog ref={ajudaRef} className="gg-janela" aria-labelledby="gg-janela-titulo" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
          <header><h2 id="gg-janela-titulo">Como jogar</h2><button type="button" aria-label="Fechar" onClick={() => ajudaRef.current?.close()}><X size={22} /></button></header>
        <div className="gg-ajuda">
          {corrida
            ? <ul><li><b>Vácuo</b><span>Todos largam na mesma linha. Cole atrás de um rival para recarregar o turbo.</span></li>{motos && <li><b>Derrube</b><span>Emparelhe e empurre com o pé. Rival com o nome piscando vai te empurrar: saia, freie ou revide na hora, que ele cai direto.</span></li>}<li><b>Duração</b><span>Por voltas ou por tempo. Quando o relógio zera, a corrida termina na próxima passagem do líder pela linha.</span></li><li><b>Vitória</b><span>Vence quem cruzar a linha primeiro. Na copa, os pontos de quatro corridas se somam.</span></li><li><b>Curvas</b><span>Quem guia é você: sem virar, o veículo sai da pista e raspar na defensa tira velocidade. Na curva fechada, solte o turbo.</span></li><li><b>Batidas</b><span>Só pancada de rival tira força, e pouca: ela volta sozinha ou no reparo verde. {motos ? '' : 'Jogue o carro de lado para tirar um rival da pista.'}</span></li></ul>
            : <ul><li><b>1. Aproxime</b><span>Chegue a menos de 50 m. Ele joga tachinhas que furam o pneu.</span></li><li><b>2. Quebre a defesa</b><span>Acerte os foguetes de perto e cuidado com o gás.</span></li><li><b>3. Prenda</b><span>Cole nele ou acerte o último foguete. Só acaba se você prender ou a viatura quebrar.</span></li></ul>}
          <ul><li><b>Derrapagem</b><span>Vire segurando o freio. Ao soltar, o veículo sai embalado e ganha turbo.</span></li>{!corrida && <li><b>Finas</b><span>Passe rente aos carros, um atrás do outro: cada fina seguida rende mais turbo.</span></li>}</ul>
          <ul>
            {corrida && <li><b>Dois jogadores</b><span>Jogador 1: seta para cima acelera, para baixo freia, dos lados vira, Enter dá turbo{motos ? ', ponto empurra' : ''}. Jogador 2: W acelera, S freia, A e D viram, Espaço dá turbo{motos ? ', F empurra' : ''}. Vírgula e C trocam a visão, M e G fazem um gesto. Quem não acelera fica parado.</span></li>}
            <li><b>Mouse</b><span>Funciona como volante: no meio vai reto, para os lados vira. Botão esquerdo {motos ? 'empurra o rival' : corrida ? gasNaMao ? 'acelera' : 'solta o turbo' : 'lança o foguete'}, direito freia, {cambio ? 'a roda troca as marchas' : 'roda para cima dá turbo'}.</span></li>
            <li><b>Teclado</b><span>Setas ou A e D viram, {gasNaMao ? 'seta para cima acelera, Espaço solta o turbo' : 'Espaço solta o turbo'}, seta para baixo freia{motos ? ', F empurra o rival' : corrida ? '' : ', F lança o foguete, E liga a sirene'}, B faz um gesto, H buzina, C troca a câmera, T mostra ou esconde o placar completo, P pausa.</span></li>
            {motos && <li><b>Empinar</b><span>De vez em quando a moto empina ao arrancar ou soltar o turbo em linha reta. Quem vence comemora com manobras.</span></li>}
            <li><b>Câmeras</b><span>Dentro, Fora, Frente e Curva. Nas duas últimas, a janela embaixo mostra a pista adiante.</span></li>
            {cambio && <li><b>Marchas</b><span>X sobe e Z reduz, ou a roda do mouse. No celular, os botões Subir e Reduzir. Sem acelerar, o veículo para. Suba quando a barra ficar vermelha: na hora certa rende turbo. Se esquecer no limite, a próxima marcha entra sozinha.</span></li>}
            <li><b>Celular</b><span>Deslize o polegar entre as setas da tela.</span></li>
          </ul>
        </div>
        <details className="gg-creditos">
          <summary>Créditos dos veículos e cenários</summary>
          <p>Modelos 3D adaptados para o jogo, sob licença <a href={LICENCA} target="_blank" rel="noreferrer">Creative Commons Atribuição</a>. Céus panorâmicos do <a href="https://polyhaven.com" target="_blank" rel="noreferrer">Poly Haven</a>.</p>
          <ul>{CREDITOS.map((q) => <li key={q.url}><a href={q.url} target="_blank" rel="noreferrer">{q.obra}</a>, por {q.autor}</li>)}</ul>
        </details>
        </dialog>
      </div>
    );
  }

  const fechou = !!copa && acabouCopa(copa), tabelaCopa = copa && copa.corrida > 0 ? classificacao(copa) : [], humano = (n: string) => n === nomes[0] || (dupla && n === nomes[1]);
  const painelFim = fim && (
    <div className="pg-over" role="alertdialog" aria-label={corrida ? 'Fim da corrida' : 'Fim da missão'}>
      <div data-copa={tabelaCopa.length > 0}>
        {fim.venceu && !dupla && !fechou && <Estrelas n={fim.estrelas} size={40} />}
        {fechou && <Trophy size={44} className="pc-taca" aria-hidden />}
        <h2>{fim.fora && !fechou ? (nomes[0] === 'Você' ? 'Você perdeu' : `${nomes[0]}, você perdeu`) : fechou ? (humano(tabelaCopa[0].nome) ? `${tabelaCopa[0].nome} venceu a copa` : `${tabelaCopa[0].nome} levou a copa`) : fim.corrida ? (dupla ? (fim.corrida.linhas.find((l) => l.eu)!.tempo >= FORA ? 'Nenhum dos dois chegou' : `${fim.corrida.linhas.find((l) => l.eu)!.nome} ganhou o duelo`) : fim.corrida.linhas[0].eu ? (nomes[0] === 'Você' ? 'Vitória' : `Vitória de ${nomes[0]}`) : fim.venceu ? 'No pódio' : 'Fim da corrida') : fim.venceu ? 'Missão completa' : 'Fim da missão'}</h2>
        <p>{fim.motivo}</p>
        {fim.corrida && <div className="pc-placares">
          <ol className="pc-final">{fim.corrida.linhas.map((l, i) => <li key={l.nome} data-eu={l.eu}><b>{i + 1}º</b><span>{l.nome}</span><em>{l.tempo >= FORA ? 'Fora' : cronometro(l.tempo)}</em></li>)}</ol>
          {tabelaCopa.length > 0 && <ol className="pc-final" aria-label="Pontos da copa">{tabelaCopa.map((l, i) => <li key={l.nome} data-eu={humano(l.nome)}><b>{i + 1}º</b><span>{l.nome}</span><em>{l.pontos} pts</em></li>)}</ol>}
        </div>}
        {fim.corrida && <p>{copa ? `Copa: corrida ${copa.corrida} de ${CORRIDAS}. ` : ''}{fim.corrida.volta > 0 && fim.corrida.volta < 5999 ? `Melhor volta: ${cronometro(fim.corrida.volta)}${fim.corrida.recorde ? ', novo recorde' : ''}` : ''}</p>}
        {copa ? !fechou && <button type="button" autoFocus onClick={() => comecar((fase + 1) % PROVAS.length, true)}>Próxima corrida da copa</button> : (fim.venceu || dupla) && fase < (corrida ? PROVAS : MISSOES).length - 1 && <button type="button" autoFocus onClick={() => comecar(fase + 1)}>{corrida ? 'Próximo circuito' : 'Próxima missão'}</button>}
        {(!copa || fechou) && <button type="button" onClick={() => comecar(fechou ? circuito : fase)}><RotateCcw size={18} aria-hidden />{fechou ? 'Nova copa' : 'Repetir'}</button>}
        <button type="button" onClick={() => setFase(null)}>{copa && !fechou ? 'Sair da copa' : corrida ? 'Ver circuitos' : 'Ver missões'}</button>
      </div>
    </div>
  );
  if (corrida && dupla) {
    const um = { moto: motos, q: comps[classe], cor: pintura } as Escolha, dois = { moto: motos, q: comps[seg.i], cor: seg.cor } as Escolha;
    return <CorridaDupla key={run} fase={fase} voltas={voltas} nivel={nivel} escolhas={[um, dois]} nomes={nomes} aoFim={(linhas, volta) => { fecharCorrida(linhas); const eu = linhas.filter((l) => l.eu); setFim({ venceu: linhas[0].eu, estrelas: 0, motivo: eu.map((l) => `${l.nome}: ${l.tempo >= FORA ? 'fora da corrida' : `${linhas.indexOf(l) + 1}º lugar`}`).join('. ') + '.', corrida: { linhas, volta, recorde: false } }); }}>{painelFim}</CorridaDupla>;
  }

  const caixa = caixaDe(corrida ? (motos ? MOTOS : CARROS)[classe].id : VEICULOS[carroEscolhido].id), escala = caixa.mil || 10, naMao = cambio && caixa.marchas > 1;
  return (
    <div className="pg-stage" ref={palcoRef} data-limpa={limpa}>
      <canvas key={run} ref={canvas} aria-label="Pista: a viatura segue o veículo em fuga" />
      <div className="pc-gas" ref={gasRef} aria-hidden />
      <div className="pg-adiante" ref={adianteRef} hidden aria-hidden><span>Adiante</span></div>
      <div className="pg-aviso" ref={aviso} aria-live="polite" />
      {(!pronto || erro) && <div className="pg-carrega" role="status" data-capa={corrida} style={corrida ? { backgroundImage: `url(${capa})` } : undefined}>{erro ? 'Este aparelho não conseguiu abrir o jogo em 3D.' : motos ? 'Preparando as motos…' : corrida ? 'Preparando os carros…' : 'Preparando a viatura…'}</div>}
      <div className="pc-hud" ref={hud}>
        <div className="pc-linhas" aria-hidden />
        {corrida ? <>
          <div className="pc-tabela">
            <dl><div><dt>Pos</dt><dd><b data-k="pos" />/6</dd></div><div><dt>Volta</dt><dd><b data-k="volta" />{voltas > 0 && `/${voltas}`}</dd></div>{voltas < 0 && <div><dt>Falta</dt><dd><b data-k="resta" /></dd></div>}</dl>
            <p>Melhor volta<b data-k="melhor" /></p><p>Tempo<b data-k="tempo" /></p>
            <ol>{[0, 1, 2, 3, 4, 5].map((i) => <li key={i} data-k={`l${i}`}><span /><small /></li>)}</ol>
          </div>
          <div className="pc-mapa">
            <svg viewBox="0 0 100 100" role="img" aria-label="Mapa da pista"><polygon points={mapa(fase).map((q) => q.map((n) => n.toFixed(1)).join()).join(' ')} /><polygon points={mapa(fase).map((q) => q.map((n) => n.toFixed(1)).join()).join(' ')} />{EQUIPES.map((q, i) => <circle key={q.numero} data-k={`r${i}`} r="3.4" fill={q.css} />)}<circle data-k="eu" r="4.8" /></svg>
            <b data-k="vao" /><small data-k="setor" />
          </div>
          <div className="pc-equil"><span>Força</span><i><u data-k="forca" /></i>{motos && <><span>Equilíbrio</span><i><u data-k="equil" /></i></>}</div>
        </> : <>
          <div className="pc-topo">
            <span className="pc-tempo">Tempo<b data-k="tempo" /></span>
            <div className="pc-rota"><i><Siren size={14} aria-hidden /></i><i className="pc-alvo" data-k="alvo">{alvoDa(fase).tipo === 'moto' ? <Bike size={15} aria-hidden /> : <Car size={14} aria-hidden />}</i><b data-k="dist" /></div>
            <span className="pc-dano">Viatura<b data-k="dano" /><i><u data-k="vida" /></i></span>
          </div>
          <div className="pc-fase"><b data-k="fase" /><span data-k="meta" /><i><u data-k="defesa" /></i></div>
          <div className="pc-cerco" data-on="false"><span>Fechando o cerco</span><i><u data-k="cerco" /></i></div>
        </>}
        {!corrida && <div className="pc-serie" data-k="serie" data-on="false"><b data-k="finas" /><span>Finas seguidas</span><i><u data-k="janela" /></i></div>}
        <div className="pc-deriva" data-k="deriva" data-on="false"><span>Derrapagem</span><i><u data-k="carga" /></i></div>
        {caixa.marchas > 0 && <div className="pc-troca" data-k="troca" data-sinal=""><i><u data-k="leds" /></i><p><b data-k="mc" /><span data-k="rpm" /><em data-k="dica" /></p></div>}
        <div className="pc-painel">
          <svg viewBox="0 0 160 160" aria-hidden>
            <circle cx="80" cy="80" r="77" /><path className="pc-aro" d={arco(0, 0.8)} /><path className="pc-aro pc-quente" d={arco(0.8, 1)} />
            {Array.from({ length: escala + 1 }, (_, i) => { const a = ((-210 + (i * 240) / escala) * Math.PI) / 180; return <g key={i} data-alto={i > escala * 0.78}><line x1={80 + Math.cos(a) * 68} y1={80 + Math.sin(a) * 68} x2={80 + Math.cos(a) * 60} y2={80 + Math.sin(a) * 60} /><text x={80 + Math.cos(a) * 50} y={80 + Math.sin(a) * 50}>{i}</text></g>; })}
            <polygon data-k="agulha" points="78.6,80 80,13 81.4,80" />
          </svg>
          <b data-k="kmh" /><small>km/h</small><em data-k="marcha" /><i className="pc-nitro"><u data-k="nitro" /></i>
        </div>
      </div>
      <p className="pc-recado" ref={recadoRef} data-on="false" role="status" />
      {!fim && (
        <div className="pg-pad">
          <div className="pg-leme" role="group" aria-label="Direção" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); vira(e, true); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) vira(e, true); }} onPointerUp={(e) => vira(e, false)} onPointerCancel={(e) => vira(e, false)} onLostPointerCapture={(e) => vira(e, false)} onContextMenu={(e) => e.preventDefault()}>
            <button type="button" tabIndex={-1} aria-label="Virar para a esquerda"><ChevronLeft size={38} /></button><button type="button" tabIndex={-1} aria-label="Virar para a direita"><ChevronRight size={38} /></button>
          </div>
          {naMao && <div className="pg-marcha" role="group" aria-label="Marchas">{([[1, 'Subir a marcha', Plus], [-1, 'Reduzir a marcha', Minus]] as const).map(([s, nome, Icone]) => <button key={s} type="button" data-s={s} aria-label={nome} onPointerDown={(e) => { e.preventDefault(); marchaRef.current(s); }} onClick={(e) => { if (e.detail === 0) marchaRef.current(s); }} onContextMenu={(e) => e.preventDefault()}><Icone size={26} /><small>{s > 0 ? 'Subir' : 'Reduzir'}<kbd>{s > 0 ? 'X' : 'Z'}</kbd></small></button>)}</div>}
          {!corrida && <button type="button" ref={fogoRef} className="pg-fogo" aria-label="Lançar foguete" onPointerDown={(e) => { e.preventDefault(); acao.current.foguete(); }} onClick={(e) => { if (e.detail === 0) acao.current.foguete(); }} onContextMenu={(e) => e.preventDefault()}><Rocket size={34} /><b>3</b></button>}
          {motos && <button type="button" ref={fogoRef} className="pg-fogo pg-chute" aria-label="Empurrar o rival ao lado" onPointerDown={(e) => { e.preventDefault(); acao.current.foguete(); }} onClick={(e) => { if (e.detail === 0) acao.current.foguete(); }} onContextMenu={(e) => e.preventDefault()}><Footprints size={34} /></button>}
          <div className="pg-mini" data-aberto={mais || !limpa}>
            <button type="button" disabled={maoNaMarcha} aria-label={gasNaMao ? 'Aceleração manual. Trocar para automática' : 'Aceleração automática. Trocar para manual'} onPointerDown={(e) => { e.preventDefault(); trocarManual.current(!manual); }} onClick={(e) => { if (e.detail === 0) trocarManual.current(!manual); }} onContextMenu={(e) => e.preventDefault()}><Gauge size={21} /><small>{gasNaMao ? 'Gás mão' : 'Gás auto'}</small></button>
            {caixa.marchas > 1 && <button type="button" aria-label={cambio ? 'Câmbio manual. Trocar para automático' : 'Câmbio automático. Trocar para manual'} onPointerDown={(e) => { e.preventDefault(); trocarCambio.current(!cambio); }} onClick={(e) => { if (e.detail === 0) trocarCambio.current(!cambio); }} onContextMenu={(e) => e.preventDefault()}><Alavanca /><small>{cambio ? 'Câmbio M' : 'Câmbio A'}</small></button>}
            {<button type="button" aria-label={`Câmera: ${VISOES[visao][1]}. Trocar`} onPointerDown={(e) => { e.preventDefault(); trocarVisao.current(); }} onClick={(e) => { if (e.detail === 0) trocarVisao.current(); }} onContextMenu={(e) => e.preventDefault()}><Eye size={22} /><small>{VISOES[visao][1]}</small></button>}
            <button type="button" aria-label="Fazer um gesto" onPointerDown={(e) => { e.preventDefault(); acao.current.gesto(); }} onClick={(e) => { if (e.detail === 0) acao.current.gesto(); }} onContextMenu={(e) => e.preventDefault()}><Hand size={21} /><small>Gesto</small></button>
            <button type="button" aria-label="Buzinar" onPointerDown={() => acao.current.buzina()} onContextMenu={(e) => e.preventDefault()}><Megaphone size={22} /></button>
            {!corrida && <>
            <button type="button" aria-label={`Trocar o toque da sirene. Agora: ${SIRENES[toque]}`} onPointerDown={(e) => { e.preventDefault(); trocarSirene.current(); }} onClick={(e) => { if (e.detail === 0) trocarSirene.current(); }} onContextMenu={(e) => e.preventDefault()}><Music2 size={20} /><small>{['Longa', 'Rápida', '2 tons'][toque]}</small></button>
            <button type="button" className="pc-sirene" aria-pressed={ligada} aria-label={ligada ? 'Desligar a sirene' : 'Ligar a sirene'} onPointerDown={(e) => { e.preventDefault(); acao.current.alternar(); }} onClick={(e) => { if (e.detail === 0) acao.current.alternar(); }} onContextMenu={(e) => e.preventDefault()}><Siren size={26} /><small>{ligada ? 'Ligada' : 'Desligada'}</small></button>
            </>}
            <button type="button" aria-label={limpa ? 'Mostrar o placar completo' : 'Deixar a tela limpa'} onPointerDown={(e) => { e.preventDefault(); trocarPlacar.current(); }} onClick={(e) => { if (e.detail === 0) trocarPlacar.current(); }} onContextMenu={(e) => e.preventDefault()}><ListOrdered size={21} /><small>{limpa ? 'Placar' : 'Limpar'}</small></button>
            {limpa && <button type="button" className="pg-mais" aria-expanded={mais} aria-label={mais ? 'Fechar as opções' : 'Abrir as opções'} onPointerDown={(e) => { e.preventDefault(); setMais(!mais); }} onClick={(e) => { if (e.detail === 0) setMais(!mais); }} onContextMenu={(e) => e.preventDefault()}>{mais ? <X size={20} /> : <Ellipsis size={22} />}</button>}
          </div>
          {gasNaMao && <button type="button" className="pg-gas" aria-label="Acelerar" {...segurar('gas')}><ChevronsUp size={34} /></button>}
          <button type="button" className="pg-freio" aria-label="Freio" {...segurar('freio')}><OctagonMinus size={28} /></button>
          <button type="button" className="pg-nitro" aria-label="Turbo" {...segurar('nitro')}><Zap size={30} /></button>
        </div>
      )}
      {painelFim}
    </div>
  );
}
