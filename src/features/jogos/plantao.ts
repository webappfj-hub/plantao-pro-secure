/** Plantão 24 horas: a rotina da unidade socioeducativa, das 07h às 07h. Lógica sem tela. */
export const MAP = { w: 1536, h: 1024 };
export const ROOMS = [
  { name: 'Alojamento', x: 217, y: 180, door: [220, 332] },
  { name: 'Cozinha', x: 610, y: 190, door: [540, 332] },
  { name: 'Escola', x: 960, y: 185, door: [963, 332] },
  { name: 'Enfermaria', x: 1270, y: 185, door: [1295, 332] },
  { name: 'Refeitório', x: 225, y: 500, door: [220, 660] },
  { name: 'Solário', x: 585, y: 500, door: [585, 660] },
  { name: 'Atendimento técnico', x: 960, y: 530, door: [962, 660] },
  { name: 'Sala de reunião', x: 1310, y: 510, door: [1320, 660] },
  { name: 'Quadra', x: 217, y: 830, door: [220, 660] },
  { name: 'Horta', x: 585, y: 830, door: [583, 660] },
  { name: 'Lavanderia', x: 960, y: 840, door: [962, 660] },
  { name: 'Garagem', x: 1320, y: 840, door: [1318, 660] },
] as const;
const [ALOJ, COZ, ESC, ENF, REF, SOL, ATE, REU, QUA, HOR, LAV, GAR] = ROOMS.map((_, i) => i);

export type Step = { room: number; work: number; label: string; escort?: boolean };
export type Def = { at: number; title: string; kind: 'rotina' | 'seguranca'; limit: number; steps: Step[] };

const meal = (at: number, title: string, to = REF): Def => ({ at, title, kind: 'rotina', limit: 100, steps: [{ room: COZ, work: 10, label: 'Retirar a refeição' }, { room: to, work: 14, label: 'Servir' }] });
const escort = (at: number, title: string, to: number, work: number, label: string): Def => ({ at, title, kind: 'rotina', limit: 120, steps: [{ room: ALOJ, work: 6, label: 'Buscar os adolescentes' }, { room: to, work, label, escort: true }] });
const patrol = (at: number): Def => ({ at, title: 'Ronda noturna', kind: 'seguranca', limit: 130, steps: [ALOJ, GAR, HOR, QUA].map((room) => ({ room, work: 5, label: 'Conferir o ponto' })) });
const sec = (at: number, title: string, steps: Step[], limit = 110): Def => ({ at, title, kind: 'seguranca', limit, steps });
const one = (at: number, title: string, room: number, work: number, label: string, limit = 110): Def => ({ at, title, kind: 'rotina', limit, steps: [{ room, work, label }] });
const h = (hora: number, min = 0) => ((hora - 7 + 24) % 24) * 60 + min;

export const AGENDA: Def[] = [
  sec(h(7), 'Rendição do plantão', [{ room: REU, work: 10, label: 'Receber o livro' }, { room: ALOJ, work: 8, label: 'Conferir os adolescentes' }]),
  meal(h(7, 30), 'Café da manhã'),
  { ...meal(h(8), 'Medicação'), steps: [{ room: ENF, work: 10, label: 'Separar a medicação' }, { room: ALOJ, work: 12, label: 'Entregar e registrar' }] },
  escort(h(8, 40), 'Escola', ESC, 25, 'Acompanhar a aula'),
  escort(h(9, 30), 'Atendimento técnico', ATE, 25, 'Acompanhar o atendimento'),
  one(h(10), 'Irrigação da horta', HOR, 18, 'Irrigar os canteiros', 180),
  escort(h(10, 30), 'Solário', SOL, 25, 'Acompanhar o solário'),
  one(h(11), 'Lavagem da viatura', GAR, 22, 'Lavar a viatura', 200),
  meal(h(12), 'Almoço'),
  { ...one(h(13), 'Troca de toalhas', LAV, 10, 'Separar as toalhas'), steps: [{ room: LAV, work: 10, label: 'Separar as toalhas' }, { room: ALOJ, work: 10, label: 'Distribuir' }] },
  sec(h(13, 40), 'Revista estrutural', [{ room: ALOJ, work: 20, label: 'Revistar o alojamento' }, { room: SOL, work: 12, label: 'Revistar o solário' }], 140),
  escort(h(14, 30), 'Saída externa', GAR, 35, 'Embarcar e escoltar'),
  escort(h(15, 20), 'Educação física', QUA, 28, 'Acompanhar a atividade'),
  escort(h(16, 20), 'Conselho disciplinar', REU, 28, 'Acompanhar o conselho'),
  meal(h(18), 'Janta'),
  { ...meal(h(20), 'Medicação da noite'), steps: [{ room: ENF, work: 10, label: 'Separar a medicação' }, { room: ALOJ, work: 12, label: 'Entregar e registrar' }] },
  meal(h(21, 30), 'Ceia', ALOJ),
  patrol(h(23)),
  patrol(h(1)),
  sec(h(2, 30), 'Conferência do alojamento', [{ room: ALOJ, work: 12, label: 'Conferir os adolescentes' }]),
  patrol(h(4)),
  one(h(5, 20), 'Preparar o café', COZ, 16, 'Organizar a cozinha'),
  sec(h(6, 10), 'Rendição do plantão', [{ room: ALOJ, work: 8, label: 'Conferência final' }, { room: REU, work: 12, label: 'Registrar e passar o serviço' }], 90),
];
export const FIM = 24 * 60;
/** Minutos do jogo por segundo real: o plantão inteiro dura cerca de 6 minutos. */
export const RATE = 4;

export type Task = { id: number; def: Def; step: number; born: number; limit: number; agent: number | null };
export type Agent = { x: number; y: number; dir: number; path: number[][]; task: number | null; resting: boolean; work: number; energy: number; room: number };
export type Shift = { t: number; next: number; tasks: Task[]; agents: Agent[]; rotina: number; seguranca: number; score: number; done: number; lost: number; slack: number; over: boolean };
export type Cue = 'new' | 'done' | 'lost';

export const newShift = (slack = 1): Shift => ({
  t: 0, next: 0, tasks: [], rotina: 75, seguranca: 75, score: 0, done: 0, lost: 0, slack, over: false,
  agents: [0, 1].map((i) => ({ x: ROOMS[REU].x - 40 + i * 80, y: ROOMS[REU].y + 90, dir: 0, path: [], task: null, resting: false, work: 0, energy: 100, room: REU })),
});

/** Caminho pelas portas e corredores. */
function route(a: Agent, room: number): number[][] {
  const to = ROOMS[room];
  const from = ROOMS[a.room];
  if (a.room === room && !a.path.length) return [[to.x, to.y]];
  const path: number[][] = [[...from.door], [...to.door]];
  if (from.door[1] !== to.door[1]) {
    const gap = [397, 772, 1140].reduce((m, x) => (Math.abs(x - from.door[0]) + Math.abs(x - to.door[0]) < Math.abs(m - from.door[0]) + Math.abs(m - to.door[0]) ? x : m));
    path.splice(1, 0, [gap, from.door[1]], [gap, to.door[1]]);
  }
  path.push([to.x, to.y]);
  return path;
}

const dist = (a: Agent, room: number) => Math.hypot(a.x - ROOMS[room].x, a.y - ROOMS[room].y);

/** Envia um agente (o escolhido, ou o livre mais próximo) para a tarefa. */
export function assign(s: Shift, taskId: number, chosen: number | null = null): boolean {
  const task = s.tasks.find((x) => x.id === taskId);
  if (!task || task.agent !== null || s.over) return false;
  const room = task.def.steps[task.step].room;
  const free = [0, 1].filter((i) => s.agents[i].task === null);
  const i = chosen !== null && free.includes(chosen) ? chosen : free.sort((a, b) => dist(s.agents[a], room) - dist(s.agents[b], room))[0];
  if (i === undefined) return false;
  const a = s.agents[i];
  a.path = route(a, room); a.task = task.id; a.resting = false; a.work = 0; a.room = room; task.agent = i;
  return true;
}

export function rest(s: Shift, i: number): boolean {
  const a = s.agents[i];
  if (a.task !== null || a.resting || s.over) return false;
  a.path = route(a, REU); a.room = REU; a.resting = true;
  return true;
}

const clamp = (v: number) => Math.max(0, Math.min(100, v));

export function step(s: Shift, seconds: number, cue: (c: Cue, t: Task) => void = () => {}) {
  if (s.over) return;
  const min = seconds * RATE;
  s.t += min;
  while (s.next < AGENDA.length && AGENDA[s.next].at <= s.t) {
    const def = AGENDA[s.next];
    const task = { id: s.next, def, step: 0, born: s.t, limit: def.limit * s.slack, agent: null };
    s.tasks.push(task); s.next++; cue('new', task);
  }
  s.seguranca = clamp(s.seguranca - min * 0.012);
  for (const a of s.agents) {
    const task = s.tasks.find((x) => x.id === a.task);
    const tired = a.energy < 25 ? 0.55 : 1;
    if (a.path.length) {
      let go = 420 * seconds * tired;
      while (go > 0 && a.path.length) {
        const [x, y] = a.path[0], d = Math.hypot(x - a.x, y - a.y);
        if (d > 1) a.dir = Math.atan2(y - a.y, x - a.x);
        if (d <= go) { a.x = x; a.y = y; a.path.shift(); go -= d; } else { a.x += ((x - a.x) / d) * go; a.y += ((y - a.y) / d) * go; go = 0; }
      }
      a.energy = clamp(a.energy - min * 0.07);
    } else if (task) {
      a.work += min * tired;
      a.energy = clamp(a.energy - min * 0.09);
      const st = task.def.steps[task.step];
      if (a.work >= st.work) {
        task.step++; a.work = 0;
        if (task.step < task.def.steps.length) {
          a.path = route(a, task.def.steps[task.step].room); a.room = task.def.steps[task.step].room;
        } else {
          const left = Math.max(0, 1 - (s.t - task.born) / task.limit);
          s.score += 100 + Math.round(left * 100); s.done++;
          s[task.def.kind] = clamp(s[task.def.kind] + 6);
          s.tasks = s.tasks.filter((x) => x !== task); a.task = null; cue('done', task);
        }
      }
    } else if (a.resting) {
      a.energy = clamp(a.energy + min * 0.8);
      if (a.energy >= 100) a.resting = false;
    } else a.energy = clamp(a.energy + min * 0.05);
  }
  // Prazo estourado: só conta enquanto ninguém chegou a assumir.
  for (const task of s.tasks.slice()) {
    if (task.agent !== null || s.t - task.born < task.limit) continue;
    s.tasks = s.tasks.filter((x) => x !== task); s.lost++;
    s[task.def.kind] = clamp(s[task.def.kind] - 16); cue('lost', task);
  }
  s.over = s.rotina <= 0 || s.seguranca <= 0 || (s.t >= FIM && !s.tasks.length) || s.t >= FIM + 90;
}

export const clock = (t: number) => { const m = (7 * 60 + Math.floor(t)) % (24 * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
