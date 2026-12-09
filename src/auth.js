import { supabase, unwrap, currentUser, urlFor, readableError } from './client.js';

const step = document.body.dataset.step;
const status = document.querySelector('#auth-status');
const form = document.querySelector('main form');
const controls = document.querySelectorAll('[data-submit]');
const params = new URLSearchParams(location.search);
const callbackError = params.has('error') || new URLSearchParams(location.hash.slice(1)).has('error');
const recovery = step === 'new-password';
const value = id => document.getElementById(id).value;
const redirect = href => location.replace(href);

function showStatus(message, error = false) {
  status.textContent = message;
  status.toggleAttribute('data-error', error);
}

function revealScreen() {
  document.querySelectorAll('[data-auth-content]').forEach(node => { node.hidden = false; });
  showStatus('');
}

for (const button of document.querySelectorAll('[data-password]')) {
  button.addEventListener('click', () => {
    const field = document.getElementById(button.dataset.password);
    const reveal = field.type === 'password';
    field.type = reveal ? 'text' : 'password';
    button.textContent = reveal ? 'Hide' : 'Show';
    const label = document.querySelector('label[for="' + field.id + '"]').textContent;
    button.setAttribute('aria-pressed', String(reveal));
    button.setAttribute('aria-label', (reveal ? 'Hide ' : 'Show ') + label.toLowerCase());
  });
}

if (step === 'link-expired') {
  document.querySelector('main .button-primary').href =
    params.get('flow') === 'reset' ? 'forgot-password.html' : 'verify-email.html';
}

async function initialize() {
  if (!supabase) {
    controls.forEach(button => { button.disabled = true; });
    showStatus('The live account connection is pending. You can still open the sample workspace from the landing page.', true);
    return;
  }
  if (callbackError) {
    redirect(recovery ? 'link-expired.html?flow=reset' : 'link-expired.html');
    return;
  }
  if (document.querySelector('[data-auth-content]')) {
    const user = await currentUser();
    if (!user) {
      redirect(recovery ? 'link-expired.html?flow=reset' : step === 'email-verified' ? 'link-expired.html' : 'sign-in.html');
      return;
    }
    if (step === 'email-verified' && !user.email_confirmed_at) {
      redirect('verify-email.html');
      return;
    }
    if (step === 'workspace-ready') {
      const id = params.get('workspace');
      if (!id) {
        redirect('workspace.html');
        return;
      }
      const workspace = unwrap(await supabase.from('workspaces').select('name').eq('id', id).maybeSingle());
      if (!workspace) {
        redirect('workspace.html');
        return;
      }
      document.querySelector('#workspace-display').textContent = workspace.name;
    }
    revealScreen();
  }
}

const actions = {
  async 'sign-in'() {
    unwrap(await supabase.auth.signInWithPassword({ email: value('email').trim(), password: value('password') }));
    redirect('workspace.html');
  },
  async register() {
    const fullName = value('full-name').trim();
    if (!fullName) throw new Error('Enter your name.');
    const result = unwrap(await supabase.auth.signUp({
      email: value('email').trim(),
      password: value('password'),
      options: { data: { full_name: fullName }, emailRedirectTo: urlFor('/email-verified.html') },
    }));
    redirect(result.session ? 'workspace-setup.html' : 'verify-email.html');
  },
  async 'verify-email'() {
    unwrap(await supabase.auth.resend({
      type: 'signup',
      email: value('email').trim(),
      options: { emailRedirectTo: urlFor('/email-verified.html') },
    }));
    showStatus('If verification is still needed, a fresh email will arrive shortly.');
  },
  async 'workspace-setup'() {
    const workspace = unwrap(await supabase.rpc('create_decomledger_workspace', { p_name: value('workspace-name').trim() }));
    sessionStorage.setItem('decomledger-active-workspace', workspace);
    redirect('workspace-ready.html?workspace=' + encodeURIComponent(workspace));
  },
  async 'forgot-password'() {
    unwrap(await supabase.auth.resetPasswordForEmail(value('email').trim(), {
      redirectTo: urlFor('/new-password.html'),
    }));
    redirect('reset-sent.html');
  },
  async 'new-password'() {
    const password = value('password');
    if (password !== value('confirm-password')) {
      document.getElementById('confirm-password').focus();
      throw new Error('The passwords must match.');
    }
    unwrap(await supabase.auth.updateUser({ password }));
    unwrap(await supabase.auth.signOut({ scope: 'local' }));
    redirect('password-updated.html');
  },
};

if (form && actions[step]) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!supabase || form.getAttribute('aria-busy') === 'true') return;
    form.setAttribute('aria-busy', 'true');
    controls.forEach(button => { button.disabled = true; });
    showStatus('');
    try {
      await actions[step]();
    } catch (error) {
      showStatus(readableError(error), true);
    } finally {
      form.removeAttribute('aria-busy');
      controls.forEach(button => { button.disabled = false; });
    }
  });
}

initialize().catch(error => showStatus(readableError(error), true));
