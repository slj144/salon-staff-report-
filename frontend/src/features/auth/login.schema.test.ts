import { describe, expect, it } from 'vitest';
import { loginFormSchema } from './login.schema';

describe('loginFormSchema', () => {
  it('accepts complete credentials', () => {
    expect(loginFormSchema.safeParse({ email: 'manager@method.co.uk', password: 'a-password' }).success).toBe(true);
  });

  it('returns validation errors for empty values', () => {
    expect(loginFormSchema.safeParse({ email: '', password: '' }).success).toBe(false);
  });
});

