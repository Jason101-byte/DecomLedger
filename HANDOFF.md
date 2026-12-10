# DecomLedger handoff

DecomLedger is a workspace for reconciling upstream abandonment funding, recording supporting evidence and reviews, tracking well lifecycle events, and reporting on asset recovery. The source runs outside Codex with Node.js and npm.

## Open the project

Download and extract the source ZIP or clone the handoff branch.

```sh
git clone --branch decomledger/nextjs-handoff https://github.com/Jason101-byte/DecomLedger.git
cd DecomLedger
npm ci
npm run dev -- --hostname 127.0.0.1 --port 4173
```

Use Node.js 22.12 or later. Open [the local landing page](http://127.0.0.1:4173) or [the local pitch demo](http://127.0.0.1:4173/demo/overview.html). The demo uses sample records and has no Supabase dependency. The existing public pitch demo is also available on [Vercel](https://decomledger.vercel.app/demo/index.html).

## Connect live accounts and data

1. For the existing deployment, ask the project owner for team access to the Supabase project. For a fresh local database, install Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) and run `supabase start` from the source directory.
2. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` using the project's public API settings or local CLI output. Restart the app after editing the file.
3. Check the migration history before changing a hosted database. The migration in `supabase/migrations/` creates the tables, relationships, access policies, views, and private evidence bucket in a new project.
4. Enable the email provider, signup, and email confirmation in Supabase Auth. Allow the origin's exact `/email-verified.html` and `/new-password.html` callback URLs. Use the browser that initiated the signup or reset to open its email link. The local Supabase inbox is at [http://127.0.0.1:54324](http://127.0.0.1:54324).
5. Use `npm run build` to verify the production build. On a test account, check signup and confirmation, sign-in, workspace setup, record creation, and password reset.

## Deploy and transfer access

- The receiving developer needs contributor access to the source repository and the appropriate access to the Supabase and Vercel projects. Work with the current owner to transfer ownership if the receiving team will operate those projects.
- In Vercel, use the Next.js preset and set the two Supabase environment variables for the intended environment. Deploy a preview branch first and add its two callback URLs to the Supabase allowlist. Test mail delivery with the configured SMTP provider before using signup and recovery.
- During a move to a new Supabase project, arrange the transfer of Auth users, database records, private evidence files, and the relevant Auth settings separately. The SQL migration provisions the schema and policies.

## Find the main pieces

| Location | What it contains |
| --- | --- |
| `src/app/` | Landing page, account flows, email callbacks, and authenticated workspace routes |
| `src/components/workspace/` | Funding, evidence, wells, recovery, CSV import, and report interfaces |
| `src/lib/supabase/` and `src/proxy.ts` | Browser and server clients, database types, and session refresh |
| `public/brand/` and `public/demo/` | Brand assets and the standalone pitch walkthrough |
| `supabase/` | Database migration and local Supabase configuration |
| `.env.example`, `package-lock.json`, and `vercel.json` | Environment variable names, dependency versions, and Vercel framework selection |
