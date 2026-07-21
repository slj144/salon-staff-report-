import { Types } from 'mongoose';
import { AuditEvent } from './audit-event.model.js';

interface RecordAuditEventInput {
  actorUserId: string;
  action: string;
  entityType: string;
  entityId: string;
  changes?: Record<string, unknown>;
}

export async function recordAuditEvent(input: RecordAuditEventInput): Promise<void> {
  await AuditEvent.create({
    actorUserId: new Types.ObjectId(input.actorUserId),
    action: input.action,
    entityType: input.entityType,
    entityId: new Types.ObjectId(input.entityId),
    ...(input.changes ? { changes: input.changes } : {}),
  });
}

