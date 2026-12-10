'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { submitAccessForm, type AuthFormStep } from './actions';

const submitLabels = {
  'sign-in': 'Sign in',
  register: 'Create account',
  'verify-email': 'Resend verification email',
  'forgot-password': 'Send reset link',
  'new-password': 'Update password',
  'workspace-setup': 'Create workspace',
} satisfies Record<AuthFormStep, string>;

function PasswordField({ name, label, existing = false, hint = false }: {
  name: string; label: string; existing?: boolean; hint?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid gap-1.5">
      <label htmlFor={name} className="text-sm font-medium">{label}</label>
      <div className="relative">
        <input
          className="form-control min-h-12 w-full pr-20" required id={name} name={name}
          type={visible ? 'text' : 'password'} autoComplete={existing ? 'current-password' : 'new-password'}
          minLength={existing ? undefined : 8} aria-describedby={hint ? `${name}-hint` : undefined}
        />
        <button
          type="button" className="absolute inset-y-1 right-1 min-w-16 rounded px-2 text-sm font-semibold text-copper"
          onClick={() => setVisible(!visible)} aria-pressed={visible} aria-controls={name}
          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint && <p id={`${name}-hint`} className="text-xs text-muted">Use 8 or more characters.</p>}
    </div>
  );
}

export function AccessForm({ step, configured }: { step: AuthFormStep; configured: boolean }) {
  const [state, formAction, pending] = useActionState(submitAccessForm.bind(null, step), { message: '' });
  return (
    <form action={formAction} className="grid gap-3.5" aria-busy={pending}>
      {step === 'register' && (
        <label className="form-field">Full name
          <input className="form-control min-h-12" name="full-name" type="text" autoComplete="name" maxLength={160} required />
        </label>
      )}
      {step !== 'workspace-setup' && step !== 'new-password' && (
        <label className="form-field">Work email
          <input className="form-control min-h-12" name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
      )}
      {(step === 'sign-in' || step === 'register' || step === 'new-password') && (
        <PasswordField name="password" label={step === 'new-password' ? 'New password' : 'Password'} existing={step === 'sign-in'} hint={step !== 'sign-in'} />
      )}
      {step === 'new-password' && <PasswordField name="confirm-password" label="Confirm password" />}
      {step === 'sign-in' && <Link className="text-link justify-self-end text-sm" href="/forgot-password">Forgot password?</Link>}
      {step === 'workspace-setup' && (
        <label className="form-field">Workspace name
          <input className="form-control min-h-12" name="workspace-name" autoComplete="organization" maxLength={100} placeholder="e.g. Field A-01 Assurance" required />
        </label>
      )}
      {!configured && <p role="status" className="text-sm text-danger">Connect Supabase to use live accounts.</p>}
      {state.message && <p role={state.error ? 'alert' : 'status'} className={`text-sm ${state.error ? 'text-danger' : 'text-muted'}`}>{state.message}</p>}
      <button type="submit" className="action action-primary public-action w-full" disabled={pending || !configured}>
        {pending ? 'Please wait…' : submitLabels[step]}
      </button>
    </form>
  );
}
