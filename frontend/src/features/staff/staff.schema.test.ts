import { describe, expect, it } from 'vitest';
import { staffFormSchema } from './staff.schema';

const validStaff = { fullName: 'Alex Morgan', roleTitle: 'Stylist', paymentType: 'PAYE', startDate: '2026-07-21', endDate: '', adminNotes: '' };

describe('staffFormSchema', () => {
  it('accepts valid staff details', () => { expect(staffFormSchema.safeParse(validStaff).success).toBe(true); });
  it('requires a name and role', () => { expect(staffFormSchema.safeParse({ ...validStaff, fullName: '', roleTitle: '' }).success).toBe(false); });
  it('rejects an end date before the start date', () => { expect(staffFormSchema.safeParse({ ...validStaff, endDate: '2026-07-20' }).success).toBe(false); });
});
