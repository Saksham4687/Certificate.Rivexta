# Rivexta Certificate Platform — Database & Vercel Deployment Guide

## 1. Supabase Setup
1. Open your Supabase project dashboard: `https://supabase.com/dashboard/project/giejekukqlkhnotxdinn`
2. Go to **SQL Editor** → **New query**
3. Paste and run the complete contents of [`supabase/schema.sql`](./schema.sql)
4. (Optional CLI method):
   ```bash
   npx supabase login
   npx supabase link --project-ref giejekukqlkhnotxdinn
   npx supabase db push
   ```
   *(Or apply directly via `psql` using your direct connection string stored in your shell environment.)*

## 2. Create the Initial Administrator
1. Go to **Supabase Dashboard → Authentication → Users → Add User**
2. Enter your admin email (e.g. `admin@rivexta.com`) and a strong password
3. Enable **Auto Confirm User** and create the user
4. Open **SQL Editor**, replace `'admin@rivexta.com'` in [`supabase/init-admin.sql`](./init-admin.sql) with your admin email, and run it.

> Security note: **Never** rely on `user_metadata` for admin checks. Authorization strictly reads `public.admins` where `id = auth.uid()` and `is_active = true`.

## 3. Environment Variables (Local & Vercel)
Copy `.env.example` to `.env.local` locally, and add the same variables in **Vercel → Project Settings → Environment Variables**:

| Variable | Description | Example |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL | `https://giejekukqlkhnotxdinn.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase Publishable (`sb_publishable_...`) or legacy anon key | `sb_publishable_...` |
| `NEXT_PUBLIC_SITE_URL` | Production verification domain used in QR codes | `https://certificates.rivexta.com` |
| `NEXT_PUBLIC_COMPANY_NAME` | Default organization name | `Rivexta Technologies LLP` |
| `NEXT_PUBLIC_COMPANY_WEBSITE` | Default website | `https://www.rivexta.com` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Default contact email | `contact@rivexta.com` |

> **Never** expose database passwords or `service_role` keys in `NEXT_PUBLIC_` variables or git commits. If a database password was ever pasted into a chat or log, rotate it immediately in **Supabase Dashboard → Project Settings → Database → Database Password**.

## 4. Supabase Auth URL Configuration
In **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL**: `https://certificates.rivexta.com`
- **Redirect URLs**:
  - `https://certificates.rivexta.com/auth/callback`
  - `https://certificates.rivexta.com/admin/reset-password`
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/admin/reset-password`

## 5. Custom Domain Setup on Vercel (`certificates.rivexta.com`)
1. Import the Git repository into Vercel (Free Hobby Plan works cleanly)
2. Add the environment variables above
3. Deploy
4. Go to **Vercel → Project Settings → Domains** → Add `certificates.rivexta.com`
5. Add the DNS `CNAME` record shown by Vercel (`certificates` → `cname.vercel-dns.com`) in your domain registrar for `rivexta.com`
6. Update `NEXT_PUBLIC_SITE_URL=https://certificates.rivexta.com` and redeploy so every newly generated QR code points to your live domain.
