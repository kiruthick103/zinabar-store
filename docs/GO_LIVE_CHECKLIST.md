# ZINABAR Go-Live Checklist & Runbook

## 1. Environment Variables (Configure in Vercel Project Settings — Never Commit Values)
See `.env.example` for the full template:
- **Supabase:** `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **Admin Auth:** `ADMIN_EMAIL` (comma-separated allowed admin Google emails), `ADMIN_PASSWORD` (optional fallback, >= 6 chars), `SESSION_SECRET` (random 32+ byte secret)
- **Firebase Google Auth (optional):** `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_APP_ID`
- **Razorpay:** `RAZORPAY_KEY_ID` (`rzp_live_...` for live, `rzp_test_...` for test), `RAZORPAY_KEY_SECRET`
- **Resend Emails:** `RESEND_API_KEY`, `RESEND_FROM` (verified sender domain e.g. `ZINABAR <orders@yourdomain.com>`)
- **Upstash Redis Rate Limiting:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- **Vercel Cron:** `CRON_SECRET` (used by `/api/cron/prune-events`)

## 2. Supabase Database & Backup Step
1. Apply `supabase/schema.sql` in the **Supabase SQL Editor** (creates all 16 tables with Row Level Security, indexes, `check_rate_limit`, `decrement_variant_stock`, and `prune_old_events`).
2. Ensure Storage bucket `product-images` exists and is public for product photos uploaded from `/admin/products`.
3. **Backup before go-live:**
   - Enable Point-in-Time Recovery (PITR) / automated daily backups in Supabase Project Settings -> Database -> Backups, **or** export a manual SQL dump using Supabase CLI:
     ```bash
     supabase db dump --db-url "$SUPABASE_DB_URL" -f backup/prod-backup-$(date +%F).sql
     ```
   - Never commit production customer dumps containing PII to Git (`backup/` dumps with real PII should be stored offline/encrypted).

## 3. Vercel Production Settings
- **Framework Preset:** `Other` (`framework: null`)
- **Build Command:** `npm run build` (copies strictly public assets into `public/`)
- **Output Directory:** `public` (auto-detected)
- **Node.js Version:** `26.x` (matches `package.json` `engines.node`)
- **Cron Jobs:** Daily `0 3 * * *` -> `/api/cron/prune-events` (configured in `vercel.json`)
- **Vercel Firewall / WAF:** Enable Vercel Attack Challenge Mode & Rate Limiting in Vercel Dashboard -> Firewall as an outer edge defense layer alongside Upstash Redis.

## 4. Custom Domain Checklist
1. Add your custom domain (e.g. `www.zinabar.in` and apex `zinabar.in`) in Vercel Project Settings -> Domains and configure DNS (`A` / `CNAME` records).
2. Confirm SSL certificate is issued (`HTTPS` enforced; `Strict-Transport-Security` header is already set in `vercel.json`).
3. Update canonical/OG/sitemap URLs if moving off `zinabar-store.vercel.app`:
   - `zinabar-store.html`: `<link rel="canonical">`, `og:url`, `og:image`, `twitter:image`
   - `robots.txt`: `Sitemap:` URL
4. Add the new custom domain to **Authorized Redirect URIs** in Supabase Auth (`URL Configuration`) and Google Cloud OAuth / Firebase Authorized Domains.

## 5. Rollback Plan
- **Instant Production Rollback (Vercel):**
  1. Open Vercel Dashboard -> `zinabar-store` -> Deployments.
  2. Locate the previous `READY` production deployment and click **Promote to Production** (takes effect immediately with zero rebuild).
- **Git Branch Rollback:**
  1. Production branch `main` stays untouched until you merge `production-pass`.
  2. To revert a merged commit on `main`: `git revert <commit-sha> && git push origin main`.
