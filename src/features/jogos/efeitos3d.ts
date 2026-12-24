import { T, pintar } from './tres';
import { RAIO_BOMBA, type Combate } from './combate';

type Grao = { p: T.Sprite; m: T.SpriteMaterial; t: number; dur: number; v: T.Vector3; de: number; ate: number; op: number; sobe: number };
const bola = (cores: [number, string][]) => pintar(128, 128, (c) => {
  // Borda irregular: vários sopros sobrepostos, em vez de um círculo perfeito.
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + (i % 7) * 4.6, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, q = 17 + (i % 5) * 4, g = c.createRadialGradient(x, y, 0, x, y, q); for (const [k, cor] of cores) g.addColorStop(k, cor); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
});

/** Foguetes, explosões, fumaça e armadilhas. Tudo sai de reservas fixas: nada é criado durante a perseguição. */
export function criarEfeitos(cena: T.Scene, escuro: boolean) {
  const g = new T.Group(); cena.add(g);
  const tFogo = bola([[0, 'rgba(255,244,205,.5)'], [0.35, 'rgba(255,164,50,.34)'], [0.75, 'rgba(214,58,12,.14)'], [1, 'rgba(120,20,0,0)']]), tFumo = bola([[0, 'rgba(255,255,255,.2)'], [0.6, 'rgba(255,255,255,.09)'], [1, 'rgba(255,255,255,0)']]);
  const reserva = (n: number, map: T.Texture, soma: boolean) => Array.from({ length: n }, (): Grao => { const m = new T.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: soma ? T.AdditiveBlending : T.NormalBlending, opacity: 0, toneMapped: !soma }), p = new T.Sprite(m); p.visible = false; g.add(p); return { p, m, t: 0, dur: 1, v: new T.Vector3(), de: 1, ate: 1, op: 1, sobe: 0 }; });
  const fogo = reserva(44, tFogo, true), fumo = reserva(90, tFumo, false); let iF = 0, iS = 0;
  const solta = (q: Grao, x: number, y: number, z: number, v: [number, number, number], de: number, ate: number, dur: number, op: number, cor: number, sobe = 0) => { q.p.position.set(x, y, z); q.v.set(...v); q.de = de; q.ate = ate; q.t = q.dur = dur; q.op = op; q.sobe = sobe; q.m.color.setHex(cor); q.m.rotation = Math.random() * 6.3; q.m.opacity = 0; q.p.visible = true; };
  const chama = (...a: Parameters<typeof solta> extends [Grao, ...infer R] ? R : never) => solta(fogo[iF++ % fogo.length], ...a), fumaca = (...a: Parameters<typeof solta> extends [Grao, ...infer R] ? R : never) => solta(fumo[iS++ % fumo.length], ...a);
  const luz = new T.PointLight(0xff9a3c, 0, 46, 1.4); g.add(luz); let clarao = 0;
  const onda = new T.Mesh(new T.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); onda.visible = false; g.add(onda); let tOnda = 0;
  const ferro = new T.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.4, metalness: 0.8 });
  const cacos = Array.from({ length: 22 }, (_, i) => { const p = new T.Mesh(new T.BoxGeometry(0.1 + (i % 3) * 0.07, 0.04, 0.12 + (i % 4) * 0.06), i % 3 ? ferro : new T.MeshBasicMaterial({ color: 0xffa23a, toneMapped: false })); p.visible = false; g.add(p); return { p, t: 0, v: new T.Vector3() }; });

  // Foguete: corpo branco com ponta vermelha, aletas e chama.
  const branco = new T.MeshStandardMaterial({ color: 0xf1f2f4, roughness: 0.35 }), rubro = new T.MeshStandardMaterial({ color: 0xd3202a, roughness: 0.35 });
  const foguetes = Array.from({ length: 3 }, () => { const o = new T.Group(); o.add(new T.Mesh(new T.CylinderGeometry(0.095, 0.095, 0.8, 18).rotateX(Math.PI / 2), branco), new T.Mesh(new T.ConeGeometry(0.095, 0.27, 18).rotateX(-Math.PI / 2).translate(0, 0, -0.53), rubro)); for (let i = 0; i < 4; i++) { const a = new T.Mesh(new T.BoxGeometry(0.02, 0.2, 0.22).translate(0, 0.15, 0.3), rubro); a.rotation.z = (i * Math.PI) / 2 + Math.PI / 4; o.add(a); } const f = new T.Sprite(new T.SpriteMaterial({ map: tFogo, color: 0xffd28a, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); f.position.z = 0.75; o.add(f); o.visible = false; g.add(o); return { o, f }; });

  // Tachinhas: estrelas de quatro pontas espalhadas na faixa. Bomba: esfera com pavio aceso e o raio marcado no chão. Gás: lata que rola.
  const espinho = new T.ConeGeometry(0.035, 0.2, 5).translate(0, 0.1, 0), dirs = [[0, 1, 0], [0.94, -0.33, 0], [-0.47, -0.33, 0.82], [-0.47, -0.33, -0.82]].map((d) => new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...(d as [number, number, number])))), aco = new T.MeshStandardMaterial({ color: 0xe3e8ee, roughness: 0.2, metalness: 0.75, emissive: 0x9aa4b0, emissiveIntensity: escuro ? 0.5 : 0.18 });
  const alerta = (cor: number, r: number) => { const m = new T.Mesh(new T.RingGeometry(r - 0.16, r, 44).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide, toneMapped: false })); m.position.y = 0.04; return m; };
  const armas = Array.from({ length: 4 }, () => {
    const tacha = new T.Group(), im = new T.InstancedMesh(espinho, aco, 34 * 4), m4 = new T.Matrix4(), pos = new T.Vector3(), um = new T.Vector3(1, 1, 1), gira = new T.Quaternion();
    for (let i = 0; i < 34; i++) { pos.set((Math.random() - 0.5) * 3, 0.08, (Math.random() - 0.5) * 2.6); gira.setFromAxisAngle(new T.Vector3(0, 1, 0), Math.random() * 6); dirs.forEach((d, k) => im.setMatrixAt(i * 4 + k, m4.compose(pos, gira.clone().multiply(d), um))); }
    im.frustumCulled = false; tacha.add(im, alerta(0xffc53a, 1.75));
    const bomba = new T.Group(), corpo = new T.Mesh(new T.SphereGeometry(0.36, 26, 18), new T.MeshStandardMaterial({ color: 0x15181d, roughness: 0.3, metalness: 0.5 })), bico = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.14, 14).translate(0, 0.4, 0), ferro), pisca = new T.Sprite(new T.SpriteMaterial({ map: tFogo, color: 0xff5a30, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })), raio = alerta(0xff3b2a, RAIO_BOMBA); corpo.position.y = 0.38; corpo.castShadow = true; corpo.add(bico); pisca.position.y = 0.95; bomba.add(corpo, pisca, raio);
    const lata = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.42, 16).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ color: 0x6f8f4a, roughness: 0.4, metalness: 0.5 })); lata.position.y = 0.14;
    for (const o of [tacha, bomba, lata]) { o.visible = false; g.add(o); } return { tacha, bomba, corpo, pisca, raio, lata };
  });
  let sopra = 0, rastro = 0;
  return {
    /** Explosão em camadas: clarão, bola de fogo, onda no chão, estilhaços e coluna de fumaça. */
    explodir(x: number, z: number, forca = 1) {
      luz.position.set(x, 1.8, -z + 0.5); clarao = forca; tOnda = 0.5; onda.position.set(x, 0.12, -z); onda.visible = true;
      for (let i = 0; i < 13 * forca; i++) { const a = Math.random() * 6.3, r = Math.random(); chama(x + Math.cos(a) * r * 0.8, 0.7 + Math.random() * 1.1, -z + Math.sin(a) * r * 0.8, [Math.cos(a) * r * 5, 1.5 + Math.random() * 4, Math.sin(a) * r * 5], 1.1, (2.6 + Math.random() * 1.8) * forca, 0.32 + Math.random() * 0.38, 1, 0xffffff, 1); }
      for (let i = 0; i < 12 * forca; i++) fumaca(x + (Math.random() - 0.5) * 1.6, 1 + Math.random(), -z + (Math.random() - 0.5) * 1.6, [(Math.random() - 0.5) * 3, 2.2 + Math.random() * 3, (Math.random() - 0.5) * 3], 1.4, 4.6 * forca, 1.2 + Math.random() * 0.9, 0.85, i % 3 ? 0x2c2a29 : 0x5b5550, 0.6);
      for (const c of cacos.slice(0, Math.round(22 * Math.min(1, forca)))) { c.t = 0.8 + Math.random() * 0.6; c.p.visible = true; c.p.position.set(x, 0.8, -z); const a = Math.random() * 6.3; c.v.set(Math.cos(a) * 8, 3 + Math.random() * 7, Math.sin(a) * 8 - 6); }
    },
    /** Impacto curto, no asfalto. */
    estalo(x: number, z: number) { this.explodir(x, z, 0.5); },
    disparo(x: number) { for (let i = 0; i < 6; i++) fumaca(x + (Math.random() - 0.5) * 0.4, 1, -2.4, [(Math.random() - 0.5) * 3, 0.6, 5 + Math.random() * 5], 0.4, 1.7, 0.45, 0.6, 0xd9d5cf); clarao = 0.4; luz.position.set(x, 1.4, -3.4); },
    quadro(dt: number, t: number, vel: number, c: Combate | null, f: { x: number; d: number }, dano: number) {
      const passa = (q: Grao) => { if (q.t <= 0) return; q.t -= dt; const k = 1 - Math.max(0, q.t) / q.dur; q.p.position.addScaledVector(q.v, dt); q.p.position.z += vel * dt; q.v.multiplyScalar(1 - Math.min(0.9, dt * 2.2)); q.v.y += q.sobe * dt; q.p.scale.setScalar(q.de + (q.ate - q.de) * (1 - (1 - k) ** 2)); q.m.opacity = q.op * Math.min(1, k * 9) * (1 - k) ** 1.3; q.m.rotation += dt * 0.5; if (q.t <= 0) q.p.visible = false; };
      fogo.forEach(passa); fumo.forEach(passa);
      clarao = Math.max(0, clarao - dt * 3.4); luz.intensity = clarao ** 2 * (escuro ? 520 : 300); luz.position.z += vel * dt;
      if (tOnda > 0) { tOnda -= dt; const k = 1 - tOnda / 0.5; onda.scale.setScalar(1 + k * 4); onda.position.z += vel * dt; (onda.material as T.MeshBasicMaterial).opacity = (1 - k) * 0.6; onda.visible = tOnda > 0; }
      for (const q of cacos) { if (q.t <= 0) continue; q.t -= dt; q.v.y -= 15 * dt; q.p.position.addScaledVector(q.v, dt); q.p.position.z += vel * dt * 0.7; q.p.rotation.x += dt * 13; q.p.rotation.z += dt * 9; if (q.p.position.y < 0.05) { q.p.position.y = 0.05; q.v.y *= -0.35; } if (q.t <= 0) q.p.visible = false; }
      foguetes.forEach(({ o, f: ch }, i) => { const q = c?.foguetes[i]; o.visible = !!q; if (!q) return; o.position.set(q.x, 0.95 - Math.min(0.25, q.z * 0.01), -q.z); o.rotation.z = t / 130; ch.scale.setScalar(0.8 + Math.random() * 0.5); });
      sopra -= dt; if (sopra <= 0) { sopra = 0.022; for (const q of c?.foguetes ?? []) { fumaca(q.x, 0.9, -q.z + 1.1, [(Math.random() - 0.5), 0.3, 0], 0.3, 1.15, 0.6, 0.75, 0xcfcac3); chama(q.x, 0.9, -q.z + 0.9, [0, 0, 6], 0.55, 0.15, 0.12, 0.9, 0xffd9a0); } }
      armas.forEach((o, i) => {
        const a = c?.armadilhas[i], v = !!a && a.z < 130; o.tacha.visible = v && a!.tipo === 'tacha'; o.bomba.visible = v && a!.tipo === 'bomba'; o.lata.visible = v && a!.tipo === 'gas'; if (!a || !v) return;
        const cai = Math.max(0, 0.35 - a.t) * 2.6, no = a.tipo === 'tacha' ? o.tacha : a.tipo === 'bomba' ? o.bomba : o.lata; no.position.set(a.x, a.tipo === 'gas' ? 0.14 + cai : cai, -a.z);
        if (a.tipo === 'bomba') { o.corpo.rotation.x -= a.v * dt * 2.4; const p = Math.sin(t / 48) > 0; o.pisca.scale.setScalar(p ? 1.1 : 0.45); (o.raio.material as T.MeshBasicMaterial).opacity = p ? 0.95 : 0.4; }
        if (a.tipo === 'gas') { o.lata.rotation.x -= a.v * dt * 6; for (let k = 0; k < 2; k++) if (Math.random() < dt * 34) fumaca(a.x + (Math.random() - 0.5) * 4.4, 0.7 + Math.random() * 0.9, -a.z + (Math.random() - 0.5) * 5, [(Math.random() - 0.5) * 2.4, 0.5, -a.v], 1.3, 5, 1.5, 0.9, 0xc3cf9c, 0.25); }
      });
      // Carro atingido: a fumaça engrossa a cada acerto e no fim há fogo no capô.
      rastro -= dt; if (dano > 0 && rastro <= 0 && f.d < 120) { rastro = 0.075; fumaca(f.x + (Math.random() - 0.5) * 0.6, 1.05, -f.d - 1, [(Math.random() - 0.5), 1.5, 2], 0.6, 1.6 + dano * 1.9, 0.85, 0.35 + dano * 0.45, dano > 0.7 ? 0x24211f : 0x77716b, 0.8); if (dano > 0.7) chama(f.x + (Math.random() - 0.5) * 0.7, 0.95, -f.d - 1.2, [0, 1.6, 1], 0.35, 0.85, 0.3, 0.85, 0xffc27a, 1); }
    },
  };
}
