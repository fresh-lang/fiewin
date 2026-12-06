# FieWin v4 — Rupayex Payment & Payout Gateway Integration

## Rupayex Endpoints Integrated in worker/src/index.js:
- `POST https://rupayex.net/api/create-order` (with `X-Api-Token` header and `user_token`, `amount`, `order_id`, `redirect_url`, `customer_mobile`, `remark`)
- `GET https://rupayex.net/api/order-status?user_token=...&order_id=...`
- Callback handler at `/api/rupayex/callback`
- `POST https://rupayex.net/api/create-payout` (supports `method=upi` and `method=bank` with `account_holder`, `account_number`, `ifsc_code`, `bank_name`, `upi_id`, `payout_id`)
- `GET https://rupayex.net/api/payout-status?user_token=...&payout_id=...`
- `GET https://rupayex.net/api/wallet-balance?user_token=...` (shown in Admin panel)

## Required Cloudflare Worker Secrets:
```bash
npx wrangler secret put RUPAYEX_API_TOKEN
npx wrangler secret put ADMIN_PIN
```
