import { describe, expect, it } from 'vitest';
import { shiftWeek, weekEndingForDate } from './attendance-date';

describe('attendance date helpers', () => {
  it('maps any date to the Saturday ending its week', () => { expect(weekEndingForDate('2026-07-21')).toBe('2026-07-25'); expect(weekEndingForDate('2026-07-25')).toBe('2026-07-25'); });
  it('navigates in seven-day increments', () => { expect(shiftWeek('2026-07-25', -1)).toBe('2026-07-18'); expect(shiftWeek('2026-07-25', 1)).toBe('2026-08-01'); });
});
