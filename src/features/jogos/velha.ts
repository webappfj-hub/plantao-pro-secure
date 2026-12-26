/** Jogo da Velha: regras dos quatro tabuleiros e o computador. */
export type Lado = 1 | -1;
export type Tipo = 'classico' | 'infinito' | 'grande' | 'super';
/** `hist`: casas na ordem jogada. `donos` e `alvo` só valem no Super: quem levou cada quadro (2 = empate) e onde jogar agora (-1 = livre). */
export type Velha = { tipo: Tipo; c: number[]; vez: Lado; hist: number[]; n: number; donos: number[]; alvo: number };
export type Fim = { v: Lado | 0; linha: number[] };

const L3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
/** Quatro em linha no 5×5. */
const L5: number[][] = [];
for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
  if (r + dr * 3 < 5 && c + dc * 3 < 5 && c + dc * 3 >= 0) L5.push([0, 1, 2, 3].map((k) => (r + dr * k) * 5 + c + dc * k));
}
const LIMITE = 60; // no Infinito, a partida que não acaba vira empate

export const nova = (tipo: Tipo, vez: Lado = 1): Velha => ({ tipo, c: Array(tipo === 'super' ? 81 : tipo === 'grande' ? 25 : 9).fill(0), vez, hist: [], n: 0, donos: tipo === 'super' ? Array(9).fill(0) : [], alvo: -1 });
const linhas = (j: Velha) => (j.tipo === 'grande' ? L5 : L3);
const trio = (c: number[], ls: number[][], base = 0) => ls.find((l) => { const v = c[base + l[0]]; return (v === 1 || v === -1) && l.every((i) => c[base + i] === v); });

/** No Infinito, a marca que some no próximo lance de quem está na vez. */
export const vaiSumir = (j: Velha) => (j.tipo === 'infinito' && j.hist.length === 6 ? j.hist[0] : -1);
export const podeEm = (j: Velha, i: number) => !j.c[i] && (j.tipo !== 'super' || (!j.donos[Math.floor(i / 9)] && (j.alvo < 0 || j.alvo === Math.floor(i / 9))));
export const lances = (j: Velha) => j.c.reduce<number[]>((a, _, i) => { if (podeEm(j, i)) a.push(i); return a; }, []);

export function joga(j: Velha, i: number): Velha {
  const c = j.c.slice(), hist = [...j.hist, i];
  let { donos, alvo } = j;
  c[i] = j.vez;
  if (j.tipo === 'infinito' && hist.length > 6) c[hist.shift()!] = 0;
  if (j.tipo === 'super') {
    const q = Math.floor(i / 9), base = q * 9;
    const dono = trio(c, L3, base) ? j.vez : c.slice(base, base + 9).every(Boolean) ? 2 : 0;
    if (dono) { donos = donos.slice(); donos[q] = dono; }
    alvo = donos[i % 9] ? -1 : i % 9;
  }
  return { ...j, c, hist, donos, alvo, vez: -j.vez as Lado, n: j.n + 1 };
}

/** Resultado, com as casas (ou os quadros, no Super) da linha vencedora. */
export function resultado(j: Velha): Fim | null {
  const onde = j.tipo === 'super' ? j.donos : j.c, l = trio(onde, linhas(j));
  if (l) return { v: onde[l[0]] as Lado, linha: l };
  return (j.tipo === 'infinito' ? j.n >= LIMITE : onde.every(Boolean)) ? { v: 0, linha: [] } : null;
}

const PESO = [0, 1, 6, 34], CASA3 = [3, 2, 3, 2, 4, 2, 3, 2, 3];
function abertas(c: number[], ls: number[][], base = 0) {
  let s = 0;
  for (const l of ls) { let a = 0, b = 0, x = 0; for (const i of l) { const v = c[base + i]; if (v === 1) a++; else if (v === -1) b++; else if (v === 2) x++; } if (!x && !(a && b)) s += (PESO[a] ?? 0) - (PESO[b] ?? 0); }
  return s;
}
/** Vantagem do lado 1. */
function avalia(j: Velha) {
  if (j.tipo === 'grande') return abertas(j.c, L5);
  if (j.tipo !== 'super') return 0;
  let s = abertas(j.donos, L3) * 12;
  for (let q = 0; q < 9; q++) { const d = j.donos[q]; if (d === 1 || d === -1) s += d * CASA3[q] * 9; else if (!d) s += abertas(j.c, L3, q * 9) * 0.5 + j.c[q * 9 + 4]; }
  return s;
}
/** Lances que valem a pena: no 5×5, só perto do que já foi jogado. */
function candidatos(j: Velha) {
  const l = lances(j);
  if (j.tipo !== 'grande') return l;
  if (!j.n) return [12];
  return l.filter((i) => { const r = Math.floor(i / 5), k = i % 5; return j.hist.some((h) => Math.abs(Math.floor(h / 5) - r) < 2 && Math.abs((h % 5) - k) < 2); });
}
function busca(j: Velha, prof: number, a: number, b: number): number {
  const f = resultado(j);
  if (f) return f.v ? -(10000 + prof) : 0;
  if (!prof) return avalia(j) * j.vez;
  for (const i of candidatos(j)) { const v = -busca(joga(j, i), prof - 1, -b, -a); if (v > a) a = v; if (a >= b) break; }
  return a;
}

const PROF: Record<Tipo, [number, number, number]> = { classico: [1, 3, 9], infinito: [1, 3, 8], grande: [1, 2, 4], super: [1, 2, 4] };
const ERRO = [0.5, 0.2, 0];
/** Lance do computador. `dif`: 0 fácil, 1 médio, 2 difícil. */
export function pensa(j: Velha, dif: number, sorte: () => number = Math.random): number {
  const todos = lances(j);
  if (sorte() < ERRO[dif]) return todos[Math.floor(sorte() * todos.length)];
  let melhor = todos[0], a = -1e9;
  for (const i of candidatos(j).map((x) => [sorte(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1])) {
    const v = -busca(joga(j, i), PROF[j.tipo][dif] - 1, -1e9, -a);
    if (v > a) { a = v; melhor = i; }
  }
  return melhor;
}

export const TIPOS: Record<Tipo, { nome: string; texto: string }> = {
  classico: { nome: 'Clássico', texto: 'Três em linha' },
  infinito: { nome: 'Infinito', texto: 'Só três marcas: a mais antiga some' },
  grande: { nome: 'Grande', texto: 'Cinco por cinco, quatro em linha' },
  super: { nome: 'Super', texto: 'Nove quadros: sua casa manda o outro para o quadro' },
};
export const FORCA = ['Fácil', 'Médio', 'Difícil'];
/** Cada nível é ganho com duas vitórias. `empate`: empatar também conta. */
export const NIVEIS: { nome: string; tipo: Tipo; dif: number; empate?: boolean }[] = [
  { nome: 'Primeiro plantão', tipo: 'classico', dif: 0 }, { nome: 'Some e volta', tipo: 'infinito', dif: 0 }, { nome: 'Pátio aberto', tipo: 'grande', dif: 0 },
  { nome: 'Ronda dupla', tipo: 'classico', dif: 1 }, { nome: 'Memória curta', tipo: 'infinito', dif: 1 }, { nome: 'Pátio cercado', tipo: 'grande', dif: 1 },
  { nome: 'Nove alas', tipo: 'super', dif: 0 }, { nome: 'Sem rastro', tipo: 'infinito', dif: 2 }, { nome: 'Cerco total', tipo: 'grande', dif: 2 },
  { nome: 'Alas fechadas', tipo: 'super', dif: 1 }, { nome: 'Comando geral', tipo: 'super', dif: 2 }, { nome: 'Invencível', tipo: 'classico', dif: 2, empate: true },
];
