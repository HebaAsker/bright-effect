import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router-dom';
import type { TFunction } from 'i18next';
import { z } from 'zod';
import { Card, CardBody } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Field } from '../../components/ui/field';
import { Alert } from '../../components/ui/alert';
import { useAuth } from '../../features/auth/use-auth';
import { applyServerErrors, messageFor } from '../../lib/errors';
import { ApiError } from '../../api/httpClient';

function createLoginSchema(t: TFunction) {
  return z.object({
    email: z
      .string()
      .trim()
      .min(3, t('validation.required'))
      .max(160, t('validation.maxLength', { max: 160 }))
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, t('validation.email')),
    password: z.string().min(1, t('validation.required')).max(200),
  });
}

type LoginValues = z.infer<ReturnType<typeof createLoginSchema>>;

export function LoginPage() {
  const { t } = useTranslation();
  const { status, signIn, isSigningIn } = useAuth();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState(false);

  const schema = createLoginSchema(t);
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const from = (location.state as { from?: string } | null)?.from ?? '/admin';

  if (status === 'authenticated') {
    return <Navigate to={from} replace />;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await signIn(values.email, values.password);
    } catch (error) {
      const unplaced = applyServerErrors(
        error,
        (path, message) => form.setError(path as keyof LoginValues, { message }),
        ['email', 'password'],
      );
      if (error instanceof ApiError && error.code === 'RATE_LIMITED') {
        setRateLimited(true);
      }
      setFormError(unplaced.length > 0 ? unplaced.join(' · ') : messageFor(error, t));
    }
  });

  return (
    <Card>
      <CardBody className="p-6">
        <h1 className="text-lg font-semibold text-slate-900">{t('admin.signInTitle')}</h1>
        <p className="mt-1 mb-5 text-sm text-slate-500">{t('admin.signInSubtitle')}</p>

        {formError ? (
          <Alert tone="error" className="mb-4">
            {formError}
          </Alert>
        ) : null}

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field
            label={t('admin.email')}
            htmlFor="email"
            required
            error={form.formState.errors.email?.message}
          >
            <Input
              id="email"
              type="email"
              autoComplete="username"
              dir="ltr"
              invalid={Boolean(form.formState.errors.email)}
              {...form.register('email')}
            />
          </Field>

          <Field
            label={t('admin.password')}
            htmlFor="password"
            required
            error={form.formState.errors.password?.message}
          >
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              dir="ltr"
              invalid={Boolean(form.formState.errors.password)}
              {...form.register('password')}
            />
          </Field>

          <Button
            type="submit"
            className="w-full"
            loading={isSigningIn}
            disabled={rateLimited}
          >
            {t('admin.signIn')}
          </Button>

          {rateLimited ? (
            <p className="text-center text-xs text-amber-700">{t('errors.rateLimited')}</p>
          ) : null}
        </form>
      </CardBody>
    </Card>
  );
}
