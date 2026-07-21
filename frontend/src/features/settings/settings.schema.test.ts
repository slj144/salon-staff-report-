import { describe, expect, it } from 'vitest';
import { settingsFormSchema } from './settings.schema';

const validSettings = {
  salonName: 'Method Salon',
  accountantEmail: 'accounts@example.com',
  ccEmails: 'manager@example.com, owner@example.com',
  emailSubjectTemplate: 'Payroll attendance — {weekEnding}',
  emailBodyTemplate: 'Please find the attendance report attached.',
};

describe('settingsFormSchema', () => {
  it('accepts valid email settings and placeholders', () => {
    expect(settingsFormSchema.safeParse(validSettings).success).toBe(true);
  });

  it('rejects malformed recipient lists and multiline subjects', () => {
    expect(settingsFormSchema.safeParse({ ...validSettings, ccEmails: 'valid@example.com, wrong' }).success).toBe(false);
    expect(settingsFormSchema.safeParse({ ...validSettings, emailSubjectTemplate: 'First line\nSecond line' }).success).toBe(false);
  });
});
