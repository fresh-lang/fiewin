# FieWin New Cloudflare App

Separate FieWin deployment package. It uses the dedicated Cloudflare D1 database `fiewin-new-db`. It does not modify Teer Online or any existing FieWin deployment.

## Deploy
1. Install Wrangler and run `wrangler login`.
2. From `worker/`, run `wrangler secret put ADMIN_PIN` and enter a new private admin PIN (do not put it in this file).
3. Run `wrangler deploy`.
4. Open the Worker URL; `/` serves the player app and `/admin.html` serves the admin panel.

The D1 database and schema have already been prepared in the connected Cloudflare account.
