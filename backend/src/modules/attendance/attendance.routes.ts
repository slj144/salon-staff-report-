import { Types, type HydratedDocument } from 'mongoose';
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { authenticate } from '../../middleware/authenticate.js';
import { recordAuditEvent } from '../audit/audit.service.js';
import { StaffMember } from '../staff/staff.model.js';
import { calculateAttendanceTotals } from './attendance-calculations.js';
import { datesForWeekEnding, addDays } from './attendance-date.js';
import { AttendanceStatus, type AttendanceWeights } from './attendance-status.model.js';
import { AttendanceWeek, type AttendanceWeekDocument } from './attendance-week.model.js';
import { createWeekSchema, updateEntrySchema, updateWeeklyCommentSchema, weekEndingParamsSchema } from './attendance.schemas.js';

type AttendanceWeekHydrated = HydratedDocument<AttendanceWeekDocument>;

function invalidInput(reply: FastifyReply, issues?: unknown) {
  return reply.code(400).send({ code: 'INVALID_INPUT', message: 'Check the details and try again', issues });
}

export async function serialiseWeek(week: AttendanceWeekHydrated) {
  const statuses = await AttendanceStatus.find({ isActive: true }).sort({ sortOrder: 1 });
  const weights = new Map<string, AttendanceWeights>(statuses.map((status) => [status.code, status.weights]));
  const staff = week.staffRecords.map((record) => ({
    id: record._id.toString(),
    staffMemberId: record.staffMemberId.toString(),
    fullName: record.staffNameSnapshot,
    roleTitle: record.roleTitleSnapshot,
    paymentType: record.paymentTypeSnapshot,
    isTemporaryAddition: record.isTemporaryAddition,
    weeklyComment: record.weeklyComment,
    days: record.days.map((day) => ({
      id: day._id.toString(),
      date: day.date,
      statusCode: day.statusCode,
      comment: day.comment,
      lateMinutes: day.lateMinutes,
      updatedAt: day.updatedAt?.toISOString() ?? null,
    })),
    totals: calculateAttendanceTotals(record.days.map((day) => day.statusCode), weights),
  }));
  const completedEntries = staff.reduce((sum, record) => sum + record.days.filter((day) => day.statusCode).length, 0);
  return {
    id: week._id.toString(),
    weekStart: week.weekStart,
    weekEnding: week.weekEnding,
    state: week.state,
    calculationVersion: week.calculationVersion,
    closureVersion: week.closureVersion,
    closedAt: week.closedAt?.toISOString() ?? null,
    closedByName: week.closedByName,
    lastReopenedAt: week.lastReopenedAt?.toISOString() ?? null,
    lastReopenedByName: week.lastReopenedByName,
    lastReopenReason: week.lastReopenReason,
    staff,
    progress: { completed: completedEntries, total: staff.length * 7 },
    updatedAt: week.updatedAt.toISOString(),
  };
}

async function addNewStaffToDraftWeek(week: AttendanceWeekHydrated, actorUserId: string): Promise<number> {
  if (week.state !== 'DRAFT') return 0;
  const existingIds = new Set(week.staffRecords.map((record) => record.staffMemberId.toString()));
  const eligibleStaff = await StaffMember.find({
    _id: { $nin: [...existingIds].map((id) => new Types.ObjectId(id)) },
    startDate: { $lte: week.weekEnding },
    $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: week.weekStart } }],
  }).sort({ fullName: 1 });
  if (!eligibleStaff.length) return 0;
  const dates = datesForWeekEnding(week.weekEnding);
  week.staffRecords.push(...eligibleStaff.map((member) => ({
    _id: new Types.ObjectId(),
    staffMemberId: member._id as unknown as Types.ObjectId,
    staffNameSnapshot: member.fullName,
    roleTitleSnapshot: member.roleTitle,
    paymentTypeSnapshot: member.paymentType,
    isTemporaryAddition: false,
    weeklyComment: '',
    days: dates.map((date) => ({ _id: new Types.ObjectId(), date, statusCode: null, comment: '', lateMinutes: null, updatedBy: null, updatedAt: null })),
  })));
  week.updatedBy = new Types.ObjectId(actorUserId);
  await week.save();
  return eligibleStaff.length;
}

export const attendanceRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', authenticate);

  app.get('/attendance-statuses', async () => {
    const statuses = await AttendanceStatus.find({ isActive: true }).sort({ sortOrder: 1 });
    return { statuses: statuses.map((status) => ({ code: status.code, label: status.label, description: status.description, weights: status.weights, requiresComment: status.requiresComment, requiresLateMinutes: status.requiresLateMinutes })) };
  });

  app.post('/attendance-weeks', async (request, reply) => {
    const parsed = createWeekSchema.safeParse(request.body);
    if (!parsed.success) return invalidInput(reply, parsed.error.flatten().fieldErrors);
    const existing = await AttendanceWeek.findOne({ weekEnding: parsed.data.weekEnding });
    if (existing) {
      const addedStaff = await addNewStaffToDraftWeek(existing, request.authenticatedUser.id);
      if (addedStaff) await recordAuditEvent({ actorUserId: request.authenticatedUser.id, action: 'ATTENDANCE_WEEK_STAFF_SYNCED', entityType: 'AttendanceWeek', entityId: existing.id, changes: { addedStaff } });
      return { week: await serialiseWeek(existing), created: false };
    }

    const weekStart = addDays(parsed.data.weekEnding, -6);
    const activeStaff = await StaffMember.find({
      startDate: { $lte: parsed.data.weekEnding },
      $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: weekStart } }],
    }).sort({ fullName: 1 });
    const dates = datesForWeekEnding(parsed.data.weekEnding);
    const actor = new Types.ObjectId(request.authenticatedUser.id);

    try {
      const week = await AttendanceWeek.create({
        weekStart,
        weekEnding: parsed.data.weekEnding,
        state: 'DRAFT',
        calculationVersion: 1,
        staffRecords: activeStaff.map((member) => ({
          staffMemberId: member._id,
          staffNameSnapshot: member.fullName,
          roleTitleSnapshot: member.roleTitle,
          paymentTypeSnapshot: member.paymentType,
          isTemporaryAddition: false,
          weeklyComment: '',
          days: dates.map((date) => ({ date, statusCode: null, comment: '', lateMinutes: null, updatedBy: null, updatedAt: null })),
        })),
        createdBy: actor,
        updatedBy: actor,
      });
      await recordAuditEvent({ actorUserId: request.authenticatedUser.id, action: 'ATTENDANCE_WEEK_CREATED', entityType: 'AttendanceWeek', entityId: week.id, changes: { weekStart, weekEnding: parsed.data.weekEnding, staffCount: activeStaff.length } });
      return reply.code(201).send({ week: await serialiseWeek(week), created: true });
    } catch (error) {
      if (typeof error === 'object' && error && 'code' in error && error.code === 11000) {
        const week = await AttendanceWeek.findOne({ weekEnding: parsed.data.weekEnding });
        if (!week) throw error;
        return { week: await serialiseWeek(week), created: false };
      }
      throw error;
    }
  });

  app.get<{ Params: { weekEnding: string } }>('/attendance-weeks/:weekEnding', async (request, reply) => {
    const parsed = weekEndingParamsSchema.safeParse(request.params);
    if (!parsed.success) return invalidInput(reply, parsed.error.flatten().fieldErrors);
    const week = await AttendanceWeek.findOne({ weekEnding: parsed.data.weekEnding });
    if (!week) return reply.code(404).send({ code: 'WEEK_NOT_FOUND', message: 'Attendance week not found' });
    return { week: await serialiseWeek(week) };
  });

  app.put<{ Params: { weekId: string } }>('/attendance-weeks/:weekId/entries', async (request, reply) => {
    if (!Types.ObjectId.isValid(request.params.weekId)) return invalidInput(reply);
    const parsed = updateEntrySchema.safeParse(request.body);
    if (!parsed.success) return invalidInput(reply, parsed.error.flatten().fieldErrors);
    const week = await AttendanceWeek.findById(request.params.weekId);
    if (!week) return reply.code(404).send({ code: 'WEEK_NOT_FOUND', message: 'Attendance week not found' });
    if (week.state !== 'DRAFT') return reply.code(409).send({ code: 'WEEK_LOCKED', message: 'This week is not open for editing' });
    if (parsed.data.date < week.weekStart || parsed.data.date > week.weekEnding) return invalidInput(reply, { date: ['Date is outside this week'] });
    if (parsed.data.statusCode && !(await AttendanceStatus.exists({ code: parsed.data.statusCode, isActive: true }))) return invalidInput(reply, { statusCode: ['Unknown attendance status'] });

    const record = week.staffRecords.find((item) => item._id.toString() === parsed.data.weeklyStaffId);
    if (!record) return reply.code(404).send({ code: 'WEEKLY_STAFF_NOT_FOUND', message: 'Staff member is not part of this week' });
    const day = record.days.find((item) => item.date === parsed.data.date);
    if (!day) return reply.code(404).send({ code: 'ENTRY_NOT_FOUND', message: 'Attendance entry not found' });
    const before = { statusCode: day.statusCode, comment: day.comment, lateMinutes: day.lateMinutes };
    const actor = new Types.ObjectId(request.authenticatedUser.id);
    const changedAt = new Date();
    const result = await AttendanceWeek.updateOne(
      { _id: week._id, state: 'DRAFT' },
      {
        $set: {
          'staffRecords.$[staff].days.$[day].statusCode': parsed.data.statusCode,
          'staffRecords.$[staff].days.$[day].comment': parsed.data.comment,
          'staffRecords.$[staff].days.$[day].lateMinutes': parsed.data.lateMinutes,
          'staffRecords.$[staff].days.$[day].updatedBy': actor,
          'staffRecords.$[staff].days.$[day].updatedAt': changedAt,
          updatedBy: actor,
          updatedAt: changedAt,
        },
      },
      { arrayFilters: [{ 'staff._id': record._id }, { 'day.date': parsed.data.date }] },
    );
    if (!result.matchedCount) return reply.code(409).send({ code: 'WEEK_LOCKED', message: 'This week is not open for editing' });
    const updatedWeek = await AttendanceWeek.findById(week._id);
    if (!updatedWeek) return reply.code(404).send({ code: 'WEEK_NOT_FOUND', message: 'Attendance week not found' });
    await recordAuditEvent({ actorUserId: request.authenticatedUser.id, action: 'ATTENDANCE_ENTRY_UPDATED', entityType: 'AttendanceWeek', entityId: week.id, changes: { weeklyStaffId: record._id.toString(), date: day.date, before, after: { statusCode: parsed.data.statusCode, comment: parsed.data.comment, lateMinutes: parsed.data.lateMinutes } } });
    return { week: await serialiseWeek(updatedWeek) };
  });

  app.patch<{ Params: { weekId: string; weeklyStaffId: string } }>('/attendance-weeks/:weekId/staff/:weeklyStaffId/comment', async (request, reply) => {
    if (!Types.ObjectId.isValid(request.params.weekId) || !Types.ObjectId.isValid(request.params.weeklyStaffId)) return invalidInput(reply);
    const parsed = updateWeeklyCommentSchema.safeParse(request.body);
    if (!parsed.success) return invalidInput(reply, parsed.error.flatten().fieldErrors);
    const week = await AttendanceWeek.findById(request.params.weekId);
    if (!week) return reply.code(404).send({ code: 'WEEK_NOT_FOUND', message: 'Attendance week not found' });
    if (week.state !== 'DRAFT') return reply.code(409).send({ code: 'WEEK_LOCKED', message: 'This week is not open for editing' });
    const record = week.staffRecords.find((item) => item._id.toString() === request.params.weeklyStaffId);
    if (!record) return reply.code(404).send({ code: 'WEEKLY_STAFF_NOT_FOUND', message: 'Staff member is not part of this week' });
    const before = record.weeklyComment;
    const actor = new Types.ObjectId(request.authenticatedUser.id);
    const result = await AttendanceWeek.updateOne(
      { _id: week._id, state: 'DRAFT' },
      { $set: { 'staffRecords.$[staff].weeklyComment': parsed.data.comment, updatedBy: actor, updatedAt: new Date() } },
      { arrayFilters: [{ 'staff._id': record._id }] },
    );
    if (!result.matchedCount) return reply.code(409).send({ code: 'WEEK_LOCKED', message: 'This week is not open for editing' });
    const updatedWeek = await AttendanceWeek.findById(week._id);
    if (!updatedWeek) return reply.code(404).send({ code: 'WEEK_NOT_FOUND', message: 'Attendance week not found' });
    await recordAuditEvent({ actorUserId: request.authenticatedUser.id, action: 'ATTENDANCE_COMMENT_UPDATED', entityType: 'AttendanceWeek', entityId: week.id, changes: { weeklyStaffId: record._id.toString(), before, after: parsed.data.comment } });
    return { week: await serialiseWeek(updatedWeek) };
  });
};
