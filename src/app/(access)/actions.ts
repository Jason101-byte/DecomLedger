'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { emailRedirect, recoveryCookie, requireUser, selectWorkspace } from '@/lib/auth';
import { readableError, requiredText, textValue, unwrap } from '@/lib/data';
import { serverClient } from '@/lib/supabase/server';

export type AuthFormStep = 'sign-in' | 'register' | 'verify-email' | 'forgot-password' | 'new-password' | 'workspace-setup';
export type AuthState = { message: string; error?: boolean };

export async function submitAccessForm(step: AuthFormStep, _state: AuthState, form: FormData): Promise<AuthState> {
  let destination: string;
  const user = step === 'workspace-setup' || step === 'new-password' ? await requireUser() : null;

  try {
    const supabase = await serverClient();
    const email = textValue(form, 'email');
    const password = form.get('password');

    switch (step) {
      case 'sign-in': {
        const { error } = await supabase.auth.signInWithPassword({ email, password: String(password ?? '') });
        if (error) throw error;
        destination = '/workspace';
        break;
      }
      case 'register': {
        if (typeof password !== 'string' || password.length < 8) throw new Error('Use at least 8 characters for your password.');
        const fullName = requiredText(form, 'full-name', 'Full name', 160);
        const result = unwrap(await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: fullName }, emailRedirectTo: await emailRedirect('/email-verified.html') },
        }));
        destination = result.session ? '/workspace' : '/verify-email';
        break;
      }
      case 'verify-email': {
        const { error } = await supabase.auth.resend({
          type: 'signup', email,
          options: { emailRedirectTo: await emailRedirect('/email-verified.html') },
        });
        if (error && error.code !== 'user_not_found') throw error;
        return { message: 'If verification is still needed, a fresh email will arrive shortly.' };
      }
      case 'forgot-password':
        unwrap(await supabase.auth.resetPasswordForEmail(email, { redirectTo: await emailRedirect('/new-password.html') }));
        destination = '/reset-sent';
        break;
      case 'workspace-setup': {
        const id = unwrap(await supabase.rpc('create_decomledger_workspace', {
          p_name: requiredText(form, 'workspace-name', 'Workspace name', 100),
        }));
        await selectWorkspace(id);
        destination = `/workspace-ready?workspace=${id}`;
        break;
      }
      case 'new-password': {
        const store = await cookies();
        if (!user || store.get(recoveryCookie)?.value !== user.id) {
          return { message: 'Request a fresh password reset link to continue.', error: true };
        }
        if (typeof password !== 'string' || password.length < 8) throw new Error('Use at least 8 characters for your password.');
        if (password !== form.get('confirm-password')) throw new Error('The passwords must match.');
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        await supabase.auth.signOut({ scope: 'local' });
        store.delete(recoveryCookie);
        destination = '/password-updated';
        break;
      }
      default:
        return { message: 'This account action is unavailable.', error: true };
    }
  } catch (error) {
    return { message: readableError(error), error: true };
  }

  redirect(destination);
}
