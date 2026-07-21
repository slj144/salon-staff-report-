import argon2 from 'argon2';
import { env } from '../../config/env.js';
import { User } from '../users/user.model.js';
import { Session } from './session.model.js';
import { createSessionToken, hashSessionToken } from '../../utils/session-token.js';
import type { LoginInput } from './auth.schemas.js';

export class InvalidCredentialsError extends Error {}

export async function createAuthenticatedSession(input: LoginInput, userAgent?: string) {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');

  if (!user || !user.isActive || !(await argon2.verify(user.passwordHash, input.password))) {
    throw new InvalidCredentialsError('Invalid email or password');
  }

  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1_000);

  await Promise.all([
    Session.create({
      userId: user._id,
      tokenHash: hashSessionToken(token),
      expiresAt,
      lastSeenAt: new Date(),
      ...(userAgent ? { userAgent } : {}),
    }),
    User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } }),
  ]);

  return {
    token,
    expiresAt,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}

export async function revokeSession(token: string | undefined): Promise<void> {
  if (!token) return;
  await Session.deleteOne({ tokenHash: hashSessionToken(token) });
}

