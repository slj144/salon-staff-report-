import { Schema, model, Types } from 'mongoose';

export interface AppSettingsDocument {
  _id: Types.ObjectId;
  key: 'default';
  salonName: string;
  accountantEmail: string;
  defaultCcEmails: string[];
  emailSubjectTemplate: string;
  emailBodyTemplate: string;
  updatedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const appSettingsSchema = new Schema<AppSettingsDocument>(
  {
    key: { type: String, enum: ['default'], unique: true, default: 'default' },
    salonName: { type: String, default: 'Method Hair Salon', trim: true, maxlength: 120 },
    accountantEmail: { type: String, default: '', lowercase: true, trim: true, maxlength: 254 },
    defaultCcEmails: { type: [String], default: [] },
    emailSubjectTemplate: { type: String, default: 'Method attendance — {weekStart} to {weekEnding} — v{version}', maxlength: 200 },
    emailBodyTemplate: { type: String, default: 'Hello,\n\nPlease find attached the Method staff attendance summary for {weekStart} to {weekEnding}, version {version}.\n\nKind regards,\nMethod Hair Salon', maxlength: 5_000 },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, versionKey: false },
);

export const AppSettings = model<AppSettingsDocument>('AppSettings', appSettingsSchema);

