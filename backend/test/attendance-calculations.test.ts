import { describe, expect, it } from 'vitest';
import { calculateAttendanceTotals } from '../src/modules/attendance/attendance-calculations.js';
import type { AttendanceWeights } from '../src/modules/attendance/attendance-status.model.js';

const zero: AttendanceWeights = { worked: 0, sick: 0, holiday: 0, training: 0, unpaid: 0, late: 0, awol: 0 };
const weights = new Map<string, AttendanceWeights>([
  ['IN', { ...zero, worked: 1 }],
  ['HD', { ...zero, worked: 0.5, holiday: 0.5 }],
  ['HS', { ...zero, worked: 0.5, sick: 0.5 }],
  ['LA', { ...zero, worked: 1, late: 1 }],
]);

describe('calculateAttendanceTotals', () => {
  it('calculates worked and half days without rounding', () => {
    expect(calculateAttendanceTotals(['IN', 'HD', 'HS'], weights)).toEqual({ worked: 2, sick: 0.5, holiday: 0.5, training: 0, unpaid: 0, late: 0, awol: 0 });
  });
  it('counts a late occasion as worked and late', () => {
    expect(calculateAttendanceTotals(['LA'], weights)).toMatchObject({ worked: 1, late: 1 });
  });
  it('ignores empty and unknown statuses safely', () => {
    expect(calculateAttendanceTotals([null, 'UNKNOWN'], weights)).toEqual(zero);
  });
});

