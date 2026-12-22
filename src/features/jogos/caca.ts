/** Palavra → pista (usada nos níveis em que a lista fica escondida). */
export const CLUES: Record<string, string> = {
  RONDA: 'Percurso de verificação dos postos', PLANTAO: 'Turno de serviço', ESCUDO: 'Proteção e símbolo da segurança', VIGIA: 'Quem observa e guarda',
  ALGEMA: 'Contém os pulsos', RADIO: 'Comunica a equipe à distância', POSTO: 'Lugar onde se monta guarda', EQUIPE: 'Alfa, Bravo, Charlie ou Delta',
  APOIO: 'Reforço a um colega', CHAVE: 'Abre e fecha alojamentos', PORTARIA: 'Controle de entrada e saída', REVISTA: 'Busca pessoal ou no ambiente',
  ESCALA: 'Quadro que diz quem trabalha quando', SIRENE: 'Alarme sonoro', LANTERNA: 'Ilumina a ronda noturna', SEGURANCA: 'Objetivo de todo o serviço',
  ESCOLTA: 'Acompanha um deslocamento', ALERTA: 'Atenção redobrada', RENDICAO: 'Passagem do serviço', EFETIVO: 'Total de agentes disponíveis',
  VISTORIA: 'Inspeção minuciosa', PERIMETRO: 'Contorno da área protegida', CUSTODIA: 'Guarda de quem está sob responsabilidade', PROTOCOLO: 'Procedimento a seguir',
  MURALHA: 'Barreira alta', GUARITA: 'Torre ou cabine de vigilância', OCORRENCIA: 'Fato registrado em livro', CONTENCAO: 'Controle de uma crise',
  DISCIPLINA: 'Ordem e cumprimento das regras', ALOJAMENTO: 'Onde os adolescentes dormem', RELATORIO: 'Registro escrito do plantão', VIATURA: 'Veículo de serviço',
  CADEADO: 'Tranca portátil', CAMERA: 'Olho eletrônico', COMANDO: 'Quem dirige a operação', PREVENCAO: 'Agir antes do problema',
};
export type Level = { name: string; size: number; count: number; seconds: number; dirs: number; clues?: boolean };
export const LEVELS: Level[] = [
  { name: 'Recruta', size: 10, count: 6, seconds: 240, dirs: 2 },
  { name: 'Agente', size: 12, count: 8, seconds: 270, dirs: 3 },
  { name: 'Inspetor', size: 12, count: 10, seconds: 300, dirs: 5 },
  { name: 'Comandante', size: 14, count: 12, seconds: 330, dirs: 8 },
  { name: 'Operações especiais', size: 14, count: 12, seconds: 420, dirs: 8, clues: true },
];
// Na ordem de dificuldade: direita, baixo, diagonal, esquerda, cima e as demais diagonais.
const DIRS = [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0], [-1, 1], [1, -1], [-1, -1]];
export type Puzzle = { grid: string[]; words: string[]; size: number };

export function makePuzzle({ size, count, dirs }: Level, rnd: () => number = Math.random): Puzzle {
  const pool = Object.keys(CLUES).filter((w) => w.length <= size).sort(() => rnd() - 0.5);
  const grid = Array<string>(size * size).fill('');
  const words: string[] = [];
  for (const w of pool) {
    if (words.length === count) break;
    for (let tries = 0; tries < 300; tries++) {
      const [dr, dc] = DIRS[Math.floor(rnd() * dirs)];
      const r = Math.floor(rnd() * size), c = Math.floor(rnd() * size);
      const cells = [...w].map((_, i) => [r + dr * i, c + dc * i]);
      if (!cells.every(([y, x], i) => y >= 0 && y < size && x >= 0 && x < size && (!grid[y * size + x] || grid[y * size + x] === w[i]))) continue;
      cells.forEach(([y, x], i) => { grid[y * size + x] = w[i]; });
      words.push(w);
      break;
    }
  }
  return { size, grid: grid.map((l) => l || 'ABCDEFGHILMNOPRSTUV'[Math.floor(rnd() * 19)]), words };
}

/** Casas em linha reta entre duas pontas; vazio se não formam linha. */
export function line(a: number, b: number, size: number): number[] {
  const r = Math.floor(a / size), c = a % size, dr = Math.floor(b / size) - r, dc = (b % size) - c;
  if (dr && dc && Math.abs(dr) !== Math.abs(dc)) return [];
  const n = Math.max(Math.abs(dr), Math.abs(dc));
  return Array.from({ length: n + 1 }, (_, i) => (r + Math.sign(dr) * i) * size + c + Math.sign(dc) * i);
}
