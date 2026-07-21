import type { FastifyPluginAsync } from 'fastify';
import { env } from '../../config/env.js';
import { authenticate } from '../../middleware/authenticate.js';
import { createAuthenticatedSession, InvalidCredentialsError, revokeSession } from './auth.service.js';
import { loginSchema } from './auth.schemas.js';

const cookieOptions = {
  path: '/',
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: env.COOKIE_SECURE,
};

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    '/login',
    {
      config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const parsed = loginSchema.safeParse(request.body);

      if (!parsed.success) {
        return reply.code(400).send({ code: 'INVALID_INPUT', message: 'Check the details and try again' });
      }

      try {
        const session = await createAuthenticatedSession(parsed.data, request.headers['user-agent']);

        reply.setCookie('method_session', session.token, {
          ...cookieOptions,
          expires: session.expiresAt,
        });

        return reply.send({ user: session.user });
      } catch (error) {
        if (error instanceof InvalidCredentialsError) {
          return reply.code(401).send({ code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' });
        }
        throw error;
      }
    },
  );

  app.post('/logout', async (request, reply) => {
    await revokeSession(request.cookies.method_session);
    reply.clearCookie('method_session', cookieOptions);
    return reply.code(204).send();
  });

  app.get('/me', { preHandler: authenticate }, async (request) => ({ user: request.authenticatedUser }));
};

