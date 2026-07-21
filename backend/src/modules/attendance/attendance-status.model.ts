import { Schema, model } from 'mongoose';

export interface AttendanceWeights {
  worked: number;
  sick: number;
  holiday: number;
  training: number;
  unpaid: number;
  late: number;
  awol: number;
}

export interface AttendanceStatusDocument {
  _id: Schema.Types.ObjectId;
  code: string;
  label: string;
  description: string;
  weights: AttendanceWeights;
  requiresComment: boolean;
  requiresLateMinutes: boolean;
  sortOrder: number;
  isActive: boolean;
  calculationVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const weightsSchema = new Schema<AttendanceWeights>(
  {
    worked: { type: Number, required: true, min: 0, max: 1 },
    sick: { type: Number, required: true, min: 0, max: 1 },
    holiday: { type: Number, required: true, min: 0, max: 1 },
    training: { type: Number, required: true, min: 0, max: 1 },
    unpaid: { type: Number, required: true, min: 0, max: 1 },
    late: { type: Number, required: true, min: 0, max: 1 },
    awol: { type: Number, required: true, min: 0, max: 1 },
  },
  { _id: false },
);

const attendanceStatusSchema = new Schema<AttendanceStatusDocument>(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 4 },
    label: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, required: true, trim: true, maxlength: 240 },
    weights: { type: weightsSchema, required: true },
    requiresComment: { type: Boolean, default: false },
    requiresLateMinutes: { type: Boolean, default: false },
    sortOrder: { type: Number, required: true },
    isActive: { type: Boolean, default: true, index: true },
    calculationVersion: { type: Number, default: 1, required: true },
  },
  { timestamps: true, versionKey: false },
);

export const AttendanceStatus = model<AttendanceStatusDocument>('AttendanceStatus', attendanceStatusSchema);

