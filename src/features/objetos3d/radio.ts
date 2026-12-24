import { T, pintar } from '@/features/jogos/tres';
import { alvo, bloco, calmo, chega, corDoTema, criarMesa, malha, metal, plastico, sol } from './palco';

export interface EstadoRadio {
  codigo: string; numero: number; significado: string;
  /** Texto de quem está falando agora. */
  fala: string; quem: string;
  /** Vermelho: transmitindo. Verde: recebendo. */
  led: 'tx' | 'rx' | '';
  volume: number;
  /** Aviso no lugar do significado (treino, canal sendo digitado). */
  aviso?: string;
}
export interface AvisosRadio { aoGirar: (d: 1 | -1) => void; aoFalar: (aperta: boolean) => void; aoVolume: (v: number) => void; aoTecla: (k: string) => void; aoEmergencia: () => void }

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

/** Rádio portátil: corpo, visor, botões giratórios, teclado, botão de falar e antena que balança. */
export async function montarRadio(cv: HTMLCanvasElement, avisos: () => AvisosRadio, primeiro: EstadoRadio) {
  await document.fonts?.ready;
  const mesa = criarMesa(cv, { fov: 28, dist: 15.2, centro: [0, 0.72, 0], az: -0.42, el: 0.16, elLim: [-0.05, 0.9], aspecto: 0.66, reflexo: 0.75 });
  const { cena } = mesa, parado = calmo(), radio = new T.Group(); cena.add(radio);
  const ambar = corDoTema(cv.parentElement!, '--ac', '#f7c843');
  let e = primeiro;
  sol(mesa, -5, 8, 7, 2.6, 6); const contra = new T.DirectionalLight(0x8fc3ff, 2.2); contra.position.set(6, 4, -6); cena.add(contra);
  const chao = malha(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.38 }), 0, -2.2, 0); chao.userData.fantasma = true; cena.add(chao);

  const grao = pintar(128, 128, (c) => { const d = c.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = 105 + Math.random() * 70; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); }); grao.wrapS = grao.wrapT = T.RepeatWrapping; grao.repeat.set(2.2, 2.2);
  const casco = plastico(0x23282d, 0.62, { bumpMap: grao, bumpScale: 0.7 }), borracha = plastico(0x121519, 0.88, { bumpMap: grao, bumpScale: 1.1 }), frente = plastico(0x181c20, 0.5, { bumpMap: grao, bumpScale: 0.35 });

  /* Corpo */
  radio.add(malha(bloco(2.1, 4.2, 0.98, 0.3, 0.1), casco), malha(bloco(1.84, 3.86, 0.14, 0.22, 0.045), frente, 0, -0.03, 0.5));
  for (const x of [-1, 1]) { radio.add(malha(bloco(0.12, 2.5, 0.72, 0.05, 0.03), borracha, x * 1.04, -0.62, 0)); for (let i = 0; i < 9; i++) radio.add(malha(new T.BoxGeometry(0.04, 0.07, 0.6), borracha, x * 1.11, -1.72 + i * 0.16, 0)); }
  for (const [x, y] of [[-0.78, 1.72], [0.78, 1.72], [-0.78, -1.78], [0.78, -1.78]]) { const p = malha(new T.CylinderGeometry(0.055, 0.055, 0.03, 18).rotateX(Math.PI / 2), metal(0x6d757c, 0.3), x, y, 0.575); radio.add(p, malha(new T.BoxGeometry(0.075, 0.014, 0.01), metal(0x1b1f23), x, y, 0.593)); }

  /* Alto-falante: furos de verdade sobre a tela */
  const caixaSom = malha(bloco(1.36, 0.66, 0.06, 0.12, 0.02), plastico(0x0c0e11, 0.8), 0, 1.4, 0.58); radio.add(caixaSom);
  { const n = 13 * 6, f = new T.InstancedMesh(new T.TorusGeometry(0.03, 0.009, 6, 14), metal(0x59626a, 0.4), n), q = new T.Object3D(); for (let l = 0, k = 0; l < 6; l++) for (let c = 0; c < 13; c++, k++) { q.position.set(-0.57 + c * 0.095 + (l % 2) * 0.0, 1.64 - l * 0.096, 0.618); q.updateMatrix(); f.setMatrixAt(k, q.matrix); } radio.add(f); }

  /* Visor */
  radio.add(malha(bloco(1.56, 1.02, 0.1, 0.09, 0.03), plastico(0x07090b, 0.22, { clearcoat: 1 }), 0, 0.48, 0.57));
  const lcdC = document.createElement('canvas'); lcdC.width = 768; lcdC.height = 480; const lx = lcdC.getContext('2d')!, lcdT = new T.CanvasTexture(lcdC); lcdT.colorSpace = T.SRGBColorSpace; lcdT.anisotropy = 8;
  const lcd = malha(new T.PlaneGeometry(1.4, 0.875), new T.MeshBasicMaterial({ map: lcdT, toneMapped: false }), 0, 0.48, 0.624); lcd.castShadow = lcd.receiveShadow = false; radio.add(lcd);
  const vidro = malha(new T.PlaneGeometry(1.44, 0.9), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.04, clearcoat: 1 }), 0, 0.48, 0.63); vidro.castShadow = false; radio.add(vidro);
  const linhas = (txt: string, larg: number, max: number) => { const out: string[] = []; let l = ''; for (const w of txt.split(' ')) { const n = l ? `${l} ${w}` : w; if (lx.measureText(n).width > larg && l) { out.push(l); l = w; } else l = n; } if (l) out.push(l); if (out.length > max) { out.length = max; out[max - 1] = `${out[max - 1].replace(/[.,;]?$/, '')}…`; } return out; };
  const visor = () => {
    const c = lx, desligado = e.volume <= 0, tinta = '#0d1a10'; c.textBaseline = 'alphabetic';
    if (desligado) { c.fillStyle = '#11150f'; c.fillRect(0, 0, 768, 480); lcdT.needsUpdate = true; return; }
    const g = c.createLinearGradient(0, 0, 768, 480); g.addColorStop(0, '#c9e08a'); g.addColorStop(1, '#a5c863'); c.fillStyle = g; c.fillRect(0, 0, 768, 480);
    c.fillStyle = tinta; for (let i = 0; i < 5; i++) c.fillRect(30 + i * 17, 62 - (i + 1) * 8, 11, (i + 1) * 8);
    c.font = '700 40px Archivo, sans-serif'; c.textAlign = 'left'; c.fillText(e.led === 'tx' ? 'TRANSMITE' : e.led === 'rx' ? 'RECEBE' : 'EM ESCUTA', 136, 62);
    c.strokeStyle = tinta; c.lineWidth = 5; c.strokeRect(662, 28, 66, 34); c.fillRect(728, 38, 8, 14); for (let i = 0; i < 3; i++) c.fillRect(669 + i * 19, 35, 14, 20);
    c.fillRect(24, 82, 720, 4);
    if (e.fala) {
      c.font = '700 40px Archivo, sans-serif'; c.fillText(e.quem, 30, 138); c.font = '700 60px Archivo, sans-serif'; linhas(e.fala, 706, 4).forEach((l, i) => c.fillText(l, 30, 212 + i * 70));
    } else {
      c.font = '800 200px Archivo, sans-serif'; c.fillText(e.codigo, 22, 266); c.textAlign = 'right'; c.font = '700 40px Archivo, sans-serif'; c.fillText('CANAL', 738, 144); c.font = '800 96px Archivo, sans-serif'; c.fillText(String(e.numero).padStart(2, '0'), 738, 234); c.textAlign = 'left';
      c.font = '650 56px Archivo, sans-serif'; linhas(e.aviso || e.significado, 706, 2).forEach((l, i) => c.fillText(l, 30, 348 + i * 66));
    }
    c.fillStyle = 'rgba(13,26,16,.05)'; for (let y = 0; y < 480; y += 4) c.fillRect(0, y, 768, 1);
    lcdT.needsUpdate = true;
  };

  /* Teclas que afundam */
  const molas: { o: T.Object3D; eixo: 'x' | 'y' | 'z'; base: number; curso: number; v: number; preso: boolean }[] = [];
  const mola = (o: T.Object3D, eixo: 'x' | 'y' | 'z', curso: number) => { const m = { o, eixo, base: o.position[eixo], curso, v: 0, preso: false }; molas.push(m); return m; };
  const rotulo = (txt: string, cor = '#e9ecee', px = 78) => pintar(128, 96, (c) => { c.fillStyle = cor; c.font = `700 ${px}px Archivo, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 64, 52); });
  const botao = (txt: string, w: number, h: number, x: number, y: number, acao: () => void, cor = 0x2f363c, tinta?: string) => {
    const g = new T.Group(); g.position.set(x, y, 0.6); const m = plastico(cor, 0.55); g.add(malha(bloco(w, h, 0.13, 0.08, 0.035), m));
    const r = malha(new T.PlaneGeometry(h * 1.33, h), new T.MeshBasicMaterial({ map: rotulo(txt, tinta), transparent: true, toneMapped: false }), 0, 0, 0.0665); r.castShadow = r.receiveShadow = false; g.add(r);
    const k = mola(g, 'z', -0.055); alvo(g, { cursor: 'pointer', passa: (d) => { m.emissive.copy(ambar); m.emissiveIntensity = d ? 0.22 : 0; }, pega: () => { k.v = 1; }, toque: acao }); radio.add(g);
  };
  botao('‹', 0.5, 0.27, -0.58, -0.28, () => avisos().aoGirar(-1)); botao('›', 0.5, 0.27, 0.58, -0.28, () => avisos().aoGirar(1));
  botao('OK', 0.52, 0.27, 0, -0.28, () => avisos().aoTecla('ok'), ambar.getHex(), '#10171d');
  TECLAS.forEach((t, i) => botao(t, 0.5, 0.26, -0.58 + (i % 3) * 0.58, -0.68 - Math.floor(i / 3) * 0.345, () => avisos().aoTecla(t)));

  /* Botão de falar, na lateral */
  const ptt = new T.Group(); ptt.position.set(-1.1, 0.72, 0.02); { const m = plastico(0x3a4249, 0.75, { bumpMap: grao, bumpScale: 0.8 }); const b = malha(bloco(0.52, 1.0, 0.2, 0.16, 0.05), m); b.rotation.y = -Math.PI / 2; ptt.add(b); for (let i = 0; i < 6; i++) ptt.add(malha(new T.BoxGeometry(0.03, 0.035, 0.3), ambarFosco(ambar), -0.1, -0.25 + i * 0.1, 0)); radio.add(ptt);
    const k = mola(ptt, 'x', 0.075); alvo(ptt, { cursor: 'pointer', passa: (d) => { m.emissive.copy(ambar); m.emissiveIntensity = d ? 0.3 : 0; }, pega: () => { k.preso = true; avisos().aoFalar(true); }, arrasta: () => {}, solta: () => { k.preso = false; avisos().aoFalar(false); } }); }

  /* Topo: canal, volume, emergência, led e antena */
  const giratorio = (x: number, raio: number, alt: number, sulcos: number) => {
    const g = new T.Group(); g.position.set(x, 2.08, 0); g.add(malha(new T.CylinderGeometry(raio * 1.12, raio * 1.2, 0.08, 40), metal(0x4d565d), 0, 0.04, 0));
    const k = new T.Group(); g.add(k); k.add(malha(new T.CylinderGeometry(raio * 0.92, raio, alt, 40), borracha, 0, 0.08 + alt / 2, 0)); const s = new T.InstancedMesh(new T.BoxGeometry(0.035, alt * 0.86, 0.04), borracha, sulcos), q = new T.Object3D(); for (let i = 0; i < sulcos; i++) { const a = (i / sulcos) * Math.PI * 2; q.position.set(Math.sin(a) * raio, 0.08 + alt / 2, Math.cos(a) * raio); q.rotation.y = a; q.updateMatrix(); s.setMatrixAt(i, q.matrix); } k.add(s);
    const marca = malha(new T.BoxGeometry(0.05, 0.02, raio * 0.75), new T.MeshBasicMaterial({ color: ambar }), 0, 0.085 + alt, raio * 0.45); k.add(marca); radio.add(g); return { g, k };
  };
  const canal = giratorio(-0.05, 0.27, 0.46, 18), vol = giratorio(-0.68, 0.21, 0.34, 14);
  let resto = 0, alvoCanal = 0; alvo(canal.g, { cursor: 'ew-resize', arrasta: (t) => { resto += t.dx - t.dy; while (Math.abs(resto) > 16) { const d = resto > 0 ? 1 : -1; resto -= d * 16; avisos().aoGirar(d); } }, toque: () => avisos().aoGirar(1) });
  alvo(vol.g, { cursor: 'ew-resize', arrasta: (t) => { const v = T.MathUtils.clamp(e.volume + (t.dx - t.dy) * 0.008, 0, 1); if (v !== e.volume) { e = { ...e, volume: v }; avisos().aoVolume(v); } } });
  const sos = malha(new T.CylinderGeometry(0.115, 0.125, 0.14, 28), plastico(0xf26a1b, 0.4, { clearcoat: 0.7 }), 0.33, 2.16, 0.12); radio.add(sos); const kSos = mola(sos, 'y', -0.05); alvo(sos, { cursor: 'pointer', pega: () => { kSos.v = 1; }, toque: () => avisos().aoEmergencia() });
  const ledM = new T.MeshStandardMaterial({ color: 0x30363b, emissive: 0x000000, roughness: 0.2 }); radio.add(malha(new T.SphereGeometry(0.06, 18, 12), ledM, 0.3, 2.1, 0.36)); const ledL = new T.PointLight(0xff3020, 0, 3, 1.5); ledL.position.set(0.3, 2.3, 0.6); radio.add(ledL);
  const ant = new T.Group(); ant.position.set(0.72, 2.08, -0.06); const ALT = 1.75, gA = new T.CylinderGeometry(0.085, 0.13, ALT, 20, 30).translate(0, ALT / 2 + 0.16, 0), base = Float32Array.from(gA.attributes.position.array), mA = malha(gA, borracha); mA.frustumCulled = false; ant.add(malha(new T.CylinderGeometry(0.16, 0.18, 0.22, 26), metal(0x565f66), 0, 0.09, 0), mA); const ponta = malha(new T.SphereGeometry(0.095, 18, 12), borracha, 0, ALT + 0.16, 0); ant.add(ponta); radio.add(ant);
  const curva = { x: 0, vx: 0, z: 0, vz: 0, preso: false };
  const dobra = () => { const p = gA.attributes.position; for (let i = 0; i < p.count; i++) { const k = (base[i * 3 + 1] / ALT) ** 2; p.setXYZ(i, base[i * 3] + curva.x * k, base[i * 3 + 1] - Math.hypot(curva.x, curva.z) * k * 0.32, base[i * 3 + 2] + curva.z * k); } p.needsUpdate = true; gA.computeVertexNormals(); const k = ((ALT + 0.16) / ALT) ** 2; ponta.position.set(curva.x * k, ALT + 0.16 - Math.hypot(curva.x, curva.z) * k * 0.32, curva.z * k); };
  alvo(ant, { cursor: 'grab', pega: () => { curva.preso = true; }, arrasta: (t) => { const c = Math.cos(mesa.giro.az), s = Math.sin(mesa.giro.az); curva.x = T.MathUtils.clamp(curva.x + t.dx * 0.012 * c, -1.3, 1.3); curva.z = T.MathUtils.clamp(curva.z - t.dx * 0.012 * s, -1.3, 1.3); dobra(); }, solta: () => { curva.preso = false; } });

  /* Costas: bateria com etiqueta e presilha de cinto */
  radio.add(malha(bloco(1.86, 3.1, 0.34, 0.16, 0.06), plastico(0x15191d, 0.7, { bumpMap: grao, bumpScale: 0.6 }), 0, -0.45, -0.56));
  const etq = pintar(640, 400, (c) => { c.fillStyle = '#e8e6de'; c.fillRect(0, 0, 640, 400); c.fillStyle = '#14222a'; c.font = '800 62px Archivo, sans-serif'; c.fillText('PlantãoPro', 34, 84); c.font = '600 34px Archivo, sans-serif'; ['Bateria do rádio de treino', 'Troque no início do plantão', 'Confira o canal antes de sair'].forEach((t, i) => c.fillText(t, 34, 160 + i * 52)); c.fillStyle = `#${ambar.getHexString()}`; c.fillRect(34, 320, 572, 40); });
  const et = malha(new T.PlaneGeometry(1.3, 0.81), new T.MeshStandardMaterial({ map: etq, roughness: 0.6 }), 0, -1.32, -0.735); et.rotation.y = Math.PI; radio.add(et);
  radio.add(malha(bloco(0.62, 0.3, 0.24, 0.05, 0.03), metal(0x3c444b), 0, 0.72, -0.82)); const clip = malha(bloco(0.56, 1.7, 0.07, 0.14, 0.025), metal(0x6a737a, 0.28), 0, 0.02, -0.95); clip.rotation.x = -0.05; radio.add(clip); mola(clip, 'z', -0.12); alvo(clip, { cursor: 'pointer', pega: () => { molas.find((m) => m.o === clip)!.v = 1; }, toque: () => {} });

  mesa.passos.push((dt, t) => {
    let vivo = false;
    for (const m of molas) { const q = m.preso ? 1 : 0; m.v = m.preso ? 1 : chega(m.v, q, 11, dt); m.o.position[m.eixo] = m.base + m.curso * m.v; if (m.v > 0.004) vivo = true; }
    canal.k.rotation.y = chega(canal.k.rotation.y, alvoCanal, 16, dt); if (Math.abs(canal.k.rotation.y - alvoCanal) > 0.003) vivo = true;
    const av = 2.3 - e.volume * 4.6; vol.k.rotation.y = chega(vol.k.rotation.y, av, 16, dt); if (Math.abs(vol.k.rotation.y - av) > 0.003) vivo = true;
    if (!curva.preso && Math.abs(curva.x) + Math.abs(curva.z) + Math.abs(curva.vx) + Math.abs(curva.vz) > 0.004) { for (const [p, v] of [['x', 'vx'], ['z', 'vz']] as const) { curva[v] += (-curva[p] * 260 - curva[v] * 5) * dt; curva[p] += curva[v] * dt; } dobra(); vivo = true; }
    const on = e.volume > 0 && e.led; ledM.emissive.set(on === 'tx' ? 0xff2a18 : on === 'rx' ? 0x26e06a : 0x000000); ledM.emissiveIntensity = on ? 3.2 : 0; ledL.color.copy(ledM.emissive); ledL.intensity = on ? 3 : 0;
    // O aparelho vibra de leve enquanto a voz sai pelo alto-falante
    if (on && !parado) { radio.position.x = Math.sin(t * 91) * 0.006; radio.rotation.z = Math.sin(t * 63) * 0.0022; vivo = true; } else { radio.position.x = 0; radio.rotation.z = 0; }
    return vivo;
  });
  // Entra de lado e para de frente, para mostrar que gira
  if (!parado) { mesa.giro.az = -2.2; mesa.giro.vaz = -0.42; }
  visor(); mesa.acorda(1500); await mesa.r.compileAsync(cena, mesa.camera);
  return {
    atualizar(novo: EstadoRadio) { if (novo.numero !== e.numero) { let d = novo.numero - e.numero; if (Math.abs(d) > 11) d -= Math.sign(d) * 23; alvoCanal -= d * 0.42; if (curva.vx === 0 && !parado) curva.vx = d > 0 ? 0.9 : -0.9; } e = novo; visor(); mesa.acorda(500); },
    virar() { mesa.giro.vaz += Math.PI; mesa.acorda(900); },
    fechar: mesa.fechar,
  };
}
const ambarFosco = (c: T.Color) => new T.MeshStandardMaterial({ color: c, roughness: 0.6 });
export type Radio = Awaited<ReturnType<typeof montarRadio>>;
