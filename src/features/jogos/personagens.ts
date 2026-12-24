import agenteUrl from '@/assets/jogos3d/agente.glb?url';
import fugaUrl from '@/assets/jogos3d/fuga.glb?url';
import fuga2Url from '@/assets/jogos3d/fuga2.glb?url';
import { T, molde, pintar, type Pessoa } from './tres';

/** Agentes que o jogador pode escolher. Todos com rosto genérico; o que muda é a roupa. */
export const AGENTES = [
  { id: 'farda', nome: 'Farda completa', dica: 'Colete e boné. Aguenta mais tropeços', cores: {}, esconde: /^$/, oculos: false, vel: 0, folego: 1, vida: 4 },
  { id: 'polo', nome: 'Polo e cáqui', dica: 'Sem colete. Fôlego que dura mais', cores: { camisa: 0x1a2440, calca: 0xb39a6c, bota: 0x3a2a1c }, esconde: /colete/, oculos: false, vel: 0, folego: 1.35, vida: 3 },
  { id: 'paisana', nome: 'À paisana', dica: 'Camiseta, jeans e óculos. O mais rápido', cores: { camisa: 0x171e30, calca: 0x3d4f6b, bota: 0xd9dadc }, esconde: /colete|bone|cinto|dizeres/, oculos: true, vel: 0.22, folego: 0.9, vida: 3 },
  { id: 'policial', nome: 'Policial militar', dica: 'Farda cinza e colete. Resistente e veloz', cores: { camisa: 0x5b6470, calca: 0x3d444e, colete: 0x17191d, colete_detalhe: 0x23262b, bota: 0x0e0f11, bone: 0x1a1d22, cinto: 0x111214 }, esconde: /dizeres/, oculos: false, vel: 0.1, folego: 1, vida: 4 },
  { id: 'k9', nome: 'Condutor do cão', dica: 'O cão volta em metade do tempo', cores: { camisa: 0x2c3a2a, calca: 0x3a3b30, colete: 0x1a1e18, colete_detalhe: 0x2a2f26, bota: 0x14120f, bone: 0x20281e, cinto: 0x111214 }, esconde: /dizeres/, oculos: true, vel: 0, folego: 1.1, vida: 3 },
] as const;
export type Agente = (typeof AGENTES)[number];

/** Veste um agente recém-criado: tira peças e põe os óculos escuros. */
export function vestir(p: Pessoa, a: Agente) {
  p.no.traverse((o) => { const m = o as T.SkinnedMesh; if (m.isMesh && a.esconde.test((m.material as T.Material).name)) m.visible = false; });
  p.pose(0, 0, 1, 0); p.no.updateMatrixWorld(true);
  // Nome da corporação nas costas do colete.
  const costas = p.osso('Spine2'), dizer = a.id === 'policial' ? 'POLÍCIA' : a.id === 'k9' ? 'K9' : '';
  if (dizer && costas) {
    const g = new T.CylinderGeometry(0.3, 0.3, 0.085, 14, 1, true, -0.42, 0.84), m = new T.Mesh(g, new T.MeshStandardMaterial({ roughness: 0.8, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, map: pintar(384, 128, (c) => { c.fillStyle = '#f1f0ec'; c.font = `900 ${dizer.length > 3 ? 88 : 116}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(dizer, 192, 70, 370); }) }));
    m.position.copy(p.no.worldToLocal(costas.getWorldPosition(new T.Vector3()))).add(new T.Vector3(0, 0.03, -0.122)); p.no.add(m); m.updateMatrixWorld(true); costas.attach(m);
  }
  const b = p.osso('Head');
  if (a.oculos && b) {
    const g = new T.Group(), lente = new T.MeshStandardMaterial({ color: 0x0b0e13, roughness: 0.08, metalness: 0.6, side: T.DoubleSide }), aro = new T.MeshStandardMaterial({ color: 0x08090b, roughness: 0.45, side: T.DoubleSide });
    const arco = (r: number, h: number, de: number, ate: number, m: T.Material, y = 0) => { const k = new T.Mesh(new T.CylinderGeometry(r, r * 0.97, h, 14, 1, true, Math.PI + de, ate - de), m); k.position.y = y; k.scale.x = 0.8; g.add(k); };
    for (const q of [-1, 1]) { arco(0.117, 0.034, q > 0 ? 0.1 : -0.86, q > 0 ? 0.86 : -0.1, lente); arco(0.1185, 0.006, q > 0 ? 0.06 : -0.9, q > 0 ? 0.9 : -0.06, aro, 0.018); arco(0.116, 0.009, q > 0 ? 0.86 : -1.75, q > 0 ? 1.75 : -0.86, aro, 0.012); } arco(0.118, 0.006, -0.12, 0.12, aro, 0.006);
    g.position.copy(p.no.worldToLocal(b.getWorldPosition(new T.Vector3()))).add(new T.Vector3(0, 0.041, -0.008)); p.no.add(g); g.updateMatrixWorld(true); b.attach(g);
  }
  return p;
}
export const criarAgente = async (a: Agente) => vestir((await molde(agenteUrl, a.cores)).novo(), a);

/** Quem foge. O agasalho vermelho vem primeiro; os outros variam sem repetir na mesma partida. */
export const FUGITIVOS: { m: 0 | 1; c: Record<string, number> }[] = [
  { m: 1, c: { camisa: 0xc01822, calca: 0xa8121c, tenis: 0xe8e8ea, cabelo: 0x1e1410 } },
  { m: 0, c: { moletom: 0x70747c, bermuda: 0x1e2a4a, tenis: 0xc4c7cc } },
  { m: 0, c: { moletom: 0xb4202a, bermuda: 0x17181c, tenis: 0xd6d6d6, pele: 0x6e4a35 } },
  { m: 1, c: { camisa: 0xd8d5cc, calca: 0x23252b, tenis: 0xd0d2d6, pele: 0x6a4632 } },
  { m: 0, c: { moletom: 0x4c5a35, bermuda: 0x17181c, tenis: 0x2c2e33, pele: 0xa9785a } },
  { m: 1, c: { camisa: 0x2f6a58, calca: 0x6b5f4c, tenis: 0x31343a, pele: 0xa57355 } },
];
/** O modelo de camisa solta tem um vão na cintura; um miolo da mesma cor fecha. */
export function fecharCintura(p: Pessoa, cor: number) {
  p.pose(0, 0, 1, 0); p.no.updateMatrixWorld(true); const b = p.osso('Spine'); if (!b) return p;
  const m = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshStandardMaterial({ color: cor, roughness: 0.95 })); m.scale.set(0.158, 0.15, 0.112); m.position.copy(p.no.worldToLocal(b.getWorldPosition(new T.Vector3()))); m.position.y -= 0.015; p.no.add(m); m.updateMatrixWorld(true); b.attach(m); return p;
}
export const criarFugitivo = async (v: (typeof FUGITIVOS)[number]) => { const p = (await molde(v.m ? fuga2Url : fugaUrl, v.c)).novo(); return v.m ? fecharCintura(p, v.c.camisa) : p; };

/** Movimentos por cima da passada. `k` de 0 a 1. */
export const gesto = {
  salto(p: Pessoa, k: number) { p.girar('LeftUpLeg', 0.75 * k); p.girar('LeftLeg', -0.8 * k); p.girar('RightUpLeg', -0.2 * k); p.girar('RightLeg', -0.7 * k); p.girar('Spine1', 0.16 * k * -1); p.girar('LeftArm', 0.7 * k); p.girar('RightArm', 0.5 * k); },
  desliza(p: Pessoa, k: number) { p.girar('LeftUpLeg', 0.7 * k); p.girar('RightUpLeg', 1.15 * k); p.girar('RightLeg', -1.1 * k); p.girar('Spine', -0.35 * k); p.girar('Spine2', -0.3 * k); p.girar('LeftArm', -0.7 * k); p.girar('Neck', -0.3 * k); },
  alcanca(p: Pessoa, k: number) { p.girar('Spine1', -0.22 * k); p.girar('LeftArm', 1.15 * k); p.girar('RightArm', 1.25 * k); },
  tropeca(p: Pessoa, k: number) { p.girar('Spine', -0.5 * k); p.girar('LeftArm', 1.2 * k); p.girar('RightArm', 1.5 * k); p.girar('Neck', 0.3 * k); },
};
