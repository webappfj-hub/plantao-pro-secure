import { describe, expect, it } from 'vitest';
import { nextHolidays } from './schedule';

describe('próximos feriados', () => {
  it('vira o ano e mantém a ordem', () => {
    expect(nextHolidays(new Date('2026-12-24T17:00:00Z'), 3).map((h) => [h.y, h.name])).toEqual([[2026, 'Natal'], [2027, 'Ano-Novo'], [2027, 'Tiradentes']]);
  });
  it('conta o feriado de hoje pelo dia do Acre', () => {
    // 03h UTC do dia 26 ainda é dia 25 no Acre.
    expect(nextHolidays(new Date('2026-12-26T03:00:00Z'), 1)[0].name).toBe('Natal');
  });
});
