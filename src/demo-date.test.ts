import { describe, expect, it } from 'vitest';
import { advanceDay, todayInDelhi } from './demo-date';

describe('demo date', () => {
  it('switches to the next day at midnight in Delhi', () => {
    expect(todayInDelhi(new Date('2026-12-22T18:30:00Z'))).toBe('2026-12-23');
  });

  it('allows only valid dates on or after the selected day', () => {
    expect(advanceDay('2026-12-23', '2026-12-22')).toBe('2026-12-23');
    expect(advanceDay('2026-12-23', '2027-02-30')).toBe('2026-12-23');
    expect(advanceDay('2026-12-23', '2026-12-24')).toBe('2026-12-24');
  });
});
