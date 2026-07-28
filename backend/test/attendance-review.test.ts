import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { validateAttendanceWeek } from '../src/modules/attendance/attendance-review.js';
import { reopenWeekSchema } from '../src/modules/attendance/attendance.schemas.js';

const statuses = [
  { code: 'IN', requiresComment: false, requiresLateMinutes: false },
  { code: 'AW', requiresComment: true, requiresLateMinutes: false },
  { code: 'LA', requiresComment: false, requiresLateMinutes: true },
];

function record(codes: Array<string | null>) {
  return {
    _id: new Types.ObjectId(), staffMemberId: new Types.ObjectId(), staffNameSnapshot: 'Alex Morgan', roleTitleSnapshot: 'Stylist', paymentTypeSnapshot: 'PAYE' as const, isTemporaryAddition: false, weeklyComment: '',
    days: codes.map((statusCode, index) => ({ _id: new Types.ObjectId(), date: `2026-07-${String(19 + index).padStart(2, '0')}`, statusCode, comment: '', lateMinutes: null as number | null, updatedBy: null, updatedAt: null })),
  };
}

describe('validateAttendanceWeek', () => {
  it('accepts a complete ordinary week', () => { expect(validateAttendanceWeek({ staffRecords: [record(Array(7).fill('IN'))] }, statuses).valid).toBe(true); });
  it('identifies missing statuses', () => { const result = validateAttendanceWeek({ staffRecords: [record(['IN','IN',null,'IN','IN','IN','IN'])] }, statuses); expect(result.counts.missing).toBe(1); expect(result.valid).toBe(false); });
  it('requires a comment for AWOL', () => { const result = validateAttendanceWeek({ staffRecords: [record(['AW','IN','IN','IN','IN','IN','IN'])] }, statuses); expect(result.issues[0]?.type).toBe('MISSING_COMMENT'); });
  it('accepts late minutes as late details', () => { const staff = record(['LA','IN','IN','IN','IN','IN','IN']); staff.days[0]!.lateMinutes = 12; expect(validateAttendanceWeek({ staffRecords: [staff] }, statuses).valid).toBe(true); });
  it('rejects an empty staff list', () => { expect(validateAttendanceWeek({ staffRecords: [] }, statuses).issues[0]?.type).toBe('NO_STAFF'); });
  it('requires a meaningful reopen reason', () => { expect(reopenWeekSchema.safeParse({ reason: 'no' }).success).toBe(false); expect(reopenWeekSchema.safeParse({ reason: 'Correcting Saturday status' }).success).toBe(true); });
});
