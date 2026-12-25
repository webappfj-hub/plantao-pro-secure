import { useEffect, useRef, useState } from 'react';
import { Bike, Car, ChevronLeft, ChevronRight, ChevronsUp, Gauge, Eye, Megaphone, Music2, Flag, OctagonMinus, Rocket, RotateCcw, Siren, Star, Trophy, Zap } from 'lucide-react';
import caminhonete from '@/assets/jogos2/of-caminhonete.webp';
import van from '@/assets/jogos2/of-van.webp';
import suv from '@/assets/jogos2/of-suv.webp';
import motoEsporte from '@/assets/jogos2/mt-esporte.webp';
import motoNaked from '@/assets/jogos2/mt-naked.webp';
import motoRua from '@/assets/jogos2/mt-rua.webp';
import motoEletrica from '@/assets/jogos2/mt-eletrica.webp';
import motoPolicia from '@/assets/jogos2/mt-policia.webp';
import { CENARIOS, type CenarioId } from './cenarios';
import { T, criarPalco, pintar } from './tres';
import { montarMundo, type Local } from './mundo3d';
import { carregarCarro, reflexos, type Carro, type Modelo } from './carros3d';
import { criarCabine } from './cabine';
import { carregarMoto, type ModeloMoto } from './motos3d';
import { emPe, type Quem } from './piloto';
import { ABORDAGEM, FECHA, criarPrisao } from './prisao3d';
import { criarCao, prepararCao } from './cao3d';
import { AGENTES, FUGITIVOS, criarAgente, criarFugitivo } from './personagens';
import { play } from './sfx';
import { BEIRA, ELETRICA, FAIXA, guiarTransito, MOTO, novoVeic, type Obra, type Veic } from './transito';
import { SIRENES, criarMotor } from './motor';
import { criarCombate, MUNICAO, type Evento } from './combate';
import { criarEfeitos } from './efeitos3d';
import { cronometro, EQUIPES, guiarRivais, largar, LINHA, naVolta, PONTOS, posicao, relogio, tabela, tracado, VOLTA, VOLTAS, type Rival } from './circuito';

/** Uma missão por unidade socioeducativa do Acre, cada uma com cenário próprio. */
const MISSOES: { unidade: string; nome: string; cena: CenarioId; lados: Local['lados']; transito: number; vel: number; curva: number }[] = [
  { unidade: 'CS Feijó', nome: 'Saída de Feijó à noite', cena: 'noite', lados: 'vila', transito: 1.5, vel: 34, curva: 0.5 },
  { unidade: 'CS Brasiléia', nome: 'Estrada da fronteira', cena: 'dia', lados: 'mata', transito: 1.35, vel: 35, curva: 0.7 },
  { unidade: 'CS Purus', nome: 'Amanhecer em Sena Madureira', cena: 'amanhecer', lados: 'mata', transito: 1.2, vel: 36, curva: 1 },
  { unidade: 'CS Juruá', nome: 'Beira do rio em Cruzeiro do Sul', cena: 'rio', lados: 'vila', transito: 1.05, vel: 37, curva: 0.8 },
  { unidade: 'CS Acre', nome: 'Entardecer em Rio Branco', cena: 'cidade', lados: 'cidade', transito: 1, vel: 38, curva: 0.7 },
  { unidade: 'CS Aquiri', nome: 'Ramal com chuva', cena: 'noite', lados: 'mata', transito: 0.95, vel: 39, curva: 1.3 },
  { unidade: 'CS Mocinha Magalhães', nome: 'Via Verde ao entardecer', cena: 'cidade', lados: 'cidade', transito: 0.9, vel: 40, curva: 1 },
  { unidade: 'CS Santa Juliana', nome: 'BR-364 ao pôr do sol', cena: 'rio', lados: 'mata', transito: 0.86, vel: 41, curva: 1.2 },
];

const VEICULOS = [
  { id: 'caminhonete', nome: 'Caminhonete', dica: 'Equilibrada', src: caminhonete, corte: 0.8, lant: 0.48, extra: 0, giro: 1, nitro: 1 },
  { id: 'van', nome: 'Van de transporte', dica: 'Firme e com mais turbo', src: van, corte: 0.86, lant: 0.56, extra: -0.8, giro: 0.86, nitro: 1.45 },
  { id: 'suv', nome: 'Utilitário', dica: 'Mais rápido, turbo curto', src: suv, corte: 0.81, lant: 0.455, extra: 1.4, giro: 1.12, nitro: 0.8 },
  { id: 'moto', nome: 'Moto oficial', dica: 'Passa em qualquer vão', src: motoPolicia, corte: 0, lant: 0, extra: 2, giro: 1.2, nitro: 0.9 },
] as const;
/** Motos de corrida. `esc` é a velocidade em relação aos carros; todos correm na mesma classe. */
const MOTOS: { id: ModeloMoto; nome: string; dica: string; src: string; esc: number; extra: number; giro: number; nitro: number; som: number }[] = [
  { id: 'esporte', nome: 'Esportiva 650', dica: 'Carenada de pista, a mais rápida', src: motoEsporte, esc: 1.2, extra: 0, giro: 1.14, nitro: 1, som: 1.9 },
  { id: 'naked', nome: 'Naked 650', dica: 'Quatro cilindros, ágil na curva', src: motoNaked, esc: 1.1, extra: 0, giro: 1.12, nitro: 1, som: 1.75 },
  { id: 'rua', nome: 'Urbana 160', dica: 'Baixa cilindrada, leve e fácil', src: motoRua, esc: 0.88, extra: 0, giro: 1.18, nitro: 1.1, som: 1.4 },
  { id: 'eletrica', nome: 'Bicicleta elétrica', dica: 'Devagar, disputa no detalhe', src: motoEletrica, esc: 0.56, extra: 0, giro: 1.05, nitro: 1.3, som: 2.3 },
];
const TEMPO: Record<CenarioId, string> = { noite: 'À noite, com chuva', dia: 'De dia, pista seca', amanhecer: 'Ao amanhecer', rio: 'Ao pôr do sol', cidade: 'Ao entardecer' };
type Modo = 'perseguicao' | 'corrida' | 'motos';
/** Quem foge muda a cada missão. */
const ALVOS = [{ tipo: 'sedan', nome: 'o sedã vermelho' }, { tipo: 'moto', nome: 'a moto preta' }, { tipo: 'hatch', nome: 'o hatch vermelho' }] as const;
const alvoDa = (k: number) => ALVOS[k % 3], fugitivoDa = (k: number) => FUGITIVOS[[0, 3, 5, 1, 4, 2][k % 6]];
/** Gente do trânsito: adultos na moto e, na bicicleta elétrica, adolescentes e adultos. Todos de capacete. */
const NA_MOTO: Quem[] = [{ corpo: 'camisa', capacete: 0xc8202a, cores: { camisa: 0xe8e4da, calca: 0x2f3e58 } }, { corpo: 'moletom', capacete: 0x17181a, cores: { moletom: 0x2f3d2c, bermuda: 0x3b3f47 } }, { corpo: 'camisa', capacete: 0xf1f0ec, cores: { camisa: 0xd97a2b, calca: 0x23252b } }];
const NA_ELETRICA: Quem[] = [{ corpo: 'moletom', altura: 0.9, capacete: 0xffc22e, cores: { moletom: 0x2f6fb8, bermuda: 0x23252b } }, { corpo: 'camisa', capacete: 0xf1f0ec, cores: { camisa: 0x2f6a58, calca: 0x6b5f4c } }, { corpo: 'moletom', altura: 0.88, capacete: 0xe0508a, cores: { moletom: 0xe9e4dc, bermuda: 0x3c4a66 } }, { corpo: 'camisa', altura: 0.93, capacete: 0x2fae7a, cores: { camisa: 0xb23a48, calca: 0x2b3448 } }];

const KEY = 'plantaopro_perseguicao_v1', KEY_CARRO = 'plantaopro_perseguicao_carro', KEY_VISAO = 'plantaopro_perseguicao_visao', KEY_ACELERA = 'plantaopro_perseguicao_aceleracao', KEY_CORRIDA = 'plantaopro_corrida_v1', KEY_MODO = 'plantaopro_perseguicao_modo';
const chaveMarcas = (modo: Modo, classe: number) => (modo === 'motos' ? `${KEY_CORRIDA}_${MOTOS[classe].id}` : KEY_CORRIDA);
type Marca = { pos: number; volta: number } | null;
const lerMarcas = (chave: string): Marca[] => { try { return JSON.parse(localStorage.getItem(chave) || '[]'); } catch { return []; } };
const lerModo = (): Modo => { try { const v = localStorage.getItem(KEY_MODO); return v === 'corrida' || v === 'motos' ? v : 'perseguicao'; } catch { return 'perseguicao'; } };
const lerManual = () => { try { return localStorage.getItem(KEY_ACELERA) === 'manual'; } catch { return false; } };
const lerDentro = () => { try { return localStorage.getItem(KEY_VISAO) !== 'fora'; } catch { return true; } };
const ler = (): number[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const lerCarro = () => { try { return Math.max(0, VEICULOS.findIndex((v) => v.id === localStorage.getItem(KEY_CARRO))); } catch { return 0; } };

type Fim = { venceu: boolean; estrelas: number; motivo: string; corrida?: { linhas: ReturnType<typeof tabela>; volta: number; recorde: boolean } };
const AVISO = { tacha: 'Tachinhas na pista: troque de faixa', gas: 'Gás: segure firme, a visão vai fechar', bomba: 'Bomba: saia do círculo vermelho' } as const;

const SOLTO = { esq: false, dir: false, nitro: false, freio: false, gas: false, ultima: 0 };
const MEIA = 7.4; // três faixas e dois acostamentos
const LIMITE = 7; // a defensa
/** Pinturas do trânsito, multiplicadas pela luz da lataria. */
const TINTAS = {
  sedan: [[0.09, 0.1, 0.12], [0.86, 0.87, 0.88], [0.05, 0.13, 0.36]],
  hatch: [null, [0.05, 0.16, 0.38], [0.6, 0.52, 0.38], [0.08, 0.085, 0.095], [0.42, 0.05, 0.05], [0.07, 0.2, 0.15]],
  caminhao: [null, [0.9, 0.9, 0.9], [0.1, 0.24, 0.52]],
} satisfies Record<string, ([number, number, number] | null)[]>;

export function Perseguicao() {
  const [fase, setFase] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const [fim, setFim] = useState<Fim | null>(null);
  const [estrelas, setEstrelas] = useState<number[]>(ler);
  // Perseguição (três fases) ou corrida (voltas contra cinco rivais).
  const [modo, setModo] = useState(lerModo), [classe, setClasse] = useState(0), corrida = modo !== 'perseguicao', motos = modo === 'motos', [voltas, setVoltas] = useState<number>(VOLTAS[0]), [marcas, setMarcas] = useState<Marca[]>(() => lerMarcas(chaveMarcas(lerModo(), 0)));
  const trocarModo = (v: Modo) => { setModo(v); setMarcas(lerMarcas(chaveMarcas(v, classe))); try { localStorage.setItem(KEY_MODO, v); } catch { /* vale até fechar */ } };
  const trocarClasse = (i: number) => { setClasse(i); setMarcas(lerMarcas(chaveMarcas(modo, i))); };
  const [circuito, setCircuito] = useState(0);
  const gasRef = useRef<HTMLDivElement>(null), fogoRef = useRef<HTMLButtonElement>(null), palcoRef = useRef<HTMLDivElement>(null);
  // Mouse: a posição na tela é a posição na pista. Vale até alguém usar as setas.
  const mouse = useRef({ on: false, x: 0, turboAte: 0 });
  const aviso = useRef<HTMLDivElement>(null);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const comando = useRef({ ...SOLTO });
  const [toque, setToque] = useState(0);
  const acao = useRef<{ buzina: () => void; sirene: (n: number) => void; alternar: () => void; foguete: () => void }>({ buzina: () => {}, sirene: () => {}, alternar: () => {}, foguete: () => {} });
  const [ligada, setLigada] = useState(true);
  const recadoRef = useRef<HTMLParagraphElement>(null), toqueRef = useRef(0); toqueRef.current = toque;
  // De dentro da viatura, na visão de quem dirige, ou de fora.
  const [dentro, setDentro] = useState(lerDentro), dentroRef = useRef(dentro); dentroRef.current = dentro;
  // Aceleração automática (só dirigir) ou manual (segurar para acelerar).
  const [manual, setManual] = useState(lerManual), manualRef = useRef(manual); manualRef.current = manual;
  const trocarManual = useRef((_: boolean) => {});
  trocarManual.current = (v) => { setManual(v); manualRef.current = v; comando.current = { ...comando.current, gas: false, nitro: false, freio: false }; try { localStorage.setItem(KEY_ACELERA, v ? 'manual' : 'automatica'); } catch { /* vale até fechar */ } };
  const trocarVisao = useRef(() => {});
  trocarVisao.current = () => { setDentro(!dentro); try { localStorage.setItem(KEY_VISAO, dentro ? 'fora' : 'dentro'); } catch { /* vale até fechar */ } };
  const trocarSirene = useRef(() => {});
  trocarSirene.current = () => { const n = (toque + 1) % 3; setToque(n); acao.current.sirene(n); };
  const [carroEscolhido, setCarro] = useState(lerCarro);
  const escolher = (i: number) => { setCarro(i); try { localStorage.setItem(KEY_CARRO, VEICULOS[i].id); } catch { /* vale até fechar */ } };
  const comecar = (k: number) => { comando.current = { ...SOLTO }; setFim(null); setPronto(false); setToque(0); setLigada(!corrida); setCircuito(k); mouse.current = { on: false, x: 0, turboAte: 0 }; setFase(k); setRun((r) => r + 1); };

  useEffect(() => {
    if (fase === null) return;
    const cv = canvas.current!;
    const mt0 = motos ? MOTOS[classe] : null, esc = mt0?.esc ?? 1, ve = mt0 ?? VEICULOS[carroEscolhido], duas = ve.id === 'moto' || !!mt0, m = { ...MISSOES[fase], vel: MISSOES[fase].vel * esc, curva: MISSOES[fase].curva * (motos ? 1.35 : 1) }, alvo = alvoDa(fase), alvoMoto = !corrida && alvo.tipo === 'moto';
    let palco: ReturnType<typeof criarPalco>;
    try { palco = criarPalco(cv); } catch { setErro(true); return; }
    const { r, cena, camera } = palco;
    const mundo = montarMundo(cena, r, { cena: m.cena, chao: 'asfalto', meia: MEIA, lados: motos ? 'mata' : m.lados, rodovia: !motos, autodromo: motos, nome: m.unidade.replace('CS ', '') }), { cn, escuro } = mundo;
    const semReflexo = reflexos(r, cena, escuro ? 0.42 : 0.62), cabine = duas ? null : criarCabine(ve.id as (typeof VEICULOS)[0 | 1 | 2]['id'], escuro, !!cn.chuva, m.unidade); if (cabine) { cabine.cena.environment = cena.environment; cabine.cena.environmentIntensity = escuro ? 0.16 : 0.45; }
    const motor = criarMotor(mt0?.som ?? (duas ? 1.5 : 1));
    type Rodante = Omit<Carro, 'rodas'> & { rodas: { e: T.Object3D; w: T.Object3D; frente: boolean }[]; quem?: T.Mesh | null; painel?: ((vel: number, giro: number, marcha: number, pos: string) => void) | null };
    let vivo = true, eu: Rodante | null = null, alvoC: Rodante | null = null;
    // Quem aparece na abordagem: agente, parceiro, quem fugia e o cão.
    let gente: { agente: Awaited<ReturnType<typeof criarAgente>>; parceiro: Awaited<ReturnType<typeof criarAgente>>; fuga: Awaited<ReturnType<typeof criarFugitivo>>; cao: ReturnType<typeof criarCao>; prisao: ReturnType<typeof criarPrisao> } | null = null;
    const frota: Rodante[][] = [], frotaR: Rodante[] = [], rivais: Rival[] = corrida ? largar(m.vel, fase) : [], fimS = LINHA + VOLTA * voltas;
    const combate = corrida ? null : criarCombate(fase), efeitos = criarEfeitos(cena, escuro);
    // Luz de cinema: um preenchimento atrás da câmera para a traseira dos carros não ficar preta.
    const enche = new T.DirectionalLight(escuro ? 0xa9c0ff : 0xffffff, escuro ? 0.8 : 1.1); enche.position.set(3, 5, 12); cena.add(enche);
    const luzR = new T.PointLight(0xff2b22, 0, 24, 1.5), luzB = new T.PointLight(0x2a6bff, 0, 24, 1.5); cena.add(luzR, luzB);
    const farol = new T.SpotLight(0xfff2d8, escuro ? (motos ? 260 : 520) : 0, 80, 0.46, 0.85, 1.45); cena.add(farol, farol.target);
    const flashes: { f: T.Sprite; l: T.Mesh; m: T.MeshBasicMaterial; cor: T.Color }[] = [], piscas: T.Sprite[][][] = [];
    const linear = (q: [number, number, number]) => new T.Color(...q).getHex(), vf = fugitivoDa(fase);
    void Promise.all([
      mt0 ? carregarMoto(mt0.id, [{ tinta: 0xe8a90c }], [mt0.id === 'eletrica' ? { corpo: 'agente', capacete: 0xffc22e, cores: { calca: 0x17191e, camisa: 0x17191e } } : { corpo: 'camisa', capacete: 0xffc22e, risco: 0x15171b, macacao: 0xe8a90c, nome: 'Agente', numero: '10' }], false, ['10']) : duas ? carregarMoto('policia', [{ tinta: 0xf1f3f5 }], [{ corpo: 'agente', capacete: 0xf1f3f5 }]) : carregarCarro(ve.id as Modelo),
      mt0 ? carregarMoto(mt0.id, EQUIPES.map((q) => ({ tinta: linear(q.cor) })), EQUIPES.map((q, i) => ({ corpo: 'camisa', capacete: linear(q.cor), nome: q.nome, numero: q.numero, ...(mt0.id === 'eletrica' ? { cores: { camisa: linear(q.cor), calca: [0x17191e, 0x23252b, 0x2b2320][i % 3], tenis: 0x111214 } } : { macacao: linear(q.cor) }) })), true, EQUIPES.map((q) => q.numero)) : carregarCarro('sedan', corrida ? EQUIPES.map((q) => q.cor) : [null, ...TINTAS.sedan]),
      mt0 ? null : carregarCarro('hatch', corrida ? EQUIPES.map((q) => q.cor) : TINTAS.hatch), corrida ? null : carregarCarro('caminhao', TINTAS.caminhao),
      alvoMoto ? carregarMoto('naked', [{ tinta: 0x15171b, aro: 0xb3141c }], [{ corpo: vf.m ? 'camisa' : 'moletom', capacete: 0x0e0f12, cores: vf.c }]) : null,
      corrida ? null : carregarMoto('rua', [{ tinta: 0xb3141c }, { tinta: 0x1a1c20 }, { tinta: 0x1c4fa8 }], NA_MOTO, true), corrida ? null : carregarMoto('eletrica', [{ tinta: 0x2fae7a }, { tinta: 0xf1f0ec }, { tinta: 0x3a78c8 }, { tinta: 0xd97a2b }], NA_ELETRICA, true),
      motos ? null : Promise.all(([{ corpo: 'camisa' }, { corpo: 'moletom', altura: 0.9 }, { corpo: 'camisa', cores: { camisa: 0xffc22e, calca: 0x23252b } }] as Quem[]).map((q) => emPe(q))),
      corrida ? null : new Promise((ok) => { setTimeout(() => ok(prepararCao()), 0); }),
    ]).then(([a, b, c, d, am, mr, el, povo]) => {
      if (!vivo) return;
      eu = a.novo() as Rodante; cena.add(eu.no); if (!corrida) { alvoC = (am ?? (alvo.tipo === 'hatch' ? c! : b)).novo(alvo.tipo === 'hatch' ? 4 : 0) as Rodante; cena.add(alvoC.no); }
      // Gente na beira da estrada, do lado de fora da defensa.
      if (povo) { const mg = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }); [[-1, -18, 0], [-1, -18.9, 1], [1, -47, 2], [1, -63, 0], [1, -63.8, 1], [-1, -97, 2]].forEach(([s, z, q], i) => { const o = new T.Mesh(povo[q], mg); o.position.set(s * (MEIA + 1.9 + (i % 3) * 0.25), 0, z); o.rotation.y = s * (Math.PI / 2) + (i % 2 ? 0.5 : -0.4); o.castShadow = true; mundo.encostar(o); }); }
      if (!motos) {
      const placa = pintar(320, 110, (x) => { x.fillStyle = '#eef0f3'; x.fillRect(0, 0, 320, 110); x.strokeStyle = '#12203f'; x.lineWidth = 6; x.strokeRect(5, 5, 310, 100); x.fillStyle = '#12203f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '850 58px Archivo, Arial, sans-serif'; x.fillText(m.unidade.toUpperCase(), 160, 58, 290); });
      const pl = new T.Mesh(new T.PlaneGeometry(0.46, 0.158), new T.MeshStandardMaterial({ map: placa, roughness: 0.5 })); pl.position.set(0, a.h.placa, duas ? 0.98 : a.h.L / 2 + 0.022); if (duas) pl.scale.setScalar(0.5); eu.casca.add(pl); const [gy, gz] = a.h.giro;
      for (const [sx, hex] of [[-0.4, 0xff2b22], [0.4, 0x2a6bff]] as const) {
        const f = new T.Sprite(new T.SpriteMaterial({ map: eu.brilho, color: hex, blending: T.AdditiveBlending, depthWrite: false })), mt = new T.MeshBasicMaterial({ color: hex, toneMapped: false }), l = new T.Mesh(new T.CapsuleGeometry(duas ? 0.035 : 0.055, duas ? 0.1 : 0.42, 6, 14).rotateZ(Math.PI / 2), mt);
        const k = duas ? 0.34 : 0.8; l.position.set(sx * k, gy + (duas ? 0.03 : 0), gz); f.position.set(sx * k, gy + 0.03, gz + 0.12); eu.casca.add(f, l); flashes.push({ f, l, m: mt, cor: new T.Color(hex) });
      }
      }
      const monta = (q: { novo: (i?: number) => Rodante }, n: number, de: number) => Array.from({ length: n }, (_, i) => { const k = q.novo(de + i); k.no.visible = false; cena.add(k.no); return k; });
      if (!d) for (const [i, q] of EQUIPES.entries()) {
        const k = (c && i % 2 === 0 ? c : b).novo(i) as Rodante, nome = new T.Sprite(new T.SpriteMaterial({ map: pintar(256, 64, (x) => { x.fillStyle = 'rgba(8,11,17,.8)'; x.beginPath(); x.roundRect(4, 6, 248, 52, 12); x.fill(); x.fillStyle = q.css; x.fillRect(18, 18, 10, 28); x.fillStyle = '#fff'; x.font = '750 32px Archivo, Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText(q.nome, 42, 34, 200); }), depthWrite: false, toneMapped: false, fog: false })); nome.scale.set(1.7, 0.425, 1); nome.position.y = 2.05; nome.name = 'nome'; k.no.add(nome); cena.add(k.no); frotaR.push(k);
      } else {
      frota.push(monta(c!, 6, 0), monta(b, 3, 1), monta(d, 3, 0), monta(mr!, 3, 0), monta(el!, 4, 0));
      frota.slice(0, 3).forEach((l, t) => { piscas[t] = l.map((k) => [-1, 1].map((q) => { const z = new T.Sprite(new T.SpriteMaterial({ map: k.brilho, color: 0xffa020, blending: T.AdditiveBlending, depthWrite: false })); z.position.set(q * k.h.Lg * 0.44, k.h.A * (t === 2 ? 0.16 : 0.44), k.h.L / 2 + 0.1); z.scale.setScalar(1.15); k.casca.add(z); return z; })); });
      }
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
    const portico = new T.Group(); portico.visible = false; cena.add(portico);
    if (corrida) {
      const xadrez = (w: number, h: number, q: number) => pintar(w, h, (c) => { for (let y = 0; y * q < h; y++) for (let k = 0; k * q < w; k++) { c.fillStyle = (k + y) % 2 ? '#14171c' : '#f5f5f3'; c.fillRect(k * q, y * q, q, q); } });
      const chao = new T.Mesh(new T.PlaneGeometry(MEIA * 2, 2.4).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: xadrez(768, 128, 32), roughness: 0.8 })); chao.position.y = 0.025; chao.receiveShadow = true;
      const faixa = new T.Mesh(new T.BoxGeometry(MEIA * 2 + 2.6, 1.25, 0.3), [0, 1, 2, 3, 4, 5].map((k) => new T.MeshStandardMaterial(k > 3 ? { map: pintar(1024, 80, (c) => { c.fillStyle = '#10131a'; c.fillRect(0, 0, 1024, 80); c.drawImage(xadrez(160, 80, 20).image as HTMLCanvasElement, 0, 0); c.drawImage(xadrez(160, 80, 20).image as HTMLCanvasElement, 864, 0); c.fillStyle = '#ffc93c'; c.font = '850 46px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`CIRCUITO ${m.unidade.replace('CS ', '').toUpperCase()}`, 512, 43, 660); }), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0 } : { color: 0x10131a }))); faixa.position.y = 5.6; faixa.castShadow = true;
      portico.add(chao, faixa); for (const q of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 6.2, 18).translate(0, 3.1, 0), new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.7, roughness: 0.35 })); p.position.x = q * (MEIA + 1.15); p.castShadow = true; portico.add(p); }
    }
    let quadro = 0, antes = performance.now();
    let x = 0, vx = 0, vel = 0, vida = 100, nitro = 1, tempo = 0, andou = 0, tremor = 0, curva = 0, alvoCurva = 0, acabou = false, largada = 3.2, contagem = 4;
    let placar = 0;
    let camX = 0, rolagem = 0, rolagemV = 0, salto = 0, saltoV = 0, sirene = !corrida, protege = 0, raspa = 0, sai = 0, giroE = 0;
    let inclina = 0, inclinaF = 0, algema = -1, proxBike = 60, leme = 0, furo = 0, puxa = 1, giraF = 0, chegou = 0, voltaAntes = 1, inicioVolta = 0, melhorVolta = 0, posAntes = 6, colado = 0, motivo = '';
    let prox = 8, proxObra = 420 + Math.random() * 200, proxBonus = 260, cerco = 0, prende = 0, recado = 0, avisouPerto = false, semBuzina = 0;
    const carros: Veic[] = [], obras: Obra[] = [];
    const f = { d: corrida ? 1 : 125, x: corrida ? 0 : FAIXA, alvoX: FAIXA, v: 30, arranca: 0, pensa: 1, giro: 0, esquiva: 0, desvio: 0, tonto: 0, escudo: 0 };
    const cam = new T.Vector3(4.5, 1.4, 6), olhar = new T.Vector3(0, 1, -4), pCam = new T.Vector3(), pOl = new T.Vector3();
    const dizer = (t: string, tom = '') => { const e = recadoRef.current; if (!e) return; e.textContent = t; e.dataset.tom = tom; e.dataset.on = 'true'; recado = 1.7; };
    const tecla = (e: KeyboardEvent, v: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') { comando.current.esq = v; if (v) { comando.current.ultima = -1; mouse.current.on = false; } }
      else if (k === 'arrowright' || k === 'd') { comando.current.dir = v; if (v) { comando.current.ultima = 1; mouse.current.on = false; } }
      else if (k === 'arrowup' || k === 'w') { if (manualRef.current) comando.current.gas = v; else comando.current.nitro = v; }
      else if (k === ' ' || k === 'shift') comando.current.nitro = v;
      else if (k === 'arrowdown' || k === 's') comando.current.freio = v;
      else if (k === 'h' || k === 'b') { if (v && !e.repeat) acao.current.buzina(); }
      else if (k === 'e') { if (v && !e.repeat) acao.current.alternar(); }
      else if (k === 'f' || k === 'x' || k === 'control') { if (v && !e.repeat) acao.current.foguete(); }
      else if (k === 'm') { if (v && !e.repeat) { trocarManual.current(!manualRef.current); dizer(manualRef.current ? 'Aceleração manual: segure para acelerar' : 'Aceleração automática'); } }
      else if (k === 'c' || k === 'v') { if (v && !e.repeat) trocarVisao.current(); }
      else if (k === 'q') { if (v && !e.repeat) trocarSirene.current(); }
      else return;
      e.preventDefault();
    };
    const down = (e: KeyboardEvent) => tecla(e, true), up = (e: KeyboardEvent) => tecla(e, false);
    const soltar = () => { comando.current = { ...SOLTO }; };
    const oculto = () => motor.atualizar(0, false, 0);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', soltar); document.addEventListener('visibilitychange', oculto);

    // Mouse: mover dirige, botão esquerdo dispara (ou solta o turbo na corrida), direito freia, roda dá um empurrão de turbo.
    const palcoEl = palcoRef.current!, naTela = (e: Event) => !(e.target as Element).closest('button, .pg-over');
    const mexe = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const b = palcoEl.getBoundingClientRect(), nx = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1)); if (!mouse.current.on && Math.abs(e.movementX) + Math.abs(e.movementY) < 2) return; mouse.current.on = naTela(e); mouse.current.x = nx; };
    const aperta = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || !naTela(e)) return; e.preventDefault(); if (e.button === 2) comando.current.freio = true; else if (e.button === 0) { if (corrida) comando.current.nitro = true; else acao.current.foguete(); } };
    const larga = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; if (e.button === 2) comando.current.freio = false; else if (e.button === 0 && corrida) comando.current.nitro = false; };
    const roda = (e: WheelEvent) => { e.preventDefault(); if (e.deltaY < 0) mouse.current.turboAte = performance.now() + 700; else mouse.current.turboAte = 0; }, menu = (e: Event) => e.preventDefault(), saiu = () => { mouse.current.on = false; };
    palcoEl.addEventListener('pointermove', mexe); palcoEl.addEventListener('pointerdown', aperta); window.addEventListener('pointerup', larga); palcoEl.addEventListener('wheel', roda, { passive: false }); palcoEl.addEventListener('contextmenu', menu); palcoEl.addEventListener('pointerleave', saiu);

    acao.current = {
      foguete: () => {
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
    motor.sirene(corrida ? 3 : toqueRef.current); if (!corrida) motor.radio();

    const terminar = (venceu: boolean, motivo: string) => {
      acabou = true; motor.parar();
      const n = venceu ? (vida > 70 ? 3 : vida > 35 ? 2 : 1) : 0;
      if (venceu) setEstrelas((v) => { const novo = v.slice(); novo[fase] = Math.max(novo[fase] ?? 0, n); try { localStorage.setItem(KEY, JSON.stringify(novo)); } catch { /* vale até fechar */ } return Array.from(novo, (s) => s ?? 0); });
      play(venceu ? 'win' : 'lose');
      setFim({ venceu, estrelas: n, motivo });
    };
    /** Bandeirada: guarda a posição e a melhor volta e mostra a tabela. */
    const bandeirada = () => {
      acabou = true; motor.parar(); const linhas = tabela(rivais, tempo, fimS), pos = 1 + linhas.findIndex((l) => l.eu), antes = lerMarcas(chaveMarcas(modo, classe)), velha = antes[fase], recorde = !velha || melhorVolta < velha.volta;
      const novas = Array.from({ length: MISSOES.length }, (_, i) => antes[i] ?? null); novas[fase] = { pos: Math.min(pos, velha?.pos ?? 6), volta: recorde ? melhorVolta : velha!.volta }; setMarcas(novas); try { localStorage.setItem(chaveMarcas(modo, classe), JSON.stringify(novas)); } catch { /* vale até fechar */ }
      play(pos <= 3 ? 'win' : 'lose'); setFim({ venceu: pos <= 3, estrelas: Math.max(0, 4 - pos), motivo: `${pos}º lugar, ${PONTOS[pos - 1]} pontos no campeonato.`, corrida: { linhas, volta: melhorVolta, recorde } });
    };
    const reagir = (ev: Evento[]) => {
      for (const v of ev) {
        if (v.que === 'fase') { motor.radio(); if (combate!.etapa === 3) { f.arranca = 2.2; dizer('Fase 3: cole nele ou acerte o último foguete', 'bom'); } else dizer(`Fase 2: acerte ${combate!.defesa} foguetes`, 'bom'); }
        else if (v.que === 'largou') { play(v.tipo === 'gas' ? 'jato' : v.tipo === 'bomba' ? 'launch' : 'metal'); dizer(AVISO[v.tipo], 'alerta'); }
        else if (v.que === 'esquivou') dizer('Ele desviou. Chegue mais perto', 'alerta');
        else if (v.que === 'errou') { efeitos.estalo(v.x, v.z); play('batida'); }
        else if (v.que === 'carro') { efeitos.explodir(v.x, v.z, 0.7); play('explosao'); v.carro.batido = 1; dizer('Acertou o trânsito. Espere a faixa abrir', 'alerta'); }
        else if (v.que === 'furou') { furo = 4; puxa = Math.random() < 0.5 ? -1 : 1; vida = Math.max(0, vida - 6); tremor = 0.4; play('estouro'); navigator.vibrate?.(160); dizer('Pneu furado: compense a direção', 'alerta'); }
        else if (v.que === 'bomba') { efeitos.explodir(v.x, v.z, 0.85); play('explosao'); tremor = v.dano ? 0.9 : 0.4; if (v.dano) { bater(v.dano, Math.sign(v.x - x) || 1); vel *= 0.7; } else dizer('Escapou da bomba', 'bom'); }
        else { efeitos.explodir(v.x, v.z, v.que === 'abatido' ? 1.25 : 1); play('explosao'); tremor = 0.55; giraF = v.que === 'abatido' ? 1.5 : 0.55; if (v.que === 'acerto' && combate!.etapa === 2) f.arranca = 5.5; if (v.que === 'abatido') { motivo = 'Foguete certeiro.'; prender(); } else if (combate!.etapa === 2) dizer(`Acertou. Falta${combate!.resta > 1 ? 'm' : ''} ${combate!.resta}`, 'bom'); }
      }
    };
    const prender = () => { prende = 3.4; sirene = true; setLigada(true); motor.sirene(toqueRef.current); motor.radio(); dizer('Cercado. Encostando', 'bom'); combate!.armadilhas.length = combate!.foguetes.length = 0; furo = 0; for (const o of carros) { o.abrindo = true; if (Math.abs(o.x - 5) < 4 && o.z < 40) o.z = Math.min(o.z, -14); } obras.length = 0; };
    const faisca = (lado: number, n = 50) => { for (const g of fagulhas.slice(0, n)) { g.t = 0.4 + Math.random() * 0.6; g.p.visible = true; g.p.position.set(x + lado * 0.95, 0.5 + Math.random() * 0.6, -2 + Math.random() * 2); g.v.set((Math.random() - 0.5) * 9 - lado * 2, Math.random() * 6, Math.random() * 14); } };
    const bater = (dano: number, lado: number) => { if (!corrida) vida = Math.max(0, vida - dano); protege = 0.9; vx = -lado * 5; saltoV = -90; rolagemV -= lado * 1.6; tremor = 0.7; motor.batida(); navigator.vibrate?.(120); faisca(lado); };

    const passo = (dt: number) => {
      if (!eu) return;
      if (largada > 0) {
        largada -= dt; const n = Math.ceil(largada);
        if (n < contagem) { contagem = n; motor.bip(n <= 0); }
        motor.atualizar(0.12 + Math.max(0, Math.sin(largada * 7)) * 0.1, false, 0); if (largada <= 0) vel = 14 * esc; return;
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
        if (prende <= 0) { if (gente) { algema = 0; vel = f.v = 0; if (recadoRef.current) recadoRef.current.dataset.on = 'false'; } else terminar(true, `${motivo || 'Cerco fechado.'} Veículo preso em ${relogio(tempo)}, com a viatura em ${Math.round(vida)}%.`); } return;
      }
      if (chegou > 0) { chegou -= dt; vel = Math.max(9, vel - 11 * dt); andou += vel * dt; x += (0 - x) * dt; vx = -x; guiarRivais(rivais, { s: andou, x, v: vel }, obras, fimS, tempo + 2.6 - chegou, dt); f.x = x; f.d = 1; for (const o of obras) o.z -= vel * dt; motor.atualizar(vel / 60, false, 0, 0.3); if (chegou <= 0) bandeirada(); return; }
      const c = comando.current, empurra = performance.now() < mouse.current.turboAte, turbo = (c.nitro || empurra) && nitro > 0.02 && !c.freio, solto = manualRef.current && !turbo && (!c.gas || c.freio), topo = m.vel + ve.extra;
      nitro = Math.max(0, Math.min(1, nitro + (turbo ? (-dt * 0.36) / ve.nitro : dt * 0.055)));
      const fora = Math.abs(x) > 5.5;
      vel += ((c.freio ? 15 * esc : topo + ((turbo ? 15 : 0) - (fora ? 9 : 0) - (furo > 0 ? 9 : 0)) * esc) - vel) * Math.min(1, dt * (solto ? 0 : c.freio ? 1.9 : turbo ? 1.1 : 0.75));
      // No manual, sem acelerador o motor segura o carro, e o freio leva até parar.
      if (solto) vel = Math.max(0, vel - (c.freio ? 17 : 2.4 + vel * 0.06) * dt);
      andou += vel * dt; tempo += dt; furo -= dt;
      if (corrida) curva = tracado(andou, fase) * m.curva; else { curva += (alvoCurva - curva) * dt * 0.6; if (Math.random() < dt * 0.3) alvoCurva = (Math.random() * 2 - 1) * m.curva; }
      // Setas: um toque corrige, segurar vira de verdade, e a última tecla apertada manda. Mouse: o carro busca o ponto indicado.
      const tecla = c.esq && c.dir ? c.ultima : (c.dir ? 1 : 0) - (c.esq ? 1 : 0), rato = mouse.current.on && !tecla;
      if (rato) leme += (Math.max(-1, Math.min(1, (mouse.current.x * 6.6 - x) * 0.6 - vx * 0.075)) - leme) * Math.min(1, dt * 16);
      else if (!tecla) leme -= leme * Math.min(1, dt * 14);
      else { if (leme * tecla < 0.5) leme = tecla * 0.5; leme = Math.max(-1, Math.min(1, leme + tecla * dt * 2.6)); }
      const pega = Math.min(1, vel / (22 * esc)) * (cn.chuva ? 0.88 : 1);
      vx += (leme * 10.6 * ve.giro * pega - vx) * Math.min(1, dt * (tecla || rato ? 6.8 : 8.5) * (cn.chuva ? 0.75 : 1));
      x += (vx - curva * (corrida ? 1.5 : 0.9) * (vel / m.vel) + (furo > 0 ? puxa * (1.7 + Math.sin(tempo * 17) * 0.7) : 0)) * dt;
      if (Math.abs(x) > LIMITE) { const s = Math.sign(x); x = s * LIMITE; if (raspa <= 0) { raspa = 0.45; if (!corrida) vida = Math.max(0, vida - 3); tremor = 0.3; faisca(s, 18); play('bloqueio'); } vx = -s * 2.2; vel *= 1 - dt * 0.9; } raspa -= dt;
      camX += (x * 0.74 - camX) * Math.min(1, dt * 4.5);
      rolagemV += ((-vx * 0.13 - rolagem) * 90 - rolagemV * 11) * dt; rolagem += rolagemV * dt;
      if (c.freio && vel > 22) saltoV -= dt * 260; saltoV += (-salto * 160 - saltoV * 11) * dt; salto += saltoV * dt;

      // Quem chega na pista: de um a dois por vez, sempre com uma faixa livre.
      prox -= Math.max(6, vel - 18) * dt;
      if (!corrida && prox <= 0 && carros.filter((o) => o.z > -14).length < 11) {
        prox = m.transito * (11 + Math.random() * 10); const l = Math.floor(Math.random() * 3) - 1;
        for (const [q, z] of [[l, 150], ...(Math.random() < 0.45 ? [[((l + 2) % 3) - 1, 158 + Math.random() * 8]] : [])]) { if (obras.some((o) => Math.abs(o.z - z) < 26 && Math.abs(o.x - q * FAIXA) < 2)) continue; const s = Math.random(); carros.push(novoVeic(z, q, 17 + Math.random() * 5 - (s > 0.8 ? 3 : 0), s > 0.84 ? 2 : s > 0.62 ? 1 : s > 0.38 ? MOTO : 0, Math.floor(Math.random() * 6))); }
      }
      // Bicicletas elétricas passam devagar, sempre rente à defensa.
      proxBike -= vel * dt; if (!corrida && proxBike <= 0) { proxBike = 110 + Math.random() * 130; const s = Math.random() < 0.7 ? 1 : -1, n = Math.random() < 0.35 ? 2 : 1; for (let i = 0; i < n; i++) { const o = novoVeic(150 + i * 4.5, 0, 6.5 + Math.random() * 1.5 - i * 0.2, ELETRICA, Math.floor(Math.random() * 4)); o.x = o.alvoX = s * BEIRA; carros.push(o); } }
      proxObra -= vel * dt; if (fase > 0 && !motos && proxObra <= 0 && obras.length < 2) { proxObra = 520 - fase * 26 + Math.random() * 260; const q = (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.3 ? 0 : 1) * FAIXA; if (!carros.some((o) => o.z > 135 && Math.abs(o.x - q) < 2)) { obras.push({ z: 165, x: q, batida: false }); const i = obras.length - 1; canteiros[i].cones.forEach((k) => { k.rotation.set(0, 0, 0); k.position.y = 0; }); dizer(`Obra na faixa ${q < -1 ? 'da esquerda' : q > 1 ? 'da direita' : 'do meio'}`, 'alerta'); } }
      proxBonus -= vel * dt; if (proxBonus <= 0) { proxBonus = 330 + Math.random() * 200; const b = bonus[vida < 60 && Math.random() < 0.7 ? 1 : 0]; if (b.z < -10) { b.z = 150; b.x = (Math.floor(Math.random() * 3) - 1) * FAIXA; } }
      for (const [i, b] of bonus.entries()) { if (b.z < -10) continue; b.z -= vel * dt; if (Math.abs(b.z) < 2.4 && Math.abs(b.x - x) < 1.7) { b.z = -99; play('target'); if (i) { vida = Math.min(100, vida + 25); dizer('Reparo: +25%', 'bom'); } else { nitro = Math.min(1, nitro + 0.5); dizer('Turbo recarregado', 'bom'); } } }

      guiarTransito(carros, obras, x, sirene, vel, dt);
      for (let i = carros.length - 1; i >= 0; i--) {
        const o = carros[i], dx = o.x - x;
        if (!o.passou && o.z < 0) { o.passou = true; const perto = Math.abs(dx) < 2.75; motor.passagem(dx / 5, perto); if (perto && protege <= 0 && vel > 30) { nitro = Math.min(1, nitro + 0.1); dizer('Raspando: +10% de turbo', 'bom'); } }
        if (o.tipo === ELETRICA) { if (protege <= 0 && o.z < 5 && o.z > -3 && Math.abs(dx) < 1.55) { protege = 1.4; vida = Math.max(1, vida - 4); vel *= 0.6; vx = -Math.sign(dx) * 5; dizer('Tem gente na beira: volte para a pista', 'alerta'); motor.buzina(); } if (o.z < -60) carros.splice(i, 1); continue; }
        // Moto no caminho: os dois se desequilibram e quem pilota abre para o lado.
        if (o.tipo === MOTO) { if (protege <= 0 && o.z < 4 && o.z > -3.4 && Math.abs(dx) < (duas ? 1 : 1.42)) { const l = Math.sign(dx) || 1; o.x += l * 0.7; o.alvoX = Math.max(-6.4, Math.min(6.4, x + l * 3.4)); o.v = Math.max(o.v, vel * 0.7); vel *= 0.7; bater(12, l); dizer('Cuidado com quem está de moto', 'alerta'); } }
        else if (protege <= 0 && !o.batido && o.z < 4.6 && o.z > -4.3 && Math.abs(dx) < (duas ? 1.36 : 1.78)) { o.batido = 1; o.v = Math.max(o.v, vel * 0.75); vel *= 0.55; bater(o.tipo === 2 ? 28 : 20, Math.sign(dx) || 1); }
        if (o.z < (dentroRef.current ? -60 : -16) || o.z > 230) carros.splice(i, 1);
      }
      for (let i = obras.length - 1; i >= 0; i--) { const o = obras[i]; o.z -= vel * dt; if (!o.batida && protege <= 0 && o.z < 9 && o.z > -7 && Math.abs(o.x - x) < 2.1) { o.batida = true; vel *= 0.7; bater(14, Math.sign(o.x - x) || 1); } if (o.z < -18) { obras.splice(i, 1); canteiros.reverse(); } }

      if (corrida) {
        guiarRivais(rivais, { s: andou, x, v: vel }, obras, fimS, tempo, dt);
        for (const o of rivais) {
          const dz = o.z, dx = o.x - x, lado = Math.sign(dx) || 1; if (Math.abs(dz) > (duas ? 2.2 : 4.4) || Math.abs(dx) > (duas ? 0.86 : 1.86)) continue;
          if (Math.abs(dz) < (duas ? 1.5 : 3) || Math.abs(dx) > (duas ? 0.6 : 1.3)) { const k = ((duas ? 0.88 : 1.88) - Math.abs(dx)) / 2; x -= lado * k; o.x += lado * k; vx = -lado * 2.4; } else if (dz > 0) { o.s = andou + (duas ? 2.25 : 4.45); vel = Math.min(vel, o.v - 1.5); o.v += 1.5; } else { o.s = andou - (duas ? 2.25 : 4.45); o.v = Math.min(o.v, vel - 2); o.tonto = 0.5; }
          if (protege <= 0) { protege = 0.6; tremor = 0.3; motor.batida(); faisca(lado, 16); }
        }
        // Vácuo: colado atrás de um rival, o ar abre caminho e o turbo recarrega.
        const vacuo = rivais.some((o) => o.z > 4 && o.z < 24 && Math.abs(o.x - x) < 1.3); colado = vacuo ? colado + dt : 0; if (vacuo) { nitro = Math.min(1, nitro + dt * 0.24); vel += dt * 1.4; if (colado > 0.6 && colado - dt <= 0.6) dizer('No vácuo: turbo recarregando', 'bom'); }
        const { volta } = naVolta(andou, voltas), chega = andou >= fimS;
        if (volta > voltaAntes || chega) { const t = tempo - inicioVolta, bate = !melhorVolta || t < melhorVolta; if (bate) melhorVolta = t; inicioVolta = tempo; voltaAntes = volta; if (!chega) { motor.bip(true); dizer(volta === voltas ? `Última volta. Anterior: ${cronometro(t)}` : `Volta ${volta} de ${voltas}. Anterior: ${cronometro(t)}`, 'bom'); } }
        const pos = posicao(rivais, andou); if (pos !== posAntes) { if (tempo > 1.5) { dizer(pos < posAntes ? `Você passou para ${pos}º` : `Caiu para ${pos}º`, pos < posAntes ? 'bom' : 'alerta'); if (pos < posAntes) play('target'); } posAntes = pos; }
        const perto = rivais.filter((o) => o.z > 0).sort((a, b) => a.z - b.z)[0]; f.x = perto?.x ?? x; f.d = perto?.z ?? 0; vida = 100;
        if (chega) { chegou = 2.6; obras.length = 0; dizer(`Bandeirada: ${pos}º lugar`, 'bom'); motor.bip(true); }
      } else {
      // Quem foge: dirige de verdade, desvia do trânsito, arranca quando encurralado.
      const perto = f.d < 24; f.arranca -= dt; f.pensa -= dt;
      const barra = carros.filter((o) => o.z > f.d - 3 && o.z < f.d + 34 && Math.abs(o.x - f.alvoX) < 2.1)[0] ?? obras.filter((o) => o.z > f.d - 6 && o.z < f.d + 40 && Math.abs(o.x - f.alvoX) < 2.1)[0];
      if (f.desvio > 0) { /* já está desviando de um foguete */ } else if (barra) { const op = [-1, 0, 1].map((q) => q * FAIXA).filter((q) => ![...carros, ...obras].some((o) => Math.abs(o.x - q) < 2 && o.z > f.d - 7 && o.z < f.d + 26)).sort((p, q) => Math.abs(p - f.x) - Math.abs(q - f.x)); if (op.length) f.alvoX = op[0]; }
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
      motor.atualizar(Math.min(0.999, vel / (m.vel + 18)), turbo, fora ? 0.6 : Math.abs(vx) > 7 ? (Math.abs(vx) - 7) * 0.4 : 0, c.freio && vel > 19 ? 1 : 0);
      if (corrida) return;
      if (vida <= 0) terminar(false, `A viatura parou na fase ${combate!.etapa} de 3. Pegue o reparo verde quando o dano subir.`);
      // Na fase 2 o cerco vale como um acerto: ele perde a defesa e arranca. Na fase 3, prende.
      else if (cerco >= 1) { if (combate!.etapa === 3) { motivo = 'Cerco fechado.'; prender(); } else { cerco = 0; f.arranca = 1.8; const ev = combate!.acertar(f); play('batida'); faisca(Math.sign(f.x - x) || 1, 30); dizer(`Pressão no cerco. Falta${combate!.resta > 1 ? 'm' : ''} ${combate!.resta}`, 'bom'); reagir(ev.filter((v) => v.que === 'fase')); } }
    };

    const partes = hud.current ? Object.fromEntries(Array.from(hud.current.querySelectorAll<HTMLElement>('[data-k]')).map((e) => [e.dataset.k!, e])) : {};
    const por = (k: string, t: string) => { const e = partes[k]; if (e && e.textContent !== t) e.textContent = t; };
    const desenhar = (t: number, dt: number) => {
      const retrato = camera.aspect < 1, bate = Math.floor(t / 110) % 4, vai = largada <= 0, fimCena = prende > 0 || algema >= 0 || chegou > 0 || (acabou && (corrida || vida > 0)), naCabine = dentroRef.current && largada < 0.75 && !fimCena && !!eu, cab = naCabine && !!cabine;
      const turbo = vai && !fimCena && (comando.current.nitro || performance.now() < mouse.current.turboAte) && nitro > 0.02 && !comando.current.freio, freia = (comando.current.freio && vai) || fimCena;
      mundo.mover(andou, camX, t, fimCena ? 0 : curva * 0.0011);
      const gira = (c: Rodante, v: number, dir = 0) => { for (const k of c.rodas) { k.w.rotation.x -= (v * dt) / c.h.raio; if (k.frente) k.e.rotation.y = dir; } };
      if (eu) {
        eu.no.visible = !cab; if (eu.quem) { eu.quem.visible = algema < 0 || !gente; eu.quem.geometry.setDrawRange(0, naCabine ? eu.quem.geometry.userData.frente : Infinity); for (const o of eu.quem.children) o.visible = !naCabine; }
        giroE += (-vx * 0.021 - curva * 0.04 - giroE) * Math.min(1, dt * 9); eu.no.position.set(x, 0, 0); eu.no.rotation.y = giroE;
        inclina += ((algema >= 0 || (prende > 0 && vel < 1) ? 0.13 : vai ? Math.max(-0.68, Math.min(0.68, -vx * 0.055 - curva * 0.2 * Math.min(1, vel / 14))) : 0) - inclina) * Math.min(1, dt * 7);
        eu.casca.rotation.set(freia && vel > 3 ? -0.026 : turbo ? 0.02 : 0, 0, duas ? inclina : -rolagem * 0.05); eu.casca.position.y = Math.sin(andou * 0.9) * 0.008 * Math.min(1, vel / 20) + salto * 0.002;
        gira(eu, vai ? vel : 0, -vx * 0.032);
        eu.lanternas.forEach((l) => { l.material.opacity = freia ? 1 : 0.4; l.scale.setScalar((freia ? 1.2 : 0.5) * (duas ? 0.45 : 1)); });
        flashes.forEach(({ f: s, m: mt, cor }, i) => { const on = sirene && (i ? bate === 2 || bate === 0 : bate === 1 || bate === 3); s.material.opacity = on ? 0.95 : 0; s.scale.setScalar((on ? 2.1 : 0.6) * (duas ? 0.55 : 1)); mt.color.copy(cor).multiplyScalar(on ? 1.9 : 0.28); });
        const forca = 16 + cn.noite * 60; luzR.position.set(x - 1.6, 2.7, -1.2); luzB.position.set(x + 1.6, 2.7, -1.2); const calma = algema >= 0 ? 0.22 : 1; luzR.intensity = sirene && bate % 2 ? forca * calma : 0; luzB.intensity = sirene && !(bate % 2) ? forca * 1.3 * calma : 0; if (escuro) farol.intensity = algema >= 0 ? 46 : motos ? 260 : 520;
        farol.position.set(x, 0.95, duas ? -0.9 : -2.4); farol.target.position.set(x + vx * 0.5 + curva * 3, 0, -30);
        sai -= dt * (vel / 30); if (vai && vel > 6 && sai <= 0) { sai = 0.045; for (const lado of [-1, 1]) { const g = nuvem.find((q) => q.t <= 0); if (g) { g.t = 0.55; g.p.visible = true; g.p.position.set(x + lado * eu.h.Lg * 0.43, 0.2, eu.h.L * 0.36); g.p.scale.setScalar(0.35); g.v.set(lado * 0.9 + (Math.random() - 0.5), 1 + Math.random(), 7 + Math.random() * 5); } } }
      }
      for (const g of nuvem) { if (g.t <= 0) continue; g.t -= dt; g.p.position.addScaledVector(g.v, dt); g.p.scale.addScalar(dt * 3); g.p.material.opacity = Math.max(0, g.t) * (cn.chuva ? 0.55 : Math.abs(x) > 5.5 || freia || Math.abs(vx) > 7 ? 0.6 : 0.08); if (g.t <= 0) g.p.visible = false; }
      for (const g of fagulhas) { if (g.t <= 0) continue; g.t -= dt; g.v.y -= 13 * dt; g.p.position.addScaledVector(g.v, dt); g.p.lookAt(g.p.position.clone().add(g.v)); if (g.t <= 0 || g.p.position.y < 0) { g.t = 0; g.p.visible = false; } }
      efeitos.quadro(dt, t, vai ? vel : 0, combate, f, combate ? (combate.etapa === 3 ? 1 : (combate.defesa - combate.resta) / combate.defesa * 0.8) : 0);
      if (gasRef.current) gasRef.current.style.opacity = String((combate?.cego ?? 0) * 0.97);
      if (corrida) {
        const s = ((andou - LINHA) % VOLTA + VOLTA) % VOLTA; let zp = s < 40 ? -s : VOLTA - s; if (andou < LINHA) zp = LINHA - andou; portico.visible = zp < 150; portico.position.z = -zp;
        frotaR.forEach((c, i) => { const o = rivais[i]; c.no.visible = o.z < 135 && o.z > (naCabine ? -60 : -15); const etiqueta = c.no.getObjectByName('nome') as T.Sprite | undefined; if (etiqueta) etiqueta.material.opacity = Math.max(0, Math.min(1, (o.z - 6) / 5)); c.no.position.set(o.x, 0, -o.z); c.no.rotation.y = -o.giro * 0.03 - curva * 0.03; c.casca.rotation.z = duas ? Math.max(-0.66, Math.min(0.66, -o.giro * 0.085 - curva * 0.2)) : o.giro * 0.008; gira(c, vai ? o.v : 0, -o.giro * 0.03); const freando = o.tonto > 0 || o.v < o.ritmo - 6; c.lanternas.forEach((q) => { q.material.opacity = freando ? 1 : 0.35 + cn.noite * 0.4; q.scale.setScalar((freando ? 0.95 : 0.5) * (duas ? 0.45 : 1)); }); });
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
        alvoC.no.rotation.y = -f.giro * 0.03 + (alvoMoto ? Math.sin(giraF * 14) * giraF * 0.3 : fimCena ? (giraF / 1.5) ** 2 * Math.PI * 2 : Math.sin(giraF * 22) * giraF * 0.5); alvoC.casca.rotation.z = alvoMoto ? inclinaF : f.giro * 0.009; if (alvoC.quem) alvoC.quem.visible = algema < 0 || !gente; gira(alvoC, vai ? f.v : 0, -f.giro * 0.03);
        const fr = fimCena || f.v < m.vel - 6; alvoC.lanternas.forEach((q) => { q.material.opacity = fr ? 1 : 0.55; q.scale.setScalar((fr ? 1.15 : 0.6) * (alvoMoto ? 0.45 : 1)); });
        seta.visible = vai && !fimCena && !acabou; const zs = Math.min(110, f.d); seta.position.set(f.x, 2.2 + zs * 0.012 + Math.sin(t / 220) * 0.1, -zs); seta.scale.setScalar(1 + zs * 0.013); seta.rotation.y = t / 600;
      } else seta.visible = false;
      // Abordagem entre os dois veículos: quem fugia de costas, o agente atrás, o parceiro e o cão na cobertura.
      const lugar = new T.Vector3(x + 0.1, 0, -(eu?.h.L ?? 4.8) / 2 - 2.5);
      if (gente) { const on = algema >= 0; for (const o of [gente.agente.no, gente.parceiro.no, gente.fuga.no, gente.cao.no]) o.visible = on; if (on) { const ta = Math.min(algema, ABORDAGEM); gente.prisao.quadro(ta, dt, gente.agente, gente.fuga, lugar); gente.parceiro.pose(t / 4000, 0, 1, dt); gente.parceiro.no.position.set(lugar.x + 1.45, 0, lugar.z + 1.0); gente.parceiro.no.rotation.y = 0.75; gente.cao.no.position.set(lugar.x + 1.05, 0, lugar.z - 0.95 + (1 - Math.min(1, ta)) * 0.8); gente.cao.no.rotation.y = 2.1; gente.cao.anima(ta < 0.9 ? 1.4 : 0, dt, ta < 2 ? Math.abs(Math.sin(ta * 9)) : 0.25 + Math.sin(t / 160) * 0.12); } }
      // Câmera baixa e colada, com atraso; abre no turbo e gira na abertura e na interceptação.
      const van = ve.id === 'van', dist = (van ? 8.2 : duas ? 5 : 7) + (retrato ? 3.2 : 0) + (turbo ? 1.2 : 0) - (freia ? 0.7 : 0);
      if (algema >= 0) { const a = -0.75 - Math.min(1, algema / ABORDAGEM) * 1.55, R = retrato ? 4.1 : 3.5; pCam.set(lugar.x + Math.sin(a) * R, 1.6, lugar.z + 0.2 + Math.cos(a) * R); pOl.set(lugar.x + 0.1, retrato ? 1.05 : 1.02, lugar.z + 0.15); }
      else if (fimCena) { const a = t / 2600; pCam.set((x + f.x) / 2 + Math.sin(a) * (retrato ? 15 : 11) - 3, 2.4, -f.d / 2 + Math.cos(a) * (retrato ? 15 : 11)); pOl.set((x + f.x) / 2, 0.9, -f.d / 2); }
      else if (!vai) { const k = Math.max(0, largada - 0.6) / 2.6; pCam.set(x + Math.sin(k * 2.1) * 6.4, 1.1 + (1 - k) * 1.3, Math.cos(k * 2.1) * (dist - 0.4)); pOl.set(x, 1, -8 * (1 - k)); }
      else { pCam.set(camX, (van ? 3.2 : duas ? 1.95 : 2.35) + (retrato ? 1 : 0), dist); pOl.set(camX * 0.9 + vx * 0.13, van ? 1.5 : duas ? 1.05 : 1.25, -13); }
      const q = 1 - Math.exp(-dt * (vai && !fimCena ? 7 : 3.2)); cam.lerp(pCam, q); olhar.lerp(pOl, q);
      if (naCabine && !cab) { const o = (eu!.quem!.geometry.userData.olhos as T.Vector3).clone(); eu!.no.updateMatrixWorld(true); eu!.casca.localToWorld(o); cam.copy(o); cam.y += 0.04 + salto * 0.002; cam.z += 0.34; olhar.set(cam.x + vx * 0.3 + curva * 1.5, cam.y - 5.8 - (freia ? 0.4 : 0), cam.z - 20); }
      else if (naCabine) { const alto = van ? 1.95 : 1.5; cam.set(x - 0.36 - rolagem * 0.012, alto + salto * 0.003 + Math.sin(andou * 0.9) * 0.006 * Math.min(1, vel / 20), -0.2 + (turbo ? 0.04 : freia ? -0.07 : 0)); olhar.set(cam.x + vx * 0.42 + curva * 1.5, cam.y - 2.1 - (freia ? 0.35 : 0) + (turbo ? 0.15 : 0), -20.2); }
      camera.position.copy(cam);
      const treme = tremor * (naCabine ? 0.16 : 0.5) + (vai && !fimCena ? Math.max(0, vel - m.vel) * (naCabine ? 0.0005 : 0.0016) : 0); if (treme > 0) { camera.position.x += (Math.random() - 0.5) * treme; camera.position.y += (Math.random() - 0.5) * treme * 0.6; }
      camera.lookAt(olhar); if (vai && !fimCena) camera.rotation.z += duas ? inclina * (naCabine ? 0.55 : 0.16) : -vx * (naCabine ? 0.0022 : 0.0034) - curva * 0.012;
      const fov = algema >= 0 ? (retrato ? 58 : 44) : naCabine ? (retrato ? 80 : cab ? 62 : 74) + (turbo ? 7 : 0) : (retrato ? 66 : 56) + (turbo ? 14 : 0); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3.2); camera.updateProjectionMatrix(); }
      if (cab) {
        cabine!.mover({ volta: leme, vx, vel: vai ? vel : 0, topo: m.vel + 18, nitro, vida, sirene, bate, turbo, freia, x, alvo: { x: f.x, d: f.d }, corrida: corrida ? { pos: posicao(rivais, andou), ...naVolta(andou, voltas), voltas } : undefined, carros: corrida ? rivais : carros, obras, cerco, salto, rolagem, tremor, aspecto: camera.aspect, fov: camera.fov }, dt, t);
        cabine!.espelho(r, cena, mundo, x);
      }
      r.render(cena, camera);
      if (cab) { r.autoClear = false; r.clearDepth(); r.render(cabine!.cena, cabine!.camera); r.autoClear = true; }

      const n = Math.ceil(largada), txt = largada > 0 ? `${n > 3 ? 3 : n}|${m.unidade}` : largada > -0.8 ? (corrida ? `Vai|${voltas} voltas` : `Vai|Fase 1: alcance ${alvo.nome}`) : '';
      if (largada <= 0 && largada > -1) largada -= dt;
      const av = aviso.current; if (av && av.dataset.t !== txt) { av.dataset.t = txt; const [a, b] = txt.split('|'); av.replaceChildren(); if (a) { const h = document.createElement('b'), p = document.createElement('span'); h.textContent = a; p.textContent = b; av.append(h, p); } }
      const kmh = vai ? Math.round(vel * 3.6) : 0; por('dist', `${Math.max(0, Math.round(f.d))} m`); por('tempo', relogio(tempo)); por('municao', String(combate ? Math.floor(combate.municao) : ''));
      if (combate) { por('fase', `Fase ${combate.etapa} de 3`); por('meta', combate.etapa === 1 ? 'Chegue a menos de 50 m' : combate.etapa === 2 ? `Acerte ${combate.resta} foguete${combate.resta > 1 ? 's' : ''}` : 'Prenda: cole nele ou acerte mais um'); if (partes.defesa) { const p = combate.etapa === 3 ? 0 : combate.resta / combate.defesa; partes.defesa.style.transform = `scaleX(${p})`; } const bt = fogoRef.current; if (bt) { bt.dataset.on = String(combate.municao >= 1); bt.style.setProperty('--carga', String(combate.municao >= MUNICAO ? 1 : combate.municao % 1)); const n = bt.querySelector('b')!, s = String(Math.floor(combate.municao)); if (n.textContent !== s) n.textContent = s; } }
      else { const { volta, parte } = naVolta(andou, voltas), pos = posicao(rivais, andou); por('pos', `${pos}º`); por('volta', `Volta ${volta} de ${voltas}`); por('melhor', melhorVolta ? cronometro(melhorVolta) : '–'); if (partes.eu) partes.eu.style.left = `${parte * 100}%`; rivais.forEach((o, i) => { const q = partes[`r${i}`]; if (q) q.style.left = `${naVolta(o.s, voltas).parte * 100}%`; });
        if (t - placar > 250) { placar = t; const linhas = [...rivais.map((o, i) => ({ nome: o.nome, s: o.s, css: EQUIPES[i].css })), { nome: 'Você', s: andou, css: '#ffc93c' }].sort((a, b) => b.s - a.s); linhas.forEach((l, i) => { const e = partes[`l${i}`]; if (!e) return; const d = (l.s - andou) / Math.max(12, vel); e.dataset.eu = String(l.nome === 'Você'); e.dataset.perto = String(Math.abs(i - linhas.findIndex((q) => q.nome === 'Você')) < 2); e.style.setProperty('--cor', l.css); const txt = `${i + 1} ${l.nome}|${l.nome === 'Você' ? '' : `${d > 0 ? '−' : '+'}${Math.abs(d).toFixed(1)}`}`; if (e.dataset.t !== txt) { e.dataset.t = txt; const [a, b] = txt.split('|'); e.children[0].textContent = a; e.children[1].textContent = b; } }); } }
      if (duas && naCabine) { const mc = Math.min(6, 1 + Math.floor(kmh / 32)); eu?.painel?.(kmh, vai ? 0.28 + Math.min(0.72, ((kmh - (mc - 1) * 32) / (mc === 6 ? 110 : 32)) * 0.72) : 0.2, vai ? mc : 0, corrida ? `${posicao(rivais, andou)}º` : `${Math.round(vida)}%`); }
      por('dano', `${Math.round(vida)}%`); por('kmh', String(kmh)); por('marcha', vai ? String(Math.min(6, 1 + Math.floor(kmh / 32))) : 'N');
      if (partes.arco) partes.arco.style.strokeDashoffset = String(100 - Math.min(100, kmh / (2.1 * esc))); if (partes.nitro) partes.nitro.style.transform = `scaleX(${nitro})`; if (partes.vida) partes.vida.style.transform = `scaleX(${vida / 100})`;
      if (partes.alvo) partes.alvo.style.left = `${Math.max(3, Math.min(97, 8 + (f.d / 200) * 89))}%`; if (partes.cerco) { partes.cerco.parentElement!.dataset.on = String(cerco > 0.01 && !acabou); partes.cerco.style.transform = `scaleX(${cerco})`; }
      if (palcoRef.current) palcoRef.current.dataset.cena = String(algema >= 0);
      if (hud.current) { hud.current.dataset.turbo = String(turbo); hud.current.dataset.cabine = String(cab); hud.current.dataset.pouco = String(!corrida && vida < 30); }
    };

    const loop = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - antes) / 1000)); antes = t;
      if (!acabou && !document.hidden) passo(dt);
      desenhar(t, document.hidden ? 0 : dt);
      quadro = requestAnimationFrame(loop);
    };
    quadro = requestAnimationFrame(loop);
    return () => { vivo = false; cancelAnimationFrame(quadro); semReflexo(); cabine?.fechar(); mundo.fim(); palco.fechar(); motor.parar(); acao.current = { buzina: () => {}, sirene: () => {}, alternar: () => {}, foguete: () => {} }; palcoEl.removeEventListener('pointermove', mexe); palcoEl.removeEventListener('pointerdown', aperta); window.removeEventListener('pointerup', larga); palcoEl.removeEventListener('wheel', roda); palcoEl.removeEventListener('contextmenu', menu); palcoEl.removeEventListener('pointerleave', saiu); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', soltar); document.removeEventListener('visibilitychange', oculto); };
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
  const Estrelas = ({ n, size = 16 }: { n: number; size?: number }) => <span className="pg-stars" aria-label={`${n} de 3 estrelas`}>{[0, 1, 2].map((i) => <Star key={i} size={size} data-on={i < n} />)}</span>;

  if (fase === null) {
    const m = MISSOES[circuito], frota = motos ? MOTOS : VEICULOS, qual = motos ? classe : carroEscolhido, v = frota[qual], trocar = motos ? trocarClasse : escolher, pontos = marcas.reduce((t, q) => t + (q ? PONTOS[q.pos - 1] : 0), 0);
    const nomePista = (k: number) => (motos ? `Autódromo ${MISSOES[k].unidade.replace('CS ', '')}` : MISSOES[k].unidade), faixa = (n: number, de: number, ate: number) => Math.round(28 + ((n - de) / (ate - de)) * 72);
    const dados: [string, number][] = [['Velocidade', motos ? faixa(MOTOS[classe].esc, 0.5, 1.2) : faixa(VEICULOS[carroEscolhido].extra, -1.4, 2)], ['Curva', faixa(v.giro, 0.75, 1.2)], ['Turbo', faixa(v.nitro, 0.6, 1.45)]];
    return (
      <div className="gg">
        <div className="gg-topo">
          <div className="gg-modos" role="radiogroup" aria-label="Modo de jogo">
            {([['perseguicao', 'Perseguição', Siren], ['corrida', 'Corrida de carros', Car], ['motos', 'Corrida de motos', Bike]] as const).map(([k, nome, Icone]) => (
              <label key={k} data-on={modo === k}><input type="radio" name="modo" checked={modo === k} onChange={() => trocarModo(k)} /><Icone size={18} aria-hidden /><span>{nome}</span></label>
            ))}
          </div>
          <p className="gg-pontos">{corrida ? <><Trophy size={18} aria-hidden /><b>{pontos}</b> de {MISSOES.length * PONTOS[0]} pontos</> : <><Star size={18} aria-hidden /><b>{estrelas.reduce((t, n) => t + (n || 0), 0)}</b> de {MISSOES.length * 3} estrelas</>}</p>
        </div>

        <section className="gg-palco" aria-label="Veículo escolhido">
          <img key={m.cena} className="gg-fundo" src={CENARIOS[m.cena].fundo} alt="" />
          <header><small>{TEMPO[m.cena]}</small><h2>{nomePista(circuito)}</h2><p>{corrida ? `${voltas} voltas contra cinco rivais` : `${m.nome}. Alvo: ${alvoDa(circuito).nome.slice(2)}`}</p></header>
          <div className="gg-carro" key={v.id}><img src={v.src} alt={v.nome} /></div>
          <div className="gg-ficha">
            <div><b>{v.nome}</b><small>{v.dica}</small></div>
            <dl>{dados.map(([nome, n]) => <div key={nome}><dt>{nome}</dt><dd><i style={{ transform: `scaleX(${n / 100})` }} /><span className="sr-only">{n} de 100</span></dd></div>)}</dl>
          </div>
        </section>

        <fieldset className="gg-frota">
          <legend className="sr-only">{motos ? 'Escolha a classe' : 'Escolha a viatura'}</legend>
          {frota.map((q, i) => <label key={q.id} data-on={i === qual}><input type="radio" name="veiculo" checked={i === qual} onChange={() => trocar(i)} /><img src={q.src} alt="" /><b>{q.nome}</b></label>)}
        </fieldset>

        <fieldset className="gg-pistas">
          <legend>{corrida ? 'Circuito' : 'Missão'}</legend>
          {MISSOES.map((q, i) => (
            <label key={q.unidade} data-on={i === circuito}><input type="radio" name="circuito" checked={i === circuito} onChange={() => setCircuito(i)} />
              <img src={CENARIOS[q.cena].fundo} alt="" /><span><b>{q.unidade.replace('CS ', '')}</b>{corrida ? <small>{marcas[i] ? `${marcas[i]!.pos}º lugar, ${cronometro(marcas[i]!.volta)}` : TEMPO[q.cena]}</small> : <Estrelas n={estrelas[i] ?? 0} size={15} />}</span>
            </label>
          ))}
        </fieldset>

        <div className="gg-ajustes">
          {corrida && <fieldset><legend>Voltas</legend><div>{VOLTAS.map((n) => <label key={n} data-on={voltas === n}><input type="radio" name="voltas" checked={voltas === n} onChange={() => setVoltas(n)} />{n}</label>)}</div></fieldset>}
          <fieldset><legend>Aceleração</legend><div>{([[false, 'Automática'], [true, 'Manual']] as const).map(([n, nome]) => <label key={nome} data-on={manual === n}><input type="radio" name="aceleracao" checked={manual === n} onChange={() => trocarManual.current(n)} />{nome}</label>)}</div></fieldset>
        </div>
        <button type="button" className="gg-ir" onClick={() => comecar(circuito)}>{corrida ? <Flag size={22} aria-hidden /> : <Siren size={22} aria-hidden />}{corrida ? 'Correr' : 'Iniciar perseguição'}</button>

        <div className="gg-ajuda">
          {corrida
            ? <ul><li><b>Vácuo</b><span>Você larga em último. Cole atrás de um rival para recarregar o turbo.</span></li><li><b>Vitória</b><span>Sem limite de tempo: vence quem cruzar a linha primeiro.</span></li></ul>
            : <ul><li><b>1. Aproxime</b><span>Chegue a menos de 50 m. Ele joga tachinhas que furam o pneu.</span></li><li><b>2. Quebre a defesa</b><span>Acerte os foguetes de perto e cuidado com o gás.</span></li><li><b>3. Prenda</b><span>Cole nele ou acerte o último foguete. Só acaba se você prender ou a viatura quebrar.</span></li></ul>}
          <ul>
            <li><b>Mouse</b><span>Mova para dirigir. Botão esquerdo {corrida ? 'solta o turbo' : 'lança o foguete'}, direito freia, roda para cima dá turbo.</span></li>
            <li><b>Teclado</b><span>Setas ou A e D viram, {manual ? 'seta para cima acelera, Espaço solta o turbo' : 'Espaço solta o turbo'}, seta para baixo freia{corrida ? '' : ', F lança o foguete, E liga a sirene'}, C muda a visão.</span></li>
            <li><b>Celular</b><span>Deslize o polegar entre as setas da tela.</span></li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="pg-stage" ref={palcoRef}>
      <canvas key={run} ref={canvas} aria-label="Pista: a viatura segue o veículo em fuga" />
      <div className="pc-gas" ref={gasRef} aria-hidden />
      <div className="pg-aviso" ref={aviso} aria-live="polite" />
      {(!pronto || erro) && <div className="pg-carrega" role="status">{erro ? 'Este aparelho não conseguiu abrir o jogo em 3D.' : motos ? 'Preparando as motos…' : 'Preparando a viatura…'}</div>}
      <div className="pc-hud" ref={hud}>
        <div className="pc-linhas" aria-hidden />
        <div className="pc-topo">
          <span className="pc-tempo">Tempo<b data-k="tempo" /></span>
          {corrida ? <>
            <div className="pc-rota pc-pista">{EQUIPES.map((q, i) => <i key={q.nome} className="pc-rival" data-k={`r${i}`} style={{ background: q.css }} />)}<i data-k="eu">{motos ? <Bike size={15} aria-hidden /> : <Car size={14} aria-hidden />}</i><Flag size={18} aria-hidden /><b data-k="volta" /></div>
            <span className="pc-dano">Melhor volta<b data-k="melhor" /></span>
          </> : <>
            <div className="pc-rota"><i><Siren size={14} aria-hidden /></i><i className="pc-alvo" data-k="alvo">{alvoDa(fase).tipo === 'moto' ? <Bike size={15} aria-hidden /> : <Car size={14} aria-hidden />}</i><b data-k="dist" /></div>
            <span className="pc-dano">Viatura<b data-k="dano" /><i><u data-k="vida" /></i></span>
          </>}
        </div>
        {corrida ? <div className="pc-tabela"><b data-k="pos" /><ol>{[0, 1, 2, 3, 4, 5].map((i) => <li key={i} data-k={`l${i}`}><span /><small /></li>)}</ol></div> : <>
          <div className="pc-fase"><b data-k="fase" /><span data-k="meta" /><i><u data-k="defesa" /></i></div>
          <div className="pc-cerco" data-on="false"><span>Fechando o cerco</span><i><u data-k="cerco" /></i></div>
        </>}
        <div className="pc-painel">
          <svg viewBox="0 0 120 92" aria-hidden><path pathLength={100} d="M18 86A48 48 0 1 1 102 86" /><path pathLength={100} data-k="arco" d="M18 86A48 48 0 1 1 102 86" /></svg>
          <b data-k="kmh" /><small>km/h</small><em data-k="marcha" /><i className="pc-nitro"><u data-k="nitro" /></i>
        </div>
      </div>
      <p className="pc-recado" ref={recadoRef} data-on="false" role="status" />
      {!fim && (
        <div className="pg-pad">
          <div className="pg-leme" role="group" aria-label="Direção" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); vira(e, true); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) vira(e, true); }} onPointerUp={(e) => vira(e, false)} onPointerCancel={(e) => vira(e, false)} onLostPointerCapture={(e) => vira(e, false)} onContextMenu={(e) => e.preventDefault()}>
            <button type="button" tabIndex={-1} aria-label="Virar para a esquerda"><ChevronLeft size={38} /></button><button type="button" tabIndex={-1} aria-label="Virar para a direita"><ChevronRight size={38} /></button>
          </div>
          {!corrida && <button type="button" ref={fogoRef} className="pg-fogo" aria-label="Lançar foguete" onPointerDown={(e) => { e.preventDefault(); acao.current.foguete(); }} onClick={(e) => { if (e.detail === 0) acao.current.foguete(); }} onContextMenu={(e) => e.preventDefault()}><Rocket size={34} /><b>3</b></button>}
          <div className="pg-mini">
            <button type="button" aria-label={manual ? 'Aceleração manual. Trocar para automática' : 'Aceleração automática. Trocar para manual'} onPointerDown={(e) => { e.preventDefault(); trocarManual.current(!manual); }} onClick={(e) => { if (e.detail === 0) trocarManual.current(!manual); }} onContextMenu={(e) => e.preventDefault()}><Gauge size={21} /><small>{manual ? 'Manual' : 'Auto'}</small></button>
            <button type="button" aria-label={dentro ? 'Ver de fora' : 'Ver como quem dirige'} onPointerDown={(e) => { e.preventDefault(); trocarVisao.current(); }} onClick={(e) => { if (e.detail === 0) trocarVisao.current(); }} onContextMenu={(e) => e.preventDefault()}><Eye size={22} /><small>{dentro ? 'Dentro' : 'Fora'}</small></button>
            <button type="button" aria-label="Buzinar" onPointerDown={() => acao.current.buzina()} onContextMenu={(e) => e.preventDefault()}><Megaphone size={22} /></button>
            {!corrida && <>
            <button type="button" aria-label={`Trocar o toque da sirene. Agora: ${SIRENES[toque]}`} onPointerDown={(e) => { e.preventDefault(); trocarSirene.current(); }} onClick={(e) => { if (e.detail === 0) trocarSirene.current(); }} onContextMenu={(e) => e.preventDefault()}><Music2 size={20} /><small>{['Longa', 'Rápida', '2 tons'][toque]}</small></button>
            <button type="button" className="pc-sirene" aria-pressed={ligada} aria-label={ligada ? 'Desligar a sirene' : 'Ligar a sirene'} onPointerDown={(e) => { e.preventDefault(); acao.current.alternar(); }} onClick={(e) => { if (e.detail === 0) acao.current.alternar(); }} onContextMenu={(e) => e.preventDefault()}><Siren size={26} /><small>{ligada ? 'Ligada' : 'Desligada'}</small></button>
            </>}
          </div>
          {manual && <button type="button" className="pg-gas" aria-label="Acelerar" {...segurar('gas')}><ChevronsUp size={34} /></button>}
          <button type="button" className="pg-freio" aria-label="Freio" {...segurar('freio')}><OctagonMinus size={28} /></button>
          <button type="button" className="pg-nitro" aria-label="Turbo" {...segurar('nitro')}><Zap size={30} /></button>
        </div>
      )}
      {fim && (
        <div className="pg-over" role="alertdialog" aria-label="Fim da missão">
          <div>
            {fim.venceu && <Estrelas n={fim.estrelas} size={40} />}
            <h2>{fim.corrida ? (fim.corrida.linhas[0].eu ? 'Vitória' : fim.venceu ? 'No pódio' : 'Fim da corrida') : fim.venceu ? 'Missão completa' : 'Fim da missão'}</h2>
            <p>{fim.motivo}</p>
            {fim.corrida && <><ol className="pc-final">{fim.corrida.linhas.map((l, i) => <li key={l.nome} data-eu={l.eu}><b>{i + 1}º</b><span>{l.nome}</span><em>{cronometro(l.tempo)}</em></li>)}</ol><p>Melhor volta: {cronometro(fim.corrida.volta)}{fim.corrida.recorde ? ', novo recorde' : ''}</p></>}
            {fim.venceu && fase < MISSOES.length - 1 && <button type="button" autoFocus onClick={() => comecar(fase + 1)}>{corrida ? 'Próximo circuito' : 'Próxima missão'}</button>}
            <button type="button" onClick={() => comecar(fase)}><RotateCcw size={18} aria-hidden />Repetir</button>
            <button type="button" onClick={() => setFase(null)}>{corrida ? 'Ver circuitos' : 'Ver missões'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
