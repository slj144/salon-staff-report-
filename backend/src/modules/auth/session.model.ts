import { Schema, model } from 'mongoose';

export interface SessionDocument {
  _id: Schema.Types.ObjectId;
  userId: Schema.Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  lastSeenAt: Date;
  userAgent?: string;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<SessionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    lastSeenAt: { type: Date, required: true },
    userAgent: { type: String, maxlength: 512 },
  },
  { timestamps: true, versionKey: false },
);

export const Session = model<SessionDocument>('Session', sessionSchema);

