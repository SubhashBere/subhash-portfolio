# Subhash Bere portfolio

Responsive personal portfolio with a private Supabase-backed editor for projects and experience. The public site starts with résumé-backed content and remains browsable before Supabase is configured.

## Run locally

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` to connect Supabase. Without those values, the public site uses its résumé snapshot and `/admin` shows setup guidance. If cloud content cannot be reached after configuration, the page displays a warning and keeps the snapshot visible.

## Configure Supabase

1. Create a Supabase project on the Free plan.
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Run `supabase/seed.sql` once to load the résumé-backed starter projects and experience.
4. In Supabase Auth settings, disable public sign-ups. Create or invite the owner account from the Supabase dashboard.
5. In the SQL Editor, add that account to the owner allowlist:

   ```sql
   insert into public.portfolio_admins (user_id)
   select id from auth.users where email = 'YOUR_OWNER_EMAIL';
   ```

6. Put the project URL and **anon/public** key in `.env.local`, then rebuild. Never put a Supabase `service_role` key in this site, a GitHub variable, or the repository.

Row Level Security allows anonymous visitors to read only published entries. Project and experience writes are restricted to authenticated users whose ID is in `portfolio_admins`; the allowlist itself has no client write policy.

## Publish from GitHub

1. Create a GitHub repository and push this folder to its `main` branch.
2. In repository **Settings → Pages**, choose **GitHub Actions** as the build and deployment source.
3. In **Settings → Secrets and variables → Actions → Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The anon key is designed for browser use; database policies, not secrecy, protect writes.
4. Push to `main` or run **Deploy portfolio to GitHub Pages** from the Actions tab.

The workflow builds the static site with a relative asset base, so it works from a GitHub Pages project path as well as a root domain. The owner editor is available at `/#/admin`.
