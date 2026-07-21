import { describe, expect, it } from 'vitest';
import { datesForWeekEnding, isSaturday } from '../src/modules/attendance/attendance-date.js';

describe('attendance week dates', () => {
  it('recognises Saturday week endings', () => { expect(isSaturday('2026-07-25')).toBe(true); expect(isSaturday('2026-07-24')).toBe(false); });
  it('creates Sunday to Saturday across month boundaries', () => { expect(datesForWeekEnding('2026-08-01')).toEqual(['2026-07-26','2026-07-27','2026-07-28','2026-07-29','2026-07-30','2026-07-31','2026-08-01']); });
  it('rejects calendar dates that do not exist', () => { expect(isSaturday('2026-02-31')).toBe(false); });
});
