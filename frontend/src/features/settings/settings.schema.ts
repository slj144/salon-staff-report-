import { z } from 'zod';

export const settingsFormSchema = z.object({
  salonName: z.string().trim().min(2, 'Enter the salon name').max(120),
  accountantEmail: z.string().trim().refine((value) => !value || z.string().email().safeParse(value).success, 'Enter a valid email address'),
  ccEmails: z.string().refine((value) => {
    const emails = value.split(',').map((email) => email.trim()).filter(Boolean);
    return emails.length <= 5 && emails.every((email) => z.string().email().safeParse(email).success);
  }, 'Enter up to five valid emails, separated by commas'),
  emailSubjectTemplate: z.string().trim().min(1, 'Enter an email subject').max(200).refine((value) => !/[\r\n]/.test(value), 'Subject must be one line'),
  emailBodyTemplate: z.string().trim().min(1, 'Enter an email message').max(5_000),
});

export type SettingsFormValues = z.input<typeof settingsFormSchema>;
