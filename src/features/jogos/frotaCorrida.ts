import { arcoDoAcai } from './feijo3d';
import type * as Tres from 'three';
import { carregarCarro, type Modelo } from './carros3d';
import { EQUIPES } from './circuito';
import { type CARROS, modelosRivais, MOTOS } from './garagem';
import { carregarMoto, type ModeloMoto } from './motos3d';
import type { Quem } from './piloto';
import { LEVE, pintar, T } from './tres';

/** Veículos das corridas: o de quem joga e os cinco rivais, iguais na corrida de um e na de dois. */
type Moto = (typeof MOTOS)[number]; type Auto = (typeof CARROS)[number];
export type Escolha = { moto: true; q: Moto; cor: number } | { moto: false; q: Auto; cor: number };
export const linearDe = (hex: number): [number, number, number] => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };
const linear = (q: [number, number, number]) => new T.Color(...q).getHex();

export const carregarMeu = (e: Escolha, segundo = false, quem = segundo ? 'Jogador 2' : 'Agente') => {
  const hex = e.q.cores[e.cor].hex;
  if (!e.moto) return carregarCarro(e.q.id as Modelo, [e.q.id === 'gt3' && e.cor === 0 ? null : linearDe(hex)], [segundo ? '2' : '1'], { nome: quem === 'Agente' ? e.q.nome : quem });
  return carregarMoto(e.q.id as ModeloMoto, [{ tinta: hex }], [e.q.passeio
    ? { corpo: 'camisa', capacete: segundo ? 0x2f7fe0 : 0xffc22e, cores: { camisa: segundo ? 0x8d1f28 : 0x1d2a44, calca: 0x23262c, tenis: 0xe8e8e4 } }
    : { corpo: 'camisa', capacete: segundo ? 0x2f7fe0 : 0xffc22e, risco: 0x15171b, macacao: segundo ? 0x1758b8 : 0xe8a90c, nome: quem, numero: segundo ? '22' : '10' }], false, true);
};
/** Rivais em modelos diferentes da mesma categoria: cada modelo traz só os pilotos que vão nele. */
export async function carregarRivais(e: Escolha) {
  if (!e.moto) { const q = await Promise.all((modelosRivais(e.q, LEVE) as Modelo[]).map((id) => carregarCarro(id, EQUIPES.map((k) => k.cor), EQUIPES.map((k) => k.numero), {}))); return EQUIPES.map((_, i) => q[i % q.length].novo(i)); }
  const passeio = !!e.q.passeio, l = modelosRivais(e.q, LEVE) as ModeloMoto[], n = l.length;
  const piloto = (cor: number, nome: string, numero: string, i: number): Quem => ({ corpo: 'camisa', capacete: cor, nome, numero, ...(passeio ? { cores: { camisa: cor, calca: [0x17191e, 0x23252b, 0x2b2320][i % 3], tenis: 0x111214 } } : { macacao: cor }) });
  const q = await Promise.all(l.map((id, k) => { const meus = EQUIPES.filter((_, i) => i % n === k); return carregarMoto(id, meus.map((o) => ({ tinta: linear(o.cor) })), meus.map((o, i) => piloto(linear(o.cor), MOTOS.find((m) => m.id === id)!.nome, o.numero, i)), true, true); }));
  return EQUIPES.map((_, i) => q[i % n].novo(Math.floor(i / n)));
}
/** Plaquinha com o nome, em cima do veículo. */
export function etiqueta(texto: string, css: string): Tres.Sprite {
  const s = new T.Sprite(new T.SpriteMaterial({ map: pintar(256, 64, (x) => { x.fillStyle = 'rgba(8,11,17,.8)'; x.beginPath(); x.roundRect(4, 6, 248, 52, 12); x.fill(); x.fillStyle = css; x.fillRect(18, 18, 10, 28); x.fillStyle = '#fff'; x.font = '750 32px Archivo, Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText(texto, 42, 34, 200); }), depthWrite: false, toneMapped: false, fog: false }));
  s.scale.set(1.7, 0.425, 1); s.position.y = 2.05; s.name = 'nome'; return s;
}
/** Pórtico e faixa quadriculada da largada e da chegada. */
export function criarPortico(meia: number, nome: string, acai = false) {
  const portico = new T.Group(), xadrez = (w: number, h: number, q: number) => pintar(w, h, (c) => { for (let y = 0; y * q < h; y++) for (let k = 0; k * q < w; k++) { c.fillStyle = (k + y) % 2 ? '#14171c' : '#f5f5f3'; c.fillRect(k * q, y * q, q, q); } });
  const chao = new T.Mesh(new T.PlaneGeometry(meia * 2, 2.4).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: xadrez(768, 128, 32), roughness: 0.8 })); chao.position.y = 0.025; chao.receiveShadow = true;
  const faixa = new T.Mesh(new T.BoxGeometry(meia * 2 + 2.6, 1.25, 0.3), [0, 1, 2, 3, 4, 5].map((k) => new T.MeshStandardMaterial(k > 3 ? { map: pintar(1024, 80, (c) => { c.fillStyle = '#10131a'; c.fillRect(0, 0, 1024, 80); c.drawImage(xadrez(160, 80, 20).image as HTMLCanvasElement, 0, 0); c.drawImage(xadrez(160, 80, 20).image as HTMLCanvasElement, 864, 0); c.fillStyle = '#ffc93c'; c.font = '850 46px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`CIRCUITO ${nome.toUpperCase()}`, 512, 43, 660); }), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0 } : { color: 0x10131a }))); faixa.position.y = 5.6; faixa.castShadow = true;
  if (acai) { portico.add(chao, arcoDoAcai(meia)); portico.visible = false; return portico; }
  portico.add(chao, faixa); for (const q of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 6.2, 18).translate(0, 3.1, 0), new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.7, roughness: 0.35 })); p.position.x = q * (meia + 1.15); p.castShadow = true; portico.add(p); }
  portico.visible = false; return portico;
}
