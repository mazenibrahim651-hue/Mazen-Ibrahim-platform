# Deployment (Vercel)

Nothing has been deployed yet. Deploy a **preview** first; do not change DNS or production until approved.

## Prerequisites

- Supabase project prepared per `DATABASE_SETUP.md` (migrations applied, owner account created).
- A GitHub repository containing this code (branch `phase-1-mvp`).

## Steps

1. Vercel → **Add New Project** → import the repository. Framework preset: Next.js. Root: `/`.
2. **Environment variables** (Production + Preview):

   | Variable | Value | Exposure |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SITE_URL` | `https://<preview or final domain>` | public |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | public |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` | public |
   | `SUPABASE_SECRET_KEY` | `sb_secret_…` | **server only** |
   | `LEAD_IP_SALT` | `openssl rand -hex 32` | **server only** |

   Never prefix the secret key with `NEXT_PUBLIC_`.
3. Deploy the `phase-1-mvp` branch as a **Preview**. Smoke test:
   - `/links`, `/business-growth`, `/en/business-growth` render; AR is RTL.
   - Submit a test application → appears in `/admin/leads`. Delete it afterwards.
   - `/admin/dashboard` redirects to login when signed out.
4. In **Admin → Settings** set WhatsApp number, social URLs, photo URLs; leave GA4/Pixel empty until ready.
5. Production: when approved, promote the deployment, add the custom domain in Vercel, then update DNS.
   Update `NEXT_PUBLIC_SITE_URL` to the final domain and redeploy (canonical URLs and sitemap use it).
6. After the privacy/terms text is legally approved, tick the box in Settings (removes "Draft" notice and
   allows indexing of those pages).

## Supabase Auth URLs

Authentication → URL Configuration: set **Site URL** to the final domain and add the preview domain to
**Redirect URLs** (needed only if password-reset emails are enabled).

## Notes

- `X-Forwarded-For` is trusted for rate limiting; Vercel sets it. Behind another proxy, review `src/lib/rate-limit.ts`.
- The in-memory limiter is per serverless instance; the database limit (6 leads/hour per hashed IP) is global.
- Fonts (IBM Plex Sans Arabic, Inter) are self-hosted at build time by `next/font`.
