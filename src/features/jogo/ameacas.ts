import { T, pintar, type Pessoa } from '@/features/jogos/tres';
import { AGENTES, criarAgente } from '@/features/jogos/personagens';
import { play } from '@/features/jogos/sfx';
import { distances, type Cell, type Level } from './maze';
import { criarMonstro, prepararMonstros, type Especie, type Monstro } from './monstros';

/** O que a noite reserva em cada nível: a fila cresce, e a cada cinco níveis fecha com um colosso. */
export function eventosDaNoite(n: number): Especie[] {
  const total = Math.min(12, 3 + Math.floor(n * 0.6)), ordem: Especie[] = n < 3 ? ['rastejador', 'vulto', 'rastejador', 'bruto'] : ['rastejador', 'bruto', 'vulto', 'rastejador', 'vulto', 'bruto'];
  const fila = Array.from({ length: total }, (_, i) => ordem[(i + n) % ordem.length]); if (n % 5 === 0) fila.push('colosso'); return fila;
}

export type Golpe = 'tonfa' | 'escudo' | 'extintor';
/** Alcance em células, abertura (cosseno), dano, empurrão e segundos de tontura. */
const GOLPES: Record<Golpe, { alcance: number; abre: number; dano: number; vulto: number; empurra: number; tonto: number }> = {
  tonfa: { alcance: 1.2, abre: 0.5, dano: 1, vulto: 1, empurra: 3.4, tonto: 0.45 },
  escudo: { alcance: 1.35, abre: 0.35, dano: 1, vulto: 0.5, empurra: 7.5, tonto: 1.3 },
  extintor: { alcance: 3.2, abre: 0.84, dano: 1, vulto: 2, empurra: 2.4, tonto: 2.4 },
};
/** Velocidade em células por segundo, resistência, peso contra empurrão, preparo do ataque e alcance dele. */
const FICHA: Record<Especie, { v: number; hp: number; peso: number; arma: number; perto: number; som: 'urro' | 'assombro' | 'chiado'; chega: string; cai: string }> = {
  vulto: { v: 1.45, hp: 2, peso: 1, arma: 0.6, perto: 0.85, som: 'assombro', chega: 'Um vulto atravessou a parede. Concentre a lanterna nele ou use o extintor.', cai: 'Vulto desfeito' },
  rastejador: { v: 2.15, hp: 2, peso: 1, arma: 0.5, perto: 2.1, som: 'chiado', chega: 'Rastejador no corredor. Ele agacha antes de saltar: escudo na frente!', cai: 'Rastejador abatido' },
  bruto: { v: 1.2, hp: 4, peso: 0.4, arma: 0.85, perto: 1, som: 'urro', chega: 'Um bruto acordou. Quando ele urrar de longe, vai investir: apare com o escudo.', cai: 'Bruto derrubado' },
  colosso: { v: 1.3, hp: 9, peso: 0.2, arma: 0.8, perto: 1.1, som: 'urro', chega: 'O colosso está no pavilhão. Apare a investida e bata enquanto ele está tonto.', cai: 'Colosso derrotado' },
};

interface Mal { tipo: Especie; x: number; y: number; vx: number; vy: number; hp: number; max: number; estado: 'caca' | 'arma' | 'salto' | 'tonto' | 'some'; t: number; dura: number; espera: number; investe: boolean; dx: number; dy: number; acertou: boolean; olha: number; flash: number; nasce: number; sumido: number; semente: number; corpo: Monstro; g: T.Group; barra: T.Sprite; fundo: T.Sprite }
export interface Placar { vida: number; abates: number; sequencia: number }

interface Contexto {
  cena: T.Scene; level: Level; CEL: number; ALT: number;
  me: { x: number; y: number; a: number };
  falar: (t: string, s?: number) => void;
  /** Batida, dor e bloqueio mexem na tela e no som. */
  sentir: (q: 'dor' | 'bloqueio' | 'acerto') => void;
  carga: (parte: number) => void;
  defende: () => boolean;
}

export function criarAmeacas({ cena, level, CEL, ALT, me, falar, sentir, carga, defende }: Contexto) {
  const { wall, w, h } = level, px = (c: number) => c * CEL;
  const solido = (x: number, y: number) => wall[Math.floor(y)]?.[Math.floor(x)] !== false;
  const placar: Placar = { vida: 5, abates: 0, sequencia: 0 };
  const fila = eventosDaNoite(level.n), folga = Math.min(11, (level.battery * 0.6) / fila.length), juntos = level.n < 4 ? 2 : level.n < 12 ? 3 : 4;
  let relogio = 0, proximo = 5, ativo = true, dor = 0, combo = 0, ateCombo = 0, prontos = false, tremeu = 0;
  const males: Mal[] = [];

  /* ---------- Partículas: faíscas, cinza e pó do extintor ---------- */
  const N = 260, pos = new Float32Array(N * 3).fill(-50), cor = new Float32Array(N * 3), vel = new Float32Array(N * 3), vida = new Float32Array(N), base = new Float32Array(N * 3); let cursor = 0;
  const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.BufferAttribute(pos, 3)); gp.setAttribute('color', new T.BufferAttribute(cor, 3));
  const pingo = pintar(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const po = new T.Points(gp, new T.PointsMaterial({ map: pingo, size: 0.24, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); po.frustumCulled = false; cena.add(po);
  const solta = (x: number, y: number, z: number, c: T.Color, n: number, forca: number, dir?: T.Vector3) => {
    for (let k = 0; k < n; k++) {
      const i = cursor = (cursor + 1) % N, j = i * 3, r = () => (Math.random() - 0.5) * 2;
      pos[j] = x; pos[j + 1] = y; pos[j + 2] = z; vida[i] = 0.5 + Math.random() * 0.5;
      vel[j] = (dir ? dir.x * forca : 0) + r() * forca * (dir ? 0.17 : 1); vel[j + 1] = (dir ? dir.y * forca : forca * 0.4) + r() * forca * (dir ? 0.14 : 0.7); vel[j + 2] = (dir ? dir.z * forca : 0) + r() * forca * (dir ? 0.17 : 1);
      base[j] = c.r; base[j + 1] = c.g; base[j + 2] = c.b;
    }
  };
  const CIANO = new T.Color(0x7fe0ff), BRASA = new T.Color(0xff5a1c), CLARO = new T.Color(0x8d97a3), SANGUE = new T.Color(0xc21f16), ROXO = new T.Color(0xa25cff);

  const COR: Record<Especie, T.Color> = { vulto: CIANO, rastejador: SANGUE, bruto: BRASA, colosso: ROXO };

  // Uma luz só, que acompanha a ameaça mais próxima: criar luzes no meio do jogo trava a cena.
  const luzMal = new T.PointLight(0x7fe0ff, 0, 6, 1.6); cena.add(luzMal);

  const barras = () => {
    const f = new T.Sprite(new T.SpriteMaterial({ color: 0x0a0d12, transparent: true, opacity: 0.8, depthWrite: false })), b = new T.Sprite(new T.SpriteMaterial({ color: 0xff5340, depthWrite: false, toneMapped: false }));
    f.scale.set(0.62, 0.075, 1); b.center.set(0, 0.5); b.scale.set(0.58, 0.045, 1); f.renderOrder = 4; b.renderOrder = 5; return { f, b };
  };

  /* ---------- Colega de serviço, à espera na saída ---------- */
  let vivo = true; const colegas: Pessoa[] = [];
  const posta = (p: Pessoa, c: Cell) => {
    const lados = [[0, -1], [1, 0], [0, 1], [-1, 0]], muro = lados.filter(([dx, dy]) => wall[c.y + dy]?.[c.x + dx]), m = muro[1 % Math.max(1, muro.length)] ?? [0, 0], livre = lados.find(([dx, dy]) => wall[c.y + dy]?.[c.x + dx] === false) ?? [0, 1];
    p.no.position.set(px(c.x + 0.5 + m[0] * 0.3), 0, px(c.y + 0.5 + m[1] * 0.3)); p.no.rotation.y = -Math.atan2(livre[1], livre[0]) - Math.PI / 2; cena.add(p.no); colegas.push(p);
  };
  void criarAgente(AGENTES[1]).then((p) => { if (vivo) posta(p, level.exit); }).catch(() => {});
  void prepararMonstros().then(() => { prontos = true; });

  /* ---------- Movimento ---------- */
  const cabe = (x: number, y: number, raio: number) => !solido(x - raio, y - raio) && !solido(x + raio, y - raio) && !solido(x - raio, y + raio) && !solido(x + raio, y + raio);
  /** Anda sem atravessar parede. Devolve verdadeiro se bateu em uma. */
  const anda = (o: { x: number; y: number }, dx: number, dy: number, raio = 0.2) => { let bateu = false; if (cabe(o.x + dx, o.y, raio)) o.x += dx; else bateu = Math.abs(dx) > Math.abs(dy); if (cabe(o.x, o.y + dy, raio)) o.y += dy; else bateu = bateu || Math.abs(dy) > Math.abs(dx); return bateu; };
  /** Próximo ponto descendo o mapa de distâncias: sempre pelo meio do corredor. */
  const guia = (o: { x: number; y: number }, d: number[][]) => {
    const cx = Math.floor(o.x), cy = Math.floor(o.y), aqui = d[cy]?.[cx] ?? -1; if (aqui <= 0) return { x: cx + 0.5, y: cy + 0.5 };
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => d[cy + b]?.[cx + a] === aqui - 1) ?? [0, 0];
    const fora = n[0] ? Math.abs(o.y - cy - 0.5) : Math.abs(o.x - cx - 0.5); // alinha antes de dobrar a esquina
    return fora > 0.22 ? { x: cx + 0.5, y: cy + 0.5 } : { x: cx + n[0] + 0.5, y: cy + n[1] + 0.5 };
  };
  const enxerga = (x: number, y: number) => { const d = Math.hypot(x - me.x, y - me.y); for (let k = 0.2; k < d; k += 0.2) if (solido(me.x + ((x - me.x) * k) / d, me.y + ((y - me.y) * k) / d)) return false; return true; };
  const relativo = (x: number, y: number) => { const ax = x - me.x, ay = y - me.y, d = Math.hypot(ax, ay) || 0.001; return { d, c: (ax * Math.cos(me.a) + ay * Math.sin(me.a)) / d, lado: Math.atan2(ay, ax) - me.a, ux: ax / d, uy: ay / d }; };
  let ateMim = distances(wall, level.start), refaz = 0;

  const nascer = (tipo: Especie) => {
    if (!prontos) return false;
    const op: Cell[] = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const d = ateMim[y][x]; if (d >= 5 && d <= 10 && !enxerga(x + 0.5, y + 0.5)) op.push({ x, y }); }
    const c = op[Math.floor(Math.random() * op.length)]; if (!c) return false;
    const F = FICHA[tipo], corpo = criarMonstro(tipo), g = new T.Group(), { f, b } = barras(), max = F.hp + (level.n > 12 && tipo !== 'vulto' ? 1 : 0); g.add(corpo.g, f, b); cena.add(g);
    males.push({ tipo, x: c.x + 0.5, y: c.y + 0.5, vx: 0, vy: 0, hp: max, max, estado: 'caca', t: 0, dura: 1, espera: 0.8, investe: false, dx: 0, dy: 0, acertou: false, olha: 0, flash: 0, nasce: 0, sumido: 0, semente: Math.random() * 9, corpo, g, barra: b, fundo: f });
    play(F.som); falar(F.chega, 3.8); return true;
  };
  const fere = (o: Mal, dano: number, ux: number, uy: number, empurra: number, tonto: number) => {
    if (o.estado === 'some') return; const F = FICHA[o.tipo], cor = COR[o.tipo]; o.hp -= dano; o.flash = 1; o.vx = ux * empurra * F.peso; o.vy = uy * empurra * F.peso;
    solta(px(o.x), o.tipo === 'rastejador' ? 0.7 : 1.4, px(o.y), cor, 16, 1.8);
    if (o.hp > 0.01) { if (o.estado !== 'tonto' || tonto > o.t) { o.estado = 'tonto'; o.t = o.dura = tonto; } return; }
    o.estado = 'some'; o.t = 0; placar.abates++; combo = ateCombo > 0 ? combo + 1 : 1; ateCombo = 9; placar.sequencia = Math.max(placar.sequencia, combo);
    const ganho = (o.tipo === 'colosso' ? 0.2 : 0.06) + 0.03 * Math.min(3, combo - 1); carga(ganho); solta(px(o.x), 1.1, px(o.y), cor, 60, 2.8); play(o.tipo === 'vulto' ? 'sumiu' : 'tombo');
    falar(`${F.cai}, carga +${Math.round(ganho * 100)}%${combo > 1 ? `. Sequência de ${combo}` : ''}`, 2.2);
  };
  /** Pancada do monstro no agente: o escudo de frente segura e deixa o bicho tonto. */
  const atinge = (o: Mal, r: ReturnType<typeof relativo>) => {
    if (defende() && r.c > 0.3) { sentir('bloqueio'); fere(o, o.investe ? 1 : 0, r.ux, r.uy, 6, o.investe ? 2.2 : 1.3); falar(o.investe ? 'Investida aparada! Bata agora' : 'Escudo segurou', 1.6); return; }
    if (dor > 0) return; dor = 0.95; placar.vida--; combo = 0; sentir('dor');
    if (o.tipo !== 'vulto') anda(me, -r.ux * (o.investe ? 0.5 : 0.22), -r.uy * (o.investe ? 0.5 : 0.22), 0.25);
    if (placar.vida === 2) falar('Fôlego baixo: cada posto conferido recupera um.', 3);
  };
  const arma = (o: Mal, dura: number, investe: boolean, r: ReturnType<typeof relativo>) => { o.estado = 'arma'; o.t = o.dura = dura; o.investe = investe; o.dx = -r.ux; o.dy = -r.uy; o.acertou = false; if (investe) play(FICHA[o.tipo].som); };
  const remove = (o: Mal) => { cena.remove(o.g); o.corpo.fechar(); o.barra.material.dispose(); o.fundo.material.dispose(); };

  return {
    placar,
    get males() { return males.filter((o) => o.estado !== 'some'); },
    /** Instante do golpe. Devolve verdadeiro se acertou algo. */
    golpear(qual: Golpe) {
      const G = GOLPES[qual]; let pegou = false;
      for (const o of males) { if (o.estado === 'some' || o.sumido > 0.5) continue; const r = relativo(o.x, o.y); if (r.d > G.alcance || (r.c < G.abre && r.d > 0.45) || (o.tipo !== 'vulto' && !enxerga(o.x, o.y))) continue; pegou = true; const grande = o.tipo === 'colosso' && o.estado !== 'tonto'; fere(o, (o.tipo === 'vulto' ? G.vulto : G.dano) * (grande ? 0.5 : 1), r.ux, r.uy, G.empurra, G.tonto * (grande ? 0.3 : 1)); }
      if (pegou) sentir('acerto'); return pegou;
    },
    jato(x: number, y: number, z: number) { solta(x, y, z, CLARO, 5, 5.2, new T.Vector3(Math.cos(me.a), 0.02, Math.sin(me.a))); },
    /** Lanterna concentrada queima os vultos e revela os que se esconderam. */
    queimar(dt: number) { for (const o of males) { if (o.tipo !== 'vulto' || o.estado === 'some') continue; const r = relativo(o.x, o.y); if (r.d > 5.5 || r.c < 0.95 || !enxerga(o.x, o.y)) continue; o.vx *= 0.2; o.vy *= 0.2; o.sumido = Math.max(0, o.sumido - dt * 3); const antes = o.hp; o.hp -= dt * 0.95; o.flash = Math.max(o.flash, 0.55); if (Math.random() < dt * 22) solta(px(o.x), 1.5, px(o.y), CIANO, 2, 1); if (antes > 0 && o.hp <= 0) fere(o, 0, r.ux, r.uy, 1, 0); } },
    /** Quanto a presença deles mexe com a lanterna, de 0 a 1. */
    get medo() { let m = 0; for (const o of males) if (o.estado !== 'some') m = Math.max(m, (o.tipo === 'vulto' ? 1 : o.tipo === 'colosso' ? 0.9 : 0.4) * Math.max(0, 1 - relativo(o.x, o.y).d / 4)); return m; },
    /** Passada pesada que treme a câmera. */
    tremor() { const v = tremeu; tremeu = 0; return v; },
    passo(dt: number) {
      if (!ativo) return; relogio += dt; dor = Math.max(0, dor - dt); ateCombo = Math.max(0, ateCombo - dt);
      refaz -= dt; if (refaz <= 0) { refaz = 0.3; const c = { x: Math.floor(me.x), y: Math.floor(me.y) }; if (!solido(me.x, me.y)) ateMim = distances(wall, c); }
      if (fila.length && relogio > proximo && males.length < juntos && !(fila[0] === 'colosso' && males.length) && nascer(fila[0])) { fila.shift(); proximo = relogio + folga; }
      for (let i = males.length - 1; i >= 0; i--) {
        const o = males[i], F = FICHA[o.tipo]; o.t = o.estado === 'some' ? o.t + dt * 0.95 : Math.max(0, o.t - dt); o.espera -= dt; o.flash = Math.max(0, o.flash - dt * 3.2); o.nasce = Math.min(1, o.nasce + dt * 1.4);
        if (o.estado === 'some') { if (o.t >= 1) { remove(o); males.splice(i, 1); } continue; }
        const r = relativo(o.x, o.y), quer = F.v + level.n * 0.02, ve = o.tipo === 'vulto' || enxerga(o.x, o.y), grande = o.tipo === 'bruto' || o.tipo === 'colosso'; let ax = 0, ay = 0, pega = 7;
        if (o.estado === 'tonto') { pega = 4; if (o.t <= 0) { o.estado = 'caca'; o.espera = Math.max(o.espera, 0.4); } }
        else if (o.estado === 'arma') {
          if (o.t <= 0) { if (o.investe) { o.estado = 'salto'; o.t = o.dura = grande ? 1.5 : 0.42; } else { o.estado = 'caca'; o.espera = o.tipo === 'colosso' ? 0.9 : 1.5; if (r.d < F.perto + 0.2) atinge(o, r); if (grande) { tremeu = 1; solta(px(o.x + o.dx * 0.5), 0.1, px(o.y + o.dy * 0.5), CLARO, 18, 1.6); } } }
          else if (o.investe && o.t > 0.16) { o.dx = -r.ux; o.dy = -r.uy; } // mira até pouco antes de partir
        } else if (o.estado === 'salto') {
          const v = grande ? 4.6 : 5.6; ax = o.dx * v; ay = o.dy * v; pega = 12;
          if (!o.acertou && r.d < (grande ? 0.75 : 0.6)) { o.acertou = true; atinge(o, r); if (grande && (o.estado as string) === 'salto') o.t = Math.min(o.t, 0.15); }
          if ((o.estado as string) === 'salto' && o.t <= 0) { o.estado = 'caca'; o.investe = false; o.espera = grande ? 1.6 : 1.1; }
        } else {
          if (o.tipo === 'vulto') o.sumido += (((relogio * 0.24 + o.semente) % 1 > 0.7 && r.d > 1.5 ? 1 : 0) - o.sumido) * Math.min(1, dt * 3.5);
          if (o.espera <= 0 && o.sumido < 0.1 && ve) {
            if (o.tipo === 'rastejador' && r.d < F.perto) arma(o, F.arma, true, r);
            else if (grande && r.d > 1.9 && r.d < 5.5 && Math.random() < dt * (o.tipo === 'colosso' ? 1.5 : 0.8)) arma(o, 0.95, true, r);
            else if (o.tipo !== 'rastejador' && r.d < F.perto) arma(o, F.arma, false, r);
          }
          if (o.estado === 'caca' && r.d > 0.55) {
            let tx = me.x, ty = me.y; if (o.tipo !== 'vulto' && !(r.d < 1.8 && ve)) { const g = guia(o, ateMim); tx = g.x; ty = g.y; }
            if (o.tipo === 'vulto') { // some na névoa e reaparece pelo lado
              const giro = o.sumido * 1.5 * (o.semente > 4.5 ? 1 : -1); tx = me.x + Math.cos(Math.atan2(r.uy, r.ux) + giro) * 0.4 * r.d * o.sumido; ty = me.y + Math.sin(Math.atan2(r.uy, r.ux) + giro) * 0.4 * r.d * o.sumido;
            }
            const d = Math.hypot(tx - o.x, ty - o.y) || 1, recua = o.tipo === 'rastejador' && o.espera > 0.2 && r.d < 1.5 ? -0.7 : 1, v = quer * recua * (1 + o.sumido * 0.7); ax = ((tx - o.x) / d) * v; ay = ((ty - o.y) / d) * v;
          }
        }
        const k = Math.min(1, dt * pega); o.vx += (ax - o.vx) * k; o.vy += (ay - o.vy) * k;
        if (o.tipo === 'vulto') { o.x = Math.max(0.6, Math.min(w - 0.6, o.x + o.vx * dt)); o.y = Math.max(0.6, Math.min(h - 0.6, o.y + o.vy * dt)); }
        else if (anda(o, o.vx * dt, o.vy * dt, grande ? 0.26 : 0.2) && o.estado === 'salto' && grande) { tremeu = 1.6; play('pancada'); solta(px(o.x), 1.2, px(o.y), CLARO, 30, 2.2); o.estado = 'tonto'; o.t = o.dura = 1.9; o.vx = -o.dx; o.vy = -o.dy; if (r.d < 4) falar('Ele bateu na parede. Aproveite!', 1.8); }
      }
    },
    desenhar(dt: number, t: number) {
      let perto: Mal | null = null, menor = 9;
      for (const o of males) {
        const r = relativo(o.x, o.y); if (r.d < menor && o.estado !== 'some') { menor = r.d; perto = o; }
        const preso = o.estado === 'salto', alvo = preso ? -Math.atan2(o.dy, o.dx) - Math.PI / 2 : -Math.atan2(me.y - o.y, me.x - o.x) - Math.PI / 2; o.olha += Math.atan2(Math.sin(alvo - o.olha), Math.cos(alvo - o.olha)) * Math.min(1, dt * (preso ? 14 : 7));
        o.g.position.set(px(o.x), o.tipo === 'vulto' ? 0.1 + Math.sin(t / 520 + o.semente) * 0.08 : 0, px(o.y)); o.g.rotation.set(0, o.olha, 0); o.g.scale.setScalar(o.tipo === 'vulto' ? 1 : 0.4 + 0.6 * o.nasce);
        const k = o.estado === 'some' ? Math.min(1, o.t) : 1 - o.t / o.dura; o.corpo.anima({ estado: o.estado, k, vel: Math.hypot(o.vx, o.vy) * CEL * 0.42, flash: o.flash }, dt, t + o.semente * 700); if (o.tipo === 'vulto') o.corpo.g.visible = o.sumido < 0.92;
        const v = o.estado !== 'some' && o.sumido < 0.4 && (o.hp < o.max || o.tipo === 'colosso'); o.barra.visible = o.fundo.visible = v;
        if (v) { const largo = o.tipo === 'colosso' ? 1.6 : 1, alto = Math.min(ALT - 0.12, o.corpo.alto); o.fundo.position.set(0, alto, 0); o.fundo.scale.x = 0.62 * largo; const lado = new T.Vector3(-Math.sin(me.a), 0, Math.cos(me.a)).applyAxisAngle(new T.Vector3(0, 1, 0), -o.g.rotation.y).multiplyScalar(-0.29 * largo); o.barra.position.set(lado.x, alto, lado.z); o.barra.scale.x = 0.58 * largo * Math.max(0.02, o.hp / o.max); }
      }
      if (perto) { luzMal.position.set(px(perto.x), perto.tipo === 'rastejador' ? 0.8 : 1.5, px(perto.y)); luzMal.color.copy(COR[perto.tipo]); }
      luzMal.intensity += ((perto ? ((perto.estado === 'arma' || perto.estado === 'salto' ? 2.6 : 1.5) + Math.sin(t / 90) * 0.4) * Math.min(1, 0.35 + menor * 0.35) : 0) - luzMal.intensity) * Math.min(1, dt * 5);
      colegas.forEach((p) => p.pose(0, 0, 1, dt));
      for (let i = 0; i < N; i++) { if (vida[i] <= 0) continue; const j = i * 3; vida[i] -= dt; if (vida[i] <= 0) { pos[j + 1] = -50; continue; } const a = Math.exp(-dt * 2.6); vel[j] *= a; vel[j + 1] = vel[j + 1] * a - dt * 0.5; vel[j + 2] *= a; for (let k = 0; k < 3; k++) { pos[j + k] += vel[j + k] * dt; cor[j + k] = base[j + k] * Math.min(1, vida[i] * 1.8); } if (pos[j + 1] > ALT) pos[j + 1] = ALT; }
      gp.attributes.position.needsUpdate = gp.attributes.color.needsUpdate = true;
    },
    /** Maior perigo fora da vista, para a seta na borda da tela. */
    aviso() { const o = males.filter((v) => v.estado !== 'some').map((v) => ({ v, r: relativo(v.x, v.y) })).filter((v) => v.r.d < 4.5 && v.r.c < 0.72).sort((a, b) => a.r.d - b.r.d)[0]; return o ? o.r.lado : null; },
    fechar() { vivo = ativo = false; males.forEach((o) => o.corpo.fechar()); },
  };
}

/* ---------- Ferramentas em 3D na mão ---------- */
/** Escudo e extintor: desenhados por cima da cena, com luz própria, para nunca entrarem na parede. */
export function criarMaos() {
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(52, 1, 0.05, 10);
  cena.add(new T.HemisphereLight(0xb9c8e6, 0x1a1512, 1.1)); const s = new T.DirectionalLight(0xfff0d8, 2.1); s.position.set(-0.6, 1.2, 1); cena.add(s);
  const mat = (cor: number, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: cor, roughness: r, metalness: m });
  const luva = mat(0x15171b, 0.75), manga = mat(0x1f3157, 0.9), preto = mat(0x101215, 0.45), cinza = mat(0x9aa2aa, 0.35, 0.4);
  const faz = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
  /** Punho fechado em torno de uma barra no eixo X. */
  const punho = () => { const g = new T.Group(); g.add(faz(new T.CapsuleGeometry(0.04, 0.05, 6, 14), luva, 0, -0.005, 0.03, 0, 0, Math.PI / 2)); for (let i = 0; i < 4; i++) { g.add(faz(new T.TorusGeometry(0.03, 0.0135, 9, 16, 4.6), luva, -0.036 + i * 0.024, 0, 0, 0, Math.PI / 2, 0)); } g.add(faz(new T.CapsuleGeometry(0.0145, 0.04, 6, 10), luva, 0.045, 0.024, 0.02, 0.4, 0, 1.1)); return g; };
  const antebraco = (g: T.Group, x: number, y: number, z: number, para: T.Vector3) => { const de = new T.Vector3(x, y, z), d = para.clone().sub(de), n = d.length(); const c = (r1: number, r2: number, a: number, b: number, m: T.Material) => { const o = new T.Mesh(new T.CylinderGeometry(r1, r2, n * (b - a), 20), m); o.position.copy(de).addScaledVector(d, (a + b) / 2); o.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d.clone().normalize()); g.add(o); }; c(0.036, 0.043, 0, 0.24, luva); c(0.052, 0.078, 0.2, 1, manga); };

  const escudo = new T.Group(); {
    const R = 0.95, A = 0.74, H = 0.86, plastico = new T.MeshPhysicalMaterial({ color: 0xbcd3e8, transparent: true, opacity: 0.17, roughness: 0.08, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
    const arco = (alt: number, raio: number, m: T.Material, y: number) => { const o = new T.Mesh(new T.CylinderGeometry(raio, raio, alt, 40, 1, true, Math.PI - A / 2, A), m); o.position.set(0, y, R); return o; };
    const borda = mat(0x14171c, 0.5); borda.side = T.DoubleSide; escudo.add(arco(H, R, plastico, 0), arco(0.03, R - 0.004, borda, H / 2), arco(0.03, R - 0.004, borda, -H / 2), arco(0.13, R + 0.004, borda, 0.2));
    for (const q of [-1, 1]) escudo.add(faz(new T.BoxGeometry(0.022, H, 0.022), borda, Math.sin((q * A) / 2) * R, 0, R - Math.cos(A / 2) * R));
    // Do lado de dentro o letreiro aparece espelhado, como no escudo de verdade.
    const t = pintar(512, 96, (c) => { c.fillStyle = '#14171c'; c.fillRect(0, 0, 512, 96); c.translate(512, 0); c.scale(-1, 1); c.fillStyle = '#e9eef4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 54px Archivo, Arial, sans-serif'; c.fillText('SOCIOEDUCATIVO', 256, 50, 480); });
    escudo.add(faz(new T.PlaneGeometry(0.52, 0.098), new T.MeshBasicMaterial({ map: t }), 0, 0.2, 0.062));
    escudo.add(faz(new T.CylinderGeometry(0.017, 0.017, 0.2, 14), preto, 0.03, -0.1, 0.12, 0, 0, Math.PI / 2)); for (const x of [-0.07, 0.13]) escudo.add(faz(new T.BoxGeometry(0.025, 0.035, 0.12), preto, x, -0.1, 0.065));
    const p = punho(); p.position.set(0.03, -0.1, 0.12); escudo.add(p); antebraco(escudo, 0.04, -0.11, 0.17, new T.Vector3(0.24, -0.56, 0.42));
  }
  const extintor = new T.Group(); {
    const verm = new T.MeshPhysicalMaterial({ color: 0xc0181f, roughness: 0.25, clearcoat: 1 }), perfil = [[0, -0.42], [0.07, -0.42], [0.078, -0.4], [0.078, -0.09], [0.066, -0.045], [0.03, -0.02], [0.022, 0.01], [0, 0.01]].map(([x, y]) => new T.Vector2(x, y));
    const tubo = new T.Group(); tubo.position.set(0.25, -0.2, -0.72); tubo.rotation.set(0.12, 0, -0.1); tubo.add(new T.Mesh(new T.LatheGeometry(perfil, 40), verm), faz(new T.BoxGeometry(0.05, 0.035, 0.06), cinza, 0, 0.025, 0), faz(new T.BoxGeometry(0.028, 0.012, 0.17), preto, 0, 0.06, 0.05, 0.12), faz(new T.BoxGeometry(0.026, 0.01, 0.15), preto, 0, 0.022, 0.055, -0.05));
    const rot = pintar(256, 256, (c) => { c.fillStyle = '#f2efe6'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#b5161d'; c.fillRect(0, 0, 256, 70); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 44px Archivo, Arial, sans-serif'; c.fillText('PÓ ABC', 128, 52); c.fillStyle = '#1b1d21'; c.font = '800 88px Archivo, Arial, sans-serif'; c.fillText('6 kg', 128, 170); }); const r = new T.Mesh(new T.CylinderGeometry(0.0795, 0.0795, 0.16, 24, 1, true, -0.9, 1.8), new T.MeshStandardMaterial({ map: rot, roughness: 0.5 })); r.position.y = -0.2; tubo.add(r);
    const p1 = punho(); p1.rotation.y = Math.PI / 2; p1.position.set(0, 0.045, 0.06); tubo.add(p1); extintor.add(tubo); antebraco(extintor, 0.27, -0.17, -0.6, new T.Vector3(0.5, -0.52, -0.22));
    extintor.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0.23, -0.17, -0.74), new T.Vector3(0.12, -0.2, -0.86), new T.Vector3(0.0, -0.33, -0.8), new T.Vector3(-0.04, -0.28, -0.66), new T.Vector3(-0.03, -0.21, -0.74)]), 40, 0.0125, 10), preto));
    const bico = new T.Group(); bico.position.set(-0.03, -0.2, -0.76); bico.rotation.set(0.05, -0.05, 0); bico.add(faz(new T.CylinderGeometry(0.018, 0.018, 0.16, 16), preto, 0, 0, 0, Math.PI / 2), faz(new T.CylinderGeometry(0.043, 0.019, 0.19, 22, 1, true), Object.assign(mat(0x14161a, 0.4), { side: T.DoubleSide }), 0, 0, -0.17, -Math.PI / 2)); const p2 = punho(); p2.rotation.y = Math.PI / 2; bico.add(p2); extintor.add(bico); antebraco(extintor, -0.04, -0.23, -0.69, new T.Vector3(-0.3, -0.52, -0.3));
  }
  cena.add(escudo, extintor); escudo.visible = extintor.visible = false;
  return {
    /** `alto` 0 a 1 (sacada), `p` progresso do golpe de 0 a 1 (0 parado). */
    pose(qual: 'escudo' | 'extintor' | null, alto: number, p: number, passo: number, vira: number, aspecto: number) {
      escudo.visible = qual === 'escudo'; extintor.visible = qual === 'extintor'; if (!qual) return false;
      camera.aspect = aspecto; camera.fov = aspecto < 1 ? 66 : 52; camera.updateProjectionMatrix();
      const e = 1 - (1 - alto) ** 3, soco = p > 0 ? Math.sin(Math.min(1, p * 1.5) * Math.PI) : 0, cai = (1 - e) * 0.8, bx = passo * 0.008 - vira * 0.012, by = -Math.abs(passo) * 0.012 - cai;
      if (qual === 'escudo') { escudo.position.set((aspecto < 1 ? -0.02 : -0.13) + bx + soco * 0.09, -0.13 + by + soco * 0.05, -0.92 - soco * 0.3); escudo.rotation.set(soco * -0.12 + (1 - e) * 0.5, 0.16 - soco * 0.16, 0.05 - vira * 0.03); }
      else { extintor.position.set((aspecto < 1 ? -0.06 : 0.1) + bx + (p > 0 ? (Math.random() - 0.5) * 0.005 : 0), 0.02 + by, 0.02 + (p > 0 ? 0.03 : 0)); extintor.rotation.set((1 - e) * 0.4, -vira * 0.03, 0); }
      return true;
    },
    cena, camera,
    fechar() { cena.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const k of ([] as T.Material[]).concat(m.material ?? [])) { (k as T.MeshStandardMaterial).map?.dispose(); k.dispose(); } }); },
  };
}
