import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { env } from './config/env.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { staffRoutes } from './modules/staff/staff.routes.js';
import { attendanceRoutes } from './modules/attendance/attendance.routes.js';
import { attendanceReviewRoutes } from './modules/attendance/attendance-review.routes.js';
import { reportRoutes } from './modules/reports/report.routes.js';

export async function buildApp() {
  const app = Fastify({
    logger: env.NODE_ENV !== 'test',
    trustProxy: env.NODE_ENV === 'production',
    bodyLimit: 32 * 1024,
    requestIdHeader: 'x-request-id',
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });
  await app.register(cookie);
  await app.register(cors, {
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });
  await app.register(rateLimit, {
    global: false,
    errorResponseBuilder: () => ({
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many attempts. Please wait a moment and try again.',
    }),
  });

  app.get('/api/v1/health', async () => ({ status: 'ok' }));
  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(staffRoutes, { prefix: '/api/v1/staff' });
  await app.register(attendanceRoutes, { prefix: '/api/v1' });
  await app.register(attendanceReviewRoutes, { prefix: '/api/v1' });
  await app.register(reportRoutes, { prefix: '/api/v1' });

  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, 'Unhandled request error');
    return reply.code(500).send({
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong. Please try again.',
      requestId: request.id,
    });
  });

  return app;
}
