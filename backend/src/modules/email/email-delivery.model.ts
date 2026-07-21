import { Schema, model, Types } from 'mongoose';

export type EmailDeliveryStatus = 'PENDING' | 'SENT' | 'FAILED';

export interface EmailDeliveryDocument {
  _id: Types.ObjectId;
  reportId: Types.ObjectId;
  clientRequestId: string;
  to: string;
  cc: string[];
  subject: string;
  body: string;
  attachments: Array<{ filename: string; hash: string; size: number }>;
  provider: 'log' | 'smtp';
  providerMessageId: string;
  localMessageRelativePath: string;
  status: EmailDeliveryStatus;
  errorMessage: string;
  sentBy: Types.ObjectId;
  sentByName: string;
  sentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const emailDeliverySchema = new Schema<EmailDeliveryDocument>(
  {
    reportId: { type: Schema.Types.ObjectId, ref: 'PayrollReport', required: true, index: true },
    clientRequestId: { type: String, required: true, unique: true },
    to: { type: String, required: true, lowercase: true, trim: true },
    cc: { type: [String], default: [] },
    subject: { type: String, required: true, maxlength: 200 },
    body: { type: String, required: true, maxlength: 5_000 },
    attachments: { type: [{ filename: String, hash: String, size: Number, _id: false }], default: [] },
    provider: { type: String, enum: ['log', 'smtp'], required: true },
    providerMessageId: { type: String, default: '', maxlength: 500 },
    localMessageRelativePath: { type: String, default: '', maxlength: 1_000 },
    status: { type: String, enum: ['PENDING', 'SENT', 'FAILED'], required: true, index: true },
    errorMessage: { type: String, default: '', maxlength: 240 },
    sentBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sentByName: { type: String, required: true, maxlength: 120 },
    sentAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

emailDeliverySchema.index({ reportId: 1, createdAt: -1 });

export const EmailDelivery = model<EmailDeliveryDocument>('EmailDelivery', emailDeliverySchema);

