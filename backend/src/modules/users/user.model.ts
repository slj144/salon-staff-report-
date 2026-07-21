import { Schema, model } from 'mongoose';

export type UserRole = 'ADMIN' | 'MANAGER';

export interface UserDocument {
  _id: Schema.Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['ADMIN', 'MANAGER'], default: 'MANAGER', required: true },
    isActive: { type: Boolean, default: true, required: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true, versionKey: false },
);

export const User = model<UserDocument>('User', userSchema);

