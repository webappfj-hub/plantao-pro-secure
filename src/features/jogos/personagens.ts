import agenteUrl from '@/assets/jogos3d/agente.glb?url';
import fugaUrl from '@/assets/jogos3d/fuga.glb?url';
import fuga2Url from '@/assets/jogos3d/fuga2.glb?url';
import { T, molde, pintar, type Pessoa } from './tres';

/** Agentes que o jogador pode escolher. Todos com rosto genérico; o que muda é a roupa. */
export const AGENTES = [
  { id: 'farda', nome: 'Farda completa', dica: 'Colete e boné. Aguenta mais tropeços', cores: {}, esconde: /^$/, oculos: false, vel: 0, folego: 1, vida: 4 },
  { id: 'polo', nome: 'Polo e cáqui', dica: 'Sem colete. Fôlego que dura mais', cores: { camisa: 0x1a2440, calca: 0xb39a6c, bota: 0x3a2a1c }, esconde: /colete/, oculos: false, vel: 0, folego: 1.35, vida: 3 },
  { id: 'paisana', nome: 'À paisana', dica: 'Camiseta, jeans e óculos. O mais rápido', cores: { camisa: 0x171e30, calca: 0x3d4f6b, bota: 0xd9dadc }, esconde: /colete|bone|cinto/, oculos: true, vel: 0.22, folego: 0.9, vida: 3 },
] as const;
export type Agente = (typeof AGENTES)[number];

/** Veste um agente recém-criado: tira peças e põe os óculos escuros. */
export function vestir(p: Pessoa, a: Agente) {
  p.no.traverse((o) => { const m = o as T.SkinnedMesh; if (m.isMesh && a.esconde.test((m.material as T.Material).name)) m.visible = false; });
  p.pose(0, 0, 1, 0); p.no.updateMatrixWorld(true);
  const b = p.osso('Head');
  if (a.oculos && b) {
    const g = new T.Group(), lente = new T.MeshStandardMaterial({ color: 0x07090c, roughness: 0.12, metalness: 0.4 });
    for (const q of [-1, 1]) { const l = new T.Mesh(new T.BoxGeometry(0.056, 0.036, 0.012), lente); l.position.x = q * 0.034; const h = new T.Mesh(new T.BoxGeometry(0.007, 0.009, 0.1), lente); h.position.set(q * 0.068, 0.006, 0.05); g.add(l, h); }
    g.position.copy(p.no.worldToLocal(b.getWorldPosition(new T.Vector3()))).add(new T.Vector3(0, 0.052, -0.118)); p.no.add(g); g.updateMatrixWorld(true); b.attach(g);
  }
  return p;
}
export async function criarAgente(a: Agente, costas?: string) {
  const p = (await molde(agenteUrl, a.cores)).novo();
  if (costas && a.id !== 'paisana') {
    const nome = pintar(512, 128, (c) => { c.fillStyle = '#f2f3f5'; c.font = '900 104px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(costas, 256, 68, 490); });
    const raio = a.id === 'farda' ? 0.5 : 0.465, placa = new T.Mesh(new T.CylinderGeometry(raio, raio, 0.06, 12, 1, true, Math.PI - 0.24, 0.48), new T.MeshStandardMaterial({ map: nome, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
    placa.position.set(0, 0.02, 0.315); p.osso('Spine2')?.add(placa);
  }
  return vestir(p, a);
}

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
