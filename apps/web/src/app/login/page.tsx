'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { buildApiUrl, isApiErrorResponse } from '@/lib/api';

type FieldErrors = Record<string, string[]>;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setRequestId(null);
    setFieldErrors({});

    const nextFieldErrors: FieldErrors = {};
    if (!email.trim()) {
      nextFieldErrors.email = ['Email is required.'];
    }
    if (!password) {
      nextFieldErrors.password = ['Password is required.'];
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(buildApiUrl('/auth/login'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        if (isApiErrorResponse(payload)) {
          setFormError(payload.error.message);
          setRequestId(payload.error.requestId);
          setFieldErrors(payload.error.fields ?? {});
        } else {
          setFormError('Unable to sign in right now. Please try again.');
        }
        return;
      }

      router.push('/');
      router.refresh();
    } catch {
      setFormError('Could not reach the Pathly API. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <section className="auth-card" aria-labelledby="login-heading">
        <h1 id="login-heading" className="auth-card__title">
          Sign in to Pathly
        </h1>
        <p className="auth-card__subtitle">
          Continue your learning roadmaps and saved resources.
        </p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {formError ? (
            <div className="form-alert form-alert--error" role="alert">
              <div>{formError}</div>
              {requestId ? (
                <div className="form-alert__meta">
                  Reference ID: <code>{requestId}</code>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="field">
            <label htmlFor="login-email" className="field__label">
              Email
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              className="field__input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email?.length)}
              required
            />
            {fieldErrors.email?.[0] ? (
              <p className="field__error">{fieldErrors.email[0]}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="login-password" className="field__label">
              Password
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              className="field__input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password?.length)}
              required
            />
            {fieldErrors.password?.[0] ? (
              <p className="field__error">{fieldErrors.password[0]}</p>
            ) : null}
          </div>

          <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="auth-card__footer">
          Don&apos;t have an account? <Link href="/register">Create one</Link>
        </p>
      </section>
    </div>
  );
}
