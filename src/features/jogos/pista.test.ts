import { describe, expect, it } from 'vitest';
import { LINHA, VOLTA } from './circuito';
import { doppler, torcidaEm } from './pista';

describe('som da pista', () => {
  it('a torcida é mais forte na linha de chegada, em toda volta', () => { expect(torcidaEm(LINHA)).toBeCloseTo(1); expect(torcidaEm(LINHA + VOLTA * 2)).toBeCloseTo(1); expect(torcidaEm(LINHA + VOLTA / 2)).toBeLessThan(0.25); expect(torcidaEm(0)).toBeGreaterThan(0.6); });
  it('o rival soa agudo chegando e grave indo embora', () => { expect(doppler(20, 40, 30)).toBeGreaterThan(1); expect(doppler(-20, 40, 30)).toBeLessThan(1); expect(doppler(-20, 30, 40)).toBeGreaterThan(1); expect(doppler(5, 30, 30)).toBe(1); });
});
