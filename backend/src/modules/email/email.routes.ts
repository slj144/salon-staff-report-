import { Types, type HydratedDocument } from 'mongoose';
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { env } from '../../config/env.js';
import { authenticate } from '../../middleware/authenticate.js';
import { AttendanceWeek } from '../attendance/attendance-week.model.js';
import { recordAuditEvent } from '../audit/audit.service.js';
import { PayrollReport } from '../reports/payroll-report.model.js';
import { readStoredReport } from '../reports/report-storage.js';
import { applyEmailTemplate, getOrCreateSettings } from '../settings/settings.service.js';
import { EmailDelivery, type EmailDeliveryDocument } from './email-delivery.model.js';
import { sendEmailThroughProvider } from './email-provider.js';
import { sendReportEmailSchema } from './email.schemas.js';

function invalidInput(reply: FastifyReply, issues?: unknown) { return reply.code(400).send({ code: 'INVALID_INPUT', message: 'Check the email details and try again', issues }); }
type EmailDeliveryHydrated = HydratedDocument<EmailDeliveryDocument>;
function serialise(delivery: EmailDeliveryHydrated) {
  return { id: delivery.id, reportId: delivery.reportId.toString(), to: delivery.to, cc: delivery.cc, subject: delivery.subject, attachments: delivery.attachments, provider: delivery.provider === 'log' ? 'LOCAL_PREVIEW' : 'SMTP', providerMessageId: delivery.providerMessageId, status: delivery.status, errorMessage: delivery.errorMessage, sentByName: delivery.sentByName, sentAt: delivery.sentAt?.toISOString() ?? null, createdAt: delivery.createdAt.toISOString() };
}
async function getReadyReport(reportId: string, reply: FastifyReply) {
  if (!Types.ObjectId.isValid(reportId)) { invalidInput(reply); return null; }
  const report = await PayrollReport.findById(reportId);
  if (!report) { reply.code(404).send({ code: 'REPORT_NOT_FOUND', message: 'Report not found' }); return null; }
  if (report.status !== 'READY') { reply.code(409).send({ code: 'REPORT_NOT_READY', message: 'Report must be ready before email can be sent' }); return null; }
  return report;
}

export const emailRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', authenticate);

  app.get<{ Params: { reportId: string } }>('/reports/:reportId/email-preview', async (request, reply) => {
    const report = await getReadyReport(request.params.reportId, reply); if (!report) return;
    const settings = await getOrCreateSettings();
    const values = { weekStart: report.weekStart, weekEnding: report.weekEnding, version: report.versionNumber };
    return { preview: {
      to: settings.accountantEmail, cc: settings.defaultCcEmails,
      subject: applyEmailTemplate(settings.emailSubjectTemplate, values), body: applyEmailTemplate(settings.emailBodyTemplate, values),
      from: env.EMAIL_FROM, provider: env.EMAIL_PROVIDER === 'log' ? 'LOCAL_PREVIEW' : 'SMTP',
      attachments: [
        { filename: `method-attendance-${report.weekStart}-to-${report.weekEnding}-v${report.versionNumber}.pdf`, size: report.pdfSize, hash: report.pdfHash },
        { filename: `method-attendance-${report.weekStart}-to-${report.weekEnding}-v${report.versionNumber}.xlsx`, size: report.excelSize, hash: report.excelHash },
      ],
    } };
  });

  app.post<{ Params: { reportId: string } }>('/reports/:reportId/send-email', async (request, reply) => {
    const report = await getReadyReport(request.params.reportId, reply); if (!report) return;
    const parsed = sendReportEmailSchema.safeParse(request.body);
    if (!parsed.success) return invalidInput(reply, parsed.error.flatten().fieldErrors);
    const duplicate = await EmailDelivery.findOne({ clientRequestId: parsed.data.clientRequestId });
    if (duplicate) return { delivery: serialise(duplicate), created: false };

    let delivery: EmailDeliveryHydrated;
    try {
      delivery = await EmailDelivery.create({
        reportId: report._id, ...parsed.data,
        attachments: [
          { filename: `method-attendance-${report.weekStart}-to-${report.weekEnding}-v${report.versionNumber}.pdf`, hash: report.pdfHash, size: report.pdfSize },
          { filename: `method-attendance-${report.weekStart}-to-${report.weekEnding}-v${report.versionNumber}.xlsx`, hash: report.excelHash, size: report.excelSize },
        ],
        provider: env.EMAIL_PROVIDER, status: 'PENDING', sentBy: new Types.ObjectId(request.authenticatedUser.id), sentByName: request.authenticatedUser.name,
      });
    } catch (error) {
      if (typeof error === 'object' && error && 'code' in error && error.code === 11000) {
        const existing = await EmailDelivery.findOne({ clientRequestId: parsed.data.clientRequestId });
        if (existing) return { delivery: serialise(existing), created: false };
      }
      throw error;
    }

    try {
      const [pdf, excel] = await Promise.all([readStoredReport(report.pdfRelativePath), readStoredReport(report.excelRelativePath)]);
      const result = await sendEmailThroughProvider({
        deliveryId: delivery.id, to: delivery.to, cc: delivery.cc, subject: delivery.subject, body: delivery.body,
        attachments: [
          { filename: delivery.attachments[0]!.filename, content: pdf, contentType: 'application/pdf' },
          { filename: delivery.attachments[1]!.filename, content: excel, contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
        ],
      });
      const sentAt = new Date();
      delivery.set({ status: 'SENT', providerMessageId: result.messageId, localMessageRelativePath: result.localMessageRelativePath, sentAt, errorMessage: '' });
      await delivery.save();
      await AttendanceWeek.updateOne({ _id: report.weekId, closureVersion: report.versionNumber, state: 'CLOSED' }, { $set: { state: 'SENT', updatedBy: new Types.ObjectId(request.authenticatedUser.id) } });
      await recordAuditEvent({ actorUserId: request.authenticatedUser.id, action: 'PAYROLL_REPORT_EMAIL_SENT', entityType: 'EmailDelivery', entityId: delivery.id, changes: { reportId: report.id, to: delivery.to, cc: delivery.cc, provider: delivery.provider, providerMessageId: delivery.providerMessageId } });
      return reply.code(201).send({ delivery: serialise(delivery), created: true });
    } catch (error) {
      request.log.error({ err: error, deliveryId: delivery.id }, 'Payroll email delivery failed');
      delivery.status = 'FAILED'; delivery.errorMessage = 'Email delivery failed'; await delivery.save();
      return reply.code(502).send({ code: 'EMAIL_DELIVERY_FAILED', message: 'The email could not be sent. Please try again.', delivery: serialise(delivery) });
    }
  });

  app.get<{ Params: { reportId: string } }>('/reports/:reportId/deliveries', async (request, reply) => {
    if (!Types.ObjectId.isValid(request.params.reportId)) return invalidInput(reply);
    const deliveries = await EmailDelivery.find({ reportId: request.params.reportId }).sort({ createdAt: -1 });
    return { deliveries: deliveries.map(serialise) };
  });
};
