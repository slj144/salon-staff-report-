import { Schema, model, Types } from 'mongoose';

export type PayrollReportStatus = 'GENERATING' | 'READY' | 'FAILED';

export interface PayrollReportDocument {
  _id: Types.ObjectId;
  weekId: Types.ObjectId;
  weekVersionId: Types.ObjectId;
  weekStart: string;
  weekEnding: string;
  versionNumber: number;
  status: PayrollReportStatus;
  pdfRelativePath: string;
  excelRelativePath: string;
  pdfHash: string;
  excelHash: string;
  pdfSize: number;
  excelSize: number;
  generatedBy: Types.ObjectId;
  generatedByName: string;
  generatedAt: Date | null;
  errorMessage: string;
  createdAt: Date;
  updatedAt: Date;
}

const payrollReportSchema = new Schema<PayrollReportDocument>(
  {
    weekId: { type: Schema.Types.ObjectId, ref: 'AttendanceWeek', required: true, index: true },
    weekVersionId: { type: Schema.Types.ObjectId, ref: 'AttendanceWeekVersion', required: true, unique: true },
    weekStart: { type: String, required: true },
    weekEnding: { type: String, required: true, index: true },
    versionNumber: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ['GENERATING', 'READY', 'FAILED'], required: true, index: true },
    pdfRelativePath: { type: String, default: '' },
    excelRelativePath: { type: String, default: '' },
    pdfHash: { type: String, default: '' },
    excelHash: { type: String, default: '' },
    pdfSize: { type: Number, default: 0 },
    excelSize: { type: Number, default: 0 },
    generatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    generatedByName: { type: String, required: true, maxlength: 120 },
    generatedAt: { type: Date, default: null },
    errorMessage: { type: String, default: '', maxlength: 240 },
  },
  { timestamps: true, versionKey: false },
);

payrollReportSchema.index({ weekEnding: -1, versionNumber: -1 });

export const PayrollReport = model<PayrollReportDocument>('PayrollReport', payrollReportSchema);

