import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Megaphone, OctagonMinus, RotateCcw, Siren, Star, Zap } from 'lucide-react';
import caminhonete from '@/assets/jogos2/of-caminhonete.webp';
import van from '@/assets/jogos2/of-van.webp';
import suv from '@/assets/jogos2/of-suv.webp';
import capa from '@/assets/jogos2/capa.webp';
import { CENARIOS, type CenarioId } from './cenarios';
import { T, criarPalco, pintar } from './tres';
import { montarMundo, type Local } from './mundo3d';
import { carregarCarro, reflexos, type Carro, type Modelo } from './carros3d';
import { play } from './sfx';
import { SIRENES, criarMotor } from './motor';

/** Uma missão por unidade socioeducativa do Acre, cada uma com cenário próprio. */
const MISSOES: { unidade: string; nome: string; cena: CenarioId; lados: Local['lados']; dist: number; transito: number; vel: number; curva: number; tempo: number }[] = [
  { unidade: 'CS Feijó', nome: 'Saída de Feijó à noite', cena: 'noite', lados: 'vila', dist: 260, transito: 1.5, vel: 34, curva: 0.5, tempo: 60 },
  { unidade: 'CS Brasiléia', nome: 'Estrada da fronteira', cena: 'dia', lados: 'mata', dist: 300, transito: 1.35, vel: 35, curva: 0.7, tempo: 63 },
  { unidade: 'CS Purus', nome: 'Amanhecer em Sena Madureira', cena: 'amanhecer', lados: 'mata', dist: 330, transito: 1.2, vel: 36, curva: 1, tempo: 65 },
  { unidade: 'CS Juruá', nome: 'Beira do rio em Cruzeiro do Sul', cena: 'rio', lados: 'vila', dist: 370, transito: 1.05, vel: 37, curva: 0.8, tempo: 69 },
  { unidade: 'CS Acre', nome: 'Entardecer em Rio Branco', cena: 'cidade', lados: 'cidade', dist: 400, transito: 1, vel: 38, curva: 0.7, tempo: 71 },
  { unidade: 'CS Aquiri', nome: 'Ramal com chuva', cena: 'noite', lados: 'mata', dist: 440, transito: 0.95, vel: 39, curva: 1.3, tempo: 74 },
  { unidade: 'CS Mocinha Magalhães', nome: 'Via Verde ao entardecer', cena: 'cidade', lados: 'cidade', dist: 480, transito: 0.9, vel: 40, curva: 1, tempo: 76 },
  { unidade: 'CS Santa Juliana', nome: 'BR-364 ao pôr do sol', cena: 'rio', lados: 'mata', dist: 520, transito: 0.86, vel: 41, curva: 1.2, tempo: 79 },
];

/** `placa`: centro (x, altura) e largura da placa na traseira, em frações do veículo. */
const VEICULOS = [
  { id: 'caminhonete', nome: 'Caminhonete', dica: 'Equilibrada', src: caminhonete, corte: 0.8, placa: [0.505, 0.7, 0.2], lant: 0.48, extra: 0, giro: 1, nitro: 1 },
  { id: 'van', nome: 'Van de transporte', dica: 'Firme e com mais turbo', src: van, corte: 0.86, placa: [0.29, 0.725, 0.22], lant: 0.56, extra: -0.8, giro: 0.86, nitro: 1.45 },
  { id: 'suv', nome: 'Utilitário', dica: 'Mais rápido, turbo curto', src: suv, corte: 0.81, placa: [0.505, 0.565, 0.2], lant: 0.455, extra: 1.4, giro: 1.12, nitro: 0.8 },
] as const;

const KEY = 'plantaopro_perseguicao_v1', KEY_CARRO = 'plantaopro_perseguicao_carro';
const ler = (): number[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const lerCarro = () => { try { return Math.max(0, VEICULOS.findIndex((v) => v.id === localStorage.getItem(KEY_CARRO))); } catch { return 0; } };

type Fim = { venceu: boolean; estrelas: number; motivo: string };
type Obst = { z: number; lane: number; alvo: number; passou: boolean; img: number; batido: boolean };

const METRO = 5.1; // uma unidade lateral da física, em metros
const MEIA = 5.9;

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
  const comando = useRef({ esq: false, dir: false, nitro: false, freio: false });
  const [toque, setToque] = useState(0);
  const acao = useRef<{ buzina: () => void; sirene: (n: number) => void }>({ buzina: () => {}, sirene: () => {} });
  const trocarSirene = useRef(() => {});
  trocarSirene.current = () => { const n = (toque + 1) % SIRENES.length; setToque(n); acao.current.sirene(n); };
  const [carroEscolhido, setCarro] = useState(lerCarro);
  const escolher = (i: number) => { setCarro(i); try { localStorage.setItem(KEY_CARRO, VEICULOS[i].id); } catch { /* vale até fechar */ } };
  const comecar = (k: number) => { comando.current = { esq: false, dir: false, nitro: false, freio: false }; setFim(null); setPronto(false); setToque(0); setFase(k); setRun((r) => r + 1); };

  useEffect(() => {
    if (fase === null) return;
    const cv = canvas.current!;
    const m = MISSOES[fase], ve = VEICULOS[carroEscolhido];
    let palco: ReturnType<typeof criarPalco>;
    try { palco = criarPalco(cv); } catch { setErro(true); return; }
    const { r, cena, camera } = palco;
    const mundo = montarMundo(cena, r, { cena: m.cena, chao: 'asfalto', meia: MEIA, lados: m.lados, rodovia: true }), { cn, escuro } = mundo;
    const semReflexo = reflexos(r, cena, escuro ? 0.13 : 0.24);
    const motor = criarMotor();
    let vivo = true, eu: Carro | null = null, alvoC: Carro | null = null;
    const reserva: Carro[][] = [];
    // Giroflex: duas luzes que se alternam e pintam a pista; faróis só quando escurece.
    const luzR = new T.PointLight(0xff2b22, 0, 22, 1.5), luzB = new T.PointLight(0x2a6bff, 0, 22, 1.5); cena.add(luzR, luzB);
    const farol = new T.SpotLight(0xfff2d8, escuro ? 420 : 0, 70, 0.5, 0.8, 1.5); cena.add(farol, farol.target);
    const flashes: T.Sprite[] = [];
    void Promise.all([ve.id as Modelo, 'sedan', 'hatch', 'caminhao', 'sedan'].map((n) => carregarCarro(n as Modelo))).then(([a, b, c, d, e]) => {
      if (!vivo) return;
      eu = a.novo(); alvoC = b.novo(); cena.add(eu.no, alvoC.no);
      const placa = pintar(320, 110, (x) => { x.fillStyle = '#eef0f3'; x.fillRect(0, 0, 320, 110); x.strokeStyle = '#12203f'; x.lineWidth = 6; x.strokeRect(5, 5, 310, 100); x.fillStyle = '#12203f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '850 58px Archivo, Arial, sans-serif'; x.fillText(m.unidade.toUpperCase(), 160, 58, 290); });
      const [plx, ply, plw] = ve.placa, w = a.h.Lg * plw * 1.04, pl = new T.Mesh(new T.PlaneGeometry(w, w * 0.34), new T.MeshStandardMaterial({ map: placa, roughness: 0.5 })); pl.position.set((plx - 0.5) * a.h.Lg, a.h.A * (1 - ply), a.h.L / 2 + 0.07); eu.casca.add(pl);
      for (const [sx, cor] of [[-0.42, 0xff2b22], [0.42, 0x2a6bff]] as const) { const f = new T.Sprite(new T.SpriteMaterial({ map: eu.brilho, color: cor, blending: T.AdditiveBlending, depthWrite: false })); f.position.set(sx, a.h.A - 0.03, -0.35); f.scale.setScalar(2); eu.casca.add(f); flashes.push(f); }
      for (const k of [c, d, e]) reserva.push(Array.from({ length: 6 }, () => { const n = k.novo(); n.no.visible = false; cena.add(n.no); return n; }));
      setPronto(true);
    }).catch(() => { if (vivo) setErro(true); });
    const fumaca = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    const nuvem = Array.from({ length: 46 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: fumaca, color: cn.chuva ? 0xb9c6da : 0xa89c8c, transparent: true, depthWrite: false, opacity: 0 })); p.visible = false; cena.add(p); return { p, t: 0, v: new T.Vector3() }; });
    const fagulhas = Array.from({ length: 50 }, () => { const p = new T.Mesh(new T.BoxGeometry(0.025, 0.025, 0.32), new T.MeshBasicMaterial({ color: Math.random() < 0.7 ? 0xffc65a : 0xffffff, toneMapped: false })); p.visible = false; cena.add(p); return { p, t: 0, v: new T.Vector3() }; });
    const seta = new T.Mesh(new T.ConeGeometry(0.42, 0.8, 4), new T.MeshBasicMaterial({ color: 0xff5a4f, fog: false })); seta.rotation.x = Math.PI; cena.add(seta);

    let quadro = 0, antes = performance.now();
    let x = 0, vx = 0, vel = 6, gap: number = m.dist, vida = 3, nitro = 1, resta: number = m.tempo, andou = 0, spawn = 1.5, tremor = 0, curva = 0, alvoX = 0, fundoX = 0, acabou = false;
    let largada = 3.2, contagem = 4;
    let camX = 0, rolagem = 0, rolagemV = 0, salto = 0, saltoV = 0;
    const obst: Obst[] = [];
    const cam = new T.Vector3(0, 3, 9), olhar = new T.Vector3(0, 1, -8); let laneA = 0, sai = 0;
    const tecla = (e: KeyboardEvent, v: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') comando.current.esq = v;
      else if (k === 'arrowright' || k === 'd') comando.current.dir = v;
      else if (k === 'arrowup' || k === ' ' || k === 'w') comando.current.nitro = v;
      else if (k === 'arrowdown' || k === 's') comando.current.freio = v;
      else if (k === 'h' || k === 'b') { if (v && !e.repeat) acao.current.buzina(); }
      else if (k === 'q') { if (v && !e.repeat) trocarSirene.current(); }
      else return;
      e.preventDefault();
    };
    const down = (e: KeyboardEvent) => tecla(e, true), up = (e: KeyboardEvent) => tecla(e, false);
    const soltar = () => { comando.current = { esq: false, dir: false, nitro: false, freio: false }; };
    const oculto = () => motor.atualizar(0, false, 0);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', soltar); document.addEventListener('visibilitychange', oculto);

    let semBuzina = 0, avisouPerto = false;
    acao.current = {
      sirene: (n) => motor.sirene(n),
      // Buzinar abre caminho: o carro logo à frente, na sua faixa, muda de faixa.
      buzina: () => {
        if (semBuzina > 0 || acabou) return;
        semBuzina = 0.9; motor.buzina();
        const o = obst.filter((b) => b.z > 4 && b.z < 75 && Math.abs(b.alvo * 0.66 - x) < 0.42).sort((p, q) => p.z - q.z)[0];
        if (!o) return;
        const livre = [-1, 0, 1].filter((l) => Math.abs(l - o.alvo) === 1 && !obst.some((b) => b !== o && b.alvo === l && Math.abs(b.z - o.z) < 14));
        if (livre.length) o.alvo = livre[Math.floor(Math.random() * livre.length)];
      },
    };
    motor.radio();

    const terminar = (venceu: boolean, motivo: string) => {
      acabou = true;
      motor.parar();
      const n = venceu ? vida : 0;
      if (venceu) setEstrelas((v) => { const novo = v.slice(); novo[fase] = Math.max(novo[fase] ?? 0, n); try { localStorage.setItem(KEY, JSON.stringify(novo)); } catch { /* vale até fechar */ } return Array.from(novo, (s) => s ?? 0); });
      play(venceu ? 'win' : 'lose');
      setFim({ venceu, estrelas: n, motivo });
    };
    const passo = (dt: number) => {
      if (!eu) return;
      if (largada > 0) {
        largada -= dt;
        const n = Math.ceil(largada);
        if (n < contagem) { contagem = n; motor.bip(n <= 0); }
        motor.atualizar(0.12 + Math.max(0, Math.sin(largada * 7)) * 0.1, false, 0);
        return;
      }
      const c = comando.current;
      const turbo = c.nitro && nitro > 0.02 && !c.freio;
      semBuzina = Math.max(0, semBuzina - dt);
      if (gap < 90 && !avisouPerto) { avisouPerto = true; motor.radio(); }
      nitro = Math.max(0, Math.min(1, nitro + (turbo ? (-dt * 0.42) / ve.nitro : dt * 0.09)));
      vel += ((c.freio ? 20 : m.vel + ve.extra + (turbo ? 20 : 8)) - vel) * Math.min(1, dt * (c.freio ? 2.4 : 0.9));
      andou += vel * dt; resta -= dt;
      curva += (alvoX - curva) * dt * 0.6;
      if (Math.random() < dt * 0.3) alvoX = (Math.random() * 2 - 1) * m.curva;
      const volante = (c.dir ? 1 : 0) - (c.esq ? 1 : 0), aderencia = Math.min(1, vel / m.vel);
      vx += (volante * 1.75 * ve.giro * aderencia - vx) * Math.min(1, dt * (volante ? 4.2 : 6.5));
      x = Math.max(-1.25, Math.min(1.25, x + vx * dt - curva * dt * 0.3 * (vel / m.vel)));
      camX += (x * 0.62 - camX) * Math.min(1, dt * 3.5);
      // Carroceria: inclina para fora da curva e volta balançando pouco.
      rolagemV += ((-vx * 0.55 - rolagem) * 90 - rolagemV * 13) * dt; rolagem += rolagemV * dt;
      if (c.freio && vel > 22) saltoV -= dt * 260; // o nariz afunda ao frear
      saltoV += (-salto * 160 - saltoV * 11) * dt; salto += saltoV * dt;
      const fora = Math.abs(x) > 1.08;
      if (fora) { vel = Math.min(vel, m.vel * 0.7); tremor = Math.max(tremor, 0.15); }
      fundoX += curva * dt * 30;
      gap = Math.min(m.dist * 1.5, gap - (vel - m.vel) * dt);
      spawn -= dt;
      if (spawn <= 0) { spawn = m.transito * (0.7 + Math.random() * 0.6); obst.push({ z: 160, lane: 0, alvo: Math.floor(Math.random() * 3) - 1, passou: false, img: Math.random() < 0.3 ? 1 : Math.random() < 0.5 ? 2 : 0, batido: false }); const n = obst[obst.length - 1]; n.lane = n.alvo; }
      for (let i = obst.length - 1; i >= 0; i--) {
        const o = obst[i];
        o.z -= (vel - 18) * dt; o.lane += (o.alvo - o.lane) * Math.min(1, dt * 3);
        if (!o.passou && o.z < 1) { o.passou = true; if (!o.batido) motor.passagem(o.lane * 0.66 - x, Math.abs(x - o.lane * 0.66) < 0.62); }
        if (!o.batido && o.z < 4.7 && o.z > -4.4 && Math.abs(x - o.lane * 0.66) < 0.42) {
          o.batido = true; vida--; vel *= 0.45; vx = x < o.lane * 0.66 ? -1.5 : 1.5; saltoV = -90; rolagemV += vx; tremor = 0.7; motor.batida(); navigator.vibrate?.(120);
          const lado = o.lane * 0.66 > x ? 1 : -1;
          for (const g of fagulhas) { g.t = 0.4 + Math.random() * 0.6; g.p.visible = true; g.p.position.set(x * METRO + lado * 0.95, 0.5 + Math.random() * 0.6, -2 + Math.random()); g.v.set((Math.random() - 0.5) * 9 + lado * 2, Math.random() * 6, Math.random() * 14); }
        }
        if (o.z < -12) obst.splice(i, 1);
      }
      tremor = Math.max(0, tremor - dt);
      motor.atualizar(Math.min(0.999, vel / (m.vel + 20)), turbo, fora ? 0.6 : Math.abs(vx) > 1.45 ? (Math.abs(vx) - 1.45) * 1.6 : 0, c.freio && vel > 21.5 ? 1 : 0);
      if (vida <= 0) terminar(false, 'A viatura não aguentou as batidas.');
      else if (gap <= 4) terminar(true, 'Veículo interceptado.');
      else if (resta <= 0) terminar(false, 'O tempo acabou e o veículo escapou.');
    };

    const desenhar = (t: number, dt: number) => {
      const retrato = camera.aspect < 1, px = x * METRO, giro = Math.floor(t / 130) % 2 === 0, sirene = largada > -9;
      const turbo = comando.current.nitro && nitro > 0.02 && !comando.current.freio && largada <= 0, freia = comando.current.freio && largada <= 0;
      mundo.mover(andou, camX * METRO, t, curva * 0.0011);
      const gira = (c: Carro, v: number, dir = 0) => { for (const k of c.rodas) { k.w.rotation.x -= (v * dt) / c.h.raio; if (k.frente) k.e.rotation.y = dir; } };
      if (eu) {
        const p = largada <= 0 ? 0 : 0;
        eu.no.position.set(px, 0, p); eu.no.rotation.y = -vx * 0.105 - curva * 0.05;
        eu.casca.rotation.z = -rolagem * 0.05; eu.casca.rotation.x = Math.max(-0.05, Math.min(0.06, (freia ? 0.032 : 0) - (turbo ? 0.022 : 0))) * -1; eu.casca.position.y = Math.sin(andou * 0.9) * 0.008 + salto * 0.002;
        gira(eu, largada > 0 ? 0 : vel, -vx * 0.2);
        eu.lanternas.forEach((l) => { l.material.opacity = freia ? 1 : 0.55; l.scale.setScalar(freia ? 1.5 : 0.7); });
        flashes.forEach((f, i) => { const on = sirene && (i === 0) === giro; f.material.opacity = on ? 0.95 : 0.12; f.scale.setScalar(on ? 2.5 : 0.8); });
        luzR.position.set(px - 1.2, 2.6, -1.5); luzB.position.set(px + 1.2, 2.6, -1.5); const forcaL = 14 + cn.noite * 52; luzR.intensity = giro ? forcaL : 0; luzB.intensity = giro ? 0 : forcaL * 1.3;
        farol.position.set(px, 0.95, -2.4); farol.target.position.set(px - vx * 2 + curva * 3, 0, -26);
        // Água ou poeira dos pneus de trás.
        sai -= dt * (vel / 30); if (largada <= 0 && sai <= 0) { sai = 0.045; for (const lado of [-1, 1]) { const g = nuvem.find((q) => q.t <= 0); if (g) { g.t = 0.55; g.p.visible = true; g.p.position.set(px + lado * eu.h.Lg * 0.43, 0.22, eu.h.L * 0.36); g.p.scale.setScalar(0.35); g.v.set(lado * 0.9 + (Math.random() - 0.5), 1 + Math.random(), 7 + Math.random() * 5); } } }
      }
      for (const g of nuvem) { if (g.t <= 0) continue; g.t -= dt; g.p.position.addScaledVector(g.v, dt); g.p.scale.addScalar(dt * 3); g.p.material.opacity = Math.max(0, g.t) * (cn.chuva || Math.abs(x) > 1.05 ? 0.62 : freia ? 0.55 : 0.16); if (g.t <= 0) g.p.visible = false; }
      for (const g of fagulhas) { if (g.t <= 0) continue; g.t -= dt; g.v.y -= 13 * dt; g.p.position.addScaledVector(g.v, dt); g.p.lookAt(g.p.position.clone().add(g.v)); if (g.t <= 0 || g.p.position.y < 0) { g.t = 0; g.p.visible = false; } }
      for (const l of reserva) for (const c of l) c.no.visible = false;
      if (reserva.length) for (const o of obst) { const c = reserva[o.img]?.find((q) => !q.no.visible); if (!c) continue; c.no.visible = o.z < 118; c.no.position.set(o.lane * 0.66 * METRO, 0, -o.z); c.no.rotation.y = -(o.alvo - o.lane) * 0.22 + (o.batido ? 0.25 : 0); gira(c, 18); c.lanternas.forEach((q) => { q.material.opacity = 0.35 + cn.noite * 0.45; }); }
      if (alvoC) {
        const z = Math.min(100, gap * 0.36 + 6.5), l = Math.sin(andou / 75) * 0.8; const dl = (l - laneA) / Math.max(dt, 0.001); laneA = l;
        alvoC.no.position.set(l * 0.66 * METRO, 0, -z); alvoC.no.rotation.y = Math.max(-0.2, Math.min(0.2, -dl * 0.16)); gira(alvoC, m.vel); alvoC.lanternas.forEach((q) => { q.material.opacity = 0.5 + cn.noite * 0.5; });
        seta.visible = largada <= 0 && !acabou; seta.position.set(l * 0.66 * METRO, 2.7 + Math.sin(t / 220) * 0.12, -z); seta.rotation.y = t / 600;
      }
      // Câmera de perseguição: atraso na lateral, recua no turbo, avança ao frear.
      const dist = (ve.id === 'van' ? 9 : 8) + (retrato ? 3.4 : 0) + (turbo ? 1.3 : 0) - (freia ? 0.9 : 0), q = 1 - Math.exp(-dt * 5.5);
      cam.lerp(new T.Vector3(camX * METRO, (ve.id === 'van' ? 3.7 : 3) + (retrato ? 1.1 : 0), dist), q); olhar.lerp(new T.Vector3(camX * METRO * 0.9 + vx * 0.8, 1.15, -11), q);
      camera.position.copy(cam); if (tremor > 0) { camera.position.x += (Math.random() - 0.5) * tremor * 0.5; camera.position.y += (Math.random() - 0.5) * tremor * 0.35; }
      camera.lookAt(olhar); camera.rotation.z += -vx * 0.012;
      const fov = (retrato ? 64 : 54) + (turbo ? 13 : 0) + Math.max(0, vel - m.vel) * 0.25; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3.5); camera.updateProjectionMatrix(); }
      r.render(cena, camera);

      const n = Math.ceil(largada), txt = largada > 0 ? `${n > 3 ? 3 : n}|${m.unidade}` : largada > -0.8 ? `Vai!|${m.unidade}` : '';
      if (largada <= 0 && largada > -1) largada -= dt;
      const av = aviso.current; if (av && av.dataset.t !== txt) { av.dataset.t = txt; const [a, b] = txt.split('|'); av.replaceChildren(); if (a) { const h = document.createElement('b'), p = document.createElement('span'); h.textContent = a; p.textContent = b; av.append(h, p); } }
      const el = hud.current;
      if (el) {
        const [dist2, tempo, dano, veloc, barra] = Array.from(el.querySelectorAll<HTMLElement>('b, u'));
        dist2.textContent = `${Math.max(0, Math.round(gap))} m`;
        tempo.textContent = `${Math.max(0, Math.ceil(resta))} s`;
        dano.textContent = `${Math.round((Math.max(0, vida) / 3) * 100)}%`;
        veloc.textContent = `${largada > 0 ? 0 : Math.round(vel * 3.1)} km/h`;
        barra.style.width = `${Math.round(nitro * 100)}%`;
      }
    };

    const loop = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - antes) / 1000)); antes = t;
      if (!acabou && !document.hidden) passo(dt);
      desenhar(t, document.hidden ? 0 : dt);
      quadro = requestAnimationFrame(loop);
    };
    quadro = requestAnimationFrame(loop);
    return () => { vivo = false; cancelAnimationFrame(quadro); semReflexo(); mundo.fim(); palco.fechar(); motor.parar(); acao.current = { buzina: () => {}, sirene: () => {} }; window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', soltar); document.removeEventListener('visibilitychange', oculto); };
    // O carro só muda no menu; `run` reinicia a pista.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, run]);

  const segurar = (k: 'esq' | 'dir' | 'nitro' | 'freio') => ({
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
        <p>Escolha a viatura e a unidade. Alcance o veículo em fuga antes do tempo acabar, desviando do trânsito.</p>
        <p className="pg-how">No computador: setas para virar, para cima para o turbo, para baixo para frear, H para buzinar e Q para trocar a sirene. No celular: botões na tela. A buzina abre caminho.</p>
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
      <div className="pg-hud" ref={hud}>
        <span>Distância<b /></span><span>Tempo<b /></span><span>Viatura<b /></span><span>Velocidade<b /></span>
        <span className="pg-turbo">Turbo<i><u /></i></span>
      </div>
      {!fim && (
        <div className="pg-pad">
          <button type="button" aria-label="Virar para a esquerda" {...segurar('esq')}><ChevronLeft size={34} /></button>
          <button type="button" aria-label="Virar para a direita" {...segurar('dir')}><ChevronRight size={34} /></button>
          <div className="pg-mini">
            <button type="button" aria-label="Buzinar" onPointerDown={() => acao.current.buzina()} onContextMenu={(e) => e.preventDefault()}><Megaphone size={22} /></button>
            <button type="button" aria-label={`Sirene: ${SIRENES[toque]}. Trocar`} data-off={toque === 3} onPointerDown={(e) => { e.preventDefault(); trocarSirene.current(); }} onClick={(e) => { if (e.detail === 0) trocarSirene.current(); }} onContextMenu={(e) => e.preventDefault()}><Siren size={22} /><small>{['Longa', 'Rápida', '2 tons', 'Sem som'][toque]}</small></button>
          </div>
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
