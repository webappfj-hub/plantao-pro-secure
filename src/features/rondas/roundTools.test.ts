import { beforeEach, describe, expect, it } from 'vitest';
import { buildRoundReport, readRoundLog, roundLogId, splitNames, writeRoundLog, minuteOfDay } from './roundTools';

describe('ferramentas da ronda', () => {
  beforeEach(() => localStorage.clear());
  it('separa uma lista colada, com ou sem numeração', () => {
    expect(splitNames('1. Ana, 2) Beto\nCaio;  ')).toEqual(['Ana', 'Beto', 'Caio']);
  });
  it('guarda o livro de cada ronda separado', () => {
    const a = roundLogId('BRAVO', 1), b = roundLogId('BRAVO', 2);
    writeRoundLog(a, [{ at: 1, kind: 'ok', agent: 'Ana', text: '' }]);
    expect(readRoundLog(a)).toHaveLength(1);
    expect(readRoundLog(b)).toEqual([]);
  });
  it('monta o relatório no horário do Acre e em ordem', () => {
    const t = Date.parse('2026-12-22T03:00:00Z'); // 22:00 de 21/12 no Acre
    const r = buildRoundReport({ team: 'BRAVO', unit: 'CS Feijó', names: ['Ana', 'Beto'], triggerMs: t, perAgentMs: 4 * 3600_000,
      log: [{ at: t + 7200_000, kind: 'ocorrencia', agent: 'Ana', text: 'Lâmpada queimada' }, { at: t + 60_000, kind: 'ok', agent: 'Ana', text: '' }] });
    expect(r).toContain('Data: 21/12/2026');
    expect(r).toContain('2. Beto: 02:00 às 06:00');
    expect(r.indexOf('22:01 Sem alteração')).toBeLessThan(r.indexOf('00:00 Ocorrência (Ana): Lâmpada queimada'));
  });
});

describe('minuteOfDay', () => {
  it('usa o fuso do Acre (UTC-5) e vira o dia', () => {
    expect(minuteOfDay(Date.UTC(2026, 11, 22, 3, 30))).toBe(22 * 60 + 30);
    expect(minuteOfDay(Date.UTC(2026, 11, 22, 5, 0))).toBe(0);
  });
});
