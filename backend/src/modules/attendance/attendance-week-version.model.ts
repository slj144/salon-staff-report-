import { Schema, model, Types } from 'mongoose';

export interface AttendanceWeekVersionDocument {
  _id: Types.ObjectId;
  weekId: Types.ObjectId;
  weekEnding: string;
  versionNumber: number;
  snapshot: Record<string, unknown>;
  createdBy: Types.ObjectId;
  createdByName: string;
  createdAt: Date;
}

const attendanceWeekVersionSchema = new Schema<AttendanceWeekVersionDocument>(
  {
    weekId: { type: Schema.Types.ObjectId, ref: 'AttendanceWeek', required: true, index: true },
    weekEnding: { type: String, required: true, index: true },
    versionNumber: { type: Number, required: true, min: 1 },
    snapshot: { type: Schema.Types.Mixed, required: true, immutable: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdByName: { type: String, required: true, maxlength: 120 },
    createdAt: { type: Date, default: Date.now, immutable: true },
  },
  { versionKey: false },
);

attendanceWeekVersionSchema.index({ weekId: 1, versionNumber: 1 }, { unique: true });

export const AttendanceWeekVersion = model<AttendanceWeekVersionDocument>('AttendanceWeekVersion', attendanceWeekVersionSchema);

