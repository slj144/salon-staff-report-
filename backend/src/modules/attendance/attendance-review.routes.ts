import { Types } from 'mongoose';
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { authenticate } from '../../middleware/authenticate.js';
import { recordAuditEvent } from '../audit/audit.service.js';
import { AttendanceStatus } from './attendance-status.model.js';
import { validateAttendanceWeek } from './attendance-review.js';
import { AttendanceWeekVersion } from './attendance-week-version.model.js';
import { AttendanceWeek } from './attendance-week.model.js';
import { serialiseWeek } from './attendance.routes.js';
import { reopenWeekSchema } from './attendance.schemas.js';

function invalidInput(reply: FastifyReply, issues?: unknown) {
  return reply.code(400).send({ code: 'INVALID_INPUT', message: 'Check the details and try again', issues });
}

async function loadValidation(weekId: string) {
  const [week, statuses] = await Promise.all([
    AttendanceWeek.findById(weekId),
    AttendanceStatus.find({ isActive: true }),
  ]);
  return { week, statuses, validation: week ? validateAttendanceWeek(week, statuses) : null };
}

export const attendanceReviewRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', authenticate);

  app.post<{ Params: { weekId: string } }>('/attendance-weeks/:weekId/validate', async (request, reply) => {
    if (!Types.ObjectId.isValid(request.params.weekId)) return invalidInput(reply);
    const { week, validation } = await loadValidation(request.params.weekId);
    if (!week || !validation) return reply.code(404).send({ code: 'WEEK_NOT_FOUND', message: 'Attendance week not found' });
    return { validation, state: week.state };
  });

  app.post<{ Params: { weekId: string } }>('/attendance-weeks/:weekId/ready-for-review', async (request, reply) => {
    if (!Types.ObjectId.isValid(request.params.weekId)) return invalidInput(reply);
    const { week, validation } = await loadValidation(request.params.weekId);
    if (!week || !validation) return reply.code(404).send({ code: 'WEEK_NOT_FOUND', message: 'Attendance week not found' });
    if (week.state !== 'DRAFT') return reply.code(409).send({ code: 'INVALID_WEEK_STATE', message: 'Only a draft week can be marked ready' });
    if (!validation.valid) return reply.code(409).send({ code: 'WEEK_HAS_ISSUES', message: 'Resolve all review issues first', validation });
    const updated = await AttendanceWeek.findOneAndUpdate(
      { _id: week._id, state: 'DRAFT' },
      { $set: { state: 'READY_FOR_REVIEW', updatedBy: new Types.ObjectId(request.authenticatedUser.id) } },
      { new: true },
    );
    if (!updated) return reply.code(409).send({ code: 'INVALID_WEEK_STATE', message: 'Week state changed. Refresh and try again.' });
    await recordAuditEvent({ actorUserId: request.authenticatedUser.id, action: 'ATTENDANCE_WEEK_READY', entityType: 'AttendanceWeek', entityId: week.id, changes: { from: 'DRAFT', to: 'READY_FOR_REVIEW' } });
    return { week: await serialiseWeek(updated), validation };
  });

  app.post<{ Params: { weekId: string } }>('/attendance-weeks/:weekId/return-to-draft', async (request, reply) => {
    if (!Types.ObjectId.isValid(request.params.weekId)) return invalidInput(reply);
    const updated = await AttendanceWeek.findOneAndUpdate(
      { _id: request.params.weekId, state: 'READY_FOR_REVIEW' },
      { $set: { state: 'DRAFT', updatedBy: new Types.ObjectId(request.authenticatedUser.id) } },
      { new: true },
    );
    if (!updated) return reply.code(409).send({ code: 'INVALID_WEEK_STATE', message: 'Only a week ready for review can return to draft' });
    await recordAuditEvent({ actorUserId: request.authenticatedUser.id, action: 'ATTENDANCE_WEEK_RETURNED_TO_DRAFT', entityType: 'AttendanceWeek', entityId: updated.id, changes: { from: 'READY_FOR_REVIEW', to: 'DRAFT' } });
    return { week: await serialiseWeek(updated) };
  });

  app.post<{ Params: { weekId: string } }>('/attendance-weeks/:weekId/close', async (request, reply) => {
    if (!Types.ObjectId.isValid(request.params.weekId)) return invalidInput(reply);
    const { week, statuses, validation } = await loadValidation(request.params.weekId);
    if (!week || !validation) return reply.code(404).send({ code: 'WEEK_NOT_FOUND', message: 'Attendance week not found' });
    if (week.state !== 'READY_FOR_REVIEW') return reply.code(409).send({ code: 'INVALID_WEEK_STATE', message: 'Week must be ready for review before closing' });
    if (!validation.valid) return reply.code(409).send({ code: 'WEEK_HAS_ISSUES', message: 'Resolve all review issues first', validation });
    const closedAt = new Date();
    const actor = new Types.ObjectId(request.authenticatedUser.id);
    const closed = await AttendanceWeek.findOneAndUpdate(
      { _id: week._id, state: 'READY_FOR_REVIEW' },
      {
        $set: { state: 'CLOSED', closedAt, closedBy: actor, closedByName: request.authenticatedUser.name, updatedBy: actor },
        $inc: { closureVersion: 1 },
      },
      { new: true },
    );
    if (!closed) return reply.code(409).send({ code: 'INVALID_WEEK_STATE', message: 'Week state changed. Refresh and try again.' });
    const serialised = await serialiseWeek(closed);
    try {
      await AttendanceWeekVersion.create({
        weekId: closed._id,
        weekEnding: closed.weekEnding,
        versionNumber: closed.closureVersion,
        snapshot: {
          week: serialised,
          validation,
          statuses: statuses.map((status) => ({ code: status.code, label: status.label, weights: status.weights, calculationVersion: status.calculationVersion })),
          closedAt: closedAt.toISOString(),
          closedBy: { id: request.authenticatedUser.id, name: request.authenticatedUser.name },
        },
        createdBy: actor,
        createdByName: request.authenticatedUser.name,
      });
    } catch (error) {
      const versionExists = await AttendanceWeekVersion.exists({ weekId: closed._id, versionNumber: closed.closureVersion });
      if (!versionExists) {
        await AttendanceWeek.updateOne(
          { _id: closed._id, state: 'CLOSED', closureVersion: closed.closureVersion },
          { $set: { state: 'READY_FOR_REVIEW', closedAt: null, closedBy: null, closedByName: '' }, $inc: { closureVersion: -1 } },
        );
        throw error;
      }
    }
    await recordAuditEvent({ actorUserId: request.authenticatedUser.id, action: 'ATTENDANCE_WEEK_CLOSED', entityType: 'AttendanceWeek', entityId: closed.id, changes: { from: 'READY_FOR_REVIEW', to: 'CLOSED', closureVersion: closed.closureVersion } });
    return { week: serialised, validation, versionNumber: closed.closureVersion };
  });

  app.post<{ Params: { weekId: string } }>('/attendance-weeks/:weekId/reopen', async (request, reply) => {
    if (!Types.ObjectId.isValid(request.params.weekId)) return invalidInput(reply);
    const parsed = reopenWeekSchema.safeParse(request.body);
    if (!parsed.success) return invalidInput(reply, parsed.error.flatten().fieldErrors);
    const actor = new Types.ObjectId(request.authenticatedUser.id);
    const reopenedAt = new Date();
    const current = await AttendanceWeek.findOne({ _id: request.params.weekId, state: { $in: ['CLOSED', 'SENT'] } });
    if (!current) return reply.code(409).send({ code: 'INVALID_WEEK_STATE', message: 'Only a closed or sent week can be reopened' });
    const previousState = current.state;
    const updated = await AttendanceWeek.findOneAndUpdate(
      { _id: request.params.weekId, state: previousState },
      {
        $set: {
          state: 'DRAFT',
          closedAt: null,
          closedBy: null,
          closedByName: '',
          lastReopenedAt: reopenedAt,
          lastReopenedBy: actor,
          lastReopenedByName: request.authenticatedUser.name,
          lastReopenReason: parsed.data.reason,
          updatedBy: actor,
        },
      },
      { new: true },
    );
    if (!updated) return reply.code(409).send({ code: 'INVALID_WEEK_STATE', message: 'Week state changed. Refresh and try again.' });
    await recordAuditEvent({ actorUserId: request.authenticatedUser.id, action: 'ATTENDANCE_WEEK_REOPENED', entityType: 'AttendanceWeek', entityId: updated.id, changes: { from: previousState, to: 'DRAFT', reason: parsed.data.reason, previousVersion: updated.closureVersion } });
    return { week: await serialiseWeek(updated) };
  });

  app.get<{ Params: { weekId: string } }>('/attendance-weeks/:weekId/versions', async (request, reply) => {
    if (!Types.ObjectId.isValid(request.params.weekId)) return invalidInput(reply);
    const versions = await AttendanceWeekVersion.find({ weekId: request.params.weekId }).sort({ versionNumber: -1 }).select('-snapshot');
    return { versions: versions.map((version) => ({ id: version.id, versionNumber: version.versionNumber, createdAt: version.createdAt.toISOString(), createdByName: version.createdByName })) };
  });
};
