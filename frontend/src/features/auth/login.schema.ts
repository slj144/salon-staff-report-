import { z } from 'zod';

export const loginFormSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password').max(128, 'Password is too long'),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

