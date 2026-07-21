import { Types } from 'mongoose';
import type { FastifyPluginAsync } from 'fastify';
import { env } from '../../config/env.js';
import { authenticate } from '../../middleware/authenticate.js';
import { recordAuditEvent } from '../audit/audit.service.js';
import { updateSettingsSchema } from './settings.schemas.js';
import { getOrCreateSettings } from './settings.service.js';

function serialise(settings: Awaited<ReturnType<typeof getOrCreateSettings>>) {
  return {
    salonName: settings.salonName,
    accountantEmail: settings.accountantEmail,
    defaultCcEmails: settings.defaultCcEmails,
    emailSubjectTemplate: settings.emailSubjectTemplate,
    emailBodyTemplate: settings.emailBodyTemplate,
    emailProvider: env.EMAIL_PROVIDER === 'log' ? 'LOCAL_PREVIEW' : 'SMTP',
    emailFrom: env.EMAIL_FROM,
    updatedAt: settings.updatedAt.toISOString(),
  };
}

export const settingsRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', authenticate);
  app.get('/settings', async () => ({ settings: serialise(await getOrCreateSettings()) }));
  app.patch('/settings', async (request, reply) => {
    if (request.authenticatedUser.role !== 'ADMIN') return reply.code(403).send({ code: 'FORBIDDEN', message: 'Administrator access required' });
    const parsed = updateSettingsSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ code: 'INVALID_INPUT', message: 'Check the settings and try again', issues: parsed.error.flatten().fieldErrors });
    const before = serialise(await getOrCreateSettings());
    const settings = await (await getOrCreateSettings()).set({ ...parsed.data, updatedBy: new Types.ObjectId(request.authenticatedUser.id) }).save();
    await recordAuditEvent({ actorUserId: request.authenticatedUser.id, action: 'APP_SETTINGS_UPDATED', entityType: 'AppSettings', entityId: settings.id, changes: { before, after: serialise(settings) } });
    return { settings: serialise(settings) };
  });
};

