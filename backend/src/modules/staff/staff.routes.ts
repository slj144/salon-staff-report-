import type { FilterQuery } from 'mongoose';
import { Types } from 'mongoose';
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { authenticate } from '../../middleware/authenticate.js';
import { recordAuditEvent } from '../audit/audit.service.js';
import { StaffMember, type StaffMemberDocument } from './staff.model.js';
import { createStaffSchema, staffQuerySchema, updateStaffSchema } from './staff.schemas.js';

function serialiseStaff(member: StaffMemberDocument) {
  return {
    id: member._id.toString(),
    fullName: member.fullName,
    roleTitle: member.roleTitle,
    paymentType: member.paymentType,
    startDate: member.startDate,
    endDate: member.endDate ?? null,
    adminNotes: member.adminNotes ?? '',
    isActive: member.isActive,
    createdAt: member.createdAt.toISOString(),
    updatedAt: member.updatedAt.toISOString(),
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function invalidInput(reply: FastifyReply, issues?: unknown) {
  return reply.code(400).send({ code: 'INVALID_INPUT', message: 'Check the details and try again', issues });
}

function validId(id: string): boolean {
  return Types.ObjectId.isValid(id) && new Types.ObjectId(id).toString() === id;
}

export const staffRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', authenticate);

  app.get('/', async (request, reply) => {
    const parsed = staffQuerySchema.safeParse(request.query);
    if (!parsed.success) return invalidInput(reply, parsed.error.flatten().fieldErrors);

    const query: FilterQuery<StaffMemberDocument> = {};
    if (parsed.data.status !== 'all') query.isActive = parsed.data.status === 'active';
    if (parsed.data.paymentType !== 'all') query.paymentType = parsed.data.paymentType;
    if (parsed.data.search) {
      const search = new RegExp(escapeRegExp(parsed.data.search), 'i');
      query.$or = [{ fullName: search }, { roleTitle: search }];
    }

    const members = await StaffMember.find(query).sort({ isActive: -1, fullName: 1 }).limit(250);
    return { staff: members.map(serialiseStaff), total: members.length };
  });

  app.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    if (!validId(request.params.id)) return invalidInput(reply);
    const member = await StaffMember.findById(request.params.id);
    if (!member) return reply.code(404).send({ code: 'STAFF_NOT_FOUND', message: 'Staff member not found' });
    return { staffMember: serialiseStaff(member) };
  });

  app.post('/', async (request, reply) => {
    const parsed = createStaffSchema.safeParse(request.body);
    if (!parsed.success) return invalidInput(reply, parsed.error.flatten().fieldErrors);

    const member = await StaffMember.create({
      ...parsed.data,
      isActive: true,
      createdBy: new Types.ObjectId(request.authenticatedUser.id),
      updatedBy: new Types.ObjectId(request.authenticatedUser.id),
    });

    await recordAuditEvent({
      actorUserId: request.authenticatedUser.id,
      action: 'STAFF_CREATED',
      entityType: 'StaffMember',
      entityId: member.id,
      changes: { after: serialiseStaff(member) },
    });

    return reply.code(201).send({ staffMember: serialiseStaff(member) });
  });

  app.patch<{ Params: { id: string } }>('/:id', async (request, reply) => {
    if (!validId(request.params.id)) return invalidInput(reply);
    const parsed = updateStaffSchema.safeParse(request.body);
    if (!parsed.success) return invalidInput(reply, parsed.error.flatten().fieldErrors);

    const member = await StaffMember.findById(request.params.id);
    if (!member) return reply.code(404).send({ code: 'STAFF_NOT_FOUND', message: 'Staff member not found' });

    const before = serialiseStaff(member);
    const nextStartDate = parsed.data.startDate ?? member.startDate;
    const nextEndDate = parsed.data.endDate ?? member.endDate;
    if (nextEndDate && nextEndDate < nextStartDate) {
      return invalidInput(reply, { endDate: ['End date cannot be before start date'] });
    }

    member.set({
      ...parsed.data,
      updatedBy: new Types.ObjectId(request.authenticatedUser.id),
    });
    await member.save();

    await recordAuditEvent({
      actorUserId: request.authenticatedUser.id,
      action: 'STAFF_UPDATED',
      entityType: 'StaffMember',
      entityId: member.id,
      changes: { before, after: serialiseStaff(member) },
    });

    return { staffMember: serialiseStaff(member) };
  });

  app.post<{ Params: { id: string } }>('/:id/deactivate', async (request, reply) => {
    if (!validId(request.params.id)) return invalidInput(reply);
    const member = await StaffMember.findById(request.params.id);
    if (!member) return reply.code(404).send({ code: 'STAFF_NOT_FOUND', message: 'Staff member not found' });
    if (!member.isActive) return { staffMember: serialiseStaff(member) };

    member.isActive = false;
    const today = new Date().toISOString().slice(0, 10);
    member.endDate ??= today < member.startDate ? member.startDate : today;
    member.updatedBy = new Types.ObjectId(request.authenticatedUser.id) as unknown as StaffMemberDocument['updatedBy'];
    await member.save();
    await recordAuditEvent({
      actorUserId: request.authenticatedUser.id,
      action: 'STAFF_DEACTIVATED',
      entityType: 'StaffMember',
      entityId: member.id,
      changes: { isActive: { before: true, after: false }, endDate: member.endDate },
    });
    return { staffMember: serialiseStaff(member) };
  });

  app.post<{ Params: { id: string } }>('/:id/reactivate', async (request, reply) => {
    if (!validId(request.params.id)) return invalidInput(reply);
    const member = await StaffMember.findById(request.params.id);
    if (!member) return reply.code(404).send({ code: 'STAFF_NOT_FOUND', message: 'Staff member not found' });
    if (member.isActive) return { staffMember: serialiseStaff(member) };

    member.isActive = true;
    member.set('endDate', undefined);
    member.updatedBy = new Types.ObjectId(request.authenticatedUser.id) as unknown as StaffMemberDocument['updatedBy'];
    await member.save();
    await recordAuditEvent({
      actorUserId: request.authenticatedUser.id,
      action: 'STAFF_REACTIVATED',
      entityType: 'StaffMember',
      entityId: member.id,
      changes: { isActive: { before: false, after: true }, endDate: null },
    });
    return { staffMember: serialiseStaff(member) };
  });
};
