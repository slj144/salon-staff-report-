import argon2 from 'argon2';
import { z } from 'zod';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../modules/users/user.model.js';

const inputSchema = z.object({
  ADMIN_NAME: z.string().trim().min(2).max(120),
  ADMIN_EMAIL: z.string().trim().email().transform((value) => value.toLowerCase()),
  ADMIN_PASSWORD: z.string().min(12).max(128),
});

const input = inputSchema.safeParse(process.env);

if (!input.success) {
  console.error('Set valid ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (minimum 12 characters).');
  process.exit(1);
}

try {
  await connectDatabase();
  const existing = await User.exists({ email: input.data.ADMIN_EMAIL });

  if (existing) {
    console.error('An account with this email already exists. No changes were made.');
    process.exitCode = 1;
  } else {
    const passwordHash = await argon2.hash(input.data.ADMIN_PASSWORD, { type: argon2.argon2id });
    await User.create({
      name: input.data.ADMIN_NAME,
      email: input.data.ADMIN_EMAIL,
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    });
    console.info('Administrator account created.');
  }
} finally {
  await disconnectDatabase();
}

