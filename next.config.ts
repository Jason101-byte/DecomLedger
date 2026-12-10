import type { NextConfig } from 'next';

const accessPaths = [
  'sign-in', 'register', 'verify-email', 'workspace-setup', 'workspace-ready',
  'forgot-password', 'reset-sent', 'password-updated', 'link-expired',
];

const config: NextConfig = {
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/demo', destination: '/demo/index.html', permanent: false },
      ...accessPaths.map(path => ({
        source: `/${path}.html`,
        destination: `/${path}`,
        permanent: true,
      })),
    ];
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin' },
      ],
    }];
  },
};

export default config;
