# FieWin Fixed Package (Cloudflare Workers + D1 + Static Assets)

Structure:
- worker/src/index.js
- worker/schema.sql
- worker/wrangler.toml
- public/index.html
- public/admin.html

Note:
- When deploying via GitHub connected to Cloudflare Workers, set Root directory to `worker` if `wrangler.toml` is inside `worker/` (so `main = "src/index.js"` resolves to `worker/src/index.js` and `directory = "../public"` resolves to `public/`).
- Set `ADMIN_PIN` in Cloudflare Worker Variables & Secrets and bind D1 `DB` to `fiewin-new-db`.
