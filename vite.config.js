import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const pages = [
  'index', 'sign-in', 'register', 'verify-email', 'email-verified', 'workspace-setup',
  'workspace-ready', 'forgot-password', 'reset-sent', 'new-password',
  'password-updated', 'link-expired', 'workspace',
];

export default defineConfig({
  build: {
    rollupOptions: {
      input: Object.fromEntries(pages.map(page => [page, fileURLToPath(new URL(`./${page}.html`, import.meta.url))])),
    },
  },
});
