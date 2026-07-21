import { z } from 'zod';

export const staffFormSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter the staff member’s name').max(120),
    roleTitle: z.string().trim().min(2, 'Enter their role').max(120),
    paymentType: z.enum(['PAYE', 'SELF_EMPLOYED']),
    startDate: z.string().min(1, 'Choose a start date'),
    endDate: z.string().optional(),
    adminNotes: z.string().trim().max(1_000, 'Keep notes under 1,000 characters').optional(),
  })
  .refine((value) => !value.endDate || value.endDate >= value.startDate, {
    path: ['endDate'],
    message: 'End date cannot be before start date',
  });

export type StaffFormValues = z.infer<typeof staffFormSchema>;

