import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { recoveryCookie, requireUser } from '@/lib/auth';
import { uuid } from '@/lib/data';
import { hasSupabase } from '@/lib/supabase/config';
import { serverClient } from '@/lib/supabase/server';
import { AccessForm } from '../access-form';
import type { AuthFormStep } from '../actions';

const screens = {
  'sign-in': ['Sign in', 'Open your DecomLedger assurance workspace.'],
  register: ['Create an account', 'Start reviewing abandonment funding and its source evidence in one workspace.'],
  'verify-email': ['Check your inbox', 'Open the verification email in the browser where you requested it.'],
  'email-verified': ['Email verified', 'Your work email is verified. Continue to your workspace.'],
  'workspace-setup': ['Set up your workspace', 'Give your team’s assurance workspace a name.'],
  'workspace-ready': ['Your workspace is ready', 'Open your workspace to add an obligation or import a funding schedule.'],
  'forgot-password': ['Reset your password', 'Enter the work email you use for DecomLedger.'],
  'reset-sent': ['Check for a reset link', 'If an account exists for that address, open the reset email in the browser where you requested it.'],
  'new-password': ['Choose a new password', 'Enter and confirm a new password for your account.'],
  'password-updated': ['Password updated', 'Sign in with your new password.'],
  'link-expired': ['This link has expired', 'Request a fresh link and open it in the browser where you requested it.'],
} as const;

type Step = keyof typeof screens;
type Props = {
  params: Promise<{ step: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

function isStep(value: string): value is Step {
  return Object.hasOwn(screens, value);
}

const forms = new Set<Step>(['sign-in', 'register', 'verify-email', 'workspace-setup', 'forgot-password', 'new-password']);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { step } = await params;
  if (!isStep(step)) return {};
  return { title: screens[step][0], robots: { index: false, follow: false } };
}

export default async function AccessPage({ params, searchParams }: Props) {
  const { step } = await params;
  if (!isStep(step)) notFound();
  const query = await searchParams;
  let workspaceName: string | undefined;

  if (step === 'email-verified') await requireUser('/link-expired');
  if (step === 'new-password') {
    const user = await requireUser('/link-expired?flow=reset');
    const store = await cookies();
    if (store.get(recoveryCookie)?.value !== user.id) redirect('/link-expired?flow=reset');
  }
  if (step === 'workspace-setup') await requireUser();
  if (step === 'workspace-ready') {
    await requireUser();
    if (typeof query.workspace !== 'string' || !uuid.test(query.workspace)) redirect('/workspace');
    const supabase = await serverClient();
    const { data, error } = await supabase.from('workspaces').select('name').eq('id', query.workspace).maybeSingle();
    if (error) throw error;
    if (!data) redirect('/workspace');
    workspaceName = data.name;
  }

  const [title, description] = screens[step];
  const signIn = <Link className="text-link" href="/sign-in">Back to sign in</Link>;
  const links = {
    'sign-in': <p>New to DecomLedger? <Link className="text-link" href="/register">Create an account</Link></p>,
    register: <p>Already have an account? <Link className="text-link" href="/sign-in">Sign in</Link></p>,
    'verify-email': <p>Wrong address? <Link className="text-link" href="/register">Change email</Link></p>,
    'forgot-password': signIn,
    'reset-sent': <p>Wrong address? <Link className="text-link" href="/forgot-password">Try another email</Link></p>,
    'link-expired': signIn,
  } as Partial<Record<Step, React.ReactNode>>;
  const followUp = {
    'email-verified': ['/workspace', 'Continue to workspace'],
    'workspace-ready': ['/workspace', 'Open assurance overview'],
    'reset-sent': ['/sign-in', 'Return to sign in'],
    'password-updated': ['/sign-in', 'Return to sign in'],
    'link-expired': [query.flow === 'reset' ? '/forgot-password' : '/verify-email', 'Request a new link'],
  } as Partial<Record<Step, [string, string]>>;
  const next = followUp[step];

  return (
    <>
      <h1 className="text-[clamp(2rem,4.6vw,2.875rem)] leading-[1.05] font-semibold tracking-[-.045em]">{title}</h1>
      <p className="mt-3 mb-6 text-[1.0625rem] text-muted">{description}</p>
      {forms.has(step) && <AccessForm step={step as AuthFormStep} configured={hasSupabase} />}
      {workspaceName && <dl className="panel mb-4 gap-0"><dt className="text-xs text-muted">Workspace</dt><dd className="font-semibold wrap-anywhere">{workspaceName}</dd></dl>}
      {next && <Link href={next[0]} className="action action-primary public-action w-full">{next[1]}</Link>}
      {step === 'sign-in' && <a href="/demo/overview.html" className="action public-action mt-2.5 w-full">Open the demo workspace</a>}
      {links[step] && <div className="mt-4 text-sm text-muted">{links[step]}</div>}
    </>
  );
}
