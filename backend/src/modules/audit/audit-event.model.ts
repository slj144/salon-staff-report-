import { Schema, model } from 'mongoose';

export interface AuditEventDocument {
  actorUserId: Schema.Types.ObjectId;
  action: string;
  entityType: string;
  entityId: Schema.Types.ObjectId;
  changes?: Record<string, unknown>;
  createdAt: Date;
}

const auditEventSchema = new Schema<AuditEventDocument>(
  {
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true, maxlength: 80, index: true },
    entityType: { type: String, required: true, maxlength: 80, index: true },
    entityId: { type: Schema.Types.ObjectId, required: true, index: true },
    changes: { type: Schema.Types.Mixed },
    createdAt: { type: Date, default: Date.now, immutable: true, index: true },
  },
  { versionKey: false },
);

export const AuditEvent = model<AuditEventDocument>('AuditEvent', auditEventSchema);

