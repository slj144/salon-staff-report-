import { describe, expect, it } from 'vitest';
import { loginSchema } from '../src/modules/auth/auth.schemas.js';

describe('loginSchema', () => {
  it('normalises a valid email', () => {
    const result = loginSchema.parse({ email: ' Manager@Example.COM ', password: 'correct-horse' });
    expect(result.email).toBe('manager@example.com');
  });

  it('rejects malformed credentials', () => {
    expect(loginSchema.safeParse({ email: 'not-an-email', password: 'short' }).success).toBe(false);
  });
});

