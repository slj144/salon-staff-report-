import { Schema, model, Types } from 'mongoose';
import type { PaymentType } from '../staff/staff.model.js';

export type AttendanceWeekState = 'DRAFT' | 'READY_FOR_REVIEW' | 'CLOSED' | 'SENT';

export interface AttendanceDayEntry {
  _id: Types.ObjectId;
  date: string;
  statusCode: string | null;
  comment: string;
  lateMinutes: number | null;
  updatedBy: Types.ObjectId | null;
  updatedAt: Date | null;
}

export interface WeeklyStaffSnapshot {
  _id: Types.ObjectId;
  staffMemberId: Types.ObjectId;
  staffNameSnapshot: string;
  roleTitleSnapshot: string;
  paymentTypeSnapshot: PaymentType;
  isTemporaryAddition: boolean;
  weeklyComment: string;
  days: AttendanceDayEntry[];
}

export interface AttendanceWeekDocument {
  _id: Types.ObjectId;
  weekStart: string;
  weekEnding: string;
  state: AttendanceWeekState;
  calculationVersion: number;
  closureVersion: number;
  closedAt: Date | null;
  closedBy: Types.ObjectId | null;
  closedByName: string;
  lastReopenedAt: Date | null;
  lastReopenedBy: Types.ObjectId | null;
  lastReopenedByName: string;
  lastReopenReason: string;
  staffRecords: WeeklyStaffSnapshot[];
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const daySchema = new Schema<AttendanceDayEntry>({
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  statusCode: { type: String, default: null, uppercase: true },
  comment: { type: String, default: '', maxlength: 1_000 },
  lateMinutes: { type: Number, default: null, min: 1, max: 1_440 },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  updatedAt: { type: Date, default: null },
});

const weeklyStaffSchema = new Schema<WeeklyStaffSnapshot>({
  staffMemberId: { type: Schema.Types.ObjectId, ref: 'StaffMember', required: true },
  staffNameSnapshot: { type: String, required: true, maxlength: 120 },
  roleTitleSnapshot: { type: String, required: true, maxlength: 120 },
  paymentTypeSnapshot: { type: String, enum: ['PAYE', 'SELF_EMPLOYED'], required: true },
  isTemporaryAddition: { type: Boolean, default: false },
  weeklyComment: { type: String, default: '', maxlength: 1_000 },
  days: { type: [daySchema], required: true },
});

const attendanceWeekSchema = new Schema<AttendanceWeekDocument>(
  {
    weekStart: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    weekEnding: { type: String, required: true, unique: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    state: { type: String, enum: ['DRAFT', 'READY_FOR_REVIEW', 'CLOSED', 'SENT'], default: 'DRAFT', index: true },
    calculationVersion: { type: Number, default: 1 },
    closureVersion: { type: Number, default: 0, required: true },
    closedAt: { type: Date, default: null },
    closedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    closedByName: { type: String, default: '', maxlength: 120 },
    lastReopenedAt: { type: Date, default: null },
    lastReopenedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    lastReopenedByName: { type: String, default: '', maxlength: 120 },
    lastReopenReason: { type: String, default: '', maxlength: 500 },
    staffRecords: { type: [weeklyStaffSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, versionKey: false },
);

export const AttendanceWeek = model<AttendanceWeekDocument>('AttendanceWeek', attendanceWeekSchema);
