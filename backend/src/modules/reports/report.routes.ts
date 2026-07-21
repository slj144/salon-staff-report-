import { Types } from 'mongoose';
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { authenticate } from '../../middleware/authenticate.js';
import { recordAuditEvent } from '../audit/audit.service.js';
import { AttendanceWeekVersion } from '../attendance/attendance-week-version.model.js';
import { AttendanceWeek } from '../attendance/attendance-week.model.js';
import { PayrollReport, type PayrollReportDocument } from './payroll-report.model.js';
import { generatePayrollExcel, generatePayrollPdf } from './report-generator.js';
import { reportSnapshotSchema } from './report-snapshot.js';
import { readStoredReport, storeReportFiles } from './report-storage.js';

function invalidInput(reply: FastifyReply) { return reply.code(400).send({ code: 'INVALID_INPUT', message: 'Check the details and try again' }); }
function serialiseReport(report: PayrollReportDocument) {
  return {
    id: report._id.toString(), weekId: report.weekId.toString(), weekStart: report.weekStart, weekEnding: report.weekEnding,
    versionNumber: report.versionNumber, status: report.status, pdfHash: report.pdfHash, excelHash: report.excelHash,
    pdfSize: report.pdfSize, excelSize: report.excelSize, generatedByName: report.generatedByName,
    generatedAt: report.generatedAt?.toISOString() ?? null, createdAt: report.createdAt.toISOString(),
  };
}

export const reportRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', authenticate);

  app.post<{ Params: { weekId: string } }>('/attendance-weeks/:weekId/reports', async (request, reply) => {
    if (!Types.ObjectId.isValid(request.params.weekId)) return invalidInput(reply);
    const week = await AttendanceWeek.findById(request.params.weekId);
    if (!week) return reply.code(404).send({ code: 'WEEK_NOT_FOUND', message: 'Attendance week not found' });
    if (!['CLOSED', 'SENT'].includes(week.state)) return reply.code(409).send({ code: 'WEEK_NOT_CLOSED', message: 'Close the week before generating a report' });
    const version = await AttendanceWeekVersion.findOne({ weekId: week._id, versionNumber: week.closureVersion });
    if (!version) return reply.code(409).send({ code: 'VERSION_NOT_FOUND', message: 'The closed week version is missing' });

    const existing = await PayrollReport.findOne({ weekVersionId: version._id });
    if (existing?.status === 'READY') return { report: serialiseReport(existing), created: false };
    if (existing?.status === 'GENERATING') return reply.code(202).send({ report: serialiseReport(existing), created: false });

    let report = existing;
    if (report) {
      report.status = 'GENERATING'; report.errorMessage = ''; report.generatedBy = new Types.ObjectId(request.authenticatedUser.id); report.generatedByName = request.authenticatedUser.name; await report.save();
    } else {
      try {
        report = await PayrollReport.create({
          weekId: week._id, weekVersionId: version._id, weekStart: week.weekStart, weekEnding: week.weekEnding,
          versionNumber: version.versionNumber, status: 'GENERATING', generatedBy: new Types.ObjectId(request.authenticatedUser.id), generatedByName: request.authenticatedUser.name,
        });
      } catch (error) {
        if (typeof error === 'object' && error && 'code' in error && error.code === 11000) {
          const concurrent = await PayrollReport.findOne({ weekVersionId: version._id });
          if (concurrent) return reply.code(concurrent.status === 'READY' ? 200 : 202).send({ report: serialiseReport(concurrent), created: false });
        }
        throw error;
      }
    }

    try {
      const snapshot = reportSnapshotSchema.parse(version.snapshot);
      const generatedAt = new Date();
      const [pdf, excel] = await Promise.all([
        generatePayrollPdf(snapshot, request.authenticatedUser.name, generatedAt),
        generatePayrollExcel(snapshot, request.authenticatedUser.name, generatedAt),
      ]);
      const fileStem = `method-attendance-${week.weekStart}-to-${week.weekEnding}-v${version.versionNumber}`;
      const stored = await storeReportFiles(report.id, fileStem, pdf, excel);
      report.set({ ...stored, status: 'READY', generatedAt, errorMessage: '' });
      await report.save();
      await recordAuditEvent({ actorUserId: request.authenticatedUser.id, action: 'PAYROLL_REPORT_GENERATED', entityType: 'PayrollReport', entityId: report.id, changes: { weekId: week.id, versionNumber: version.versionNumber, pdfHash: stored.pdfHash, excelHash: stored.excelHash } });
      return reply.code(201).send({ report: serialiseReport(report), created: true });
    } catch (error) {
      request.log.error({ err: error, reportId: report.id }, 'Payroll report generation failed');
      report.status = 'FAILED'; report.errorMessage = 'Report generation failed'; await report.save();
      return reply.code(500).send({ code: 'REPORT_GENERATION_FAILED', message: 'The report could not be generated. Please try again.' });
    }
  });

  app.get('/reports', async () => {
    const reports = await PayrollReport.find().sort({ weekEnding: -1, versionNumber: -1 }).limit(250);
    return { reports: reports.map(serialiseReport), total: reports.length };
  });

  app.get<{ Params: { reportId: string } }>('/reports/:reportId', async (request, reply) => {
    if (!Types.ObjectId.isValid(request.params.reportId)) return invalidInput(reply);
    const report = await PayrollReport.findById(request.params.reportId);
    if (!report) return reply.code(404).send({ code: 'REPORT_NOT_FOUND', message: 'Report not found' });
    return { report: serialiseReport(report) };
  });

  async function download(reportId: string, format: 'pdf' | 'excel', inline: boolean, reply: FastifyReply) {
    if (!Types.ObjectId.isValid(reportId)) return invalidInput(reply);
    const report = await PayrollReport.findById(reportId);
    if (!report) return reply.code(404).send({ code: 'REPORT_NOT_FOUND', message: 'Report not found' });
    if (report.status !== 'READY') return reply.code(409).send({ code: 'REPORT_NOT_READY', message: 'Report is not ready for download' });
    try {
      const isPdf = format === 'pdf';
      const file = await readStoredReport(isPdf ? report.pdfRelativePath : report.excelRelativePath);
      const extension = isPdf ? 'pdf' : 'xlsx';
      const filename = `method-attendance-${report.weekStart}-to-${report.weekEnding}-v${report.versionNumber}.${extension}`;
      return reply
        .header('Content-Type', isPdf ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        .header('Content-Length', file.byteLength)
        .header('Content-Disposition', `${inline && isPdf ? 'inline' : 'attachment'}; filename="${filename}"`)
        .send(file);
    } catch (error) {
      reply.log.error({ err: error, reportId }, 'Stored report file unavailable');
      return reply.code(404).send({ code: 'REPORT_FILE_NOT_FOUND', message: 'The report file is unavailable. Generate it again.' });
    }
  }

  app.get<{ Params: { reportId: string }; Querystring: { inline?: string } }>('/reports/:reportId/pdf', (request, reply) => download(request.params.reportId, 'pdf', request.query.inline === 'true', reply));
  app.get<{ Params: { reportId: string } }>('/reports/:reportId/excel', (request, reply) => download(request.params.reportId, 'excel', false, reply));
};
