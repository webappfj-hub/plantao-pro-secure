import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { Binoculars, Compass, Crosshair, Radar, RadioTower, ScanEye, Shield, Siren, type LucideIcon } from 'lucide-react';
import acre from '@/assets/home/cs-acre.webp';
import aquiri from '@/assets/home/cs-aquiri.webp';
import feijo from '@/assets/home/cs-feijo.webp';
import juliana from '@/assets/home/cs-juliana.webp';
import jurua from '@/assets/home/cs-jurua.webp';
import mocinha from '@/assets/home/cs-mocinha.webp';
import fachada from '@/assets/home/unidade.webp';

export type UnitSlug = 'feijo' | 'acre' | 'aquiri' | 'mocinha' | 'juliana' | 'purus' | 'jurua' | 'brasileia';
export interface UnitTheme {
  slug: UnitSlug; name: string; city: string; icon: LucideIcon; photo: string;
  /** Matiz das superfícies, força da cor (1 = azul da farda) e destaque "H S% L%". */
  hue: number; sat: number; accent: string;
}

/** Um tema por unidade: fundo grafite quase preto e um único destaque, sóbrio. */
export const UNITS: UnitTheme[] = [
  { slug: 'feijo', name: 'CS Feijó', city: 'Feijó', icon: Shield, photo: feijo, hue: 222, sat: 0.2, accent: '38 52% 64%' },
  { slug: 'acre', name: 'CS Acre', city: 'Rio Branco', icon: Crosshair, photo: acre, hue: 150, sat: 0.16, accent: '84 30% 56%' },
  { slug: 'aquiri', name: 'CS Aquiri', city: 'Rio Branco', icon: Radar, photo: aquiri, hue: 200, sat: 0.2, accent: '192 48% 56%' },
  { slug: 'mocinha', name: 'CS Mocinha Magalhães', city: 'Rio Branco', icon: Binoculars, photo: mocinha, hue: 350, sat: 0.14, accent: '4 64% 58%' },
  { slug: 'juliana', name: 'CS Santa Juliana', city: 'Rio Branco', icon: Siren, photo: juliana, hue: 60, sat: 0.12, accent: '42 86% 58%' },
  { slug: 'purus', name: 'CS Purus', city: 'Sena Madureira', icon: ScanEye, photo: fachada, hue: 24, sat: 0.14, accent: '26 72% 56%' },
  { slug: 'jurua', name: 'CS Juruá', city: 'Cruzeiro do Sul', icon: Compass, photo: jurua, hue: 232, sat: 0.2, accent: '214 62% 64%' },
  { slug: 'brasileia', name: 'CS Brasiléia', city: 'Brasiléia', icon: RadioTower, photo: fachada, hue: 210, sat: 0.06, accent: '0 0% 80%' },
];

const KEY = 'plantaopro_unit_v1';
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Reconhece a unidade pelo nome do cadastro ("CS Juruá", "Centro Socioeducativo Santa Juliana"). */
export function unitFromName(name?: string | null): UnitTheme | undefined {
  if (!name) return undefined;
  const words = plain(name).split(/[^a-z]+/);
  // "Acre" também aparece em nomes institucionais: só vale se nenhuma outra bater.
  return UNITS.find((u) => u.slug !== 'acre' && words.includes(u.slug)) ?? (words.includes('acre') ? UNITS[1] : undefined);
}

function initial(): UnitTheme {
  try { return UNITS.find((u) => u.slug === localStorage.getItem(KEY)) ?? UNITS[0]; } catch { return UNITS[0]; }
}
let current = initial();
const subs = new Set<() => void>();

/** Aplica o tema na página inteira. Chamado antes do primeiro desenho, para não piscar. */
export function applyUnitTheme(u: UnitTheme = current) {
  const s = document.documentElement.style;
  s.setProperty('--uh', String(u.hue));
  s.setProperty('--us', String(u.sat));
  s.setProperty('--act', u.accent);
  document.documentElement.dataset.unit = u.slug;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', `hsl(${u.hue}, ${Math.round(60 * u.sat)}%, 7%)`);
}

/** Troca a unidade. Com `from`, a cor nova se espalha a partir do ponto tocado. */
export function setUnit(slug: UnitSlug, from?: { x: number; y: number }) {
  const next = UNITS.find((u) => u.slug === slug);
  if (!next || next === current) return;
  const change = () => { current = next; applyUnitTheme(); subs.forEach((f) => f()); };
  try { localStorage.setItem(KEY, slug); } catch { /* vale até fechar */ }
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (!from || !doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
  document.documentElement.style.setProperty('--vx', `${from.x}px`);
  document.documentElement.style.setProperty('--vy', `${from.y}px`);
  doc.startViewTransition(() => flushSync(change));
}

export function useUnit(): UnitTheme {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => current, () => UNITS[0]);
}

/** Feijó acompanha a escala real. As demais unidades começam na equipe Charlie. */
export const DEFAULT_TEAM_OTHER_UNITS = 'CHARLIE';
export function defaultTeamFor(slug: UnitSlug | undefined, dutyTeam: string): string {
  return !slug || slug === 'feijo' ? dutyTeam : DEFAULT_TEAM_OTHER_UNITS;
}

const LOCK_KEY = 'plantaopro_unit_lock_v1';
let locked = (() => { try { return localStorage.getItem(LOCK_KEY) === '1'; } catch { return false; } })();
const lockSubs = new Set<() => void>();
/** Trava a unidade neste aparelho: trocar depois pede confirmação. */
export function setUnitLocked(v: boolean) {
  locked = v;
  try { localStorage.setItem(LOCK_KEY, v ? '1' : '0'); } catch { /* vale até fechar */ }
  lockSubs.forEach((f) => f());
}
export function useUnitLocked(): boolean {
  return useSyncExternalStore((f) => { lockSubs.add(f); return () => lockSubs.delete(f); }, () => locked, () => false);
}
