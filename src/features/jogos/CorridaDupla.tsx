import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ChevronsUp, Eye, Footprints, Hand, OctagonMinus, Zap } from 'lucide-react';
import { bracoNaJanela, carregarBracos, guiar, type BracoFora, type Bracos } from './bracos';
import { FESTA, comemorar, criarEmpinada, criarGestos, type Gesto } from './festa';
import { criarCabine } from './cabine';
import { reflexos, type Carro, type Modelo } from './carros3d';
import { INTERIORES } from './interiores';
import { criarCambio } from './cambio';
import { cronometro, DIFICULDADE, EQUIPES, guiarRivais, largar, LARGADA2, LINHA, mapa, relogio, rumo, tabela, tracado, VOLTA } from './circuito';
import { DOBRA } from './tracados';
import { apartar, contato, criarDisputa, machucar, rodopio } from './disputa';
import { CONTATO, criarDuelo, LEVANTA, poseChute, TOMBO, tranco, type Lance } from './duelo';
import { carregarMeu, carregarRivais, criarPortico, etiqueta, type Escolha } from './frotaCorrida';
import abreFeijo from '@/assets/jogos2/abre-feijo.webp';
import abrePrefeitura from '@/assets/jogos2/abre-prefeitura.webp';
import { CARROS, CIDADE, modelosRivais, MOTOS, nomesRivais, PROVAS, RITMO } from './garagem';
import type { Leitura } from './lcd';
import { criarMotor } from './motor';
import { abalo, balanco, criarRelogio, emPassos } from './passo';
import { criarPista } from './pista';
import { aoPausar, emPausa, quieto } from './pausa';
import { criarProva } from './prova';
import { emVoltas, julgar, tempoFora, volteia, voltasDe } from './derrota';
import { CENARIOS } from './cenarios';
import { montarMundo } from './mundo3d';
import { criarPiloto, PARADO } from './pilotagem';
import type { Postura } from './piloto';
import { play } from './sfx';
import { criarPalco, LEVE, pintar, T } from './tres';

type Rodante = Omit<Carro, 'rodas'> & { rodas: { e: T.Object3D; w: T.Object3D; frente: boolean }[]; quem?: T.Mesh | null; painel?: ((k: Leitura) => void) | null; postura?: Postura; chutar?: (lado: number, arma: number, estica: number) => void; soPerna?: (v: boolean) => void; erguer?: (esq: number, dir: number, balanca?: number, tipo?: Gesto['tipo']) => void; pender?: (lado: number, baixo: number) => void; corrente?: { anda: (d: number, raio: number) => void } | null };
type Acao = 'esq' | 'dir' | 'gas' | 'nitro' | 'freio';
export type Linhas = ReturnType<typeof tabela>;
const MEIA = 7.4, CSS = ['#ffc93c', '#5aa2ff'];
/** Jogador 1 nas setas, jogador 2 nas letras. Pela posição da tecla, para valer em qualquer teclado. */
const AVISE = matchMedia('(pointer: coarse)').matches ? ['Segure o acelerador para andar', 'Segure o acelerador para andar'] : ['Segure a seta para cima para acelerar', 'Segure W para acelerar'];
const TECLAS: Record<string, [number, Acao | 'empurra']> = { ArrowLeft: [0, 'esq'], ArrowRight: [0, 'dir'], ArrowUp: [0, 'gas'], ArrowDown: [0, 'freio'], Enter: [0, 'nitro'], NumpadEnter: [0, 'nitro'], Period: [0, 'empurra'], Slash: [0, 'empurra'], KeyA: [1, 'esq'], KeyD: [1, 'dir'], KeyW: [1, 'gas'], Space: [1, 'nitro'], KeyS: [1, 'freio'], KeyF: [1, 'empurra'] };
/** Cada um troca a própria visão: vírgula para o jogador 1, C para o jogador 2. */
const GESTO: Record<string, number> = { KeyM: 0, KeyG: 1 };
const OLHAR: Record<string, number> = { Comma: 0, KeyC: 1 }, KEY_OLHAR = 'plantaopro_corrida_dupla_visao';
const lerOlhar = (): [boolean, boolean] => { try { const v = localStorage.getItem(KEY_OLHAR) ?? '11'; return [v[0] !== '0', v[1] !== '0']; } catch { return [true, true]; } };
const deita = (t: number) => (!t ? 0 : t < 0.4 ? (t / 0.4) ** 2 : t < TOMBO ? 1 : Math.max(0, 1 - (t - TOMBO) / (LEVANTA - TOMBO)));

/** Corrida de dois jogadores no mesmo aparelho, com a tela dividida, contra os cinco rivais do computador. */
export function CorridaDupla({ fase, voltas, nivel, escolhas, nomes, aoFim, children }: { fase: number; voltas: number; nivel: number; escolhas: [Escolha, Escolha]; nomes: [string, string]; aoFim: (linhas: Linhas, melhorVolta: number) => void; children?: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null), lados = useRef<(HTMLElement | null)[]>([null, null]), comandos = useRef([{ ...PARADO }, { ...PARADO }]), empurrar = useRef((_: number) => {}), gesto = useRef((_: number) => {}), fimRef = useRef(aoFim); fimRef.current = aoFim;
  const [dentro, setDentro] = useState(lerOlhar), dentroRef = useRef(dentro); dentroRef.current = dentro;
  const trocarOlhar = useRef((_: number) => {}); trocarOlhar.current = (i) => { const n: [boolean, boolean] = [...dentro]; n[i] = !n[i]; setDentro(n); try { localStorage.setItem(KEY_OLHAR, n.map(Number).join('')); } catch { /* vale até fechar */ } };
  const [pronto, setPronto] = useState(false), [erro, setErro] = useState(false), motos = escolhas[0].moto, prova = PROVAS[fase];

  useEffect(() => {
    const cv = canvas.current!; let palco: ReturnType<typeof criarPalco>;
    try { palco = criarPalco(cv, false, LEVE ? 1 : 1.25); } catch { setErro(true); return; }
    const { r, cena } = palco, q1 = escolhas[0].q, esc = q1.esc, vel = prova.vel * esc * RITMO, duracao = criarProva(voltas);
    // Os dois correm no mesmo ritmo, e o velocímetro mostra o mesmo número para a mesma velocidade.
    const topoKmh = Math.max(q1.max, escolhas[1].q.max);
    const mundo = montarMundo(cena, r, { cena: prova.cena, chao: prova.tema === 'trilha' ? 'terra' : 'asfalto', meia: MEIA, lados: prova.lados, rodovia: false, autodromo: prova.tema === 'gp', tema: prova.tema, brasil: prova.brasil, setores: prova.setores, prova: prova.unidade.toUpperCase(), nome: prova.unidade, cidade: CIDADE }), { cn, escuro } = mundo;
    const semReflexo = reflexos(r, cena, escuro ? 0.42 : 0.62), portico = criarPortico(MEIA, prova.unidade, prova.tema === 'feijo'); cena.add(portico);
    const enche = new T.DirectionalLight(escuro ? 0xa9c0ff : 0xffffff, (escuro ? 0.8 : 1.1) * (motos ? 1.7 : 1)); enche.position.set(3, motos ? 3.4 : 5, 12); cena.add(enche);
    const farol = new T.SpotLight(0xfff2d8, escuro ? (motos ? 260 : 520) : 0, 80, 0.46, 0.85, 1.45); cena.add(farol, farol.target);
    const rivais = largar(vel, fase, DIFICULDADE[nivel].pericia, nomesRivais(motos ? MOTOS : CARROS, q1, LEVE), esc, true), disputa = motos ? null : criarDisputa(nivel);
    // Os dois com a mesma direção e o mesmo turbo: quem decide é a pilotagem.
    const igual = (k: 'giro' | 'nitro') => (q1[k] + escolhas[1].q[k]) / 2;
    const J = escolhas.map((e, i) => ({
      i, nome: nomes[i], ve: e.q, motor: criarMotor(e.q.id, { pan: i ? -0.55 : 0.55, volume: 0.75 }), cx: criarCambio(e.q.id), duelo: motos ? criarDuelo(fase) : null, camera: new T.PerspectiveCamera(56, 1, 0.3, 260), cam: new T.Vector3(i ? 4 : -4, 1.4, 6), olhar: new T.Vector3(0, 1, -4), camX: 0, giro: 0, inclina: 0, /** Na visão de quem dirige: volante, balanço, mãos no guidão e a cabine do carro. */ leme: 0, rolagem: 0, recua: 0, mergulha: 0, gas: 0, aperta: 0, troca: 0, marcha: 1, bracos: null as Bracos | null, olho: new T.PerspectiveCamera(62, 1, motos ? 0.08 : 0.3, 260), cabine: motos ? null : criarCabine('corrida', escuro, !!cn.chuva, prova.unidade, e.q.cores[e.cor].hex, e.q.id as Modelo), empina: 0, gestos: criarGestos(), empinar: criarEmpinada(), gesto: { tipo: 'punho', ergue: 0, balanca: 0 } as Gesto, /** Segundos de comemoração; negativo é sem festa. */ festa: -1, bracoFora: null as BracoFora | null, tremor: 0, recado: 0, pos: 6 + i, volta: 1, inicio: 0, melhor: 0, colado: 0, visto: 0, /** Perdeu: saiu da corrida e só assiste. */ fora: false, parado: 0, levou: 0,
      p: criarPiloto({ vel, esc, giro: igual('giro'), nitro: igual('nitro'), duas: motos, maxima: e.q.categoria === 'Bicicletas' ? 0.62 : 0.84, chuva: !!cn.chuva, x: LARGADA2[i], curvaDe: (s) => tracado(s, fase) }), no: null as Rodante | null,
      partes: Object.fromEntries(Array.from(lados.current[i]?.querySelectorAll<HTMLElement>('[data-k]') ?? []).map((el) => [el.dataset.k!, el])),
    }));
    type Jogador = (typeof J)[number];
    for (const { cabine } of J) if (cabine) { cabine.cena.environment = cena.environment; cabine.cena.environmentIntensity = escuro ? 0.16 : 0.45; }
    const outro = (j: Jogador) => J[1 - j.i], frota: Rodante[] = [];
    let vivo = true, quadro = 0, antes = performance.now(), largada = 3.2, contagem = 4, tempo = 0, espera = 0, acabou = false, carregou = false;
    void Promise.all([carregarMeu(escolhas[0], false, nomes[0]), carregarMeu(escolhas[1], true, nomes[1]), carregarRivais(escolhas[0]),
      // Braços de quem dirige; sem eles a corrida abre do mesmo jeito.
      ...J.map((j) => (motos ? carregarBracos(escolhas[j.i].q.passeio ? (j.i ? 0x8d1f28 : 0x1d2a44) : j.i ? 0x1758b8 : 0xc98f08).then((b) => { if (vivo) j.bracos = b; else b.fechar(); }).catch(() => undefined) : j.cabine?.pronta)),
    ]).then(([a, b, rs]) => {
      if (!vivo) return;
      [a, b].forEach((m, i) => { const c = m.novo() as Rodante; c.no.add(etiqueta(nomes[i], CSS[i])); cena.add(c.no); J[i].no = c; const b = J[i].bracos; if (b) { b.material.envMapIntensity = escuro ? 0.35 : 0.8; b.no.visible = false; c.casca.add(b.no); } });
      rs.forEach((c, i) => { c.no.add(etiqueta(rivais[i].nome, EQUIPES[i].css)); cena.add(c.no); frota.push(c as Rodante); });
      if (!motos) for (const j of J) void bracoNaJanela(INTERIORES[j.ve.id as Modelo]?.manga ?? 0x101f42, j.no!.h).then((b) => { if (!vivo) { b.fechar(); return; } j.bracoFora = b; j.no!.casca.add(b.no); }).catch(() => undefined);
      carregou = true; antes = performance.now(); setPronto(true);
    }).catch(() => { if (vivo) setErro(true); });

    // Faíscas e fumaça ficam no metro da pista em que nasceram, para aparecerem certo nas duas telas.
    const nevoa = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    const po = Array.from({ length: LEVE ? 24 : 48 }, () => { const o = new T.Sprite(new T.SpriteMaterial({ map: nevoa, color: cn.chuva ? 0xb9c6da : 0xb8aea2, transparent: true, depthWrite: false })); o.visible = false; cena.add(o); return { o, t: 0, s: 0, x: 0, v: 0 }; });
    const fagulha = Array.from({ length: 40 }, () => { const o = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.34), new T.MeshBasicMaterial({ color: Math.random() < 0.7 ? 0xffc65a : 0xffffff, toneMapped: false })); o.visible = false; cena.add(o); return { o, t: 0, s: 0, x: 0, y: 0, vs: 0, vx: 0, vy: 0 }; });
    const faisca = (j: Jogador, lado: number, n: number) => { for (const g of fagulha.filter((k) => k.t <= 0).slice(0, n)) Object.assign(g, { t: 0.35 + Math.random() * 0.5, s: j.p.s + (Math.random() - 0.5) * 2, x: j.p.x + lado * (motos ? 0.4 : 0.95), y: 0.4 + Math.random() * 0.5, vs: j.p.vel - Math.random() * 14, vx: (Math.random() - 0.5) * 9 - lado * 2, vy: Math.random() * 6 }); };
    const dizer = (j: Jogador, t: string, tom = '') => { const e = j.partes.recado; if (!e) return; e.textContent = t; e.dataset.tom = tom; e.dataset.on = 'true'; j.recado = 1.7; };
    const ferir = (j: Jogador, dano: number, lado: number) => { j.p.ferir(dano, lado); j.tremor = 0.6; };
    /** O som, a faísca e o tremor esperam o pé encostar. */
    const noContato = (f: () => void) => window.setTimeout(() => { if (vivo && !quieto()) f(); }, CONTATO * 1000);
    const lances = (j: Jogador, l: (Lance | null)[], autor?: string) => {
      for (const v of l) {
        if (!v) continue; const nome = v.quem?.nome ?? autor ?? '';
        if (v.que === 'mira') dizer(j, `${nome} vai te empurrar: saia ou revide`, 'alerta');
        else if (v.que === 'acertou') { noContato(() => { play('batida'); j.tremor = 0.25; faisca(j, v.lado, 8); }); j.p.nitro = Math.min(1, j.p.nitro + 0.08); }
        else if (v.que === 'derrubou') { noContato(() => { play('batida'); j.tremor = 0.4; faisca(j, v.lado, 18); }); j.p.nitro = Math.min(1, j.p.nitro + 0.4); dizer(j, `Você derrubou ${nome}: +40% de turbo`, 'bom'); }
        else if (v.que === 'levou') { play('batida'); faisca(j, -v.lado, 10); ferir(j, 5, v.lado); }
        else if (v.que === 'caiu') { play('batida'); faisca(j, -v.lado, 24); j.p.ferir(10, v.lado); j.p.roda = 0; j.p.tombo = 0.001; j.p.ladoTombo = v.lado; j.tremor = 0.9; dizer(j, nome ? `${nome} te derrubou` : 'Você caiu', 'alerta'); }
      }
    };
    const livre = (j: Jogador) => largada <= 0 && !acabou && !j.fora && j.p.fim === null;
    gesto.current = (i) => { const j = J[i]; if (livre(j) && !j.p.tombo) j.gestos.faz(); };
    empurrar.current = (i) => {
      const j = J[i], d = j.duelo; if (!d || !livre(j) || d.recarga > 0 || d.tombo) return; const k = outro(j), dz = volteia(k.p.s - j.p.s), dx = k.p.x - j.p.x; play('jato');
      for (const o of rivais) o.z = volteia(o.s - j.p.s);
      const v = d.vizinho(rivais, j.p.x);
      // O outro jogador também pode ser empurrado, se for quem está mais perto.
      if (Math.abs(dz) < 2.7 && Math.abs(dx) < 2.5 && !k.p.tombo && !k.fora && k.duelo!.imune <= 0 && k.p.fim === null && (!v || Math.abs(v.x - j.p.x) > Math.abs(dx))) { d.empurrar([], j.p.x); d.ladoChute = Math.sign(dx) || 1; lances(k, [k.duelo!.levar(0.5, d.ladoChute, null)], j.nome); dizer(j, k.p.tombo ? `Você derrubou ${k.nome}` : `Você empurrou ${k.nome}`, 'bom'); }
      else lances(j, [d.empurrar(rivais, j.p.x)]);
    };
    const tecla = (e: KeyboardEvent, v: boolean) => { const a = TECLAS[e.code]; if (!a || (acabou && (e.code.endsWith('Enter') || e.code === 'Space'))) return; e.preventDefault(); const c = comandos.current[a[0]]; if (a[1] === 'empurra') { if (v && !e.repeat) empurrar.current(a[0]); return; } c[a[1]] = v; if (v && a[1] === 'esq') c.ultima = -1; if (v && a[1] === 'dir') c.ultima = 1; };
    const desce = (e: KeyboardEvent) => { const g = GESTO[e.code]; if (g !== undefined) { if (!e.repeat) gesto.current(g); return; } const i = OLHAR[e.code]; if (i !== undefined) { if (!e.repeat && !acabou) trocarOlhar.current(i); return; } tecla(e, true); }, sobe = (e: KeyboardEvent) => tecla(e, false), soltar = () => { comandos.current.forEach((c) => Object.assign(c, PARADO)); }; soltar();
    window.addEventListener('keydown', desce); window.addEventListener('keyup', sobe); window.addEventListener('blur', soltar);

    const colocacao = (j: Jogador) => 1 + rivais.filter((o) => (j.p.fim !== null ? o.fim !== null && o.fim < j.p.fim : o.s > j.p.s)).length + (outro(j).p.fim !== null && (j.p.fim === null || outro(j).p.fim! < j.p.fim) ? 1 : j.p.fim === null && outro(j).p.s > j.p.s ? 1 : 0);
    const bater = (j: Jogador, dt: number) => {
      const { p } = j; if (j.fora) return;
      for (const o of rivais) {
        if (o.queda || p.tombo) continue; const dv = o.s - p.s - volteia(o.s - p.s), b = contato(p, { s: o.s - dv, x: o.x, vx: o.giro }, motos); if (!b) continue; const { lado } = b, vao = motos ? 2.25 : 4.45;
        apartar(p, o, b, o.s - dv - p.s, vao, dt, p.protege <= 0); if (b.tipo === 'tras') o.tonto = 0.5;
        if (p.protege > 0 || p.fim !== null) continue; p.protege = 0.6; j.tremor = 0.3; j.motor.batida(); faisca(j, lado, 14);
        if (j.duelo) lances(j, [j.duelo.abalar(o, 0.22, lado)]);
        if (b.culpa === 'outro') ferir(j, motos ? 5 : b.tipo === 'tras' ? 6 : 9, -lado);
        else if (!motos && b.tipo === 'lado') { machucar(o, 9); o.tonto = 0.9; o.roda = 1; o.ladoRoda = lado; o.alvoX = Math.max(-6, Math.min(6, o.x + lado * 2.4)); o.reage = 0.8; dizer(j, `Você jogou ${o.nome} para fora`, 'bom'); }
        disputa?.bateu(o);
      }
    };
    /** Um jogador contra o outro: quem joga o veículo em cima fere, quem leva sai de traseira. */
    const entreSi = (dt: number) => {
      const [a, b] = J; if (a.p.tombo || b.p.tombo || a.fora || b.fora || a.p.fim !== null || b.p.fim !== null) return; const dv = b.p.s - a.p.s - volteia(b.p.s - a.p.s), c = contato(a.p, { s: b.p.s - dv, x: b.p.x, vx: b.p.vx }, motos); if (!c) return; const vao = motos ? 2.25 : 4.45;
      const livre = a.p.protege <= 0 && b.p.protege <= 0; if (c.tipo === 'lado') { const q = Math.min(c.recuo, dt * 6); a.p.x -= c.lado * q; b.p.x += c.lado * q; } else { const [f, t] = c.tipo === 'frente' ? [b, a] : [a, b]; t.p.s -= Math.min(Math.max(0, vao - Math.abs(b.p.s - dv - a.p.s)), dt * 6); t.p.vel = Math.min(t.p.vel, Math.max(0, f.p.vel - 1.5)); if (livre) f.p.vel += 1.5; }
      if (a.p.protege > 0 || b.p.protege > 0 || tempo < 3) { if (c.tipo === 'lado') { const k = Math.min(1, dt * 14); a.p.vx += (-c.lado * 1.5 - a.p.vx) * k; b.p.vx += (c.lado * 1.5 - b.p.vx) * k; } return; }
      const [autor, vitima] = c.culpa === 'eu' ? [a, b] : [b, a], para = c.tipo === 'lado' ? (vitima === b ? c.lado : -c.lado) : Math.random() < 0.5 ? -1 : 1; autor.p.protege = 1; autor.p.vx = -para * 2.4; autor.tremor = 0.25; autor.motor.batida(); faisca(vitima, -para, 24); ferir(vitima, motos ? 5 : 8, para);
    };
    const som = criarPista(modelosRivais<string>(q1, LEVE), [1, -1], CENARIOS[prova.cena].chuva, vel);
    const passo = (dt: number) => {
      if (acabou) return;
      som.passo(J.map((j) => ({ s: j.p.s, x: j.p.x, v: j.p.vel })), rivais);
      if (largada > 0) {
        largada -= dt; const n = Math.ceil(largada); if (n < contagem) { contagem = n; J[0].motor.bip(n <= 0); if (n <= 0) som.vibrar(); }
        const g = 0.2 + Math.abs(Math.sin(largada * 7)) * 0.3; for (const j of J) { j.cx.parado(g); j.motor.atualizar(0.12, false, 0, 0, j.cx); } return;
      }
      tempo += dt; const [a, b] = J;
      for (const j of J) {
        if (j.festa >= 0) { j.festa += dt; j.p.vel += (comemorar(j.festa, motos).vel - j.p.vel) * Math.min(1, dt * 4); }
        const { p } = j, c = j.fora ? PARADO : comandos.current[j.i]; for (const v of p.passo(dt, c)) { if (v === 'embalo') { play('target'); } else if (v === 'defensa') { faisca(j, Math.sign(p.x), 14); j.tremor = p.roda > 0.2 ? 0.7 : 0.25; play('bloqueio'); if (p.roda > 0.2) { j.motor.batida(); } } else if (j.duelo) { j.duelo.tombo = 0; j.duelo.equil = 1; j.duelo.imune = 3; dizer(j, 'De volta à corrida', 'bom'); } }
        j.cx.passo(dt, { vel: p.vel, topo: vel + 15 * esc, acelera: !p.solto, freia: c.freio, manual: false }); j.tremor = Math.max(0, j.tremor - dt); j.recado -= dt; if (j.recado <= 0 && j.partes.recado) j.partes.recado.dataset.on = 'false';
        // Os dois aceleram na mão: quem não acelera fica parado.
        if (!j.fora && p.solto && p.vel < 2 && p.fim === null && p.tombo <= 0 && j.recado <= 0) dizer(j, AVISE[j.i], 'alerta');
        j.motor.atualizar(Math.min(0.999, p.vel / (vel + 18)), p.turbo, p.roda > 0 ? 1 : Math.abs(p.vx) > 7 ? (Math.abs(p.vx) - 7) * 0.4 : 0, p.freia && p.fim === null && p.vel > 19 ? 1 : 0, j.cx);
      }
      const correm = J.filter((j) => !j.fora), alguem = correm.map((j) => ({ s: j.p.s, x: j.p.x, v: j.p.vel }));
      guiarRivais(rivais, alguem[0] ?? { s: a.p.s, x: 99, v: 0 }, [], duracao.fim, tempo, dt, alguem.slice(1));
      // Cada rival mede a distância até o jogador mais perto dele.
      const perto = (s: number) => (b.fora || (!a.fora && Math.abs(volteia(s - a.p.s)) <= Math.abs(volteia(s - b.p.s))) ? a : b); for (const o of rivais) o.z = volteia(o.s - perto(o.s).p.s);
      if (correm.length) disputa?.passo(rivais, dt);
      for (const j of J) if (j.duelo) { const meus = rivais.filter((o) => perto(o.s) === j); if (j.p.fim === null && !j.fora) lances(j, j.duelo.passo(meus, j.p.x, dt)); }
      bater(a, dt); bater(b, dt); entreSi(dt);
      const frente1 = [...rivais.map((o) => ({ s: o.s, v: o.ritmo })), ...correm.map((j) => ({ s: j.p.s, v: j.p.vel }))].reduce((q, w) => (w.s > q.s ? w : q));
      if (duracao.passo(tempo, frente1.s)) for (const j of correm) if (j.p.fim === null) dizer(j, 'Tempo esgotado: última volta', 'alerta');
      const fimS = duracao.previsto(tempo, frente1.s, Math.max(12, frente1.v));
      for (const j of J) {
        const { p } = j; if (p.fim !== null || j.fora) continue;
        const k = outro(j), vacuo = [...rivais, ...(k.fora ? [] : [k.p])].some((o) => volteia(o.s - p.s) > 4 && volteia(o.s - p.s) < 24 && Math.abs(o.x - p.x) < 1.3); j.colado = vacuo ? j.colado + dt : 0; if (vacuo) { p.nitro = Math.min(1, p.nitro + dt * 0.24); p.vel += dt * 1.4; }
        const { volta } = duracao.naVolta(p.s), chega = p.s >= duracao.fim;
        if (volta > j.volta || chega) { const t = tempo - j.inicio; if (!j.melhor || t < j.melhor) j.melhor = t; j.inicio = tempo; j.volta = volta; som.vibrar(); if (chega) { p.fim = tempo; j.pos = colocacao(j); play(j.pos < 4 ? 'win' : 'target'); if (j.pos === 1) j.festa = 0; dizer(j, j.pos === 1 ? 'Vitória' : `Bandeirada: ${j.pos}º lugar`, 'bom'); } else if (volta === duracao.voltas) dizer(j, 'Última volta', 'bom'); }
        if (chega) continue;
        // Conta as voltas levadas. Quem não alcança mais ninguém vê o aviso na sua metade, e o outro continua.
        j.parado = p.vel < 2 ? j.parado + dt : 0; const todos = [...rivais.map((o) => ({ nome: o.nome, s: o.s, v: o.ritmo, chegou: o.fim !== null })), { nome: k.nome, s: k.p.s, v: k.p.vel, chegou: k.fora || k.p.fim !== null }], lider = todos.reduce((q, w) => (w.s > q.s ? w : q)), levou = voltasDe(lider.s - p.s);
        if (levou > j.levou) dizer(j, `${lider.nome} abriu ${emVoltas(levou)} sobre você`, 'alerta'); j.levou = levou;
        const derrota = julgar({ s: p.s, topo: vel + 6 * esc, parado: j.parado }, todos, fimS);
        if (derrota) { j.fora = true; j.motor.parar(); play('lose'); if (j.partes.recado) j.partes.recado.dataset.on = 'false'; por(j, 'motivo', derrota.motivo); por(j, 'segue', k.fora ? 'Ninguém mais corre.' : k.p.fim !== null ? `${k.nome} já chegou.` : `${k.nome} continua na corrida.`); if (j.partes.perdeu) j.partes.perdeu.dataset.on = 'true'; }
      }
      // Quem chegou ou perdeu espera; o outro joga até o fim.
      if (J.every((j) => j.fora || j.p.fim !== null)) espera += dt;
      if (espera > (J.some((j) => j.fora) ? 3.2 : 2.2) && J.every((j) => j.festa < 0 || j.festa > (motos ? FESTA.moto : FESTA.carro))) {
        acabou = true; som.parar(); for (const j of J) j.motor.parar();
        const linhas = tabela(rivais, tempo, fimS, J.map((j) => ({ nome: j.nome, tempo: j.p.fim ?? tempoFora(fimS - j.p.s) }))); fimRef.current(linhas, Math.min(...J.map((j) => j.melhor || Infinity).filter(Number.isFinite), 5999));
      }
    };

    const por = (j: Jogador, k: string, t: string) => { const e = j.partes[k]; if (e && e.textContent !== t) e.textContent = t; };
    const gira = (c: Rodante, v: number, dt: number, dir = 0) => { for (const k of c.rodas) { k.w.rotation.x -= (v * dt) / c.h.raio; if (k.frente) k.e.rotation.y = dir; } c.corrente?.anda(v * dt, c.h.raio); };
    /** O que não depende da tela: rodas, inclinação e poeira andam uma vez por quadro. */
    const animar = (t: number, dt: number) => {
      const vai = largada <= 0;
      for (const j of J) {
        const { p, no: c, duelo } = j; if (!c) continue;
        j.camX += (p.x * (motos ? 0.94 : 0.8) + (motos ? p.vx * 0.13 : 0) - j.camX) * Math.min(1, dt * (motos ? 8 : 5));
        j.giro += (-(p.vx + p.sai) * 0.021 - p.desliza * (motos ? 0.2 : 0.36) - j.giro) * Math.min(1, dt * 9); j.inclina += ((motos ? Math.max(-0.76, Math.min(0.76, -p.deita * 0.8)) : p.vx * 0.006) - j.inclina) * Math.min(1, dt * 12);
        const c0 = comandos.current[j.i], anda = Math.min(1, p.vel / 20); j.leme += ((vai && !j.fora ? Number(c0.dir) - Number(c0.esq) : 0) - j.leme) * Math.min(1, dt * 7); j.rolagem += (p.vx * 0.13 + p.curva * 0.9 * anda - j.rolagem) * Math.min(1, dt * 5);
        if (motos) { const m = j.cx.marcha; if (m !== j.marcha) { j.marcha = m; j.troca = 1; } j.troca = Math.max(0, j.troca - dt * 4.5); j.gas += ((!vai || p.freia || p.solto ? 0 : p.turbo ? 1 : 0.6) - j.gas) * Math.min(1, dt * 9); j.aperta += ((p.freia ? 1 : 0) - j.aperta) * Math.min(1, dt * 12); }
        const mb = j.festa >= 0 ? comemorar(j.festa, motos) : null; j.gesto = j.gestos.passo(dt); if (mb) j.gesto = { tipo: 'punho', ergue: mb.bracos[0] * (0.9 + 0.1 * Math.cos(t / 70)), balanca: 0 }; c.erguer?.(j.gesto.ergue, mb?.bracos[1] ?? 0, j.gesto.balanca, j.gesto.tipo); j.bracoFora?.mostrar(j.gesto);
        const deDentroVe = dentroRef.current[j.i] && !mb, alta = motos ? j.empinar(vai && !p.tombo && p.fim === null && p.vel > 2 && (p.turbo || (p.vel < 15 && !p.solto && !p.freia)), Math.abs(j.inclina) < 0.3, dt) * (deDentroVe ? 0.4 : 1) : 0;
        j.empina += ((mb ? mb.empina : !vai || p.tombo ? 0 : alta || (p.freia && p.vel > 8 ? -0.05 : p.turbo ? 0.12 * Math.max(0, 1 - Math.abs(j.inclina) * 2) : 0)) - j.empina) * Math.min(1, dt * (mb ? 12 : 5));
        c.no.rotation.y = j.giro + rodopio(p.roda) * p.ladoRoda * (motos ? 0.5 : 1); c.casca.rotation.set(motos ? j.empina : p.freia && p.vel > 3 ? -0.026 : p.turbo ? 0.02 : 0, 0, j.inclina + (mb?.inclina ?? 0)); if (mb) c.no.rotation.y += mb.giro; c.casca.position.y = (motos ? 0.7 * Math.abs(Math.sin(j.empina)) : 0) + balanco(t + j.i * 900, p.vel);
        if (duelo) { const q = deita(p.tombo); if (q) { c.casca.rotation.z = -p.ladoTombo * 1.32 * q; c.casca.position.y += 0.2 * q; c.no.rotation.y -= p.ladoTombo * 0.9 * q; } const gp = poseChute(duelo.chute), l = duelo.ladoChute; c.chutar?.(l, gp.arma, gp.estica); if (!q) c.casca.rotation.z += l * gp.corpo * 0.1; c.pender?.(-j.inclina * 0.3 - l * gp.corpo * 0.16, p.turbo ? 0.1 : 0.02); }
        gira(c, vai ? p.vel + (mb?.fumaca ?? 0) * 16 : 0, dt, mb?.fumaca ? 0.5 * mb.fumaca : -p.vx * 0.032); c.lanternas.forEach((l) => { l.material.opacity = p.freia ? 1 : 0.4; l.scale.setScalar((p.freia ? 1.2 : 0.5) * (motos ? 0.45 : 1)); });
        if (mb && mb.fumaca > 0.2 && Math.random() < dt * 45) { const g = po.find((q) => q.t <= 0), a = c.no.rotation.y, tr = c.h.L * 0.33; if (g) Object.assign(g, { t: 0.6, s: p.s - mb.z - Math.cos(a) * tr, x: p.x + mb.x + Math.sin(a) * tr + (Math.random() - 0.5) * c.h.Lg * 0.8, v: -Math.cos(a) }); }
        if (vai && !mb && p.vel > 6 && (p.roda > 0 || Math.abs(p.desliza) > 0.4 || Math.abs(p.vx) > 7.5) && Math.random() < dt * 40) { const g = po.find((q) => q.t <= 0); if (g) Object.assign(g, { t: 0.6, s: p.s - c.h.L * 0.36, x: p.x + (Math.random() < 0.5 ? -1 : 1) * c.h.Lg * 0.43, v: p.vel * 0.55 }); }
      }
      frota.forEach((c, i) => { const o = rivais[i], q = deita(o.queda); c.no.rotation.y = -o.giro * 0.03 + rodopio(o.roda) * o.ladoRoda; c.casca.rotation.z = motos ? Math.max(-0.66, Math.min(0.66, -o.giro * 0.085 - J[0].p.curva * 0.2)) : o.giro * 0.008; c.casca.position.y = 0.2 * q; if (q) { c.casca.rotation.z = -o.ladoQueda * 1.32 * q; c.no.rotation.y = -o.ladoQueda * 1.1 * q; } if (motos) { const gp = poseChute(o.chute, o.mira); c.chutar?.(o.ladoChute, gp.arma, gp.estica); if (!q) c.casca.rotation.z += o.ladoChute * gp.corpo * 0.1 + tranco(o.tranco); c.pender?.(-c.casca.rotation.z * 0.2 * (1 - q) - o.ladoChute * gp.corpo * 0.14 - tranco(o.tranco) * 0.35, 0.05); } gira(c, vai ? o.v : 0, dt, -o.giro * 0.03); const freia = o.tonto > 0 || o.v < o.ritmo - 6; c.lanternas.forEach((l) => { l.material.opacity = freia ? 1 : 0.45; l.scale.setScalar((freia ? 0.95 : 0.5) * (motos ? 0.45 : 1)); }); });
      for (const g of po) { if (g.t <= 0) continue; g.t -= dt; g.s += g.v * dt; g.o.material.opacity = Math.max(0, g.t) * 0.7; g.o.scale.setScalar(0.4 + (0.6 - g.t) * 3); }
      for (const g of fagulha) { if (g.t <= 0) continue; g.t -= dt; g.vy -= 13 * dt; g.s += g.vs * dt; g.x += g.vx * dt; g.y += g.vy * dt; if (g.y < 0) g.t = 0; }
      const n = Math.ceil(largada), txt = largada > 0 ? String(Math.min(3, n)) : largada > -0.8 ? 'Vai' : ''; if (largada <= 0 && largada > -1) largada -= dt;
      for (const j of J) {
        const { p, partes } = j; por(j, 'aviso', txt); if (j.p.fim === null) j.pos = carregou && vai ? colocacao(j) : 6 + j.i; por(j, 'pos', String(j.pos)); por(j, 'volta', String(duracao.naVolta(p.s).volta)); if (duracao.limite) { const falta = Math.ceil(duracao.resta(tempo)); por(j, 'resta', falta ? `falta ${relogio(falta)}` : 'última volta'); } por(j, 'kmh', String(vai ? Math.round((p.vel / (vel + 15 * esc)) * topoKmh) : 0));
        if (partes.nitro) partes.nitro.style.transform = `scaleX(${p.nitro})`; if (partes.forca) { partes.forca.style.transform = `scaleX(${p.vida / 100})`; partes.forca.dataset.pouco = String(p.vida < 70); }
        if (t - j.visto > 200) { j.visto = t; por(j, 'vao', p.fim !== null ? (outro(j).p.fim === null && !outro(j).fora ? `Chegou. ${outro(j).nome} ainda corre` : 'Chegou') : outro(j).fora ? `${outro(j).nome} saiu da corrida` : ''); const m = J[0].partes; for (const [k, s] of [...rivais.map((o, i) => [`r${i}`, o.s] as const), ...J.map((k) => [`j${k.i}`, k.p.s] as const)]) { const e = marcas[k]; if (!e || !m) continue; const [x, y] = pista[Math.floor(duracao.naVolta(s).parte * pista.length) % pista.length]; e.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); } }
      }
    };
    const pista = mapa(fase), marcas = Object.fromEntries(Array.from(cv.parentElement!.querySelectorAll<SVGElement>('[data-m]')).map((e) => [e.dataset.m!, e]));
    const pCam = new T.Vector3(), pOl = new T.Vector3();
    /** Olhos de quem dirige: no capacete da moto ou no banco do carro. */
    const deDentro = (j: Jogador, c: Rodante, t: number, dt: number, aspecto: number) => {
      const { p, olho } = j, estreito = aspecto < 1.25, viva = Math.min(1, p.vel / 20), kmh = largada <= 0 ? Math.round((p.vel / (vel + 15 * esc)) * topoKmh) : 0;
      const aos = Math.min(1, dt * 7); j.recua += ((p.turbo ? 0.04 : p.freia ? -0.07 : 0) - j.recua) * aos; j.mergulha += ((p.freia ? -0.38 : 0) - j.mergulha) * aos;
      if (j.cabine) olho.position.set(p.x - 0.36 - j.rolagem * 0.012, (j.ve.olho ?? 1.3) + balanco(t + j.i * 900, p.vel) * 0.8, -0.2 + j.recua); else { c.no.updateMatrixWorld(true); olho.position.copy(c.quem!.geometry.userData.olhos as T.Vector3); c.casca.localToWorld(olho.position); olho.position.y += estreito ? 0.16 : 0.04; olho.position.z += estreito ? 0.72 : 0.34; }
      const e = olho.position, x = e.x + (p.vx + p.sai) * (motos ? 0.3 : 0.42), y = e.y - (motos ? (estreito ? 6.6 : 7.4) : 2.1) + j.mergulha, z = e.z - 20; if (j.tremor > 0) { e.x += abalo(t, j.tremor * 0.07); e.y += abalo(t, j.tremor * 0.05, 1); }
      olho.lookAt(x, y, z); olho.rotation.z += motos ? j.inclina * 0.5 : -p.vx * 0.0022;
      const fov = (motos ? (estreito ? 80 : 74) : estreito ? 72 : 62) + (p.turbo ? 7 : 0) + Math.min(1, p.vel / (vel + 18)) ** 2 * 4; olho.fov += (fov - olho.fov) * Math.min(1, dt * 3.2); olho.aspect = aspecto; olho.updateProjectionMatrix();
      const volta = duracao.naVolta(p.s), marcha = largada <= 0 ? j.cx.marcha : 0;
      if (!j.cabine) { c.painel?.({ mil: j.cx.mil, vel: kmh, giro: Math.min(1, j.cx.giro), marcha, tanque: p.nitro, metros: p.s, aviso: `${j.pos}º`, turbo: p.turbo, freio: p.freia }); return; }
      const carros = [...rivais.map((o) => ({ ...o, z: volteia(o.s - p.s) }))], k = outro(j), frente = [...carros.map((o) => ({ x: o.x, d: o.z })), ...(k.fora ? [] : [{ x: k.p.x, d: volteia(k.p.s - p.s) }])].sort((a, b) => Math.abs(a.d) - Math.abs(b.d))[0];
      j.cabine.mover({ metros: p.s, marcha: Math.max(1, marcha), giro: Math.min(1, j.cx.giro), mil: j.cx.mil, kmh, volta: j.leme, vx: p.vx, vel: largada <= 0 ? p.vel : 0, topo: vel + 18, nitro: p.nitro, vida: p.vida, sirene: false, bate: 0, turbo: p.turbo, freia: p.freia, x: p.x, alvo: frente, corrida: { pos: j.pos, ...volta, voltas: duracao.limite ? 0 : voltas }, carros, obras: [], cerco: 0, salto: 0, rolagem: j.rolagem, tremor: j.tremor, aspecto, fov: olho.fov, gesto: j.gesto }, dt, t);
      j.cabine.espelho(r, cena, mundo, p.x, LEVE ? 10 : 6, j.i ? 4 : 1);
    };
    /** Monta a cena em volta de um jogador e desenha só a parte dele. */
    const ver = (j: Jogador, t: number, dt: number, x0: number, y0: number, w: number, h: number) => {
      const { p, camera, no: c } = j, vai = largada <= 0, dentro = dentroRef.current[j.i] && largada < 0.75 && !j.fora && p.fim === null && !acabou && !!c && (!!j.cabine || !!c.quem), z = (s: number) => -volteia(s - p.s), alto = w / h < 1 ? 1 : 0;
      mundo.mover(p.s, dentro ? p.x : j.camX, t, j.festa >= 0 ? 0 : p.curva * DOBRA, rumo(p.s, fase));
      for (const k of J) if (k.no) { const zz = z(k.p.s); const eu = dentro && k === j; k.no.no.visible = k === j ? !(eu && k.cabine) : !k.fora && zz > -135 && zz < (dentro ? 60 : 6); k.no.soPerna?.(eu); if (k.bracos) { k.bracos.no.visible = eu; if (eu && k.no.postura) guiar(k.bracos, k.no.postura, { gesto: k.gesto, gas: k.gas, freio: k.aperta, troca: Math.sin(k.troca * Math.PI), pende: k.inclina, salto: Math.sin(t / 60) * 0.0012 * Math.min(1, p.vel / 20) }); } const mk = k.festa >= 0 ? comemorar(k.festa, motos) : null; k.no.no.position.set(k.p.x + (mk?.x ?? 0), 0, zz + (mk?.z ?? 0)); const e = k.no.no.getObjectByName('nome') as T.Sprite; e.visible = k !== j; e.material.opacity = Math.max(0, Math.min(1, (-zz - 4) / 5)); }
      frota.forEach((c, i) => { const o = rivais[i], d = volteia(o.s - p.s); c.no.visible = d < 135 && d > (dentro ? -60 : motos && Math.abs(o.x - j.cam.x) < 1.8 ? -1.9 : -15); c.no.position.set(o.x, 0, -d); (c.no.getObjectByName('nome') as T.Sprite).material.opacity = Math.max(0, Math.min(1, (d - 6) / 5)); });
      for (const g of po) { g.o.visible = g.t > 0; g.o.position.set(g.x, 0.3, z(g.s)); } for (const g of fagulha) { g.o.visible = g.t > 0; g.o.position.set(g.x, g.y, z(g.s)); }
      const ss = ((p.s - LINHA) % VOLTA + VOLTA) % VOLTA; let zp = ss < 40 ? -ss : VOLTA - ss; if (p.s < LINHA) zp = LINHA - p.s; portico.visible = zp < 150; portico.position.z = -zp;
      farol.position.set(p.x, 0.95, motos ? -0.9 : -2.4); farol.target.position.set(p.x + p.vx * 0.5 + p.curva * 3, 0, -30);
      const dist = (motos ? 5 : 7) + alto * 1.2 + (p.turbo ? 1 : 0) - (p.freia ? 0.6 : 0);
      if (!vai) { const k = Math.max(0, largada - 0.6) / 2.6, s = j.i ? 1 : -1; pCam.set(p.x + s * Math.sin(k * 1.4) * 5, 1.1 + (1 - k) * 1.3, Math.cos(k * 1.4) * dist); pOl.set(p.x, 1, -8 * (1 - k)); }
      else if (j.festa >= 0) { const a = -2.45 + Math.sin(j.festa * 0.32) * 0.75, R = (motos ? 4.4 : 6.8) + (w / h < 1.25 ? 1.4 : 0); pCam.set(p.x + Math.sin(a) * R, motos ? 1.35 : 1.9, Math.cos(a) * R); pOl.set(p.x, motos ? 1.05 : 0.85, 0); }
      else { pCam.set(j.camX, (motos ? 1.72 : 2.35) + alto * 0.3, dist); pOl.set(j.camX * 0.9 + (p.vx + p.sai) * 0.13, motos ? 0.6 : 1.25, -13); }
      const q = 1 - Math.exp(-dt * (vai && j.festa < 0 ? (motos ? 12 : 8) : 3.2)); j.cam.lerp(pCam, q); j.olhar.lerp(pOl, q); camera.position.copy(j.cam); if (j.tremor > 0) { camera.position.x += abalo(t, j.tremor * 0.5); camera.position.y += abalo(t, j.tremor * 0.3, 1); }
      camera.lookAt(j.olhar); if (vai) camera.rotation.z += motos ? j.inclina * 0.2 : -p.vx * 0.0034;
      const fov = 54 + alto * 6 + (p.turbo ? 11 : p.embalo > 0 ? 7 : 0) + Math.min(1, p.vel / (vel + 18)) ** 2 * 8; camera.fov += (fov - camera.fov) * Math.min(1, dt * 3.2); camera.aspect = w / h; camera.updateProjectionMatrix();
      if (dentro) deDentro(j, c!, t, dt, w / h);
      r.setViewport(x0, y0, w, h); r.setScissor(x0, y0, w, h); r.render(cena, dentro ? j.olho : camera);
      if (dentro && j.cabine) { r.autoClear = false; r.clearDepth(); r.render(j.cabine.cena, j.cabine.camera); r.autoClear = true; }
      const lado = lados.current[j.i]; if (lado) lado.dataset.dentro = String(dentro);
    };
    const relogioLiso = criarRelogio();
    const loop = (t: number) => {
      quadro = requestAnimationFrame(loop); const seg = quieto() ? 0 : relogioLiso((t - antes) / 1000); antes = t; if (!carregou || emPausa()) return;
      const dt = Math.min(0.12, carregou && !acabou ? emPassos(seg, passo) : Math.max(0, seg)); animar(t, dt);
      // Lado a lado na tela larga, um em cima do outro na tela em pé. O jogador 2 fica à esquerda, do lado das letras do teclado.
      const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; r.setScissorTest(true);
      if (W >= H) { ver(J[1], t, dt, 0, 0, W / 2, H); ver(J[0], t, dt, W / 2, 0, W / 2, H); } else { ver(J[1], t, dt, 0, H / 2, W, H / 2); ver(J[0], t, dt, 0, 0, W, H / 2); }
    };
    const oculto = () => { if (quieto()) for (const j of J) if (!j.fora) j.motor.atualizar(0, false, 0); }, soltaPausa = aoPausar(() => { if (!emPausa()) return; soltar(); oculto(); som.calar(); }); document.addEventListener('visibilitychange', oculto);
    quadro = requestAnimationFrame(loop);
    return () => { soltaPausa(); vivo = false; cancelAnimationFrame(quadro); empurrar.current = () => {}; som.parar(); for (const j of J) j.motor.parar(); window.removeEventListener('keydown', desce); window.removeEventListener('keyup', sobe); window.removeEventListener('blur', soltar); document.removeEventListener('visibilitychange', oculto); for (const j of J) { j.cabine?.fechar(); j.bracos?.fechar(); j.bracoFora?.fechar(); } gesto.current = () => {}; semReflexo(); mundo.fim(); palco.fechar(); };
    // Cada corrida monta a tela de novo; as escolhas só mudam no menu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const segurar = (i: number, k: Acao) => { const muda = (v: boolean) => { const c = comandos.current[i]; c[k] = v; if (v && (k === 'esq' || k === 'dir')) c.ultima = k === 'esq' ? -1 : 1; }; return { onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); muda(true); }, onPointerUp: () => muda(false), onPointerCancel: () => muda(false), onLostPointerCapture: () => muda(false), onContextMenu: (e: React.MouseEvent) => e.preventDefault() }; };
  const traco = mapa(fase).map((q) => q.map((n) => n.toFixed(1)).join()).join(' ');
  return (
    <div className="pg-stage pd">
      <canvas ref={canvas} aria-label="Corrida de dois jogadores, com a tela dividida" />
      {(!pronto || erro) && <div className="pg-carrega" role="status" data-capa style={{ backgroundImage: `url(${motos ? abreFeijo : abrePrefeitura})` }}>{erro ? 'Este aparelho não conseguiu abrir o jogo em 3D.' : motos ? 'Preparando as motos…' : 'Preparando os carros…'}</div>}
      {[1, 0].map((i) => (
        <section key={i} className="pd-lado" data-j={i + 1} ref={(e) => { lados.current[i] = e; }} aria-label={nomes[i]} style={{ '--cor': CSS[i] } as React.CSSProperties}>
          <header><b><span data-k="pos">{6 + i}</span>º</b><div><strong>{nomes[i]}</strong><span>Volta <b data-k="volta">1</b>{voltas > 0 ? `/${voltas}` : <>, <b data-k="resta" /></>}</span></div>{!children && <button type="button" className="pd-olhar" tabIndex={-1} aria-label={`${nomes[i]}: ${dentro[i] ? 'ver de fora' : 'ver como quem dirige'}`} onPointerDown={(e) => { e.preventDefault(); trocarOlhar.current(i); }} onContextMenu={(e) => e.preventDefault()}><Eye size={18} /><span>{dentro[i] ? 'Dentro' : 'Fora'}</span><kbd>{i ? 'C' : ','}</kbd></button>}{!children && <button type="button" className="pd-olhar" tabIndex={-1} aria-label={`${nomes[i]}: fazer um gesto`} onPointerDown={(e) => { e.preventDefault(); gesto.current(i); }} onContextMenu={(e) => e.preventDefault()}><Hand size={18} /><span>Gesto</span><kbd>{i ? 'G' : 'M'}</kbd></button>}</header>
          <p className="pd-vao" data-k="vao" />
          <b className="pd-aviso" data-k="aviso" />
          <div className="pd-perdeu" data-k="perdeu" data-on="false" role="status"><strong>{nomes[i]}, você perdeu</strong><p data-k="motivo" /><p data-k="segue" /></div>
          <p className="pd-recado" data-k="recado" data-on="false" role="status" />
          <footer><p><b data-k="kmh">0</b> km/h</p><dl><dt>Turbo</dt><dd><i data-k="nitro" className="pd-turbo" /></dd><dt>Força</dt><dd><i data-k="forca" /></dd></dl></footer>
          {!children && <div className="pd-toque">
            <button type="button" tabIndex={-1} aria-label={`${nomes[i]}: esquerda`} data-k="esq" {...segurar(i, 'esq')}><ChevronLeft size={30} /></button><button type="button" tabIndex={-1} aria-label={`${nomes[i]}: direita`} data-k="dir" {...segurar(i, 'dir')}><ChevronRight size={30} /></button>
            <span />{motos && <button type="button" tabIndex={-1} aria-label={`${nomes[i]}: empurrar`} data-k="chute" onPointerDown={() => empurrar.current(i)}><Footprints size={24} /></button>}
            <button type="button" tabIndex={-1} aria-label={`${nomes[i]}: freio`} data-k="freio" {...segurar(i, 'freio')}><OctagonMinus size={24} /></button><button type="button" tabIndex={-1} aria-label={`${nomes[i]}: turbo`} data-k="nitro" {...segurar(i, 'nitro')}><Zap size={26} /></button>
            <button type="button" className="pd-gas" tabIndex={-1} aria-label={`${nomes[i]}: acelerar`} {...segurar(i, 'gas')}><ChevronsUp size={30} /></button>
          </div>}
        </section>
      ))}
      <svg className="pd-mapa" viewBox="0 0 100 100" role="img" aria-label="Mapa da pista"><polygon points={traco} /><polygon points={traco} />{EQUIPES.map((q, i) => <circle key={q.numero} data-m={`r${i}`} r="3" fill={q.css} />)}{[1, 0].map((i) => <circle key={i} data-m={`j${i}`} r="5.4" fill={CSS[i]} />)}</svg>
      {children}
    </div>
  );
}
