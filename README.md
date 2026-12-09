# DecomLedger

decomassure . wellledger . assetrecover

DecomLedger is a funding and evidence workspace for upstream abandonment assurance. The live application supports email sign-up, verification, sign-in, password recovery, and workspace setup. The sample walkthrough is available under `/demo/` and uses synthetic records.

## Local development

Use Node.js 22.12 or later, npm, Docker, and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started).

1. Run `npm ci`.
2. Run `supabase start` from this directory. The migration provisions workspace membership, obligations, supporting evidence, review history, wells, recovery records, imports, and the private evidence bucket.
3. Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL` to the local API URL and `VITE_SUPABASE_PUBLISHABLE_KEY` to the local publishable or anon key.
4. Run `npm run dev -- --host 127.0.0.1 --port 4173 --strictPort` and open `http://127.0.0.1:4173`. Local verification and reset emails are captured at `http://127.0.0.1:54324`.

An empty workspace starts with no funding data. Add an obligation manually or download the CSV template from **Evidence & imports**. Reviewers can correct or exclude flagged CSV rows with a reason. Approval figures, payments, and permitted offsets remain separate, and records with missing inputs show an incomplete calculation.

## Hosted Supabase and Vercel

1. Use a Supabase project for the preview. Link the CLI to that project and run `supabase db push` to apply the committed migration.
2. Enable the email provider and email confirmation. Add the Vercel preview origin's `/email-verified.html` and `/new-password.html` URLs to the Supabase Auth redirect allow list. Set up dedicated SMTP if the preview must send verification and recovery messages to people outside the Supabase project team.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` on the Vercel **Preview** environment. The browser uses the project's publishable key, and database and storage policies enforce workspace membership. Keep privileged credentials in the provider's protected settings.
4. Deploy a non-production branch as a Vercel preview. A new direct preview URL needs the corresponding Supabase redirect entries.

## Access and evidence

Workspace creation grants the creating account the owner role. Reviewers can record obligations, evidence, and review events, and viewers can read records in workspaces where they are members. The app starts with owner membership for newly created workspaces. Prior obligation edits, original CSV rows, and review notes remain available as history. Evidence attachments are stored in a private bucket, and downloads use the current account's authenticated session.
