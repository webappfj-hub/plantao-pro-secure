// Regras das três modalidades, sem nada de desenho: dá para testar sozinho.
export const TEMPO = 90, RAIO = 0.3, CEL = 0.5, FATIAS = 8, CARGA = 3;
export const NIVEL = [{ v: 0.86, pensa: 0.75, mira: 0.6, corre: 0.15 }, { v: 0.96, pensa: 0.42, mira: 0.32, corre: 0.5 }, { v: 1.03, pensa: 0.22, mira: 0.13, corre: 1 }];
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** modo: 'bolo' (tome o bolo e fuja comendo), 'fatias' (leve fatias ao seu prato) ou 'vassoura' (pega-pega). */
export function criarJogo({ B, LX, LZ, modo = 'bolo', nivel = 1, robo = [false, true, true], evento = () => {}, rnd = Math.random }) {
  const W = Math.round((LX * 2) / CEL), H = Math.round((LZ * 2) / CEL), id = (x, z) => x + z * W, cel = (p) => [Math.max(0, Math.min(W - 1, Math.floor((p.x + LX) / CEL))), Math.max(0, Math.min(H - 1, Math.floor((p.z + LZ) / CEL)))], meio = (i) => ({ x: ((i % W) + 0.5) * CEL - LX, z: (Math.floor(i / W) + 0.5) * CEL - LZ });
  const livre = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const c = meio(i); livre[i] = B.every((b) => Math.abs(c.x - b.x) > b.w + RAIO - 0.02 || Math.abs(c.z - b.z) > b.d + RAIO - 0.02) ? 1 : 0; }
  /** Distância andando, a partir de um ponto, desviando dos móveis. */
  const mapaDe = (p) => {
    const d = new Float32Array(W * H).fill(1e9), [x, z] = cel(p); let i = id(x, z); if (!livre[i]) { let m = 1e9; for (let k = 0; k < W * H; k++) if (livre[k]) { const q = dist(meio(k), p); if (q < m) { m = q; i = k; } } }
    d[i] = 0; const f = [i]; for (let h = 0; h < f.length; h++) { const a = f[h], ax = a % W, az = Math.floor(a / W); for (const [dx, dz] of N8) { const nx = ax + dx, nz = az + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const n = id(nx, nz); if (!livre[n] || (dx && dz && (!livre[id(nx, az)] || !livre[id(ax, nz)]))) continue; const v = d[a] + (dx && dz ? 1.414 : 1); if (v < d[n] - 0.001) { d[n] = v; f.push(n); } } }
    return d;
  };
  const alcance = mapaDe({ x: 0, z: 5.9 }), folgado = (i) => { const x = i % W, z = Math.floor(i / W); return alcance[i] < 1e8 && x > 0 && z > 0 && x < W - 1 && z < H - 1 && N8.every(([a, b]) => livre[id(x + a, z + b)]); };
  const perto = (x, z) => { let m = 1e9, r = { x, z }; for (let k = 0; k < W * H; k++) if (folgado(k)) { const c = meio(k), q = Math.hypot(c.x - x, c.z - z); if (q < m) { m = q; r = c; } } return r; };
  const sorteia = (longe, folga = 2.2) => { for (; folga > 0.4; folga -= 0.4) for (let k = 0; k < 90; k++) { const i = Math.floor(rnd() * W * H); if (!folgado(i)) continue; const c = meio(i); if (longe.every((p) => dist(p, c) > folga)) return c; } return perto(0, 0); };
  const novo = (x) => ({ ...perto(x, 5.6), r: 0, vx: 0, vz: 0, dx: 0, dz: 0, pontos: 0, folego: 1, disparo: 0, golpe: -1, toma: -1, espera: 0, fez: false, tonto: 0, escorrega: 0, tenis: 0, almofada: false, sabao: 0, foge: 0, carga: 0, comidas: 0, acertos: 0, ia: { t: rnd() * 0.3, mapa: null, mira: 0, quem: -1 } });
  const J = { modo, p: [novo(-3.4), novo(0), novo(3.4)], pega: modo === 'vassoura' ? 0 : -1, bolo: null, fatias: [], pratos: [], tempo: TEMPO, itens: [], pocas: [], proximo: 3, novoBolo: 0, novaFatia: 0, para: 0, espera: 3.2, fim: false };
  if (modo === 'fatias') { J.pratos = [perto(-7.6, 1.4), perto(0, 5.9), perto(7.6, 1.6)]; for (let i = 0; i < 6; i++) J.fatias.push({ ...sorteia([...J.p, ...J.pratos, ...J.fatias], 2.6), n: i }); }
  if (modo === 'bolo') J.bolo = { ...perto(0, -3.2), dono: -1, resta: FATIAS, come: 0, trava: 0 };
  const dobro = () => (J.tempo < 15 ? 2 : 1), temAlgo = (p, i) => (J.bolo && J.bolo.dono === i) || p.carga > 0, preso = (p) => p.tonto > 0 || p.escorrega > 0;
  const bateCaixa = (p) => { for (let v = 0; v < 2; v++) for (const b of B) { const cx = Math.max(b.x - b.w, Math.min(p.x, b.x + b.w)), cz = Math.max(b.z - b.d, Math.min(p.z, b.z + b.d)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d >= RAIO) continue; if (d > 1e-4) { p.x = cx + (dx / d) * RAIO; p.z = cz + (dz / d) * RAIO; } else { const l = [p.x - (b.x - b.w), b.x + b.w - p.x, p.z - (b.z - b.d), b.z + b.d - p.z], m = l.indexOf(Math.min(...l)); if (m === 0) p.x = b.x - b.w - RAIO; else if (m === 1) p.x = b.x + b.w + RAIO; else if (m === 2) p.z = b.z - b.d - RAIO; else p.z = b.z + b.d + RAIO; } } p.x = Math.max(-LX + RAIO, Math.min(LX - RAIO, p.x)); p.z = Math.max(-LZ + RAIO, Math.min(LZ - RAIO, p.z)); };
  const podeTomar = (i, j) => i !== j && temAlgo(J.p[j], j) && J.p[j].foge <= 0 && !(J.bolo && J.bolo.dono === i) && (modo !== 'fatias' || J.p[i].carga < CARGA);
  const naFrente = (p, o, alc, cone) => { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); return d < alc && (d < 0.6 || (dx * Math.sin(p.r) + dz * Math.cos(p.r)) / d > cone) ? [dx / (d || 1), dz / (d || 1)] : null; };
  const solta = (i) => { const p = J.p[i]; if (J.bolo && J.bolo.dono === i) { J.bolo.dono = -1; J.bolo.trava = 0.5; J.bolo.x = p.x; J.bolo.z = p.z; } while (p.carga > 0) { p.carga--; const a = rnd() * 6.28; J.fatias.push({ x: Math.max(-LX + 0.5, Math.min(LX - 0.5, p.x + Math.cos(a) * 0.8)), z: Math.max(-LZ + 0.5, Math.min(LZ - 0.5, p.z + Math.sin(a) * 0.8)), n: Math.floor(rnd() * 1e9), trava: 0.6 }); } };
  const tomar = (i, j, n) => { const p = J.p[i], o = J.p[j]; p.fez = true; o.vx = n[0] * 6; o.vz = n[1] * 6; if (o.almofada) { o.almofada = false; o.foge = 1.1; J.para = 0.05; return evento('defesa', j); } o.tonto = 0.75; o.toma = -1; p.foge = 1.1; p.acertos++; p.pontos += 15; J.para = 0.07; if (J.bolo) J.bolo.dono = i; else { o.carga--; p.carga++; } J.p.forEach((e) => { e.ia.t = 0; }); evento('tomou', i, j); };
  const largaSabao = (i) => { const p = J.p[i]; p.sabao--; J.pocas.push({ x: p.x - Math.sin(p.r) * 0.6, z: p.z - Math.cos(p.r) * 0.6, dono: i, t: 12 }); evento('sabao', i); };
  /** O que o botão principal faz agora: 'bater', 'tomar', 'sabao' ou nada. */
  J.acao = (i) => { const p = J.p[i]; if (modo === 'vassoura') return J.pega === i ? 'bater' : p.sabao ? 'sabao' : ''; if (J.p.some((o, j) => podeTomar(i, j) && dist(o, p) < 1.7)) return 'tomar'; return p.sabao ? 'sabao' : J.bolo && J.bolo.dono === i ? '' : 'tomar'; };
  J.agir = (i) => { const p = J.p[i]; if (J.espera > 0 || J.fim || preso(p)) return; const a = J.acao(i); if (a === 'bater') { if (p.golpe < 0) { p.golpe = 0; p.fez = false; evento('golpe', i); } } else if (a === 'sabao') largaSabao(i); else if (a === 'tomar' && p.toma < 0 && p.espera <= 0) { p.toma = 0; p.fez = false; p.espera = 0.6; evento('tenta', i); } };
  J.disparar = (i) => { const p = J.p[i]; if (J.espera > 0 || J.fim || preso(p) || p.disparo > 0 || p.folego < 0.34) return; p.folego -= 0.34; p.disparo = 0.24; p.fez = p.toma >= 0 && p.fez; evento('disparo', i); };

  /* ---------- Quem o jogo controla ---------- */
  const melhorFuga = (p, medos) => { const eu = mapaDe(p), ms = medos.map(mapaDe); let m = -1e9, alvo = -1, q = -1, plano = -1; for (let k = 0; k < W * H; k++) { if (!livre[k] || eu[k] > 22) continue; let ele = 1e9; for (const e of ms) if (e[k] < ele) ele = e[k]; if (eu[k] < 8 && ele < 1e8 && ele > q) { q = ele; plano = k; } const folga = ele - eu[k] * 1.05; if (folga < 1.5) continue; const c = meio(k), beira = Math.min(LX - Math.abs(c.x), LZ - Math.abs(c.z)), n = Math.min(ele, 26) + Math.min(folga, 9) * 0.6 + Math.min(beira, 1.5) * 1.6 + rnd() * (nivel ? 1.5 : 5); if (n > m) { m = n; alvo = k; } } for (const t of J.itens) { const [x, z] = cel(t), k = id(x, z); if (eu[k] < 12 && ms.every((e) => e[k] - eu[k] > 3)) return mapaDe(t); } return mapaDe(alvo < 0 ? (plano < 0 ? p : meio(plano)) : meio(alvo)); };
  const pensar = (i, dt) => {
    const p = J.p[i], N = NIVEL[nivel], a = p.ia, outros = [0, 1, 2].filter((j) => j !== i); a.t -= dt; a.mira -= dt;
    if (a.t <= 0 || !a.mapa) {
      a.t = N.pensa * (0.7 + rnd() * 0.6); a.quem = -1; a.foge = false; const eu = mapaDe(p), ate = (q) => { const [x, z] = cel(q); return eu[id(x, z)]; }, segue = (j) => { const o = J.p[j]; a.quem = j; a.mapa = mapaDe({ x: o.x + o.vx * 0.25, z: o.z + o.vz * 0.25 }); };
      if (modo === 'vassoura') { if (J.pega === i) segue(outros.reduce((x, y) => (ate(J.p[y]) + (y === a.ant ? 0 : 1.5) < ate(J.p[x]) + (x === a.ant ? 0 : 1.5) ? y : x))); else { a.foge = true; a.mapa = melhorFuga(p, [J.p[J.pega]]); } a.ant = a.quem; }
      else if (modo === 'bolo') { const b = J.bolo; if (!b) a.mapa = mapaDe(J.itens[0] || sorteia([p], 1)); else if (b.dono === i) { a.foge = true; a.mapa = melhorFuga(p, outros.map((j) => J.p[j])); } else if (b.dono >= 0) segue(b.dono); else { const t = J.itens.find((q) => ate(q) < 5 && ate(b) > 12); a.mapa = mapaDe(t || b); } }
      else { const perto1 = J.fatias.reduce((m, f) => { const q = ate(f) + Math.max(0, 3 - Math.min(...outros.map((j) => dist(J.p[j], f)))) * 1.5; return q < m[0] ? [q, f] : m; }, [1e9, null]), rico = outros.filter((j) => J.p[j].carga >= 2 && p.carga < CARGA && ate(J.p[j]) < 9)[0], casa = ate(J.pratos[i]); if (p.carga >= CARGA || (p.carga && (casa < perto1[0] * 0.9 || J.tempo < 12))) a.mapa = mapaDe(J.pratos[i]); else if (rico !== undefined && rnd() < 0.35 + 0.3 * nivel) segue(rico); else a.mapa = mapaDe(perto1[1] || J.pratos[i]); }
    }
    const o = a.quem >= 0 ? J.p[a.quem] : null, d = o ? dist(o, p) : 9;
    if (o && d < 1.6) { p.dx = (o.x - p.x) / (d || 1); p.dz = (o.z - p.z) / (d || 1); }
    else { const [x, z] = cel(p), aq = id(x, z); let m = a.mapa[aq], vx = 0, vz = 0; for (const [dx, dz] of N8) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const n = id(nx, nz); if (!livre[n] || (dx && dz && (!livre[id(nx, z)] || !livre[id(x, nz)]))) continue; if (a.mapa[n] < m) { m = a.mapa[n]; const c = meio(n); vx = c.x - p.x; vz = c.z - p.z; } } const g = Math.hypot(vx, vz); p.dx = g > 0.02 ? vx / g : 0; p.dz = g > 0.02 ? vz / g : 0; if (!g) { const c = J.bolo && J.bolo.dono < 0 ? J.bolo : null; if (c && dist(c, p) < 1) { p.dx = c.x - p.x; p.dz = c.z - p.z; } a.t = Math.min(a.t, 0.1); } }
    if (o) { if (d < (modo === 'vassoura' ? 1.45 : 1.1) && p.golpe < 0 && p.toma < 0) { if (a.mira <= 0 && a.pronto) { if (modo === 'vassoura' || podeTomar(i, a.quem)) J.agir(i); a.pronto = false; a.mira = N.mira; } else if (!a.pronto) { a.pronto = true; a.mira = N.mira * (0.6 + rnd() * 0.8); } } else if (d > 2 && d < 5 && rnd() < dt * N.corre) J.disparar(i); }
    else if (a.foge) { const m = Math.min(...(modo === 'vassoura' ? [J.pega] : outros).map((j) => dist(J.p[j], p))); if (m < 1.8 && rnd() < dt * 4 * N.corre) J.disparar(i); if (p.sabao && m < 3 && rnd() < dt * 3 * (0.3 + N.corre)) largaSabao(i); }
  };

  J.passo = (dt) => {
    if (J.fim) return; if (J.para > 0) { J.para -= dt; return; } if (J.espera > 0) { const a = Math.ceil(J.espera - 0.2); J.espera -= dt; const b = Math.ceil(J.espera - 0.2); if (b !== a) evento(b > 0 ? 'conta' : 'vai', b); return; }
    const antes = J.tempo; J.tempo = Math.max(0, J.tempo - dt); if (antes > 15 && J.tempo <= 15) evento('dobro'); if (Math.ceil(antes) !== Math.ceil(J.tempo) && J.tempo < 5 && J.tempo > 0) evento('tique');
    for (let i = 0; i < 3; i++) {
      const p = J.p[i]; if (robo[i]) pensar(i, dt); const pega = J.pega === i, N = robo[i] ? NIVEL[nivel].v : 1; for (const k of ['disparo', 'tonto', 'escorrega', 'tenis', 'foge', 'espera']) p[k] = Math.max(0, p[k] - dt); p.folego = Math.min(1, p.folego + dt * 0.17);
      let v = (pega ? 4.75 : 4.5) * N * (p.tenis > 0 ? 1.3 : 1) * (p.foge > 0 ? 1.18 : 1) * (J.bolo && J.bolo.dono === i ? 0.94 : 1 - p.carga * 0.04), ux = 0, uz = 0; const g = Math.hypot(p.dx, p.dz); if (g > 0.12) { const k = Math.min(1, g); ux = (p.dx / g) * k; uz = (p.dz / g) * k; } if (p.golpe >= 0) v *= 0.72;
      if (p.disparo > 0) { v = 9.6; if (g <= 0.12) { ux = Math.sin(p.r); uz = Math.cos(p.r); } } let firme = 13; if (p.tonto > 0) { ux = uz = 0; firme = 9; } if (p.escorrega > 0) { firme = 0.9; ux = uz = 0; }
      const q = 1 - Math.exp(-dt * firme); p.vx += (ux * v - p.vx) * q; p.vz += (uz * v - p.vz) * q; p.x += p.vx * dt; p.z += p.vz * dt; bateCaixa(p);
      if (g > 0.12 && !preso(p)) { let a = Math.atan2(p.dx, p.dz) - p.r; a = Math.atan2(Math.sin(a), Math.cos(a)); p.r += a * (1 - Math.exp(-dt * 14)); }
      if (modo === 'vassoura' && !pega) p.pontos += dt * 10 * dobro();
      if (!preso(p)) {
        for (let k = J.itens.length - 1; k >= 0; k--) { const t = J.itens[k]; if (dist(t, p) > 0.62) continue; J.itens.splice(k, 1); if (t.tipo === 'doce') p.pontos += 40; else if (t.tipo === 'tenis') p.tenis = 5; else if (t.tipo === 'sabao') p.sabao = Math.min(3, p.sabao + 1); else p.almofada = true; evento('item', i, t.tipo); }
        for (let k = J.pocas.length - 1; k >= 0; k--) { const t = J.pocas[k]; if ((t.dono === i && t.t > 10.5) || dist(t, p) > 0.6) continue; p.escorrega = 1.05; p.golpe = p.toma = -1; J.pocas.splice(k, 1); evento('escorrega', i, temAlgo(p, i)); solta(i); break; }
      }
      const b = J.bolo; if (b && !preso(p)) {
        if (b.dono < 0 && b.trava <= 0 && dist(b, p) < 0.75) { b.dono = i; p.toma = -1; J.p.forEach((e) => { e.ia.t = 0; }); evento('pegou', i); }
        if (b.dono === i) { b.x = p.x; b.z = p.z; b.come += dt / 1.7; p.pontos += (dt / 1.7) * 10 * dobro(); if (b.come >= 1) { b.come = 0; b.resta--; p.comidas++; evento('mordida', i); if (b.resta <= 0) { J.bolo = null; J.novoBolo = 1.4; p.pontos += 20; evento('acabou', i); } } }
      }
      if (modo === 'fatias' && !preso(p)) {
        for (let k = J.fatias.length - 1; k >= 0 && p.carga < CARGA; k--) { const f = J.fatias[k]; if (f.trava > 0 || dist(f, p) > 0.62) continue; J.fatias.splice(k, 1); p.carga++; evento('fatia', i); }
        if (p.carga && dist(J.pratos[i], p) < 0.95) { const n = p.carga; p.pontos += (n * 20 + (n === CARGA ? 20 : 0)) * dobro(); p.comidas += n; p.carga = 0; p.ia.t = 0; evento('prato', i, n); }
      }
      if (p.disparo > 0 && !p.fez && p.toma < 0 && modo !== 'vassoura') for (let j = 0; j < 3; j++) if (podeTomar(i, j)) { const n = naFrente(p, J.p[j], 0.8, 0.2); if (n) { tomar(i, j, n); break; } }
      if (p.toma >= 0) { p.toma += dt / 0.36; if (!p.fez && p.toma > 0.25) for (let j = 0; j < 3; j++) if (podeTomar(i, j)) { const n = naFrente(p, J.p[j], 1.25, 0.3); if (n) { tomar(i, j, n); break; } } if (p.toma >= 1) p.toma = -1; }
      if (p.golpe >= 0) { p.golpe += dt / 0.42; if (p.golpe >= 1) p.golpe = -1; else if (!p.fez && p.golpe > 0.42 && p.golpe < 0.8) for (let j = 0; j < 3; j++) { if (j === i) continue; const o = J.p[j], n = naFrente(p, o, 1.5, 0.45); if (!n) continue; p.fez = true;
        if (o.almofada) { o.almofada = false; o.vx = n[0] * 6; o.vz = n[1] * 6; o.foge = 1.1; J.para = 0.05; evento('defesa', j); }
        else { p.pontos += 60; p.acertos++; o.tonto = 1.25; o.vx = n[0] * 7; o.vz = n[1] * 7; o.golpe = p.golpe = -1; p.foge = 1.6; J.pega = j; J.para = 0.09; J.p.forEach((e) => { e.ia.t = 0; e.ia.mapa = null; e.ia.pronto = false; }); evento('troca', i, j); } break; } }
    }
    // Ninguém atravessa ninguém
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) { const p = J.p[a], o = J.p[b]; let dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d >= 0.62) continue; if (d < 0.01) { dx = 1; dz = 0; d = 1; } const e = (0.62 - Math.min(d, 0.62)) / 2 + 0.001; p.x -= (dx / d) * e; p.z -= (dz / d) * e; o.x += (dx / d) * e; o.z += (dz / d) * e; bateCaixa(p); bateCaixa(o); }
    J.pocas = J.pocas.filter((t) => (t.t -= dt) > 0); if (J.bolo) J.bolo.trava -= dt; for (const f of J.fatias) f.trava -= dt;
    if (modo === 'bolo' && !J.bolo && (J.novoBolo -= dt) <= 0) { J.bolo = { ...sorteia(J.p, 5), dono: -1, resta: FATIAS, come: 0, trava: 0 }; J.p.forEach((e) => { e.ia.t = 0; }); evento('bolo'); }
    if (modo === 'fatias' && J.fatias.length < 6 && (J.novaFatia -= dt) <= 0) { J.novaFatia = 1.1; J.fatias.push({ ...sorteia([...J.p, ...J.pratos, ...J.fatias]), n: Math.floor(rnd() * 1e9), trava: 0 }); }
    J.proximo -= dt; if (J.proximo <= 0 && J.itens.length < (modo === 'vassoura' ? 4 : 2)) { J.proximo = (modo === 'vassoura' ? 3 : 6) + rnd() * 2; const T = modo === 'vassoura' ? ['doce', 'doce', 'doce', 'tenis', 'sabao', 'almofada'] : ['tenis', 'sabao', 'almofada']; J.itens.push({ ...sorteia([...J.p, ...J.itens, ...J.pratos]), tipo: T[Math.floor(rnd() * T.length)], n: Math.floor(rnd() * 1e9) }); evento('surge'); }
    if (J.tempo <= 0) { J.fim = true; evento('fim'); }
  };
  return J;
}
