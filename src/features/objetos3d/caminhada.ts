import { T, molde } from '@/features/jogos/tres';

const FASES = 24, AMPLITUDE = 0.72, UP = new T.Vector3(0, 1, 0);
/** Quanto o corpo avança em uma passada completa (dois passos), em medidas do modelo. */
export const PASSADA = 1.77 * AMPLITUDE;
export interface Andante {
  no: T.Group;
  /** `ciclo` segue a distância andada; `anda` vai de 0 (em pé) a 1 (andando); `t` move a respiração e o olhar. */
  pose: (ciclo: number, anda: number, t: number) => void;
}

/**
 * Agente que anda com calma e para em pé. O modelo só traz guarda agachada como pose parada,
 * então a postura ereta é a média da própria caminhada, e o passo é uma fração dela.
 */
export async function andantes(url: string): Promise<{ novo: () => Andante }> {
  const figuras = await molde(url, {}, 'Walk'), base = figuras.novo(), ossos: string[] = [];
  base.no.traverse((o) => { if ((o as T.Bone).isBone) ossos.push(o.name); });
  const giros = ossos.map(() => [] as T.Quaternion[]), lugares = ossos.map(() => [] as T.Vector3[]);
  for (let f = 0; f < FASES; f++) { base.pose(f / FASES, 1, 0, 0); ossos.forEach((n, i) => { const b = base.osso(n)!; giros[i].push(b.quaternion.clone()); lugares[i].push(b.position.clone()); }); }
  const emPe = giros.map((l) => { const s = new T.Vector4(); for (const q of l) { const v = new T.Vector4(q.x, q.y, q.z, q.w); s.addScaledVector(v, q.dot(l[0]) < 0 ? -1 : 1); } s.normalize(); return new T.Quaternion(s.x, s.y, s.z, s.w); });
  const centro = lugares.map((l) => l.reduce((a, v) => a.add(v), new T.Vector3()).divideScalar(FASES));
  const q = new T.Quaternion(), v = new T.Vector3(), w = new T.Vector3(), pai = new T.Quaternion(), eixo = new T.Vector3();
  let conta = 0;
  return { novo() {
    const p = figuras.novo(), lista = ossos.map((n) => p.osso(n)!), corpo = p.no.children[0], semente = conta++ * 2.7;
    const cabeca = p.osso('Head'), pes = ['LeftFoot', 'RightFoot'].map((n) => p.osso(n)!);
    const pose: Andante['pose'] = (ciclo, anda, t) => {
      const x = (((ciclo % 1) + 1) % 1) * FASES, a = Math.floor(x) % FASES, b = (a + 1) % FASES, k = x - Math.floor(x), forca = anda * AMPLITUDE;
      lista.forEach((o, i) => { o.quaternion.copy(emPe[i]).slerp(q.copy(giros[i][a]).slerp(giros[i][b], k), forca); o.position.copy(centro[i]).lerp(v.copy(lugares[i][a]).lerp(lugares[i][b], k), forca); });
      p.no.updateWorldMatrix(true, true);
      if (cabeca?.parent) { // olha para um lado, espera, olha para o outro
        const s = Math.sin(t * 0.55 + semente), lado = Math.sign(s) * T.MathUtils.smoothstep(Math.abs(s), 0.25, 0.7) * (0.55 - anda * 0.35);
        cabeca.parent.getWorldQuaternion(pai).invert(); cabeca.quaternion.premultiply(q.setFromAxisAngle(eixo.copy(UP).applyQuaternion(pai), lado));
      }
      // O pé mais baixo fica sempre no chão; parado, o corpo sobe e desce de leve com a respiração.
      p.no.getWorldPosition(w); const alto = Math.min(...pes.map((o) => o.getWorldPosition(v).y)) - w.y, esc = p.no.scale.y;
      corpo.position.y += 0.076 - alto / esc;
      const ar = 1 + Math.sin(t * 1.6 + semente) * 0.004 * (1 - anda); corpo.scale.y = ar;
    };
    pose(0, 0, 0); return { no: p.no, pose };
  } };
}
