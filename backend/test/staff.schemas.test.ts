import { describe, expect, it } from 'vitest';
import { createStaffSchema, staffQuerySchema, updateStaffSchema } from '../src/modules/staff/staff.schemas.js';

const validStaff = {
  fullName: 'Alex Morgan',
  roleTitle: 'Stylist',
  paymentType: 'PAYE' as const,
  startDate: '2026-07-21',
};

describe('staff schemas', () => {
  it('accepts a valid member of staff', () => {
    expect(createStaffSchema.safeParse(validStaff).success).toBe(true);
  });

  it('rejects an end date before the start date', () => {
    const result = createStaffSchema.safeParse({ ...validStaff, endDate: '2026-07-20' });
    expect(result.success).toBe(false);
  });

  it('rejects an empty update', () => {
    expect(updateStaffSchema.safeParse({}).success).toBe(false);
  });

  it('provides safe defaults for list filters', () => {
    expect(staffQuerySchema.parse({})).toEqual({ search: '', status: 'active', paymentType: 'all' });
  });
});
