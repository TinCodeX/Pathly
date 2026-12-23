'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { buildApiUrl, isApiErrorResponse } from '@/lib/api';

type FieldErrors = Record<string, string[]>;

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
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
    if (fullName.trim().length < 2) {
      nextFieldErrors.fullName = ['Full name must be at least 2 characters long.'];
    }
    if (!email.trim()) {
      nextFieldErrors.email = ['Email is required.'];
    }
    if (password.length < 8) {
      nextFieldErrors.password = ['Password must be at least 8 characters long.'];
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(buildApiUrl('/auth/register'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        if (isApiErrorResponse(payload)) {
          setFormError(payload.error.message);
          setRequestId(payload.error.requestId);
          setFieldErrors(payload.error.fields ?? {});
        } else {
          setFormError('Unable to create your account right now. Please try again.');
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
      <section className="auth-card" aria-labelledby="register-heading">
        <h1 id="register-heading" className="auth-card__title">
          Create your Pathly account
        </h1>
        <p className="auth-card__subtitle">
          Start exploring tech fields and tracking your roadmap progress.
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
            <label htmlFor="register-name" className="field__label">
              Full name
            </label>
            <input
              id="register-name"
              name="fullName"
              type="text"
              autoComplete="name"
              className="field__input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.fullName?.length)}
              required
            />
            {fieldErrors.fullName?.[0] ? (
              <p className="field__error">{fieldErrors.fullName[0]}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="register-email" className="field__label">
              Email
            </label>
            <input
              id="register-email"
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
            <label htmlFor="register-password" className="field__label">
              Password
            </label>
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              className="field__input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password?.length)}
              minLength={8}
              required
            />
            {fieldErrors.password?.[0] ? (
              <p className="field__error">{fieldErrors.password[0]}</p>
            ) : (
              <p className="field__hint">Use at least 8 characters.</p>
            )}
          </div>

          <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-card__footer">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </section>
    </div>
  );
}
