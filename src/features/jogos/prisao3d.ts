import { dobrar } from './piloto';
import { T, type Pessoa } from './tres';

const suave = (a: number, b: number, t: number) => T.MathUtils.smoothstep(t, a, b);
/** Duração da abordagem, em segundos, e o instante em que a algema fecha. */
export const ABORDAGEM = 5.2, FECHA = 2.75;

/** Abordagem: mãos na cabeça, mãos para trás, algema e condução pelo braço. `t` em segundos. */
export function criarPrisao(cena: T.Scene) {
  const algema = new T.Group(), aco = new T.MeshStandardMaterial({ color: 0xd4dae2, roughness: 0.18, metalness: 0.95, envMapIntensity: 1.6, emissive: 0x6d7681, emissiveIntensity: 0.25 }); algema.visible = false; cena.add(algema);
  for (const s of [-1, 1]) { const a = new T.Mesh(new T.TorusGeometry(0.041, 0.0085, 12, 28), aco), b = new T.Mesh(new T.BoxGeometry(0.03, 0.034, 0.017), aco); a.position.x = s * 0.063; a.rotation.y = s * 0.5; b.position.x = s * 0.028; algema.add(a, b); }
  const elo = new T.Mesh(new T.TorusGeometry(0.012, 0.0035, 8, 16), aco); algema.add(elo);
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  return {
    /** Põe os dois em `onde`, olhando para −z girado por `ry`; quem prende fica atrás. */
    quadro(t: number, dt: number, agente: Pessoa, fuga: Pessoa, onde: T.Vector3, ry = 0) {
      const giro = new T.Quaternion().setFromAxisAngle(v(0, 1, 0), ry), L = (x: number, y: number, z: number) => v(x, y, z).applyQuaternion(giro).add(onde), D = (x: number, y: number, z: number) => v(x, y, z).applyQuaternion(giro);
      const chega = suave(0, 1.25, t), sobe = suave(0, 0.65, t) * (1 - suave(1.2, 2.1, t)), tras = suave(1.2, 2.1, t), pega = suave(1.15, 1.95, t), conduz = suave(3.1, 3.8, t), atras = 1.75 - chega * 1.17, anda = t < 1.2 ? 1 - chega * 0.7 : 0;
      fuga.pose(0, 0, 1, dt); fuga.no.position.copy(onde); fuga.no.rotation.set(0, ry, 0); fuga.no.updateMatrixWorld(true); fuga.girar('Spine1', -0.12 * tras); fuga.girar('Neck', -0.3 * tras); fuga.no.updateMatrixWorld(true);
      const alt = fuga.no.worldToLocal(fuga.osso('Hips')!.getWorldPosition(v(0, 0, 0))).y, cab = fuga.no.worldToLocal(fuga.osso('Head')!.getWorldPosition(v(0, 0, 0))).y;
      for (const [s, n] of [[-1, 'Left'], [1, 'Right']] as const) {
        const solta = fuga.osso(`${n}Hand`)!.getWorldPosition(v(0, 0, 0)), alvo = solta.clone().lerp(L(s * 0.15, cab + 0.13, 0.03), sobe).lerp(L(s * 0.062, alt + 0.05, 0.19), tras);
        dobrar(fuga, `${n}Arm`, `${n}ForeArm`, `${n}Hand`, alvo, D(s, sobe * 0.3, 0.15 + tras * 0.7)); fuga.no.updateMatrixWorld(true);
      }
      agente.pose(t * 1.5, anda * 0.55, 1 - anda * 0.55, dt); agente.no.position.copy(L(0.05, 0, atras)); agente.no.rotation.set(0, ry, 0); agente.no.updateMatrixWorld(true); agente.girar('Spine1', -0.2 * pega * (1 - conduz * 0.7)); agente.girar('Neck', -0.22 * pega * (1 - conduz)); agente.no.updateMatrixWorld(true);
      for (const [s, n] of [[-1, 'Left'], [1, 'Right']] as const) {
        const solta = agente.osso(`${n}Hand`)!.getWorldPosition(v(0, 0, 0)), punho = L(s * 0.1, alt + 0.06, 0.265), fim = s < 0 ? L(-0.2, cab - 0.2, 0.11) : L(0.24, alt + 0.2, 0.16), alvo = solta.clone().lerp(punho, pega).lerp(fim, conduz);
        dobrar(agente, `${n}Arm`, `${n}ForeArm`, `${n}Hand`, alvo, D(s, -0.55, 0.4)); agente.no.updateMatrixWorld(true);
      }
      algema.visible = t > 1.9; const m = v(0, 0, 0), e = fuga.osso('LeftHand')!.getWorldPosition(v(0, 0, 0)), d = fuga.osso('RightHand')!.getWorldPosition(v(0, 0, 0)); m.addVectors(e, d).multiplyScalar(0.5);
      algema.position.copy(t < FECHA ? m.lerp(L(0.05, alt + 0.12, 0.3), 1 - suave(2.2, FECHA, t)) : m); algema.rotation.set(0.5, ry, 0);
    },
    some() { algema.visible = false; },
  };
}
