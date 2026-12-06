import { Button, Field, PasswordInput, TextInput } from '@balloons/ui';

import { WebApiClientError } from '@balloons/web-api-client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';

import { useAuth } from '../auth/AuthContext.js';

const loginSchema = z.object({
  username: z.string().min(1, 'Required'),
  password: z.string().min(1, 'Required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: 'admin', password: 'admin' },
  });

  if (isAuthenticated) {
    return <Navigate to="/konks" replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await login(values.username, values.password);
      const from =
        location.state &&
        typeof location.state === 'object' &&
        location.state !== null &&
        'from' in location.state &&
        typeof (location.state as { from: unknown }).from === 'string'
          ? (location.state as { from: string }).from
          : '/konks';
      void navigate(from === '/login' ? '/konks' : from, { replace: true });
    } catch (err) {
      if (err instanceof WebApiClientError) {
        setError(err.message);
      } else {
        setError('Login failed');
      }
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={onSubmit} className="bb-panel w-full max-w-sm space-y-4 rounded-2xl p-6">
        <div>
          <p className="text-[11px] font-medium tracking-[0.16em] text-accent uppercase">
            balloons
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">Slices</h1>
          <p className="mt-1 text-sm text-muted">Sign in to the operations desk.</p>
        </div>

        <Field label="Username">
          <TextInput autoComplete="username" {...register('username')} />
          {errors.username ? (
            <span className="text-xs text-danger">{errors.username.message}</span>
          ) : null}
        </Field>

        <Field label="Password">
          <PasswordInput autoComplete="current-password" {...register('password')} />
          {errors.password ? (
            <span className="text-xs text-danger">{errors.password.message}</span>
          ) : null}
        </Field>

        {error ? <p className="text-sm text-danger">{error}</p> : null}

        <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </div>
  );
}
