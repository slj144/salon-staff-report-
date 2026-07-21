import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';
import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';

export interface EmailAttachment { filename: string; content: Buffer; contentType: string }
export interface SendEmailInput { deliveryId: string; to: string; cc: string[]; subject: string; body: string; attachments: EmailAttachment[] }
export interface SendEmailResult { messageId: string; localMessageRelativePath: string }

function emailStorageRoot(): string {
  return isAbsolute(env.EMAIL_STORAGE_PATH) ? env.EMAIL_STORAGE_PATH : resolve(process.cwd(), env.EMAIL_STORAGE_PATH);
}

export async function sendEmailThroughProvider(input: SendEmailInput): Promise<SendEmailResult> {
  if (env.EMAIL_PROVIDER === 'log') {
    const transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' });
    const info = await transport.sendMail({ from: env.EMAIL_FROM, to: input.to, cc: input.cc, subject: input.subject, text: input.body, attachments: input.attachments });
    const root = emailStorageRoot();
    await mkdir(root, { recursive: true });
    const filePath = resolve(root, `${input.deliveryId}.eml`);
    await writeFile(filePath, info.message as Buffer);
    return { messageId: info.messageId || `local-${randomUUID()}`, localMessageRelativePath: relative(root, filePath) };
  }

  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } } : {}),
  });
  const info = await transport.sendMail({ from: env.EMAIL_FROM, to: input.to, cc: input.cc, subject: input.subject, text: input.body, attachments: input.attachments });
  return { messageId: info.messageId, localMessageRelativePath: '' };
}

