import { esculpir, espelhar, espelharOssos, pelagem, pele, type Corpo } from '@/features/jogo/escultura';
import { T, pintar } from './tres';

const FULVO = 0xa06a35, PRETO = 0x1c1815, CREME = 0xbd9059, COLETE = 0x14213f;
/** Pastor de trabalho, com colete. A frente aponta para −z; 62 cm na cernelha. */
const CAO: Corpo = {
  min: [-0.24, -0.02, -0.82], max: [0.24, 1.06, 0.92], grao: 0.0135, rugas: 0.0008,
  ossos: espelharOssos({
    quadril: { em: [0, 0.54, 0.27] }, tronco: { em: [0, 0.56, 0.06], pai: 'quadril' }, peito: { em: [0, 0.55, -0.16], pai: 'tronco' }, pescoco: { em: [0, 0.65, -0.28], pai: 'peito' }, cabeca: { em: [0, 0.82, -0.42], pai: 'pescoco' }, queixo: { em: [0, 0.78, -0.47], pai: 'cabeca' }, rabo: { em: [0, 0.58, 0.39], pai: 'quadril' }, ponta: { em: [0, 0.47, 0.56], pai: 'rabo' },
    ombroE: { em: [-0.085, 0.5, -0.24], pai: 'peito' }, cotoveloE: { em: [-0.09, 0.34, -0.18], pai: 'ombroE' }, pataE: { em: [-0.09, 0.1, -0.21], pai: 'cotoveloE' },
    coxaE: { em: [-0.085, 0.5, 0.29], pai: 'quadril' }, joelhoE: { em: [-0.095, 0.33, 0.2], pai: 'coxaE' }, jarreteE: { em: [-0.095, 0.2, 0.37], pai: 'joelhoE' }, peE: { em: [-0.095, 0.06, 0.32], pai: 'jarreteE' },
  }),
  volumes: espelhar([
    { a: [0, 0.545, 0.28], r: 0.108, osso: 'quadril', k: 0.08, cor: FULVO, pelo: 0.7 }, { a: [0, 0.56, 0.2], b: [0, 0.56, 0.02], r: 0.095, r2: 0.115, osso: 'tronco', k: 0.08, cor: FULVO, pelo: 0.6 }, { a: [0, 0.63, 0.3], b: [0, 0.64, 0.12], r: 0.05, osso: 'tronco', k: 0.06, cor: PRETO, pelo: 0.8 },
    { a: [0, 0.54, -0.04], b: [0, 0.535, -0.2], r: 0.128, r2: 0.135, osso: 'peito', k: 0.08, cor: COLETE }, { a: [0, 0.47, -0.27], r: 0.08, osso: 'peito', k: 0.06, cor: CREME, pelo: 0.9 },
    // Pescoço com juba curta, cabeça, máscara preta e orelhas em pé
    { a: [0, 0.58, -0.25], b: [0, 0.77, -0.38], r: 0.105, r2: 0.078, osso: 'pescoco', k: 0.07, cor: FULVO, pelo: 1 }, { a: [0, 0.66, -0.22], b: [0, 0.8, -0.34], r: 0.07, r2: 0.055, osso: 'pescoco', k: 0.05, cor: PRETO, pelo: 1 }, { a: [0, 0.83, -0.43], r: 0.082, osso: 'cabeca', k: 0.05, cor: FULVO, pelo: 0.4 }, { a: [-0.045, 0.8, -0.44], r: 0.048, osso: 'cabeca', k: 0.04, cor: CREME, pelo: 0.5 },
    { a: [0, 0.812, -0.49], b: [0, 0.79, -0.635], r: 0.047, r2: 0.032, osso: 'cabeca', k: 0.035, cor: PRETO, pelo: 0.12 }, { a: [0, 0.803, -0.665], r: 0.019, osso: 'cabeca', k: 0.012, cor: 0x060505 }, { a: [0, 0.766, -0.48], b: [0, 0.757, -0.6], r: 0.028, r2: 0.02, osso: 'queixo', k: 0.02, cor: PRETO, pelo: 0.1 },
    { a: [-0.048, 0.895, -0.41], b: [-0.066, 0.995, -0.415], r: 0.034, r2: 0.007, osso: 'cabeca', k: 0.025, cor: PRETO, pelo: 0.25 }, { a: [-0.036, 0.845, -0.497], r: 0.0125, osso: 'cabeca', k: 0.004, cor: 0x3a1c08 }, { a: [-0.037, 0.846, -0.505], r: 0.0075, osso: 'cabeca', k: 0.002, cor: 0x020202 },
    // Pernas da frente
    { a: [-0.085, 0.52, -0.23], b: [-0.092, 0.35, -0.18], r: 0.068, r2: 0.043, osso: 'ombroE', k: 0.05, cor: FULVO, pelo: 0.6 }, { a: [-0.09, 0.34, -0.18], b: [-0.09, 0.12, -0.205], r: 0.038, r2: 0.025, osso: 'cotoveloE', k: 0.03, cor: FULVO, pelo: 0.35 }, { a: [-0.09, 0.1, -0.21], b: [-0.09, 0.035, -0.235], r: 0.026, r2: 0.029, osso: 'pataE', k: 0.025, cor: PRETO, pelo: 0.2 }, { a: [-0.09, 0.028, -0.25], r: 0.028, osso: 'pataE', k: 0.02, cor: PRETO },
    // Pernas de trás, com o jarrete marcado
    { a: [-0.08, 0.52, 0.29], b: [-0.098, 0.35, 0.21], r: 0.1, r2: 0.055, osso: 'coxaE', k: 0.06, cor: FULVO, pelo: 0.8 }, { a: [-0.095, 0.33, 0.2], b: [-0.095, 0.21, 0.36], r: 0.052, r2: 0.026, osso: 'joelhoE', k: 0.035, cor: FULVO, pelo: 0.5 }, { a: [-0.095, 0.2, 0.37], b: [-0.095, 0.06, 0.32], r: 0.025, r2: 0.022, osso: 'jarreteE', k: 0.025, cor: FULVO, pelo: 0.25 }, { a: [-0.095, 0.03, 0.31], b: [-0.095, 0.027, 0.27], r: 0.026, r2: 0.027, osso: 'peE', k: 0.02, cor: PRETO },
    { a: [0, 0.585, 0.38], b: [0, 0.47, 0.56], r: 0.042, r2: 0.045, osso: 'rabo', k: 0.04, cor: PRETO, pelo: 1 }, { a: [0, 0.47, 0.56], b: [0, 0.4, 0.76], r: 0.045, r2: 0.014, osso: 'ponta', k: 0.04, cor: PRETO, pelo: 1 },
  ]),
};
let forma: { fina: ReturnType<typeof esculpir>; manto: ReturnType<typeof esculpir> } | null = null;

/** Esculpe a forma uma vez; vale chamar antes, durante o carregamento. */
export const prepararCao = () => { forma ??= { fina: esculpir(CAO), manto: esculpir({ ...CAO, grao: 0.021 }) }; return forma; };
export function criarCao() {
  const forma = prepararCao();
  const { m: mat, un } = pele(0.7); un.uBrasa.value = 0; const { m, ossos: o } = forma.fina.novo(mat), g = new T.Group(), no = new T.Group(); no.add(g); g.add(m);
  for (const k of pelagem(un, matchMedia('(pointer: coarse)').matches ? 3 : 5, 0.026)) { const c = new T.SkinnedMesh(forma.manto.geo, k); c.bind(m.skeleton, m.bindMatrix); c.frustumCulled = false; m.add(c); }
  const nome = new T.MeshStandardMaterial({ roughness: 0.7, map: pintar(256, 128, (c) => { c.fillStyle = '#14213f'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#d9a72c'; c.lineWidth = 6; c.strokeRect(8, 8, 240, 112); c.fillStyle = '#fff'; c.font = '900 84px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('K9', 128, 68); }) });
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.PlaneGeometry(0.15, 0.075), nome); p.position.set(s * 0.137, 0.02, 0.035); p.rotation.set(0, (s * Math.PI) / 2, 0); o.peito.add(p); }
  let fase = 0, sentado = 0; const casa = o.quadril.position.clone();
  return {
    no,
    /** `vel` em m/s; parado, ele senta. `late` de 0 a 1 abre a boca. */
    anima(vel: number, dt: number, late = 0) {
      const corre = Math.min(1, vel / 5), anda = Math.min(1, vel / 0.8); sentado += ((vel < 0.3 ? 1 : 0) - sentado) * Math.min(1, dt * 4); fase += dt * (vel > 3 ? 13.5 : 4 + vel * 2.4); const s = Math.sin(fase), z = sentado;
      // Galope: as duplas de trás e da frente se alternam e a coluna abre e fecha.
      const am = (0.42 + corre * 0.5) * anda; o.quadril.position.set(casa.x, casa.y - z * 0.315 + Math.abs(Math.sin(fase + 0.6)) * 0.055 * corre, casa.z + z * 0.04); o.quadril.rotation.x = z * 0.68 + Math.sin(fase + 0.9) * 0.13 * corre; o.tronco.rotation.x = -Math.sin(fase) * 0.17 * corre + z * 0.1; o.peito.rotation.x = -Math.sin(fase) * 0.1 * corre;
      o.pescoco.rotation.x = -z * 0.5 - corre * 0.28 + Math.sin(fase + 2) * 0.07 * corre; o.cabeca.rotation.x = -z * 0.2 + corre * 0.22 + late * 0.25; o.queixo.rotation.x = -late * 0.55 - (corre > 0.5 ? 0.2 : 0.05); o.rabo.rotation.x = -corre * 0.7 + z * 0.3; o.rabo.rotation.y = Math.sin(fase * 0.8) * (0.2 + z * 0.2); o.ponta.rotation.x = -corre * 0.3;
      for (const [l, d] of [['E', 0], ['D', 0.45 + (1 - corre) * 2.6]] as const) {
        const f = Math.sin(fase + d) * am, t = Math.sin(fase + 2.5 + d * 0.7) * am, df = Math.max(0, Math.cos(fase + d)) * am, dt2 = Math.max(0, Math.cos(fase + 2.5 + d * 0.7)) * am;
        o[`ombro${l}`].rotation.x = f * 1.1 - z * 0.78; o[`cotovelo${l}`].rotation.x = -df * 1.5; o[`pata${l}`].rotation.x = -df * 0.8;
        o[`coxa${l}`].rotation.x = t * 1.05 + z * 0.62; o[`joelho${l}`].rotation.x = -dt2 * 0.9 - z * 1.0; o[`jarrete${l}`].rotation.x = dt2 * 1.1 - z * 0.75; o[`pe${l}`].rotation.x = z * 0.55;
      }
    },
  };
}
export type Cao = ReturnType<typeof criarCao>;
