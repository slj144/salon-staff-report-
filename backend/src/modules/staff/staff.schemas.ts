import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date');
const optionalText = (maximum: number) =>
  z
    .string()
    .trim()
    .max(maximum)
    .optional()
    .transform((value) => value || undefined);

const staffFields = {
  fullName: z.string().trim().min(2).max(120),
  roleTitle: z.string().trim().min(2).max(120),
  paymentType: z.enum(['PAYE', 'SELF_EMPLOYED']),
  startDate: isoDate,
  endDate: optionalText(10).refine((value) => !value || isoDate.safeParse(value).success, 'Use a valid date'),
  adminNotes: optionalText(1_000),
};

function hasValidDateRange(value: { startDate?: string | undefined; endDate?: string | undefined }): boolean {
  return !value.startDate || !value.endDate || value.endDate >= value.startDate;
}

export const createStaffSchema = z
  .object(staffFields)
  .refine(hasValidDateRange, { path: ['endDate'], message: 'End date cannot be before start date' });

export const updateStaffSchema = z
  .object(staffFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field')
  .refine(hasValidDateRange, { path: ['endDate'], message: 'End date cannot be before start date' });

export const staffQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(''),
  status: z.enum(['active', 'inactive', 'all']).optional().default('active'),
  paymentType: z.enum(['PAYE', 'SELF_EMPLOYED', 'all']).optional().default('all'),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>;
