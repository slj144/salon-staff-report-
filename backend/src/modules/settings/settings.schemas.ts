import { z } from 'zod';

const emailOrEmpty = z.string().trim().max(254).refine((value) => !value || z.string().email().safeParse(value).success, 'Enter a valid email address').transform((value) => value.toLowerCase());

export const updateSettingsSchema = z.object({
  salonName: z.string().trim().min(2).max(120),
  accountantEmail: emailOrEmpty,
  defaultCcEmails: z.array(z.string().trim().email().transform((value) => value.toLowerCase())).max(5),
  emailSubjectTemplate: z.string().trim().min(1).max(200).refine((value) => !/[\r\n]/.test(value), 'Subject must be one line'),
  emailBodyTemplate: z.string().trim().min(1).max(5_000),
});

