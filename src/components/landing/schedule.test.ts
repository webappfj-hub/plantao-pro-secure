import { describe, expect, it } from 'vitest';
import { acreDay, buildIcs, daysUntil, durationLabel, nextShifts, rotationFrom, splitRounds, teamOn } from './schedule';

describe('escala da homepage', () => {
  it('segue a âncora 08/10/2026 = DELTA e o ciclo de 4 dias', () => {
    expect([8, 9, 10, 11, 12].map((d) => teamOn(2026, 9, d))).toEqual(['DELTA', 'ALFA', 'BRAVO', 'CHARLIE', 'DELTA']);
  });
  it('usa o dia do Acre, não o UTC', () => {
    expect(acreDay(new Date('2026-12-22T03:00:00Z'))).toEqual({ y: 2026, m: 11, d: 21 });
  });
  it('lista só plantões futuros, de 4 em 4 dias, atravessando o ano', () => {
    const now = new Date('2026-12-22T01:00:00Z'); // 20h de 21/12 no Acre: BRAVO em serviço
    const n = nextShifts('BRAVO', now, 3).map((d) => d.toISOString().slice(0, 10));
    expect(n).toEqual(['2026-12-25', '2026-12-29', '2027-01-02']);
    expect(daysUntil(nextShifts('CHARLIE', now, 1)[0], now)).toBe(1);
  });
  it('antes das 07h, o plantão que começa hoje ainda é o próximo', () => {
    const now = new Date('2026-10-08T09:00:00Z'); // 04h no Acre
    expect(daysUntil(nextShifts('DELTA', now, 1)[0], now)).toBe(0);
  });
  it('ordena o rodízio a partir da equipe em serviço', () => {
    expect(rotationFrom('BRAVO')).toEqual(['BRAVO', 'CHARLIE', 'DELTA', 'ALFA']);
  });
  it('divide a ronda atravessando a meia-noite', () => {
    const r = splitRounds('22:00', '06:00', 4)!;
    expect(r.each).toBe(120);
    expect(r.slots[1]).toEqual({ from: '00:00', to: '02:00' });
    expect(r.slots[3].to).toBe('06:00');
    expect(splitRounds('', '06:00', 4)).toBeNull();
    expect([durationLabel(120), durationLabel(96), durationLabel(48)]).toEqual(['2 horas', '1h36', '48 min']);
  });
  it('gera agenda válida', () => {
    const ics = buildIcs('ALFA', new Date('2026-12-24T12:00:00Z'));
    expect(ics).toContain('DTSTART:20261224T120000Z');
    expect(ics).toContain('INTERVAL=4');
  });
});
