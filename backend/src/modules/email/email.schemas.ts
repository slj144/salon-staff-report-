import { z } from 'zod';

export const sendReportEmailSchema = z.object({
  clientRequestId: z.string().uuid(),
  to: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  cc: z.array(z.string().trim().email().max(254).transform((value) => value.toLowerCase())).max(5).default([]),
  subject: z.string().trim().min(1).max(200).refine((value) => !/[\r\n]/.test(value), 'Subject must be one line'),
  body: z.string().trim().min(1).max(5_000),
});

