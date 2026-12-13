# qpay — going live

qpay holds people's money (creator wallets and unclaimed fees). Run it as a beta, keep amounts small, and have the
code independently reviewed before scaling. Check with a lawyer which rules apply to holding and paying out funds
where you operate.

## 1. Supabase (database)
1. supabase.com → New project.
2. SQL editor → paste `supabase/schema.sql` → Run.
3. Project settings → API: copy the **URL** and the **service_role** key into `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`.
   The service role key is a server secret: only set it in Vercel's environment variables, never in client code.

## 2. Secrets
Run `openssl rand -base64 32` four times for `QPAY_VAULT_KEY`, `QPAY_PQ_SEED`, `CRON_SECRET`, `AUTH_SECRET`.
**Back up `QPAY_VAULT_KEY` offline.** Without it the creator wallets — and every unclaimed fee in them — are unrecoverable.

## 3. Sign in with Google (free)
console.cloud.google.com → APIs & Services → Credentials → Create OAuth client ID → Web application.
Authorised redirect URI: `https://YOUR-DOMAIN/api/auth/callback/google` → copy ID and secret into `AUTH_GOOGLE_ID/SECRET`.

## 4. Email sign-in links (free)
1. resend.com → sign up (free: 3,000 emails/month).
2. Domains → add your domain and set the DNS records Resend shows (so links don't land in spam).
3. API Keys → create one → `RESEND_API_KEY`. Set `EMAIL_FROM` (e.g. `qpay <claims@your-domain.com>`) and `AUTH_URL`.
Anyone — iCloud, Outlook, any address — can now claim by opening the link sent to it.

Sign in with Apple is optional and can be added later (Apple Developer Program, 99 $/year): set `AUTH_APPLE_ID` and
`AUTH_APPLE_SECRET` (generate it with `node scripts/apple-secret.mjs TEAM_ID KEY_ID SERVICES_ID AuthKey.p8`).

## 5. Solana RPC
helius.dev → free API key → `NEXT_PUBLIC_RPC_URL` and `SOLANA_RPC_URL`. The public RPC rate-limits quickly.

## 6. Vercel
New project from this repo, production branch `qpay`, add every variable from `.env.example`, deploy.
Fee collection runs via `vercel.json` cron (daily on the Hobby plan). For collection every few minutes either use
Vercel Pro (change the schedule to `*/10 * * * *`) or a free scheduler such as cron-job.org calling
`GET https://YOUR-DOMAIN/api/cron/collect` with header `Authorization: Bearer <CRON_SECRET>`.

## How money moves
- **Launch:** the launcher pays ≈0.035 SOL into a new qpay-held creator wallet; qpay launches the coin on pump.fun
  (via PumpPortal's local-transaction API) with that wallet as creator. Fees are routed to the recipient's email.
- **Collect:** the cron collects creator fees into each coin's creator wallet and credits the recipient's ledger.
- **Claim:** the recipient signs in with Google or an emailed 15-minute link, the claim
  binds to that sign-in, and SOL is paid from the creator wallet to their address. One payout runs at a
  time per recipient. Unclaimed fees stay claimable.
- **Receipts:** every launch, credit and payout is signed with ML-DSA-65 and verifiable at `/verify`.

## Not available (and not claimed)
Apple Pay / Google Pay cards, Apple Cash and bank payouts need a licensed card or payout partner.
