import { useEffect, useRef, useState } from 'react';
import { Car, ChevronLeft, ChevronRight, ChevronsUp, Gauge, Eye, Megaphone, Music2, OctagonMinus, RotateCcw, Siren, Star, VolumeX, Zap } from 'lucide-react';
import caminhonete from '@/assets/jogos2/of-caminhonete.webp';
import van from '@/assets/jogos2/of-van.webp';
import suv from '@/assets/jogos2/of-suv.webp';
import capa from '@/assets/jogos2/capa.webp';
import { CENARIOS, type CenarioId } from './cenarios';
import { T, criarPalco, pintar } from './tres';
import { montarMundo, type Local } from './mundo3d';
import { carregarCarro, reflexos, type Carro, type Modelo } from './carros3d';
import { criarCabine } from './cabine';
import { play } from './sfx';
import { FAIXA, guiarTransito, novoVeic, type Obra, type Veic } from './transito';
import { SIRENES, criarMotor } from './motor';

/** Uma missão por unidade socioeducativa do Acre, cada uma com cenário próprio. */
const MISSOES: { unidade: string; nome: string; cena: CenarioId; lados: Local['lados']; transito: number; vel: number; curva: number; tempo: number }[] = [
  { unidade: 'CS Feijó', nome: 'Saída de Feijó à noite', cena: 'noite', lados: 'vila', transito: 1.5, vel: 34, curva: 0.5, tempo: 74 },
  { unidade: 'CS Brasiléia', nome: 'Estrada da fronteira', cena: 'dia', lados: 'mata', transito: 1.35, vel: 35, curva: 0.7, tempo: 77 },
  { unidade: 'CS Purus', nome: 'Amanhecer em Sena Madureira', cena: 'amanhecer', lados: 'mata', transito: 1.2, vel: 36, curva: 1, tempo: 79 },
  { unidade: 'CS Juruá', nome: 'Beira do rio em Cruzeiro do Sul', cena: 'rio', lados: 'vila', transito: 1.05, vel: 37, curva: 0.8, tempo: 83 },
  { unidade: 'CS Acre', nome: 'Entardecer em Rio Branco', cena: 'cidade', lados: 'cidade', transito: 1, vel: 38, curva: 0.7, tempo: 85 },
  { unidade: 'CS Aquiri', nome: 'Ramal com chuva', cena: 'noite', lados: 'mata', transito: 0.95, vel: 39, curva: 1.3, tempo: 88 },
  { unidade: 'CS Mocinha Magalhães', nome: 'Via Verde ao entardecer', cena: 'cidade', lados: 'cidade', transito: 0.9, vel: 40, curva: 1, tempo: 90 },
  { unidade: 'CS Santa Juliana', nome: 'BR-364 ao pôr do sol', cena: 'rio', lados: 'mata', transito: 0.86, vel: 41, curva: 1.2, tempo: 93 },
];

const VEICULOS = [
  { id: 'caminhonete', nome: 'Caminhonete', dica: 'Equilibrada', src: caminhonete, corte: 0.8, lant: 0.48, extra: 0, giro: 1, nitro: 1 },
  { id: 'van', nome: 'Van de transporte', dica: 'Firme e com mais turbo', src: van, corte: 0.86, lant: 0.56, extra: -0.8, giro: 0.86, nitro: 1.45 },
  { id: 'suv', nome: 'Utilitário', dica: 'Mais rápido, turbo curto', src: suv, corte: 0.81, lant: 0.455, extra: 1.4, giro: 1.12, nitro: 0.8 },
] as const;

const KEY = 'plantaopro_perseguicao_v1', KEY_CARRO = 'plantaopro_perseguicao_carro', KEY_VISAO = 'plantaopro_perseguicao_visao', KEY_ACELERA = 'plantaopro_perseguicao_aceleracao';
const lerManual = () => { try { return localStorage.getItem(KEY_ACELERA) === 'manual'; } catch { return false; } };
const lerDentro = () => { try { return localStorage.getItem(KEY_VISAO) !== 'fora'; } catch { return true; } };
const ler = (): number[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const lerCarro = () => { try { return Math.max(0, VEICULOS.findIndex((v) => v.id === localStorage.getItem(KEY_CARRO))); } catch { return 0; } };

type Fim = { venceu: boolean; estrelas: number; motivo: string };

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
  const aviso = useRef<HTMLDivElement>(null);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const comando = useRef({ esq: false, dir: false, nitro: false, freio: false, gas: false });
  const [toque, setToque] = useState(0);
  const acao = useRef<{ buzina: () => void; sirene: (n: number) => void; alternar: () => void }>({ buzina: () => {}, sirene: () => {}, alternar: () => {} });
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
  const comecar = (k: number) => { comando.current = { esq: false, dir: false, nitro: false, freio: false, gas: false }; setFim(null); setPronto(false); setToque(0); setLigada(true); setFase(k); setRun((r) => r + 1); };

  useEffect(() => {
    if (fase === null) return;
    const cv = canvas.current!;
    const m = MISSOES[fase], ve = VEICULOS[carroEscolhido];
    let palco: ReturnType<typeof criarPalco>;
    try { palco = criarPalco(cv); } catch { setErro(true); return; }
    const { r, cena, camera } = palco;
    const mundo = montarMundo(cena, r, { cena: m.cena, chao: 'asfalto', meia: MEIA, lados: m.lados, rodovia: true, nome: m.unidade.replace('CS ', '') }), { cn, escuro } = mundo;
    const cabine = criarCabine(ve.id, escuro, !!cn.chuva, m.unidade), semReflexo = reflexos(r, cena, escuro ? 0.42 : 0.62); cabine.cena.environment = cena.environment; cabine.cena.environmentIntensity = escuro ? 0.16 : 0.45;
    const motor = criarMotor();
    let vivo = true, eu: Carro | null = null, alvoC: Carro | null = null;
    const frota: Carro[][] = [];
    // Luz de cinema: um preenchimento atrás da câmera para a traseira dos carros não ficar preta.
    const enche = new T.DirectionalLight(escuro ? 0xa9c0ff : 0xffffff, escuro ? 0.8 : 1.1); enche.position.set(3, 5, 12); cena.add(enche);
    const luzR = new T.PointLight(0xff2b22, 0, 24, 1.5), luzB = new T.PointLight(0x2a6bff, 0, 24, 1.5); cena.add(luzR, luzB);
    const farol = new T.SpotLight(0xfff2d8, escuro ? 520 : 0, 80, 0.46, 0.85, 1.45); cena.add(farol, farol.target);
    const flashes: { f: T.Sprite; l: T.Mesh; m: T.MeshBasicMaterial; cor: T.Color }[] = [], piscas: T.Sprite[][][] = [];
    void Promise.all([carregarCarro(ve.id as Modelo), carregarCarro('sedan', [null, ...TINTAS.sedan]), carregarCarro('hatch', TINTAS.hatch), carregarCarro('caminhao', TINTAS.caminhao)]).then(([a, b, c, d]) => {
      if (!vivo) return;
      eu = a.novo(); alvoC = b.novo(0); cena.add(eu.no, alvoC.no);
      const placa = pintar(320, 110, (x) => { x.fillStyle = '#eef0f3'; x.fillRect(0, 0, 320, 110); x.strokeStyle = '#12203f'; x.lineWidth = 6; x.strokeRect(5, 5, 310, 100); x.fillStyle = '#12203f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '850 58px Archivo, Arial, sans-serif'; x.fillText(m.unidade.toUpperCase(), 160, 58, 290); });
      const pl = new T.Mesh(new T.PlaneGeometry(0.46, 0.158), new T.MeshStandardMaterial({ map: placa, roughness: 0.5 })); pl.position.set(0, a.h.placa, a.h.L / 2 + 0.022); eu.casca.add(pl); const [gy, gz] = a.h.giro;
      for (const [sx, hex] of [[-0.4, 0xff2b22], [0.4, 0x2a6bff]] as const) {
        const f = new T.Sprite(new T.SpriteMaterial({ map: eu.brilho, color: hex, blending: T.AdditiveBlending, depthWrite: false })), mt = new T.MeshBasicMaterial({ color: hex, toneMapped: false }), l = new T.Mesh(new T.CapsuleGeometry(0.055, 0.42, 6, 14).rotateZ(Math.PI / 2), mt);
        l.position.set(sx * 0.8, gy, gz); f.position.set(sx * 0.8, gy + 0.03, gz + 0.12); eu.casca.add(f, l); flashes.push({ f, l, m: mt, cor: new T.Color(hex) });
      }
      const monta = (q: typeof b, n: number, de: number) => Array.from({ length: n }, (_, i) => { const k = q.novo(de + i); k.no.visible = false; cena.add(k.no); return k; });
      frota.push(monta(c, 6, 0), monta(b, 3, 1), monta(d, 3, 0));
      frota.forEach((l, t) => { piscas[t] = l.map((k) => [-1, 1].map((q) => { const z = new T.Sprite(new T.SpriteMaterial({ map: k.brilho, color: 0xffa020, blending: T.AdditiveBlending, depthWrite: false })); z.position.set(q * k.h.Lg * 0.44, k.h.A * (t === 2 ? 0.16 : 0.44), k.h.L / 2 + 0.1); z.scale.setScalar(1.15); k.casca.add(z); return z; })); });
      setPronto(true);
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

    let quadro = 0, antes = performance.now();
    let x = 0, vx = 0, vel = 0, vida = 100, nitro = 1, resta: number = m.tempo, andou = 0, tremor = 0, curva = 0, alvoCurva = 0, acabou = false, largada = 3.2, contagem = 4;
    let camX = 0, rolagem = 0, rolagemV = 0, salto = 0, saltoV = 0, sirene = true, protege = 0, raspa = 0, sai = 0, giroE = 0;
    let prox = 8, proxObra = 420 + Math.random() * 200, proxBonus = 260, cerco = 0, prende = 0, recado = 0, avisouPerto = false, semBuzina = 0;
    const carros: Veic[] = [], obras: Obra[] = [];
    const f = { d: 62, x: FAIXA, alvoX: FAIXA, v: 30, arranca: 0, pensa: 1, giro: 0 };
    const cam = new T.Vector3(4.5, 1.4, 6), olhar = new T.Vector3(0, 1, -4), pCam = new T.Vector3(), pOl = new T.Vector3();
    const dizer = (t: string, tom = '') => { const e = recadoRef.current; if (!e) return; e.textContent = t; e.dataset.tom = tom; e.dataset.on = 'true'; recado = 1.7; };
    const tecla = (e: KeyboardEvent, v: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') comando.current.esq = v;
      else if (k === 'arrowright' || k === 'd') comando.current.dir = v;
      else if (k === 'arrowup' || k === 'w') { if (manualRef.current) comando.current.gas = v; else comando.current.nitro = v; }
      else if (k === ' ' || k === 'shift') comando.current.nitro = v;
      else if (k === 'arrowdown' || k === 's') comando.current.freio = v;
      else if (k === 'h' || k === 'b') { if (v && !e.repeat) acao.current.buzina(); }
      else if (k === 'e' || k === 'f') { if (v && !e.repeat) acao.current.alternar(); }
      else if (k === 'm') { if (v && !e.repeat) { trocarManual.current(!manualRef.current); dizer(manualRef.current ? 'Aceleração manual: segure para acelerar' : 'Aceleração automática'); } }
      else if (k === 'c' || k === 'v') { if (v && !e.repeat) trocarVisao.current(); }
      else if (k === 'q') { if (v && !e.repeat) trocarSirene.current(); }
      else return;
      e.preventDefault();
    };
    const down = (e: KeyboardEvent) => tecla(e, true), up = (e: KeyboardEvent) => tecla(e, false);
    const soltar = () => { comando.current = { esq: false, dir: false, nitro: false, freio: false, gas: false }; };
    const oculto = () => motor.atualizar(0, false, 0);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', soltar); document.addEventListener('visibilitychange', oculto);

    acao.current = {
      sirene: (n) => { if (sirene) motor.sirene(n); },
      alternar: () => {
        if (acabou || prende > 0) return;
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
    motor.sirene(toqueRef.current); motor.radio();

    const terminar = (venceu: boolean, motivo: string) => {
      acabou = true; motor.parar();
      const n = venceu ? (vida > 70 ? 3 : vida > 35 ? 2 : 1) : 0;
      if (venceu) setEstrelas((v) => { const novo = v.slice(); novo[fase] = Math.max(novo[fase] ?? 0, n); try { localStorage.setItem(KEY, JSON.stringify(novo)); } catch { /* vale até fechar */ } return Array.from(novo, (s) => s ?? 0); });
      play(venceu ? 'win' : 'lose');
      setFim({ venceu, estrelas: n, motivo });
    };
    const faisca = (lado: number, n = 50) => { for (const g of fagulhas.slice(0, n)) { g.t = 0.4 + Math.random() * 0.6; g.p.visible = true; g.p.position.set(x + lado * 0.95, 0.5 + Math.random() * 0.6, -2 + Math.random() * 2); g.v.set((Math.random() - 0.5) * 9 - lado * 2, Math.random() * 6, Math.random() * 14); } };
    const bater = (dano: number, lado: number) => { vida = Math.max(0, vida - dano); protege = 0.9; vx = -lado * 5; saltoV = -90; rolagemV -= lado * 1.6; tremor = 0.7; motor.batida(); navigator.vibrate?.(120); faisca(lado); };

    const passo = (dt: number) => {
      if (!eu) return;
      if (largada > 0) {
        largada -= dt; const n = Math.ceil(largada);
        if (n < contagem) { contagem = n; motor.bip(n <= 0); }
        motor.atualizar(0.12 + Math.max(0, Math.sin(largada * 7)) * 0.1, false, 0); if (largada <= 0) vel = 14; return;
      }
      semBuzina -= dt; protege -= dt; tremor = Math.max(0, tremor - dt);
      if (recado > 0) { recado -= dt; if (recado <= 0 && recadoRef.current) recadoRef.current.dataset.on = 'false'; }
      // Interceptado: os dois encostam e param, com a câmera dando a volta.
      if (prende > 0) {
        prende -= dt; vel = Math.max(0, vel - 15 * dt); f.v = Math.max(0, f.v - 15 * dt); f.d += (8.4 - f.d) * dt * 2.2; const antesX = f.x; f.x += (5.7 - f.x) * dt * 1.8; f.giro = (f.x - antesX) / Math.max(dt, 0.001); const ax = x; x += (4.4 - x) * dt * 1.6; vx = (x - ax) / Math.max(dt, 0.001);
        andou += vel * dt; for (const o of carros) o.z += (o.v - vel) * dt; for (const o of obras) o.z -= vel * dt; motor.atualizar(vel / 60, false, 0, vel > 4 ? 0.6 : 0);
        if (prende <= 0) terminar(true, `Veículo interceptado com ${Math.ceil(resta)} s de sobra e a viatura em ${Math.round(vida)}%.`); return;
      }
      const c = comando.current, turbo = c.nitro && nitro > 0.02 && !c.freio, solto = manualRef.current && !turbo && (!c.gas || c.freio), topo = m.vel + ve.extra;
      nitro = Math.max(0, Math.min(1, nitro + (turbo ? (-dt * 0.36) / ve.nitro : dt * 0.055)));
      const fora = Math.abs(x) > 5.5;
      vel += ((c.freio ? 15 : topo + (turbo ? 15 : 0) - (fora ? 9 : 0)) - vel) * Math.min(1, dt * (solto ? 0 : c.freio ? 1.9 : turbo ? 1.1 : 0.75));
      // No manual, sem acelerador o motor segura o carro, e o freio leva até parar.
      if (solto) vel = Math.max(0, vel - (c.freio ? 17 : 2.4 + vel * 0.06) * dt);
      andou += vel * dt; resta -= dt;
      curva += (alvoCurva - curva) * dt * 0.6; if (Math.random() < dt * 0.3) alvoCurva = (Math.random() * 2 - 1) * m.curva;
      const volante = (c.dir ? 1 : 0) - (c.esq ? 1 : 0), pega = Math.min(1, vel / 22) * (cn.chuva ? 0.86 : 1);
      vx += (volante * 9.2 * ve.giro * pega - vx) * Math.min(1, dt * (volante ? 4.6 : 6) * (cn.chuva ? 0.7 : 1));
      x += (vx - curva * 1.7 * (vel / m.vel)) * dt;
      if (Math.abs(x) > LIMITE) { const s = Math.sign(x); x = s * LIMITE; if (raspa <= 0) { raspa = 0.45; vida = Math.max(0, vida - 4); tremor = 0.3; faisca(s, 18); play('bloqueio'); } vx = -s * 2.2; vel *= 1 - dt * 0.9; } raspa -= dt;
      camX += (x * 0.74 - camX) * Math.min(1, dt * 4.5);
      rolagemV += ((-vx * 0.13 - rolagem) * 90 - rolagemV * 11) * dt; rolagem += rolagemV * dt;
      if (c.freio && vel > 22) saltoV -= dt * 260; saltoV += (-salto * 160 - saltoV * 11) * dt; salto += saltoV * dt;

      // Quem chega na pista: de um a dois por vez, sempre com uma faixa livre.
      prox -= Math.max(6, vel - 18) * dt;
      if (prox <= 0 && carros.filter((o) => o.z > -14).length < 11) {
        prox = m.transito * (11 + Math.random() * 10); const l = Math.floor(Math.random() * 3) - 1;
        for (const [q, z] of [[l, 150], ...(Math.random() < 0.45 ? [[((l + 2) % 3) - 1, 158 + Math.random() * 8]] : [])]) { if (obras.some((o) => Math.abs(o.z - z) < 26 && Math.abs(o.x - q * FAIXA) < 2)) continue; const s = Math.random(); carros.push(novoVeic(z, q, 17 + Math.random() * 5 - (s > 0.8 ? 3 : 0), s > 0.8 ? 2 : s > 0.55 ? 1 : 0, Math.floor(Math.random() * 6))); }
      }
      proxObra -= vel * dt; if (fase > 0 && proxObra <= 0 && obras.length < 2) { proxObra = 520 - fase * 26 + Math.random() * 260; const q = (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.3 ? 0 : 1) * FAIXA; if (!carros.some((o) => o.z > 135 && Math.abs(o.x - q) < 2)) { obras.push({ z: 165, x: q, batida: false }); const i = obras.length - 1; canteiros[i].cones.forEach((k) => { k.rotation.set(0, 0, 0); k.position.y = 0; }); dizer(`Obra na faixa ${q < -1 ? 'da esquerda' : q > 1 ? 'da direita' : 'do meio'}`, 'alerta'); } }
      proxBonus -= vel * dt; if (proxBonus <= 0) { proxBonus = 330 + Math.random() * 200; const b = bonus[vida < 60 && Math.random() < 0.7 ? 1 : 0]; if (b.z < -10) { b.z = 150; b.x = (Math.floor(Math.random() * 3) - 1) * FAIXA; } }
      for (const [i, b] of bonus.entries()) { if (b.z < -10) continue; b.z -= vel * dt; if (Math.abs(b.z) < 2.4 && Math.abs(b.x - x) < 1.7) { b.z = -99; play('target'); if (i) { vida = Math.min(100, vida + 25); dizer('Reparo: +25%', 'bom'); } else { nitro = Math.min(1, nitro + 0.5); dizer('Turbo recarregado', 'bom'); } } }

      guiarTransito(carros, obras, x, sirene, vel, dt);
      for (let i = carros.length - 1; i >= 0; i--) {
        const o = carros[i], dx = o.x - x;
        if (!o.passou && o.z < 0) { o.passou = true; const perto = Math.abs(dx) < 2.75; motor.passagem(dx / 5, perto); if (perto && protege <= 0 && vel > 30) { nitro = Math.min(1, nitro + 0.1); dizer('Raspando: +10% de turbo', 'bom'); } }
        if (protege <= 0 && !o.batido && o.z < 4.6 && o.z > -4.3 && Math.abs(dx) < 1.78) { o.batido = 1; o.v = Math.max(o.v, vel * 0.75); vel *= 0.55; bater(o.tipo === 2 ? 28 : 20, Math.sign(dx) || 1); }
        if (o.z < (dentroRef.current ? -60 : -16) || o.z > 230) carros.splice(i, 1);
      }
      for (let i = obras.length - 1; i >= 0; i--) { const o = obras[i]; o.z -= vel * dt; if (!o.batida && protege <= 0 && o.z < 9 && o.z > -7 && Math.abs(o.x - x) < 2.1) { o.batida = true; vel *= 0.7; bater(14, Math.sign(o.x - x) || 1); } if (o.z < -18) { obras.splice(i, 1); canteiros.reverse(); } }

      // Quem foge: dirige de verdade, desvia do trânsito, arranca quando encurralado.
      const perto = f.d < 24; f.arranca -= dt; f.pensa -= dt;
      const barra = carros.filter((o) => o.z > f.d - 3 && o.z < f.d + 34 && Math.abs(o.x - f.alvoX) < 2.1)[0] ?? obras.filter((o) => o.z > f.d - 6 && o.z < f.d + 40 && Math.abs(o.x - f.alvoX) < 2.1)[0];
      if (barra) { const op = [-1, 0, 1].map((q) => q * FAIXA).filter((q) => ![...carros, ...obras].some((o) => Math.abs(o.x - q) < 2 && o.z > f.d - 7 && o.z < f.d + 26)).sort((p, q) => Math.abs(p - f.x) - Math.abs(q - f.x)); if (op.length) f.alvoX = op[0]; }
      else if (perto && f.pensa <= 0) { f.pensa = 1.5 + Math.random() * 1.6; const joga = Math.random(); if (joga < 0.38) { f.arranca = 1.1; dizer('Ele arrancou', 'alerta'); } else f.alvoX = Math.max(-1, Math.min(1, Math.round(x / FAIXA))) * FAIXA; }
      const travado = barra && Math.abs(barra.x - f.x) < 2 && barra.z - f.d < 13;
      const quer = m.vel + (sirene ? 1.2 : -3.2) + (f.arranca > 0 ? 9 : 0) - (f.d > 130 ? 5 : 0) + (f.d < 7 ? 2.5 : 0) + Math.sin(andou / 130) * 1.6;
      f.v += ((travado ? 21 : quer) - f.v) * Math.min(1, dt * (travado ? 2.6 : 1.3)); f.d += (f.v - vel) * dt;
      const ax = f.x; f.x += Math.sign(f.alvoX - f.x) * Math.min(Math.abs(f.alvoX - f.x), 5.6 * dt); f.giro += ((f.x - ax) / Math.max(dt, 0.001) - f.giro) * Math.min(1, dt * 7);
      if (f.d < 4.9 && f.d > -4.9 && Math.abs(f.x - x) < 1.95) { if (f.d >= 0) { f.d = 5; f.v = Math.max(f.v, vel + 2); vel = Math.min(vel, f.v - 1); if (protege <= 0) bater(6, Math.sign(f.x - x) || 1); } else f.d = Math.min(f.d, -5); }
      if (f.d < -9) { f.d = -9; f.v = vel; }
      const noCerco = f.d < 15; cerco = Math.max(0, Math.min(1, cerco + (noCerco ? dt / (sirene ? 2.6 : 5) : -dt * 0.22)));
      if (f.d < 45 && !avisouPerto) { avisouPerto = true; motor.radio(); dizer('Chegue a menos de 15 m e fique colado', 'alerta'); }
      motor.atualizar(Math.min(0.999, vel / (m.vel + 18)), turbo, fora ? 0.6 : Math.abs(vx) > 7 ? (Math.abs(vx) - 7) * 0.4 : 0, c.freio && vel > 19 ? 1 : 0);
      if (vida <= 0) terminar(false, 'A viatura não aguentou as batidas.');
      else if (cerco >= 1) { prende = 3.4; sirene = true; setLigada(true); motor.sirene(toqueRef.current); motor.radio(); dizer('Cercado. Encostando', 'bom'); for (const o of carros) { o.abrindo = true; if (Math.abs(o.x - 5) < 4 && o.z < 40) o.z = Math.min(o.z, -14); } obras.length = 0; }
      else if (f.d > 260) terminar(false, 'O veículo sumiu de vista.');
      else if (resta <= 0) terminar(false, 'O tempo acabou e o veículo escapou.');
    };

    const partes = hud.current ? Object.fromEntries(Array.from(hud.current.querySelectorAll<HTMLElement>('[data-k]')).map((e) => [e.dataset.k!, e])) : {};
    const por = (k: string, t: string) => { const e = partes[k]; if (e && e.textContent !== t) e.textContent = t; };
    const desenhar = (t: number, dt: number) => {
      const retrato = camera.aspect < 1, bate = Math.floor(t / 110) % 4, vai = largada <= 0, fimCena = prende > 0 || (acabou && cerco >= 1), naCabine = dentroRef.current && largada < 0.75 && !fimCena && !!eu;
      const turbo = vai && !fimCena && comando.current.nitro && nitro > 0.02 && !comando.current.freio, freia = (comando.current.freio && vai) || fimCena;
      mundo.mover(andou, camX, t, fimCena ? 0 : curva * 0.0011);
      const gira = (c: Carro, v: number, dir = 0) => { for (const k of c.rodas) { k.w.rotation.x -= (v * dt) / c.h.raio; if (k.frente) k.e.rotation.y = dir; } };
      if (eu) {
        eu.no.visible = !naCabine;
        giroE += (-vx * 0.021 - curva * 0.04 - giroE) * Math.min(1, dt * 9); eu.no.position.set(x, 0, 0); eu.no.rotation.y = giroE;
        eu.casca.rotation.set(freia && vel > 3 ? -0.026 : turbo ? 0.02 : 0, 0, -rolagem * 0.05); eu.casca.position.y = Math.sin(andou * 0.9) * 0.008 * Math.min(1, vel / 20) + salto * 0.002;
        gira(eu, vai ? vel : 0, -vx * 0.032);
        eu.lanternas.forEach((l) => { l.material.opacity = freia ? 1 : 0.4; l.scale.setScalar(freia ? 1.2 : 0.5); });
        flashes.forEach(({ f: s, m: mt, cor }, i) => { const on = sirene && (i ? bate === 2 || bate === 0 : bate === 1 || bate === 3); s.material.opacity = on ? 0.95 : 0; s.scale.setScalar(on ? 2.1 : 0.6); mt.color.copy(cor).multiplyScalar(on ? 1.9 : 0.28); });
        const forca = 16 + cn.noite * 60; luzR.position.set(x - 1.6, 2.7, -1.2); luzB.position.set(x + 1.6, 2.7, -1.2); luzR.intensity = sirene && bate % 2 ? forca : 0; luzB.intensity = sirene && !(bate % 2) ? forca * 1.3 : 0;
        farol.position.set(x, 0.95, -2.4); farol.target.position.set(x + vx * 0.5 + curva * 3, 0, -30);
        sai -= dt * (vel / 30); if (vai && vel > 6 && sai <= 0) { sai = 0.045; for (const lado of [-1, 1]) { const g = nuvem.find((q) => q.t <= 0); if (g) { g.t = 0.55; g.p.visible = true; g.p.position.set(x + lado * eu.h.Lg * 0.43, 0.2, eu.h.L * 0.36); g.p.scale.setScalar(0.35); g.v.set(lado * 0.9 + (Math.random() - 0.5), 1 + Math.random(), 7 + Math.random() * 5); } } }
      }
      for (const g of nuvem) { if (g.t <= 0) continue; g.t -= dt; g.p.position.addScaledVector(g.v, dt); g.p.scale.addScalar(dt * 3); g.p.material.opacity = Math.max(0, g.t) * (cn.chuva ? 0.55 : Math.abs(x) > 5.5 || freia || Math.abs(vx) > 7 ? 0.6 : 0.08); if (g.t <= 0) g.p.visible = false; }
      for (const g of fagulhas) { if (g.t <= 0) continue; g.t -= dt; g.v.y -= 13 * dt; g.p.position.addScaledVector(g.v, dt); g.p.lookAt(g.p.position.clone().add(g.v)); if (g.t <= 0 || g.p.position.y < 0) { g.t = 0; g.p.visible = false; } }
      for (const l of frota) for (const c of l) c.no.visible = false;
      const aceso = Math.floor(t / 280) % 2 === 0;
      if (frota.length) for (const o of carros) {
        const l = frota[o.tipo]; let i = o.cor % l.length; for (let k = 0; k < l.length && l[i].no.visible; k++) i = (i + 1) % l.length; const c = l[i]; if (c.no.visible) continue; o.cor = i;
        c.no.visible = o.z < 125; c.no.position.set(o.x, 0, -o.z); if (o.batido) o.batido += dt; c.no.rotation.y = o.batido ? -Math.sign(o.x) * Math.min(0.75, (o.batido - 1) * 1.5) : -o.giro * 0.028; c.casca.rotation.z = o.giro * 0.007; gira(c, o.v, -o.giro * 0.03);
        const freando = o.v < o.vBase * 0.9; c.lanternas.forEach((q) => { q.material.opacity = freando ? 1 : 0.3 + cn.noite * 0.4; q.scale.setScalar(freando ? 0.95 : 0.5); });
        piscas[o.tipo][i].forEach((s, q) => { s.visible = aceso && (o.batido > 0 || (o.pisca > 0 && (q ? 1 : -1) === Math.sign(o.alvoX - o.x || (o.abrindo ? o.x : 0)))); });
      }
      canteiros.forEach((k, i) => { const o = obras[i]; k.g.visible = !!o && o.z < 130; if (!o) return; k.g.position.set(o.x, 0, -o.z); k.cav.rotation.x = o.batida ? Math.max(-1.4, k.cav.rotation.x - dt * 6) : 0; if (o.batida) k.cones.forEach((c, j) => { c.rotation.x -= dt * (4 + j); c.position.y = Math.max(0, c.position.y + dt * (j % 2 ? 2 : -1)); }); });
      for (const b of bonus) { b.g.visible = b.z > -8 && b.z < 120; b.g.position.set(b.x, 1.15 + Math.sin(t / 260) * 0.1, -b.z); b.g.rotation.y = t / 500; }
      if (alvoC) {
        const visto = f.d < 125; alvoC.no.visible = visto; alvoC.no.position.set(f.x, 0, -f.d); alvoC.no.rotation.y = -f.giro * 0.03; alvoC.casca.rotation.z = f.giro * 0.009; gira(alvoC, vai ? f.v : 0, -f.giro * 0.03);
        const fr = fimCena || f.v < m.vel - 6; alvoC.lanternas.forEach((q) => { q.material.opacity = fr ? 1 : 0.55; q.scale.setScalar(fr ? 1.15 : 0.6); });
        seta.visible = vai && !fimCena && !acabou; const zs = Math.min(110, f.d); seta.position.set(f.x, 2.2 + zs * 0.012 + Math.sin(t / 220) * 0.1, -zs); seta.scale.setScalar(1 + zs * 0.013); seta.rotation.y = t / 600;
      }
      // Câmera baixa e colada, com atraso; abre no turbo e gira na abertura e na interceptação.
      const van = ve.id === 'van', dist = (van ? 8.2 : 7) + (retrato ? 3.2 : 0) + (turbo ? 1.2 : 0) - (freia ? 0.7 : 0);
      if (fimCena) { const a = t / 2600; pCam.set((x + f.x) / 2 + Math.sin(a) * (retrato ? 15 : 11) - 3, 2.4, -f.d / 2 + Math.cos(a) * (retrato ? 15 : 11)); pOl.set((x + f.x) / 2, 0.9, -f.d / 2); }
      else if (!vai) { const k = Math.max(0, largada - 0.6) / 2.6; pCam.set(x + Math.sin(k * 2.1) * 6.4, 1.1 + (1 - k) * 1.3, Math.cos(k * 2.1) * (dist - 0.4)); pOl.set(x, 1, -8 * (1 - k)); }
      else { pCam.set(camX, (van ? 3.2 : 2.35) + (retrato ? 1 : 0), dist); pOl.set(camX * 0.9 + vx * 0.13, van ? 1.5 : 1.25, -13); }
      const q = 1 - Math.exp(-dt * (vai && !fimCena ? 7 : 3.2)); cam.lerp(pCam, q); olhar.lerp(pOl, q);
      if (naCabine) { const alto = van ? 1.95 : 1.5; cam.set(x - 0.36 - rolagem * 0.012, alto + salto * 0.003 + Math.sin(andou * 0.9) * 0.006 * Math.min(1, vel / 20), -0.2 + (turbo ? 0.04 : freia ? -0.07 : 0)); olhar.set(cam.x + vx * 0.42 + curva * 1.5, cam.y - 2.1 - (freia ? 0.35 : 0) + (turbo ? 0.15 : 0), -20.2); }
      camera.position.copy(cam);
      const treme = tremor * (naCabine ? 0.16 : 0.5) + (vai && !fimCena ? Math.max(0, vel - m.vel) * (naCabine ? 0.0005 : 0.0016) : 0); if (treme > 0) { camera.position.x += (Math.random() - 0.5) * treme; camera.position.y += (Math.random() - 0.5) * treme * 0.6; }
      camera.lookAt(olhar); if (vai && !fimCena) camera.rotation.z += -vx * (naCabine ? 0.0022 : 0.0034) - curva * 0.012;
      const fov = naCabine ? (retrato ? 80 : 62) + (turbo ? 7 : 0) : (retrato ? 66 : 56) + (turbo ? 14 : 0); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3.2); camera.updateProjectionMatrix(); }
      if (naCabine) {
        cabine.mover({ volta: comando.current.dir === comando.current.esq ? 0 : comando.current.dir ? 1 : -1, vx, vel: vai ? vel : 0, topo: m.vel + 18, nitro, vida, sirene, bate, turbo, freia, x, alvo: { x: f.x, d: f.d }, carros, obras, cerco, salto, rolagem, tremor, aspecto: camera.aspect, fov: camera.fov }, dt, t);
        cabine.espelho(r, cena, mundo, x);
      }
      r.render(cena, camera);
      if (naCabine) { r.autoClear = false; r.clearDepth(); r.render(cabine.cena, cabine.camera); r.autoClear = true; }

      const n = Math.ceil(largada), txt = largada > 0 ? `${n > 3 ? 3 : n}|${m.unidade}` : largada > -0.8 ? `Vai|Alcance o sedã vermelho` : '';
      if (largada <= 0 && largada > -1) largada -= dt;
      const av = aviso.current; if (av && av.dataset.t !== txt) { av.dataset.t = txt; const [a, b] = txt.split('|'); av.replaceChildren(); if (a) { const h = document.createElement('b'), p = document.createElement('span'); h.textContent = a; p.textContent = b; av.append(h, p); } }
      const kmh = vai ? Math.round(vel * 3.6) : 0; por('dist', `${Math.max(0, Math.round(f.d))} m`); por('tempo', `${Math.max(0, Math.ceil(resta))}`); por('dano', `${Math.round(vida)}%`); por('kmh', String(kmh)); por('marcha', vai ? String(Math.min(6, 1 + Math.floor(kmh / 32))) : 'N');
      if (partes.arco) partes.arco.style.strokeDashoffset = String(100 - Math.min(100, kmh / 2.1)); if (partes.nitro) partes.nitro.style.transform = `scaleX(${nitro})`; if (partes.vida) partes.vida.style.transform = `scaleX(${vida / 100})`;
      if (partes.alvo) partes.alvo.style.left = `${Math.max(3, Math.min(97, 8 + (f.d / 200) * 89))}%`; if (partes.cerco) { partes.cerco.parentElement!.dataset.on = String(cerco > 0.01 && !acabou); partes.cerco.style.transform = `scaleX(${cerco})`; }
      if (hud.current) { hud.current.dataset.turbo = String(turbo); hud.current.dataset.cabine = String(naCabine); hud.current.dataset.pouco = String(resta < 11 && vai); }
    };

    const loop = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - antes) / 1000)); antes = t;
      if (!acabou && !document.hidden) passo(dt);
      desenhar(t, document.hidden ? 0 : dt);
      quadro = requestAnimationFrame(loop);
    };
    quadro = requestAnimationFrame(loop);
    return () => { vivo = false; cancelAnimationFrame(quadro); semReflexo(); cabine.fechar(); mundo.fim(); palco.fechar(); motor.parar(); acao.current = { buzina: () => {}, sirene: () => {}, alternar: () => {} }; window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', soltar); document.removeEventListener('visibilitychange', oculto); };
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
  const Estrelas = ({ n, size = 16 }: { n: number; size?: number }) => <span className="pg-stars" aria-label={`${n} de 3 estrelas`}>{[0, 1, 2].map((i) => <Star key={i} size={size} data-on={i < n} />)}</span>;

  if (fase === null) return (
    <div className="pg-menu">
      <img src={capa} alt="Viatura em perseguição noturna numa estrada molhada" />
      <div>
        <h2>Perseguição</h2>
        <p>Um sedã vermelho está em fuga. Alcance, fique a menos de 15 m até fechar o cerco e faça ele encostar.</p>
        <ul className="pg-regras"><li><Siren size={18} aria-hidden /><span><b>Sirene ligada:</b> o trânsito abre para o acostamento, mas ele acelera.</span></li><li><VolumeX size={18} aria-hidden /><span><b>Sirene desligada:</b> ele relaxa, mas os carros fecham a sua faixa.</span></li></ul>
        <fieldset className="pg-modo">
          <legend>Aceleração</legend>
          {([[false, 'Automática', 'O carro acelera sozinho, você só dirige'], [true, 'Manual', 'Seta para cima ou W acelera, para baixo ou S freia']] as const).map(([v, nome, dica]) => (
            <label key={nome} data-on={manual === v}><input type="radio" name="aceleracao" checked={manual === v} onChange={() => trocarManual.current(v)} /><b>{nome}</b><small>{dica}</small></label>
          ))}
        </fieldset>
        <p className="pg-how">Teclado: setas ou A e D viram, {manual ? 'seta para cima ou W acelera, Espaço ou Shift solta o turbo' : 'seta para cima, W, Espaço ou Shift solta o turbo'}, seta para baixo ou S freia. E liga a sirene, Q troca o toque, H buzina, C muda a visão e M troca a aceleração. No celular, use os botões na tela.</p>
        <fieldset className="pg-carros">
          <legend>Escolha a viatura</legend>
          {VEICULOS.map((v, i) => (
            <label key={v.id} data-on={i === carroEscolhido}>
              <input type="radio" name="viatura" checked={i === carroEscolhido} onChange={() => escolher(i)} />
              <img src={v.src} alt="" /><b>{v.nome}</b><small>{v.dica}</small>
            </label>
          ))}
        </fieldset>
      </div>
      <ol className="pg-missoes mi-list">{MISSOES.map((m, i) => (
        <li key={m.unidade}><button type="button" onClick={() => comecar(i)}>
          <img src={CENARIOS[m.cena].fundo} alt="" />
          <span><b>{m.unidade}</b><small>{m.nome}</small></span><Estrelas n={estrelas[i] ?? 0} />
        </button></li>
      ))}</ol>
    </div>
  );

  return (
    <div className="pg-stage">
      <canvas key={run} ref={canvas} aria-label="Pista: a viatura segue o veículo em fuga" />
      <div className="pg-aviso" ref={aviso} aria-live="polite" />
      {(!pronto || erro) && <div className="pg-carrega" role="status">{erro ? 'Este aparelho não conseguiu abrir o jogo em 3D.' : 'Preparando a viatura…'}</div>}
      <div className="pc-hud" ref={hud}>
        <div className="pc-linhas" aria-hidden />
        <div className="pc-topo">
          <span className="pc-tempo">Tempo<b data-k="tempo" /></span>
          <div className="pc-rota"><i><Siren size={14} aria-hidden /></i><i className="pc-alvo" data-k="alvo"><Car size={14} aria-hidden /></i><b data-k="dist" /></div>
          <span className="pc-dano">Viatura<b data-k="dano" /><i><u data-k="vida" /></i></span>
        </div>
        <div className="pc-cerco" data-on="false"><span>Fechando o cerco</span><i><u data-k="cerco" /></i></div>
        <div className="pc-painel">
          <svg viewBox="0 0 120 92" aria-hidden><path pathLength={100} d="M18 86A48 48 0 1 1 102 86" /><path pathLength={100} data-k="arco" d="M18 86A48 48 0 1 1 102 86" /></svg>
          <b data-k="kmh" /><small>km/h</small><em data-k="marcha" /><i className="pc-nitro"><u data-k="nitro" /></i>
        </div>
      </div>
      <p className="pc-recado" ref={recadoRef} data-on="false" role="status" />
      {!fim && (
        <div className="pg-pad">
          <button type="button" aria-label="Virar para a esquerda" {...segurar('esq')}><ChevronLeft size={34} /></button>
          <button type="button" aria-label="Virar para a direita" {...segurar('dir')}><ChevronRight size={34} /></button>
          <div className="pg-mini">
            <button type="button" aria-label={manual ? 'Aceleração manual. Trocar para automática' : 'Aceleração automática. Trocar para manual'} onPointerDown={(e) => { e.preventDefault(); trocarManual.current(!manual); }} onClick={(e) => { if (e.detail === 0) trocarManual.current(!manual); }} onContextMenu={(e) => e.preventDefault()}><Gauge size={21} /><small>{manual ? 'Manual' : 'Auto'}</small></button>
            <button type="button" aria-label={dentro ? 'Ver a viatura de fora' : 'Ver de dentro da viatura'} onPointerDown={(e) => { e.preventDefault(); trocarVisao.current(); }} onClick={(e) => { if (e.detail === 0) trocarVisao.current(); }} onContextMenu={(e) => e.preventDefault()}><Eye size={22} /><small>{dentro ? 'Dentro' : 'Fora'}</small></button>
            <button type="button" aria-label="Buzinar" onPointerDown={() => acao.current.buzina()} onContextMenu={(e) => e.preventDefault()}><Megaphone size={22} /></button>
            <button type="button" aria-label={`Trocar o toque da sirene. Agora: ${SIRENES[toque]}`} onPointerDown={(e) => { e.preventDefault(); trocarSirene.current(); }} onClick={(e) => { if (e.detail === 0) trocarSirene.current(); }} onContextMenu={(e) => e.preventDefault()}><Music2 size={20} /><small>{['Longa', 'Rápida', '2 tons'][toque]}</small></button>
            <button type="button" className="pc-sirene" aria-pressed={ligada} aria-label={ligada ? 'Desligar a sirene' : 'Ligar a sirene'} onPointerDown={(e) => { e.preventDefault(); acao.current.alternar(); }} onClick={(e) => { if (e.detail === 0) acao.current.alternar(); }} onContextMenu={(e) => e.preventDefault()}><Siren size={26} /><small>{ligada ? 'Ligada' : 'Desligada'}</small></button>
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
            <h2>{fim.venceu ? 'Missão cumprida' : 'Fim da missão'}</h2>
            <p>{fim.motivo}</p>
            {fim.venceu && fase < MISSOES.length - 1 && <button type="button" autoFocus onClick={() => comecar(fase + 1)}>Próxima missão</button>}
            <button type="button" onClick={() => comecar(fase)}><RotateCcw size={18} aria-hidden />Repetir</button>
            <button type="button" onClick={() => setFase(null)}>Ver missões</button>
          </div>
        </div>
      )}
    </div>
  );
}
