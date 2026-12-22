export const WORDS = ['RONDA', 'PLANTAO', 'ESCUDO', 'VIGIA', 'ALGEMA', 'RADIO', 'POSTO', 'EQUIPE', 'APOIO', 'CHAVE', 'PORTARIA', 'REVISTA', 'ESCALA', 'SIRENE', 'LANTERNA', 'SEGURANCA', 'ESCOLTA', 'ALERTA', 'RENDICAO', 'EFETIVO', 'VISTORIA', 'PERIMETRO', 'CUSTODIA', 'PROTOCOLO'];
export const SIZE = 12;
export type Puzzle = { grid: string[]; words: string[] };

export function makePuzzle(hard: boolean, rnd: () => number = Math.random): Puzzle {
  const dirs = hard ? [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] : [[0, 1], [1, 0], [1, 1]];
  const pool = WORDS.slice().sort(() => rnd() - 0.5);
  const grid = Array<string>(SIZE * SIZE).fill('');
  const words: string[] = [];
  for (const w of pool) {
    if (words.length === 10) break;
    for (let tries = 0; tries < 200; tries++) {
      const [dr, dc] = dirs[Math.floor(rnd() * dirs.length)];
      const r = Math.floor(rnd() * SIZE), c = Math.floor(rnd() * SIZE);
      const cells = [...w].map((_, i) => [r + dr * i, c + dc * i]);
      if (!cells.every(([y, x], i) => y >= 0 && y < SIZE && x >= 0 && x < SIZE && (!grid[y * SIZE + x] || grid[y * SIZE + x] === w[i]))) continue;
      cells.forEach(([y, x], i) => { grid[y * SIZE + x] = w[i]; });
      words.push(w);
      break;
    }
  }
  return { grid: grid.map((l) => l || 'ABCDEFGHILMNOPRSTUV'[Math.floor(rnd() * 19)]), words };
}

/** Casas em linha reta entre duas pontas; vazio se não formam linha. */
export function line(a: number, b: number): number[] {
  const r = Math.floor(a / SIZE), c = a % SIZE, dr = Math.floor(b / SIZE) - r, dc = (b % SIZE) - c;
  if (dr && dc && Math.abs(dr) !== Math.abs(dc)) return [];
  const n = Math.max(Math.abs(dr), Math.abs(dc));
  return Array.from({ length: n + 1 }, (_, i) => (r + Math.sign(dr) * i) * SIZE + c + Math.sign(dc) * i);
}
