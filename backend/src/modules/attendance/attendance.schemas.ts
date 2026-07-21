import { z } from 'zod';
import { isIsoDate, isSaturday } from './attendance-date.js';

const weekEnding = z.string().refine(isIsoDate, 'Use a valid date').refine(isSaturday, 'Week ending must be a Saturday');

export const createWeekSchema = z.object({ weekEnding });
export const weekEndingParamsSchema = z.object({ weekEnding });
export const updateEntrySchema = z.object({
  weeklyStaffId: z.string().regex(/^[a-f\d]{24}$/i),
  date: z.string().refine(isIsoDate, 'Use a valid date'),
  statusCode: z.string().trim().toUpperCase().max(4).nullable(),
  comment: z.string().trim().max(1_000).optional().default(''),
  lateMinutes: z.number().int().min(1).max(1_440).nullable().optional().default(null),
});
export const updateWeeklyCommentSchema = z.object({ comment: z.string().trim().max(1_000) });
export const reopenWeekSchema = z.object({ reason: z.string().trim().min(5).max(500) });
