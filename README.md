# DecomLedger

DecomLedger is a funding and evidence workspace for upstream abandonment assurance. The application uses Next.js App Router, TypeScript, Tailwind CSS, and Supabase. The walkthrough at `/demo/` uses synthetic records. See the [handoff guide](HANDOFF.md) for setup and ownership transfer.

## Run locally

Use Node.js 22.12 or later.

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from your Supabase project's public API settings. The env file is ignored by Git.
3. Run `npm run dev -- --hostname 127.0.0.1 --port 4173` and open [http://127.0.0.1:4173](http://127.0.0.1:4173).
4. Run `npm run build` to verify the production build. Serve it with `npm run start -- --hostname 127.0.0.1 --port 4173`.

On a network that uses an outbound proxy, start the app under Node.js 24 with `NODE_USE_ENV_PROXY=1` so server requests use the configured proxy.

For an isolated database, install Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started), run `supabase start`, and use the local API URL and anon key. The migration provisions all workspace tables and the private evidence bucket. The local email inbox is at [http://127.0.0.1:54324](http://127.0.0.1:54324).

## Host on Supabase and Vercel

1. Apply the files in `supabase/migrations/` on a new Supabase project. For an existing project, check its migration history before applying pending migrations.
2. Enable the email provider, signup, and email confirmation. Add the application origin's `/email-verified.html` and `/new-password.html` URLs to the Auth redirect allow list. Both endpoints exchange email link codes for cookie-backed sessions. Verification and reset emails work in the browser where the account action started. Set up dedicated SMTP to send messages to recipients outside the Supabase project team.
3. Configure Vercel to use the Next.js framework preset. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for the target environment. Add the corresponding Auth redirect URLs for each preview origin that needs email flows.

## Workspace access

Creating a workspace grants the account the owner role. Reviewers can record obligations, evidence, and review events. Viewers can read records in workspaces where they are members. RLS applies to all application tables, and the evidence storage bucket is private.

Start with an obligation or download the CSV template from **Evidence & imports**. Correct or exclude flagged rows with a reason. Import receipts retain original rows, and obligation changes and well corrections remain in the record history. Reports group funding by fiscal year and currency.
