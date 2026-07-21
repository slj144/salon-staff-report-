import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ApiError, authApi } from '../../lib/api';
import type { AuthenticatedUser } from '../../types';
import { MethodMark } from '../../components/MethodMark';
import { loginFormSchema, type LoginFormValues } from './login.schema';

interface LoginPageProps {
  onAuthenticated: (user: AuthenticatedUser) => void;
}

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    try {
      const response = await authApi.login(values);
      onAuthenticated(response.user);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'TOO_MANY_REQUESTS') {
        setServerError('Too many sign-in attempts. Please wait a minute and try again.');
      } else if (error instanceof ApiError && error.code === 'NETWORK_ERROR') {
        setServerError(error.message);
      } else {
        setServerError('The email or password is incorrect. Please try again.');
      }
    }
  }

  return (
    <main className="login-shell">
      <section className="login-brand" aria-label="Method brand introduction">
        <MethodMark inverse />
        <div className="login-brand__statement">
          <p className="eyebrow">BUILT ON STANDARDS</p>
          <h1>A clear way to keep the week in order.</h1>
          <p>Attendance, reviewed and ready for payroll — with the same care you bring to the salon.</p>
        </div>
        <p className="login-brand__footer">METHOD HAIR SALON · INTERNAL SYSTEM</p>
      </section>

      <section className="login-panel">
        <div className="login-panel__mobile-brand">
          <MethodMark compact />
        </div>

        <div className="login-card">
          <div className="login-card__heading">
            <div className="login-card__icon" aria-hidden="true">
              <LockKeyhole size={19} strokeWidth={1.8} />
            </div>
            <p className="eyebrow">SECURE ACCESS</p>
            <h2>Welcome back</h2>
            <p>Sign in to manage this week’s staff attendance.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            {serverError && (
              <div className="form-alert" role="alert">
                {serverError}
              </div>
            )}

            <div className="field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                placeholder="you@methodhair.co.uk"
                {...register('email')}
              />
              {errors.email && <p id="email-error" className="field__error">{errors.email.message}</p>}
            </div>

            <div className="field">
              <div className="field__label-row">
                <label htmlFor="password">Password</label>
                <span>Case sensitive</span>
              </div>
              <div className="password-input">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  placeholder="Enter your password"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {errors.password && <p id="password-error" className="field__error">{errors.password.message}</p>}
            </div>

            <button className="sign-in-button" type="submit" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Signing in…' : 'Sign in securely'}</span>
              {!isSubmitting && <ArrowRight size={19} aria-hidden="true" />}
            </button>
          </form>

          <div className="login-help">
            <ShieldCheck size={18} aria-hidden="true" />
            <p>
              Your access is protected. If you cannot sign in, contact your system administrator.
            </p>
          </div>
        </div>

        <p className="login-panel__footer">© {new Date().getFullYear()} Method Hair Salon</p>
      </section>
    </main>
  );
}

