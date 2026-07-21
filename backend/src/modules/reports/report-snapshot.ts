import { z } from 'zod';

const weightsSchema = z.object({
  worked: z.number(), sick: z.number(), holiday: z.number(), training: z.number(), unpaid: z.number(), late: z.number(), awol: z.number(),
});

const daySchema = z.object({
  date: z.string(), statusCode: z.string().nullable(), comment: z.string(), lateMinutes: z.number().nullable(),
}).passthrough();

const staffSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  roleTitle: z.string(),
  paymentType: z.enum(['PAYE', 'SELF_EMPLOYED']),
  weeklyComment: z.string(),
  days: z.array(daySchema).length(7),
  totals: weightsSchema,
}).passthrough();

export const reportSnapshotSchema = z.object({
  week: z.object({
    id: z.string(),
    weekStart: z.string(),
    weekEnding: z.string(),
    state: z.enum(['CLOSED', 'SENT']),
    closureVersion: z.number().int().min(1),
    staff: z.array(staffSchema),
  }).passthrough(),
  statuses: z.array(z.object({
    code: z.string(), label: z.string(), weights: weightsSchema, calculationVersion: z.number(),
  }).passthrough()),
  closedAt: z.string(),
  closedBy: z.object({ id: z.string(), name: z.string() }),
}).passthrough();

export type ReportSnapshot = z.infer<typeof reportSnapshotSchema>;

