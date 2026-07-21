import type { FastifyReply, FastifyRequest } from 'fastify';
import { Session } from '../modules/auth/session.model.js';
import { User } from '../modules/users/user.model.js';
import { hashSessionToken } from '../utils/session-token.js';

declare module 'fastify' {
  interface FastifyRequest {
    authenticatedUser: { id: string; name: string; email: string; role: 'ADMIN' | 'MANAGER' };
  }
}

export async function authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const token = request.cookies.method_session;

  if (!token) {
    return reply.code(401).send({ code: 'UNAUTHENTICATED', message: 'Authentication required' });
  }

  const session = await Session.findOne({
    tokenHash: hashSessionToken(token),
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    reply.clearCookie('method_session', { path: '/' });
    return reply.code(401).send({ code: 'UNAUTHENTICATED', message: 'Authentication required' });
  }

  const user = await User.findOne({ _id: session.userId, isActive: true });

  if (!user) {
    await Session.deleteOne({ _id: session._id });
    reply.clearCookie('method_session', { path: '/' });
    return reply.code(401).send({ code: 'UNAUTHENTICATED', message: 'Authentication required' });
  }

  request.authenticatedUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const fiveMinutesAgo = Date.now() - 5 * 60 * 1_000;
  if (session.lastSeenAt.getTime() < fiveMinutesAgo) {
    void Session.updateOne({ _id: session._id }, { $set: { lastSeenAt: new Date() } });
  }
}

