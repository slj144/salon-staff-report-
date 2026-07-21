import { Schema, model } from 'mongoose';

export type PaymentType = 'PAYE' | 'SELF_EMPLOYED';

export interface StaffMemberDocument {
  _id: Schema.Types.ObjectId;
  fullName: string;
  roleTitle: string;
  paymentType: PaymentType;
  startDate: string;
  endDate?: string;
  adminNotes?: string;
  isActive: boolean;
  createdBy: Schema.Types.ObjectId;
  updatedBy: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

const staffMemberSchema = new Schema<StaffMemberDocument>(
  {
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120, index: true },
    roleTitle: { type: String, required: true, trim: true, minlength: 2, maxlength: 120, index: true },
    paymentType: { type: String, enum: ['PAYE', 'SELF_EMPLOYED'], required: true, index: true },
    startDate: { type: String, required: true, match: isoDatePattern },
    endDate: { type: String, match: isoDatePattern },
    adminNotes: { type: String, trim: true, maxlength: 1_000 },
    isActive: { type: Boolean, default: true, required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, versionKey: false },
);

staffMemberSchema.index({ isActive: 1, paymentType: 1, fullName: 1 });

export const StaffMember = model<StaffMemberDocument>('StaffMember', staffMemberSchema);

