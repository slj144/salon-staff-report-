import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { sendEmailThroughProvider } from '../src/modules/email/email-provider.js';
import { sendReportEmailSchema } from '../src/modules/email/email.schemas.js';
import { updateSettingsSchema } from '../src/modules/settings/settings.schemas.js';
import { applyEmailTemplate } from '../src/modules/settings/settings.service.js';

describe('email settings and delivery input', () => {
  it('applies all supported template placeholders', () => { expect(applyEmailTemplate('{weekStart} / {weekEnding} / v{version}', { weekStart: '19/07/2026', weekEnding: '25/07/2026', version: 2 })).toBe('19/07/2026 / 25/07/2026 / v2'); });
  it('rejects line breaks in an email subject', () => { expect(sendReportEmailSchema.safeParse({ clientRequestId: crypto.randomUUID(), to: 'accounts@example.com', cc: [], subject: 'Hello\nBcc: bad@example.com', body: 'Attached' }).success).toBe(false); });
  it('limits CC recipients', () => { expect(sendReportEmailSchema.safeParse({ clientRequestId: crypto.randomUUID(), to: 'accounts@example.com', cc: Array(6).fill('cc@example.com'), subject: 'Attendance', body: 'Attached' }).success).toBe(false); });
  it('accepts valid non-secret settings', () => { expect(updateSettingsSchema.safeParse({ salonName: 'Method Hair Salon', accountantEmail: 'accounts@example.com', defaultCcEmails: [], emailSubjectTemplate: 'Attendance {weekEnding}', emailBodyTemplate: 'Please see attached.' }).success).toBe(true); });
  it('creates a local EML with both attachments without sending externally', async () => {
    const result = await sendEmailThroughProvider({ deliveryId: 'test-email-provider', to: 'accounts@example.com', cc: [], subject: 'Method attendance test', body: 'Please see attached.', attachments: [{ filename: 'test.pdf', content: Buffer.from('%PDF-test'), contentType: 'application/pdf' }, { filename: 'test.xlsx', content: Buffer.from('PK-test'), contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }] });
    const message = await readFile(resolve(process.cwd(), 'storage/emails', result.localMessageRelativePath), 'utf8');
    expect(message).toContain('Subject: Method attendance test'); expect(message).toContain('test.pdf'); expect(message).toContain('test.xlsx'); expect(message).toContain('multipart/mixed');
  });
});
