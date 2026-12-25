// Regras do pega-pega, sem nada de desenho: dá para testar sozinho.
export const TEMPO = 90, RAIO = 0.3, CEL = 0.5;
export const NIVEL = [{ v: 0.86, pensa: 0.75, mira: 0.55, corre: 0.15 }, { v: 0.97, pensa: 0.42, mira: 0.3, corre: 0.5 }, { v: 1.05, pensa: 0.22, mira: 0.12, corre: 1 }];
export const ITENS = ['doce', 'doce', 'doce', 'tenis', 'sabao', 'almofada'];
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function criarJogo({ B, LX, LZ, nivel = 1, robo = [false, true], evento = () => {}, rnd = Math.random }) {
  const W = Math.round((LX * 2) / CEL), H = Math.round((LZ * 2) / CEL), id = (x, z) => x + z * W, cel = (p) => [Math.max(0, Math.min(W - 1, Math.floor((p.x + LX) / CEL))), Math.max(0, Math.min(H - 1, Math.floor((p.z + LZ) / CEL)))], meio = (i) => ({ x: ((i % W) + 0.5) * CEL - LX, z: (Math.floor(i / W) + 0.5) * CEL - LZ });
  const livre = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const c = meio(i); livre[i] = B.every((b) => Math.abs(c.x - b.x) > b.w + RAIO - 0.02 || Math.abs(c.z - b.z) > b.d + RAIO - 0.02) ? 1 : 0; }
  /** Distância andando, a partir de um ponto, desviando dos móveis. */
  const mapaDe = (p) => {
    const d = new Float32Array(W * H).fill(1e9); let [x, z] = cel(p), i = id(x, z); if (!livre[i]) { let m = 1e9; for (let k = 0; k < W * H; k++) if (livre[k]) { const c = meio(k), q = Math.hypot(c.x - p.x, c.z - p.z); if (q < m) { m = q; i = k; } } }
    d[i] = 0; const f = [i]; for (let h = 0; h < f.length; h++) { const a = f[h], ax = a % W, az = Math.floor(a / W); for (const [dx, dz] of N8) { const nx = ax + dx, nz = az + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const n = id(nx, nz); if (!livre[n] || (dx && dz && (!livre[id(nx, az)] || !livre[id(ax, nz)]))) continue; const v = d[a] + (dx && dz ? 1.414 : 1); if (v < d[n] - 0.001) { d[n] = v; f.push(n); } } }
    return d;
  };
  const maior = (() => { const d = mapaDe({ x: 0, z: 5.9 }); return (i) => d[i] < 1e8; })();
  const sorteia = (longe) => { for (let k = 0; k < 200; k++) { const i = Math.floor(rnd() * W * H); if (!livre[i] || !maior(i)) continue; const c = meio(i); if (longe.every((p) => Math.hypot(p.x - c.x, p.z - c.z) > 2.2)) return c; } return { x: 0, z: 5.9 }; };
  const novo = (x, z, r) => ({ x, z, r, vx: 0, vz: 0, dx: 0, dz: 0, pontos: 0, folego: 1, disparo: 0, golpe: -1, bateu: false, tonto: 0, escorrega: 0, tenis: 0, almofada: false, sabao: 0, foge: 0, acertos: 0, ia: { t: 0, alvo: -1, mapa: null, mira: 0 } });
  const J = { p: [novo(-3.4, 5.8, 0), novo(3.4, 5.8, 0)], pega: 0, tempo: TEMPO, itens: [], pocas: [], proximo: 1.5, para: 0, espera: 3.2, fim: false, livre: 0 };
  const bateCaixa = (p) => { for (let v = 0; v < 2; v++) for (const b of B) { const cx = Math.max(b.x - b.w, Math.min(p.x, b.x + b.w)), cz = Math.max(b.z - b.d, Math.min(p.z, b.z + b.d)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d >= RAIO) continue; if (d > 1e-4) { p.x = cx + (dx / d) * RAIO; p.z = cz + (dz / d) * RAIO; } else { const l = [p.x - (b.x - b.w), b.x + b.w - p.x, p.z - (b.z - b.d), b.z + b.d - p.z], m = l.indexOf(Math.min(...l)); if (m === 0) p.x = b.x - b.w - RAIO; else if (m === 1) p.x = b.x + b.w + RAIO; else if (m === 2) p.z = b.z - b.d - RAIO; else p.z = b.z + b.d + RAIO; } } p.x = Math.max(-LX + RAIO, Math.min(LX - RAIO, p.x)); p.z = Math.max(-LZ + RAIO, Math.min(LZ - RAIO, p.z)); };
  /** Botão principal: quem tem a vassoura bate; quem foge larga o sabão. */
  J.agir = (i) => { const p = J.p[i]; if (J.espera > 0 || J.fim || p.tonto > 0 || p.escorrega > 0) return; if (J.pega === i) { if (p.golpe < 0) { p.golpe = 0; p.bateu = false; evento('golpe', i); } } else if (p.sabao > 0) { p.sabao--; J.pocas.push({ x: p.x - Math.sin(p.r) * 0.6, z: p.z - Math.cos(p.r) * 0.6, dono: i, t: 12 }); evento('sabao', i); } };
  J.disparar = (i) => { const p = J.p[i]; if (J.espera > 0 || J.fim || p.tonto > 0 || p.escorrega > 0 || p.disparo > 0 || p.folego < 0.34) return; p.folego -= 0.34; p.disparo = 0.24; evento('disparo', i); };
  const pensar = (i, dt) => {
    const p = J.p[i], o = J.p[1 - i], N = NIVEL[nivel], a = p.ia; a.t -= dt; a.mira -= dt; const d = Math.hypot(o.x - p.x, o.z - p.z), pega = J.pega === i;
    if (a.t <= 0 || !a.mapa) {
      a.t = N.pensa * (0.7 + rnd() * 0.6);
      if (pega) a.mapa = mapaDe({ x: o.x + o.vx * 0.25, z: o.z + o.vz * 0.25 });
      else { // Foge para onde chega antes de quem persegue, e aproveita um item no caminho
        const eu = mapaDe(p), ele = mapaDe(o); let m = -1e9, alvo = -1; for (let k = 0; k < W * H; k++) { if (eu[k] > 22 || !livre[k]) continue; const folga = ele[k] - eu[k] * 1.05; if (folga < 1.5) continue; const c = meio(k), beira = Math.min(LX - Math.abs(c.x), LZ - Math.abs(c.z)); const n = Math.min(ele[k], 26) + Math.min(folga, 9) * 0.6 + Math.min(beira, 1.5) * 1.6 + rnd() * (nivel ? 1.5 : 5); if (n > m) { m = n; alvo = k; } }
        if (d > 3.4) for (const t of J.itens) { const [x, z] = cel(t), k = id(x, z); if (ele[k] - eu[k] > 3 && eu[k] < 14) { alvo = k; break; } }
        if (alvo < 0) { let q = -1; for (let k = 0; k < W * H; k++) if (livre[k] && eu[k] < 8 && ele[k] < 1e8 && ele[k] > q) { q = ele[k]; alvo = k; } } a.mapa = mapaDe(alvo < 0 ? p : meio(alvo));
      }
    }
    if (pega && d < 1.6) { const g = Math.hypot(o.x - p.x, o.z - p.z) || 1; p.dx = (o.x - p.x) / g; p.dz = (o.z - p.z) / g; }
    else { const [x, z] = cel(p); let m = a.mapa[id(x, z)], vx = 0, vz = 0; for (const [dx, dz] of N8) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const n = id(nx, nz); if (!livre[n] || (dx && dz && (!livre[id(nx, z)] || !livre[id(x, nz)]))) continue; if (a.mapa[n] < m) { m = a.mapa[n]; const c = meio(n); vx = c.x - p.x; vz = c.z - p.z; } } const g = Math.hypot(vx, vz); p.dx = g > 0.02 ? vx / g : 0; p.dz = g > 0.02 ? vz / g : 0; if (!g && !pega) a.t = Math.min(a.t, 0.1); }
    if (pega) { if (d < 1.45 && p.golpe < 0) { if (a.mira <= 0 && a.pronto) { J.agir(i); a.pronto = false; a.mira = N.mira; } else if (!a.pronto) { a.pronto = true; a.mira = N.mira * (0.6 + rnd() * 0.8); } } else if (d > 2.4 && d < 5 && rnd() < dt * N.corre) J.disparar(i); }
    else { if (d < 1.7 && rnd() < dt * 4 * N.corre) J.disparar(i); if (p.sabao && d < 3 && rnd() < dt * 3 * (0.3 + N.corre)) J.agir(i); }
  };
  J.passo = (dt) => {
    if (J.fim) return; if (J.para > 0) { J.para -= dt; return; } if (J.espera > 0) { const a = Math.ceil(J.espera - 0.2); J.espera -= dt; const b = Math.ceil(J.espera - 0.2); if (b !== a) evento(b > 0 ? 'conta' : 'vai', b); return; }
    const antes = J.tempo; J.tempo = Math.max(0, J.tempo - dt); if (antes > 15 && J.tempo <= 15) evento('dobro'); if (Math.ceil(antes) !== Math.ceil(J.tempo) && J.tempo < 5 && J.tempo > 0) evento('tique');
    J.p.forEach((p, i) => {
      if (robo[i]) pensar(i, dt); const pega = J.pega === i, N = robo[i] ? NIVEL[nivel].v : 1; p.disparo = Math.max(0, p.disparo - dt); p.tonto = Math.max(0, p.tonto - dt); p.escorrega = Math.max(0, p.escorrega - dt); p.tenis = Math.max(0, p.tenis - dt); p.foge = Math.max(0, p.foge - dt); p.folego = Math.min(1, p.folego + dt * 0.17);
      let v = (pega ? 4.75 : 4.5) * N * (p.tenis > 0 ? 1.3 : 1) * (p.foge > 0 ? 1.18 : 1), g = Math.hypot(p.dx, p.dz), ux = 0, uz = 0; if (g > 0.12) { const k = Math.min(1, g); ux = (p.dx / g) * k; uz = (p.dz / g) * k; } if (p.golpe >= 0) v *= 0.72;
      if (p.disparo > 0) { v = 9.6; if (g <= 0.12) { ux = Math.sin(p.r); uz = Math.cos(p.r); } } let firme = 13; if (p.tonto > 0) { ux = uz = 0; firme = 9; } if (p.escorrega > 0) { firme = 0.9; ux = uz = 0; }
      const q = 1 - Math.exp(-dt * firme); p.vx += (ux * v - p.vx) * q; p.vz += (uz * v - p.vz) * q; p.x += p.vx * dt; p.z += p.vz * dt; bateCaixa(p);
      if (g > 0.12 && p.tonto <= 0 && p.escorrega <= 0) { let a = Math.atan2(p.dx, p.dz) - p.r; a = Math.atan2(Math.sin(a), Math.cos(a)); p.r += a * (1 - Math.exp(-dt * 14)); }
      if (!pega) p.pontos += dt * 10 * (J.tempo < 15 ? 2 : 1);
      for (let k = J.itens.length - 1; k >= 0; k--) { const t = J.itens[k]; if (Math.hypot(t.x - p.x, t.z - p.z) > 0.62) continue; J.itens.splice(k, 1); if (t.tipo === 'doce') p.pontos += 40; else if (t.tipo === 'tenis') p.tenis = 5; else if (t.tipo === 'sabao') p.sabao = Math.min(3, p.sabao + 1); else p.almofada = true; evento('item', i, t.tipo); }
      for (let k = J.pocas.length - 1; k >= 0; k--) { const t = J.pocas[k]; if (t.dono === i && t.t > 10.5) continue; if (p.escorrega <= 0 && p.tonto <= 0 && Math.hypot(t.x - p.x, t.z - p.z) < 0.6) { p.escorrega = 1.05; p.golpe = -1; J.pocas.splice(k, 1); evento('escorrega', i); } }
      if (p.golpe >= 0) { p.golpe += dt / 0.42; if (p.golpe >= 1) p.golpe = -1; else if (!p.bateu && p.golpe > 0.42 && p.golpe < 0.8) { const o = J.p[1 - i], dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d < 1.5 && (d < 0.55 || (dx * Math.sin(p.r) + dz * Math.cos(p.r)) / d > 0.45)) { p.bateu = true; const nx = dx / (d || 1), nz = dz / (d || 1);
        if (o.almofada) { o.almofada = false; o.vx = nx * 6; o.vz = nz * 6; o.foge = 1.1; J.para = 0.05; evento('defesa', 1 - i); }
        else { p.pontos += 60; p.acertos++; o.tonto = 1.25; o.vx = nx * 7; o.vz = nz * 7; o.golpe = -1; p.golpe = -1; p.foge = 1.6; p.sabao = Math.min(p.sabao, 3); J.pega = 1 - i; J.para = 0.09; J.p.forEach((e) => { e.ia.t = 0; e.ia.mapa = null; e.ia.pronto = false; }); evento('troca', i); return; } } } }
    });
    J.pocas = J.pocas.filter((t) => (t.t -= dt) > 0); J.proximo -= dt; if (J.proximo <= 0 && J.itens.length < 4) { J.proximo = 3 + rnd() * 2; J.itens.push({ ...sorteia([...J.p, ...J.itens]), tipo: ITENS[Math.floor(rnd() * ITENS.length)], n: Math.floor(rnd() * 1e9) }); evento('surge'); }
    if (J.tempo <= 0) { J.fim = true; evento('fim'); }
  };
  return J;
}
