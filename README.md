# FieWin

FieWin is a separate Cloudflare Workers + D1 project. The app build and live deployment are intentionally deferred until the owner asks.

## Current project structure

- `index.js` — Cloudflare Worker API and server-side game/payment logic.
- `public/index.html` — mobile-first player app: Home, Parity, Casino, Cards, Wallet, Profile and Invite/Rewards.
- `public/admin.html` — separate Admin Console.
- `schema.sql` — complete D1 schema plus query indexes.
- `migrations/0002_query_indexes.sql` — idempotent indexes for an existing database.
- `wrangler.toml` — Worker name, static assets and D1 binding.

## Player features in the project

- Mobile number + password registration/login and seven-day sessions.
- Home page and account profile.
- Parity 1-minute and 3-minute rounds.
- Slots, Dragon vs Tiger, Andar Bahar, Teen Patti and Rummy game screens.
- Wallet balance, Rupayex deposit order creation/status verification, UPI/bank payout request and wallet ledger.
- Invite code, referral commission and daily check-in.

## Admin Console

Open `/admin.html` after deployment and unlock with the Cloudflare `ADMIN_PIN` secret. The console includes:
- Round status and manual result override.
- Pending deposit and payout status sync through Rupayex.
- User search, account details and latest 100 wallet ledger entries.
- Confirm-before-write wallet add/deduct. Every adjustment writes an `ADMIN_ADJUSTMENT` transaction; deductions above available balance are blocked, and stale concurrent balance changes are rejected.

## Cloudflare configuration

Required secrets (never commit their values):
```bash
npx wrangler secret put RUPAYEX_API_TOKEN
npx wrangler secret put ADMIN_PIN
```

Apply schema on a new database:
```bash
npx wrangler d1 execute fiewin-new-db --file=./schema.sql --remote
```

For an existing database, apply the additional indexes:
```bash
npx wrangler d1 execute fiewin-new-db --file=./migrations/0002_query_indexes.sql --remote
```

Deployment is deliberately not run as part of the preparation work. When the owner approves, validate configuration and database state, apply any pending migration, then deploy the Worker.

## Important launch checks

This repository is not yet certified or cleared for real-money operation. Before enabling deposits, withdrawals or wagering, obtain jurisdiction-specific legal review and confirm licensing, age/KYC controls, payment-provider approval, responsible-play controls, privacy/terms disclosures, security testing, and game/RNG audit. Never treat a demo balance or test transaction as real funds.
