// FieWin Real Server-Side Game Engine + Rupayex Gateway Integration (Cloudflare Workers + D1)

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Admin-Pin",
};

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function genInviteCode() {
  return "FW" + Math.random().toString(36).slice(2, 8).toUpperCase();
}

async function sha256(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function roundMoney(n) {
  return Number(Number(n || 0).toFixed(2));
}

function getRupayexBase(env) {
  return String(env.RUPAYEX_BASE_URL || "https://rupayex.net/api").replace(/\/+$/, "");
}

function getRupayexToken(env) {
  return String(env.RUPAYEX_API_TOKEN || "").trim();
}

async function callRupayex(env, path, { method = "GET", params = null, formData = null } = {}) {
  const token = getRupayexToken(env);
  if (!token) {
    throw new Error("RUPAYEX_API_TOKEN secret configure nahi hai");
  }
  const base = getRupayexBase(env);
  const url = new URL(`${base}${path}`);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && String(v) !== "") {
        url.searchParams.set(k, String(v));
      }
    }
  }
  const headers = {
    "X-Api-Token": token,
  };
  let body;
  if (formData) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(formData)) {
      if (v !== undefined && v !== null && String(v) !== "") {
        sp.set(k, String(v));
      }
    }
    body = sp.toString();
  }
  const res = await fetch(url.toString(), { method, headers, body });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (_) {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(json?.message || json?.error || `Rupayex HTTP ${res.status}`);
  }
  return json;
}

// --- Real 52-Card Deck & Evaluators ---
const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = [
  { label: "2", val: 2 }, { label: "3", val: 3 }, { label: "4", val: 4 },
  { label: "5", val: 5 }, { label: "6", val: 6 }, { label: "7", val: 7 },
  { label: "8", val: 8 }, { label: "9", val: 9 }, { label: "10", val: 10 },
  { label: "J", val: 11 }, { label: "Q", val: 12 }, { label: "K", val: 13 },
  { label: "A", val: 14 }
];

function createShuffledDeck() {
  const deck = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      deck.push({ code: `${r.label}${s}`, rank: r.label, val: r.val, suit: s });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function evalTeenPatti(cards) {
  const sorted = [...cards].sort((a, b) => a.val - b.val);
  const vals = sorted.map(c => c.val);
  const isFlush = cards[0].suit === cards[1].suit && cards[1].suit === cards[2].suit;
  const isTrail = vals[0] === vals[1] && vals[1] === vals[2];
  const isA23 = vals[0] === 2 && vals[1] === 3 && vals[2] === 14;
  const isNormalSeq = vals[1] === vals[0] + 1 && vals[2] === vals[1] + 1;
  const isSeq = isNormalSeq || isA23;
  const seqHigh = isA23 ? 3 : vals[2];

  let pairVal = 0;
  let kickerVal = 0;
  if (!isTrail) {
    if (vals[0] === vals[1]) { pairVal = vals[0]; kickerVal = vals[2]; }
    else if (vals[1] === vals[2]) { pairVal = vals[1]; kickerVal = vals[0]; }
    else if (vals[0] === vals[2]) { pairVal = vals[0]; kickerVal = vals[1]; }
  }

  if (isTrail) {
    return { cat: 6, name: "Trail (Trio)", score: 60000 + vals[2] * 100, label: `${vals[2]} Trail` };
  }
  if (isFlush && isSeq) {
    return { cat: 5, name: "Pure Sequence", score: 50000 + seqHigh * 100, label: `Pure Seq (${seqHigh})` };
  }
  if (isSeq) {
    return { cat: 4, name: "Sequence (Run)", score: 40000 + seqHigh * 100, label: `Seq (${seqHigh})` };
  }
  if (isFlush) {
    return { cat: 3, name: "Color (Flush)", score: 30000 + vals[2] * 25 + vals[1] * 5 + vals[0], label: `Color (${cards.map(c => c.code).join(" ")})` };
  }
  if (pairVal > 0) {
    return { cat: 2, name: "Pair", score: 20000 + pairVal * 100 + kickerVal, label: `Pair of ${pairVal}` };
  }
  return { cat: 1, name: "High Card", score: 10000 + vals[2] * 25 + vals[1] * 5 + vals[0], label: `High ${sorted[2].code}` };
}

function evalRummyHand(cards) {
  const pt = (c) => (c.val === 14 ? 1 : c.val >= 10 ? 10 : c.val);
  const used = new Set();
  const byVal = {};
  for (const c of cards) {
    byVal[c.val] = byVal[c.val] || [];
    byVal[c.val].push(c);
  }
  const melds = [];
  for (const k of Object.keys(byVal)) {
    const grp = byVal[k];
    if (grp.length >= 3) {
      const m = grp.slice(0, 3);
      melds.push(m.map(x => x.code));
      m.forEach(x => used.add(x.code));
    }
  }
  const bySuit = {};
  for (const c of cards) {
    if (used.has(c.code)) continue;
    bySuit[c.suit] = bySuit[c.suit] || [];
    bySuit[c.suit].push(c);
  }
  for (const s of Object.keys(bySuit)) {
    const grp = bySuit[s].sort((a, b) => a.val - b.val);
    let run = [grp[0]];
    for (let i = 1; i < grp.length; i++) {
      if (grp[i].val === grp[i - 1].val + 1) {
        run.push(grp[i]);
      } else {
        if (run.length >= 3) {
          melds.push(run.map(x => x.code));
          run.forEach(x => used.add(x.code));
        }
        run = [grp[i]];
      }
    }
    if (run.length >= 3) {
      melds.push(run.map(x => x.code));
      run.forEach(x => used.add(x.code));
    }
  }
  const unmatched = cards.filter(c => !used.has(c.code));
  const deadwood = unmatched.reduce((sum, c) => sum + pt(c), 0);
  return { deadwood, melds, unmatched: unmatched.map(c => c.code) };
}

// --- WinGo Helpers ---
function getColourForNumber(num) {
  if (num === 0) return "VIOLET_RED";
  if (num === 5) return "VIOLET_GREEN";
  if ([1, 3, 7, 9].includes(num)) return "GREEN";
  return "RED";
}

function getSizeForNumber(num) {
  return num >= 5 ? "BIG" : "SMALL";
}

function doesColourBetWin(betValue, winningColour) {
  if (betValue === "GREEN") return winningColour === "GREEN" || winningColour === "VIOLET_GREEN";
  if (betValue === "RED") return winningColour === "RED" || winningColour === "VIOLET_RED";
  if (betValue === "VIOLET") return winningColour === "VIOLET_GREEN" || winningColour === "VIOLET_RED";
  return false;
}

function calculateWingoPayout(betType, betValue, amount, winningNumber, winningColour, winningSize) {
  if (betType === "NUMBER") {
    return Number(betValue) === winningNumber ? roundMoney(amount * 9) : 0;
  }
  if (betType === "SIZE") {
    return betValue === winningSize ? roundMoney(amount * 1.96) : 0;
  }
  if (betType === "COLOUR") {
    if (!doesColourBetWin(betValue, winningColour)) return 0;
    if (betValue === "VIOLET") return roundMoney(amount * 4.5);
    if (winningColour === "VIOLET_GREEN" || winningColour === "VIOLET_RED") return roundMoney(amount * 1.5);
    return roundMoney(amount * 1.96);
  }
  return 0;
}

async function getAuthUser(request, env) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const now = Date.now();
  return await env.DB.prepare(
    `SELECT u.id, u.phone, u.name, u.invite_code, u.referred_by, u.wallet_balance, u.commission_balance, u.wager_required, u.last_checkin_date, u.checkin_streak
     FROM sessions s JOIN users u ON s.user_id = u.id
     WHERE s.token = ? AND s.expires_at > ?`
  ).bind(token, now).first() || null;
}

async function debitWalletAtomic(env, userId, amount) {
  const amt = roundMoney(amount);
  const res = await env.DB.prepare(
    `UPDATE users
     SET wallet_balance = ROUND(wallet_balance - ?, 2),
         wager_required = MAX(0, ROUND(wager_required - ?, 2))
     WHERE id = ? AND wallet_balance >= ?`
  ).bind(amt, amt, userId, amt).run();
  if (!res.meta || res.meta.changes < 1) {
    return null;
  }
  const u = await env.DB.prepare(`SELECT wallet_balance, wager_required FROM users WHERE id = ?`).bind(userId).first();
  return { balance: roundMoney(u?.wallet_balance), wager_required: roundMoney(u?.wager_required) };
}

async function creditWallet(env, userId, amount, type, game, meta, now) {
  const amt = roundMoney(amount);
  if (amt <= 0) {
    const u = await env.DB.prepare(`SELECT wallet_balance FROM users WHERE id = ?`).bind(userId).first();
    return roundMoney(u?.wallet_balance);
  }
  await env.DB.prepare(
    `UPDATE users SET wallet_balance = ROUND(wallet_balance + ?, 2) WHERE id = ?`
  ).bind(amt, userId).run();
  const u = await env.DB.prepare(`SELECT wallet_balance FROM users WHERE id = ?`).bind(userId).first();
  const bal = roundMoney(u?.wallet_balance);
  await env.DB.prepare(
    `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(uid("tx"), userId, type, game, amt, bal, meta, now).run();
  return bal;
}

async function creditBetCommission(env, user, betAmount) {
  if (!user || !user.referred_by) return;
  const pct = Number(env.REFERRAL_BET_COMMISSION_PCT || 1);
  if (pct <= 0) return;
  const comm = roundMoney((betAmount * pct) / 100);
  if (comm < 0.01) return;
  await env.DB.prepare(
    `UPDATE users SET commission_balance = ROUND(commission_balance + ?, 2) WHERE id = ?`
  ).bind(comm, user.referred_by).run();
}

async function finalizeDepositSuccess(env, dep, utrVal, now) {
  const claim = await env.DB.prepare(
    `UPDATE deposits
     SET status = 'SUCCESS', utr = COALESCE(NULLIF(?, ''), utr), reviewed_at = ?
     WHERE id = ? AND credited = 0`
  ).bind(utrVal || "", now, dep.id).run();
  if (!claim.meta || claim.meta.changes < 1) {
    return;
  }
  await env.DB.prepare(`UPDATE deposits SET credited = 1 WHERE id = ?`).bind(dep.id).run();

  const amt = roundMoney(dep.amount);
  const wagerAdd = roundMoney(amt * Number(env.WAGER_MULTIPLIER || 1));
  await env.DB.prepare(
    `UPDATE users SET wager_required = ROUND(wager_required + ?, 2) WHERE id = ?`
  ).bind(wagerAdd, dep.user_id).run();

  await creditWallet(env, dep.user_id, amt, "DEPOSIT", "WALLET", `Rupayex Order ${dep.gateway_order_id || dep.id}`, now);

  const u = await env.DB.prepare(`SELECT referred_by FROM users WHERE id = ?`).bind(dep.user_id).first();
  const bonusPct = Number(env.REFERRAL_DEPOSIT_BONUS_PCT || 5);
  if (u?.referred_by && bonusPct > 0) {
    const refBonus = roundMoney((amt * bonusPct) / 100);
    if (refBonus > 0) {
      await env.DB.prepare(
        `UPDATE users SET commission_balance = ROUND(commission_balance + ?, 2) WHERE id = ?`
      ).bind(refBonus, u.referred_by).run();
    }
  }
}

async function refundFailedPayout(env, wd, now) {
  const claim = await env.DB.prepare(
    `UPDATE withdrawals SET refunded = 1, reviewed_at = ? WHERE id = ? AND refunded = 0`
  ).bind(now, wd.id).run();
  if (!claim.meta || claim.meta.changes < 1) return;
  await creditWallet(env, wd.user_id, roundMoney(wd.amount), "REFUND", "WALLET", `Payout ${wd.status} refunded`, now);
}

async function ensureAndSettleWingo(env, mode = "1M") {
  const cleanMode = mode === "3M" ? "3M" : "1M";
  const roundSec = cleanMode === "3M" ? 180 : 60;
  const roundMs = roundSec * 1000;
  const now = Date.now();
  const currentBucket = Math.floor(now / roundMs) * roundMs;
  const currentPeriodId = String(Math.floor(now / roundMs));
  const currentRoundId = `${cleanMode}_${currentPeriodId}`;
  const currentEndTime = currentBucket + roundMs;

  const expired = await env.DB.prepare(
    `SELECT * FROM wingo_rounds WHERE mode = ? AND status = 'BETTING' AND end_time <= ?`
  ).bind(cleanMode, now).all();

  for (const r of (expired.results || [])) {
    let winNum = r.manual_number !== null && r.manual_number !== undefined ? Number(r.manual_number) : null;
    if (winNum === null) {
      const betsRes = await env.DB.prepare(
        `SELECT bet_type, bet_value, amount FROM wingo_bets WHERE round_id = ? AND status = 'PENDING'`
      ).bind(r.id).all();
      const bets = betsRes.results || [];
      let bestNum = Math.floor(Math.random() * 10);
      let lowestLiability = Infinity;
      for (let n = 0; n <= 9; n++) {
        const col = getColourForNumber(n);
        const sz = getSizeForNumber(n);
        let liability = 0;
        for (const b of bets) {
          liability += calculateWingoPayout(b.bet_type, b.bet_value, Number(b.amount), n, col, sz);
        }
        if (liability < lowestLiability) {
          lowestLiability = liability;
          bestNum = n;
        }
      }
      winNum = bestNum;
    }

    const winCol = getColourForNumber(winNum);
    const winSize = getSizeForNumber(winNum);
    await env.DB.prepare(
      `UPDATE wingo_rounds SET status = 'SETTLED', winning_number = ?, winning_colour = ?, winning_size = ? WHERE id = ?`
    ).bind(winNum, winCol, winSize, r.id).run();

    const pendingBetsRes = await env.DB.prepare(
      `SELECT * FROM wingo_bets WHERE round_id = ? AND status = 'PENDING'`
    ).bind(r.id).all();

    for (const bet of (pendingBetsRes.results || [])) {
      const payout = calculateWingoPayout(bet.bet_type, bet.bet_value, Number(bet.amount), winNum, winCol, winSize);
      const status = payout > 0 ? "WON" : "LOST";
      await env.DB.prepare(
        `UPDATE wingo_bets SET payout = ?, status = ? WHERE id = ?`
      ).bind(payout, status, bet.id).run();

      if (payout > 0) {
        await creditWallet(
          env,
          bet.user_id,
          payout,
          "WIN",
          `WINGO_${cleanMode}`,
          `${cleanMode} #${r.period_id} (${bet.bet_value} -> ${winNum}/${winSize})`,
          now
        );
      }
    }
  }

  let active = await env.DB.prepare(`SELECT * FROM wingo_rounds WHERE id = ?`).bind(currentRoundId).first();
  if (!active) {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO wingo_rounds (id, mode, period_id, end_time, status, created_at)
       VALUES (?, ?, ?, ?, 'BETTING', ?)`
    ).bind(currentRoundId, cleanMode, currentPeriodId, currentEndTime, now).run();
    active = await env.DB.prepare(`SELECT * FROM wingo_rounds WHERE id = ?`).bind(currentRoundId).first();
  }

  const historyRes = await env.DB.prepare(
    `SELECT period_id, winning_number, winning_colour, winning_size FROM wingo_rounds
     WHERE mode = ? AND status = 'SETTLED' ORDER BY period_id DESC LIMIT 20`
  ).bind(cleanMode).all();

  return {
    activeRound: {
      id: active.id,
      mode: cleanMode,
      period_id: active.period_id,
      end_time: Number(active.end_time),
      server_now: now,
      remaining_seconds: Math.max(0, Math.ceil((Number(active.end_time) - now) / 1000)),
      status: active.status,
    },
    history: historyRes.results || [],
  };
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (!path.startsWith("/api/") && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    try {
      if (path === "/api/config" && request.method === "GET") {
        return jsonRes({
          app_name: "FieWin",
          gateway: "RUPAYEX",
          min_deposit: Number(env.MIN_DEPOSIT || 100),
          min_withdraw: Number(env.MIN_WITHDRAW || 200),
          signup_bonus: Number(env.SIGNUP_BONUS || 10),
          referral_deposit_bonus_pct: Number(env.REFERRAL_DEPOSIT_BONUS_PCT || 5),
        });
      }

      if (path === "/api/auth/register" && request.method === "POST") {
        const body = await request.json();
        const phone = String(body.phone || "").trim();
        const password = String(body.password || "");
        const name = String(body.name || "").trim() || "Player";
        const refCode = String(body.invite_code || "").trim().toUpperCase();

        if (!/^[6-9]\d{9}$/.test(phone)) {
          return jsonRes({ error: "Valid 10-digit Indian mobile number dalein" }, 400);
        }
        if (password.length < 4) {
          return jsonRes({ error: "Password kam se kam 4 characters ka hona chahiye" }, 400);
        }
        const existing = await env.DB.prepare(`SELECT id FROM users WHERE phone = ?`).bind(phone).first();
        if (existing) {
          return jsonRes({ error: "Yeh mobile number already registered hai. Login karein." }, 409);
        }

        let referrerId = null;
        if (refCode) {
          const refUser = await env.DB.prepare(`SELECT id FROM users WHERE invite_code = ?`).bind(refCode).first();
          if (refUser) referrerId = refUser.id;
        }

        const userId = uid("usr");
        const passHash = await sha256(password);
        const token = uid("tok");
        const inviteCode = genInviteCode();
        const signupBonus = roundMoney(env.SIGNUP_BONUS || 10);
        const wagerMult = Number(env.WAGER_MULTIPLIER || 1);
        const initialWager = roundMoney(signupBonus * wagerMult);
        const now = Date.now();

        await env.DB.prepare(
          `INSERT INTO users (id, phone, password_hash, name, invite_code, referred_by, wallet_balance, wager_required, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(userId, phone, passHash, name, inviteCode, referrerId, signupBonus, initialWager, now).run();

        if (signupBonus > 0) {
          await env.DB.prepare(
            `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
             VALUES (?, ?, 'BONUS', 'PROMO', ?, ?, 'FieWin Welcome Bonus', ?)`
          ).bind(uid("tx"), userId, signupBonus, signupBonus, now).run();
        }

        await env.DB.prepare(
          `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)`
        ).bind(token, userId, now + 7 * 86400 * 1000).run();

        return jsonRes({
          token,
          user: { id: userId, phone, name, invite_code: inviteCode, wallet_balance: signupBonus, commission_balance: 0, wager_required: initialWager },
        });
      }

      if (path === "/api/auth/login" && request.method === "POST") {
        const body = await request.json();
        const phone = String(body.phone || "").trim();
        const password = String(body.password || "");
        const passHash = await sha256(password);
        const user = await env.DB.prepare(
          `SELECT id, phone, name, invite_code, wallet_balance, commission_balance, wager_required FROM users WHERE phone = ? AND password_hash = ?`
        ).bind(phone, passHash).first();
        if (!user) {
          return jsonRes({ error: "Invalid mobile number ya password" }, 401);
        }
        const token = uid("tok");
        const now = Date.now();
        await env.DB.prepare(
          `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)`
        ).bind(token, user.id, now + 7 * 86400 * 1000).run();

        return jsonRes({
          token,
          user: {
            id: user.id,
            phone: user.phone,
            name: user.name,
            invite_code: user.invite_code,
            wallet_balance: roundMoney(user.wallet_balance),
            commission_balance: roundMoney(user.commission_balance),
            wager_required: roundMoney(user.wager_required),
          },
        });
      }

      // Rupayex Callback / Webhook endpoint
      if (path === "/api/rupayex/callback" && (request.method === "POST" || request.method === "GET")) {
        let payload = {};
        if (request.method === "POST") {
          try {
            payload = await request.json();
          } catch (_) {
            const form = await request.formData();
            payload = Object.fromEntries(form.entries());
          }
        } else {
          payload = Object.fromEntries(url.searchParams.entries());
        }
        const orderId = String(payload.order_id || "").trim();
        if (!orderId) return jsonRes({ error: "order_id required" }, 400);

        const dep = await env.DB.prepare(`SELECT * FROM deposits WHERE gateway_order_id = ?`).bind(orderId).first();
        if (!dep) return jsonRes({ error: "Order not found" }, 404);

        const now = Date.now();
        // Always verify via /api/order-status when token is configured; fallback to payload status if needed
        let statusVal = String(payload.status || payload.payment_status || "").toUpperCase();
        let utrVal = String(payload.utr || "").trim();

        if (getRupayexToken(env)) {
          try {
            const st = await callRupayex(env, "/order-status", {
              method: "GET",
              params: { user_token: getRupayexToken(env), order_id: orderId },
            });
            if (st && st.payment_status) statusVal = String(st.payment_status).toUpperCase();
            if (st && st.utr) utrVal = String(st.utr).trim();
          } catch (_) {}
        }

        if (statusVal === "SUCCESS" || statusVal === "PAID" || statusVal === "COMPLETED") {
          await finalizeDepositSuccess(env, dep, utrVal, now);
        } else if (statusVal === "FAILED" || statusVal === "REJECTED" || statusVal === "CANCELLED") {
          await env.DB.prepare(
            `UPDATE deposits SET status = ?, reviewed_at = ? WHERE id = ? AND credited = 0`
          ).bind(statusVal, now, dep.id).run();
        }
        return jsonRes({ ok: true, order_id: orderId, status: statusVal || "RECEIVED" });
      }

      const user = await getAuthUser(request, env);

      if (path === "/api/promo/status" && request.method === "GET") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const today = new Date().toISOString().slice(0, 10);
        const teamCount = await env.DB.prepare(
          `SELECT COUNT(*) as cnt FROM users WHERE referred_by = ?`
        ).bind(user.id).first();

        return jsonRes({
          invite_code: user.invite_code,
          commission_balance: roundMoney(user.commission_balance),
          team_count: Number(teamCount?.cnt || 0),
          checked_in_today: user.last_checkin_date === today,
          checkin_streak: Number(user.checkin_streak || 0),
        });
      }

      if (path === "/api/promo/checkin" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const today = new Date().toISOString().slice(0, 10);
        if (user.last_checkin_date === today) {
          return jsonRes({ error: "Aaj ka Daily Check-in bonus pehle hi claim ho chuka hai" }, 400);
        }
        const nextStreak = Number(user.checkin_streak || 0) + 1;
        const reward = roundMoney(Math.min(50, 5 + (nextStreak % 7) * 2));
        const wagerAdd = roundMoney(reward * Number(env.WAGER_MULTIPLIER || 1));
        const now = Date.now();

        await env.DB.prepare(
          `UPDATE users
           SET wallet_balance = ROUND(wallet_balance + ?, 2),
               wager_required = ROUND(wager_required + ?, 2),
               last_checkin_date = ?, checkin_streak = ?
           WHERE id = ?`
        ).bind(reward, wagerAdd, today, nextStreak, user.id).run();

        const u = await env.DB.prepare(`SELECT wallet_balance FROM users WHERE id = ?`).bind(user.id).first();
        const newBal = roundMoney(u?.wallet_balance);

        await env.DB.prepare(
          `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
           VALUES (?, ?, 'BONUS', 'PROMO', ?, ?, ?, ?)`
        ).bind(uid("tx"), user.id, reward, newBal, `Daily Check-in Day ${nextStreak}`, now).run();

        return jsonRes({ ok: true, reward, balance: newBal, streak: nextStreak });
      }

      if (path === "/api/promo/claim-commission" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const comm = roundMoney(user.commission_balance);
        if (comm < 10) {
          return jsonRes({ error: "Minimum ₹10 commission hone par wallet mein transfer kar sakte hain" }, 400);
        }
        const wagerAdd = roundMoney(comm * Number(env.WAGER_MULTIPLIER || 1));
        const now = Date.now();

        await env.DB.prepare(
          `UPDATE users
           SET wallet_balance = ROUND(wallet_balance + ?, 2),
               wager_required = ROUND(wager_required + ?, 2),
               commission_balance = 0
           WHERE id = ? AND commission_balance >= 10`
        ).bind(comm, wagerAdd, user.id).run();

        const u = await env.DB.prepare(`SELECT wallet_balance FROM users WHERE id = ?`).bind(user.id).first();
        const newBal = roundMoney(u?.wallet_balance);

        await env.DB.prepare(
          `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
           VALUES (?, ?, 'COMMISSION', 'PROMO', ?, ?, 'Referral commission claimed', ?)`
        ).bind(uid("tx"), user.id, comm, newBal, now).run();

        return jsonRes({ ok: true, claimed: comm, balance: newBal });
      }

      if (path === "/api/wallet" && request.method === "GET") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const deposits = await env.DB.prepare(
          `SELECT id, amount, utr, gateway, gateway_order_id, status, created_at FROM deposits WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`
        ).bind(user.id).all();
        const withdrawals = await env.DB.prepare(
          `SELECT id, amount, method, upi_id, account_number, gateway, gateway_payout_id, status, created_at FROM withdrawals WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`
        ).bind(user.id).all();
        const tx = await env.DB.prepare(
          `SELECT id, type, game, amount, balance_after, meta, created_at FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`
        ).bind(user.id).all();

        return jsonRes({
          balance: roundMoney(user.wallet_balance),
          commission_balance: roundMoney(user.commission_balance),
          wager_required: roundMoney(user.wager_required),
          deposits: deposits.results || [],
          withdrawals: withdrawals.results || [],
          transactions: tx.results || [],
        });
      }

      // Create Rupayex Payment Order
      if (path === "/api/wallet/deposit/create-order" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const body = await request.json();
        const amount = roundMoney(body.amount || 0);
        const minDep = Number(env.MIN_DEPOSIT || 100);
        if (!Number.isFinite(amount) || amount < minDep || amount > 100000) {
          return jsonRes({ error: `Deposit amount ₹${minDep} se ₹100000 ke beech hona chahiye` }, 400);
        }

        const depId = uid("dep");
        const orderId = "FW" + Date.now() + Math.floor(100 + Math.random() * 900);
        const origin = url.origin;
        const redirectUrl = `${origin}/api/rupayex/callback?order_id=${encodeURIComponent(orderId)}`;

        const apiRes = await callRupayex(env, "/create-order", {
          method: "POST",
          formData: {
            user_token: getRupayexToken(env),
            amount: String(amount),
            order_id: orderId,
            redirect_url: redirectUrl,
            customer_mobile: user.phone,
            remark: `FieWin deposit ${user.phone}`,
          },
        });

        const payUrl = apiRes?.payment_url || apiRes?.url || apiRes?.data?.payment_url || apiRes?.data?.url || "";
        const now = Date.now();

        await env.DB.prepare(
          `INSERT INTO deposits (id, user_id, amount, utr, gateway, gateway_order_id, status, credited, created_at)
           VALUES (?, ?, ?, '', 'RUPAYEX', ?, 'PENDING', 0, ?)`
        ).bind(depId, user.id, amount, orderId, now).run();

        return jsonRes({
          ok: true,
          id: depId,
          order_id: orderId,
          payment_url: payUrl,
          raw: apiRes,
        });
      }

      // Verify & Sync Rupayex Order Status
      if (path === "/api/wallet/deposit/verify" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const body = await request.json();
        const orderId = String(body.order_id || "").trim();
        if (!orderId) return jsonRes({ error: "order_id required" }, 400);

        const dep = await env.DB.prepare(
          `SELECT * FROM deposits WHERE gateway_order_id = ? AND user_id = ?`
        ).bind(orderId, user.id).first();
        if (!dep) return jsonRes({ error: "Deposit order nahi mila" }, 404);

        const stRes = await callRupayex(env, "/order-status", {
          method: "GET",
          params: { user_token: getRupayexToken(env), order_id: orderId },
        });

        const payStatus = String(stRes?.payment_status || stRes?.status || "PENDING").toUpperCase();
        const utrVal = String(stRes?.utr || "").trim();
        const now = Date.now();

        if (payStatus === "SUCCESS" || payStatus === "PAID") {
          await finalizeDepositSuccess(env, dep, utrVal, now);
        } else if (payStatus === "FAILED" || payStatus === "REJECTED") {
          await env.DB.prepare(
            `UPDATE deposits SET status = ?, reviewed_at = ? WHERE id = ? AND credited = 0`
          ).bind(payStatus, now, dep.id).run();
        }

        const updatedUser = await env.DB.prepare(`SELECT wallet_balance, wager_required FROM users WHERE id = ?`).bind(user.id).first();
        return jsonRes({
          ok: true,
          order_id: orderId,
          payment_status: payStatus,
          utr: utrVal,
          balance: roundMoney(updatedUser?.wallet_balance),
          wager_required: roundMoney(updatedUser?.wager_required),
        });
      }

      // Create Rupayex Payout (UPI or Bank) + Instant Atomic Wallet Lock
      if (path === "/api/wallet/withdraw" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const body = await request.json();
        const amount = roundMoney(body.amount || 0);
        const method = String(body.method || "upi").toLowerCase() === "bank" ? "bank" : "upi";
        const accountHolder = String(body.account_holder || user.name || "Player").trim();
        const upiId = String(body.upi_id || "").trim();
        const accountNumber = String(body.account_number || "").trim();
        const ifscCode = String(body.ifsc_code || "").trim().toUpperCase();
        const bankName = String(body.bank_name || "").trim();

        const minWith = Number(env.MIN_WITHDRAW || 200);
        if (!Number.isFinite(amount) || amount < minWith) {
          return jsonRes({ error: `Minimum withdraw ₹${minWith} hai` }, 400);
        }
        if (method === "upi") {
          if (!/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/.test(upiId)) {
            return jsonRes({ error: "Valid UPI ID dalein (e.g. name@ybl)" }, 400);
          }
        } else {
          if (!/^\d{8,22}$/.test(accountNumber) || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode) || !bankName) {
            return jsonRes({ error: "Bank method ke liye Account Number, IFSC, aur Bank Name sahi dalein" }, 400);
          }
        }
        if (roundMoney(user.wager_required) > 0) {
          return jsonRes({ error: `Withdraw se pehle ₹${roundMoney(user.wager_required)} ka gameplay turnover poora karein` }, 400);
        }
        const pendingWd = await env.DB.prepare(
          `SELECT id FROM withdrawals WHERE user_id = ? AND status IN ('PENDING', 'APPROVED', 'PROCESSING')`
        ).bind(user.id).first();
        if (pendingWd) {
          return jsonRes({ error: "Aapki ek withdrawal request already process mein hai" }, 400);
        }

        const debited = await debitWalletAtomic(env, user.id, amount);
        if (!debited) {
          return jsonRes({ error: "Insufficient wallet balance" }, 400);
        }

        const wdId = uid("wd");
        const payoutId = "PO" + Date.now() + Math.floor(100 + Math.random() * 900);
        const now = Date.now();

        let gwRes;
        try {
          gwRes = await callRupayex(env, "/create-payout", {
            method: "POST",
            formData: {
              user_token: getRupayexToken(env),
              amount: String(amount),
              method,
              account_holder: accountHolder,
              account_number: method === "bank" ? accountNumber : "",
              ifsc_code: method === "bank" ? ifscCode : "",
              bank_name: method === "bank" ? bankName : "",
              upi_id: method === "upi" ? upiId : "",
              payout_id: payoutId,
            },
          });
        } catch (gwErr) {
          await creditWallet(env, user.id, amount, "REFUND", "WALLET", `Rupayex payout failed: ${gwErr.message}`, now);
          return jsonRes({ error: `Payout gateway error: ${gwErr.message}` }, 502);
        }

        const returnedPayoutId = String(gwRes?.data?.payout_id || gwRes?.payout_id || payoutId);
        const gwStatus = String(gwRes?.data?.status || gwRes?.status || "PENDING").toUpperCase();

        await env.DB.prepare(
          `INSERT INTO withdrawals (id, user_id, amount, method, account_holder, upi_id, account_number, ifsc_code, bank_name, gateway, gateway_payout_id, status, refunded, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'RUPAYEX', ?, ?, 0, ?)`
        ).bind(
          wdId, user.id, amount, method, accountHolder,
          method === "upi" ? upiId : null,
          method === "bank" ? accountNumber : null,
          method === "bank" ? ifscCode : null,
          method === "bank" ? bankName : null,
          returnedPayoutId, gwStatus, now
        ).run();

        await env.DB.prepare(
          `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
           VALUES (?, ?, 'WITHDRAW', 'WALLET', ?, ?, ?, ?)`
        ).bind(wdId, user.id, -amount, debited.balance, `Payout ${returnedPayoutId} (${method})`, now).run();

        if (gwStatus === "REJECTED" || gwStatus === "FAILED") {
          const wdRow = await env.DB.prepare(`SELECT * FROM withdrawals WHERE id = ?`).bind(wdId).first();
          await refundFailedPayout(env, wdRow, now);
        }

        return jsonRes({
          ok: true,
          id: wdId,
          payout_id: returnedPayoutId,
          status: gwStatus,
          balance: debited.balance,
        });
      }

      // Check Payout Status
      if (path === "/api/wallet/withdraw/status" && request.method === "GET") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const payoutId = String(url.searchParams.get("payout_id") || "").trim();
        if (!payoutId) return jsonRes({ error: "payout_id required" }, 400);

        const wd = await env.DB.prepare(
          `SELECT * FROM withdrawals WHERE gateway_payout_id = ? AND user_id = ?`
        ).bind(payoutId, user.id).first();
        if (!wd) return jsonRes({ error: "Payout record nahi mila" }, 404);

        const stRes = await callRupayex(env, "/payout-status", {
          method: "GET",
          params: { user_token: getRupayexToken(env), payout_id: payoutId },
        });
        const newStatus = String(stRes?.data?.status || stRes?.status || wd.status).toUpperCase();
        const now = Date.now();

        await env.DB.prepare(
          `UPDATE withdrawals SET status = ?, reviewed_at = ? WHERE id = ?`
        ).bind(newStatus, now, wd.id).run();

        if (newStatus === "REJECTED" || newStatus === "FAILED") {
          await refundFailedPayout(env, { ...wd, status: newStatus }, now);
        }

        const u = await env.DB.prepare(`SELECT wallet_balance FROM users WHERE id = ?`).bind(user.id).first();
        return jsonRes({
          ok: true,
          payout_id: payoutId,
          status: newStatus,
          balance: roundMoney(u?.wallet_balance),
        });
      }

      if (path === "/api/wingo/state" && request.method === "GET") {
        const mode = url.searchParams.get("mode") === "3M" ? "3M" : "1M";
        const state = await ensureAndSettleWingo(env, mode);
        let myBets = [];
        if (user) {
          const res = await env.DB.prepare(
            `SELECT * FROM wingo_bets WHERE user_id = ? AND mode = ? ORDER BY created_at DESC LIMIT 20`
          ).bind(user.id, mode).all();
          myBets = res.results || [];
        }
        return jsonRes({ ...state, myBets });
      }

      if (path === "/api/wingo/bet" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Login karke bet lagayein" }, 401);
        const body = await request.json();
        const mode = body.mode === "3M" ? "3M" : "1M";
        const state = await ensureAndSettleWingo(env, mode);
        const amount = roundMoney(body.amount || 0);
        const betType = String(body.bet_type || "").toUpperCase();
        const betValue = String(body.bet_value || "").toUpperCase();

        if (!Number.isFinite(amount) || amount < 10) {
          return jsonRes({ error: "Minimum bet ₹10 hai" }, 400);
        }
        if (state.activeRound.remaining_seconds <= 5) {
          return jsonRes({ error: "Last 5s betting locked! Agle round mein lagayein." }, 400);
        }
        if (betType === "COLOUR" && !["GREEN", "RED", "VIOLET"].includes(betValue)) {
          return jsonRes({ error: "Invalid colour" }, 400);
        }
        if (betType === "SIZE" && !["BIG", "SMALL"].includes(betValue)) {
          return jsonRes({ error: "Invalid size (BIG/SMALL)" }, 400);
        }
        if (betType === "NUMBER" && !["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].includes(betValue)) {
          return jsonRes({ error: "Invalid number" }, 400);
        }

        const debited = await debitWalletAtomic(env, user.id, amount);
        if (!debited) {
          return jsonRes({ error: "Wallet balance kam hai. Pehle Deposit karein." }, 400);
        }

        const now = Date.now();
        const betId = uid("bet");
        await env.DB.prepare(
          `INSERT INTO wingo_bets (id, round_id, mode, period_id, user_id, bet_type, bet_value, amount, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`
        ).bind(betId, state.activeRound.id, mode, state.activeRound.period_id, user.id, betType, betValue, amount, now).run();

        await env.DB.prepare(
          `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
           VALUES (?, ?, 'BET', ?, ?, ?, ?, ?)`
        ).bind(betId, user.id, `WINGO_${mode}`, -amount, debited.balance, `${mode} #${state.activeRound.period_id}: ${betValue}`, now).run();

        await creditBetCommission(env, user, amount);

        return jsonRes({ ok: true, bet_id: betId, balance: debited.balance, wager_required: debited.wager_required });
      }

      if (path === "/api/game/play" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Login karke game khelein" }, 401);
        const body = await request.json();
        const game = String(body.game || "").toUpperCase();
        const amount = roundMoney(body.amount || 0);
        const choice = String(body.choice || "").toUpperCase();

        if (!Number.isFinite(amount) || amount < 10) {
          return jsonRes({ error: "Minimum stake ₹10 hai" }, 400);
        }

        const debited = await debitWalletAtomic(env, user.id, amount);
        if (!debited) {
          return jsonRes({ error: "Insufficient balance" }, 400);
        }

        const now = Date.now();
        await env.DB.prepare(
          `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
           VALUES (?, ?, 'BET', ?, ?, ?, ?, ?)`
        ).bind(uid("tx"), user.id, game, -amount, debited.balance, `${game} stake (${choice || "PLAY"})`, now).run();

        await creditBetCommission(env, user, amount);

        let winAmount = 0;
        let outcome = {};

        if (game === "SLOTS") {
          const syms = ["7", "BAR", "DIAMOND", "CHERRY", "BELL", "LEMON"];
          const reels = [0, 1, 2].map(() => syms[Math.floor(Math.random() * syms.length)]);
          if (reels[0] === reels[1] && reels[1] === reels[2]) {
            winAmount = reels[0] === "7" ? roundMoney(amount * 10) : roundMoney(amount * 4);
          } else if (reels[0] === reels[1] || reels[1] === reels[2] || reels[0] === reels[2]) {
            winAmount = roundMoney(amount * 1.4);
          }
          outcome = { reels };
        } else if (game === "DRAGON_TIGER") {
          if (!["DRAGON", "TIGER", "TIE"].includes(choice)) {
            return jsonRes({ error: "Choose DRAGON, TIGER, or TIE" }, 400);
          }
          const deck = createShuffledDeck();
          const dragon = deck.pop();
          const tiger = deck.pop();
          const winner = dragon.val > tiger.val ? "DRAGON" : tiger.val > dragon.val ? "TIGER" : "TIE";
          if (choice === winner) {
            winAmount = winner === "TIE" ? roundMoney(amount * 8) : roundMoney(amount * 1.95);
          }
          outcome = { dragon: dragon.code, tiger: tiger.code, winner, choice };
        } else if (game === "ANDAR_BAHAR") {
          if (!["ANDAR", "BAHAR"].includes(choice)) {
            return jsonRes({ error: "Choose ANDAR or BAHAR" }, 400);
          }
          const deck = createShuffledDeck();
          const joker = deck.pop();
          const drawn = [];
          let winningSide = "ANDAR";
          while (deck.length > 0 && drawn.length < 30) {
            const side = drawn.length % 2 === 0 ? "ANDAR" : "BAHAR";
            const card = deck.pop();
            drawn.push(`${side[0]}:${card.code}`);
            if (card.val === joker.val) {
              winningSide = side;
              break;
            }
          }
          if (choice === winningSide) {
            winAmount = roundMoney(amount * 1.9);
          }
          outcome = { joker: joker.code, winningSide, cardsDrawn: drawn.length, sequence: drawn.slice(-8), choice };
        } else if (game === "TEEN_PATTI") {
          const deck = createShuffledDeck();
          const pCards = [deck.pop(), deck.pop(), deck.pop()];
          const dCards = [deck.pop(), deck.pop(), deck.pop()];
          const pEval = evalTeenPatti(pCards);
          const dEval = evalTeenPatti(dCards);
          const won = pEval.score >= dEval.score;
          if (won) winAmount = roundMoney(amount * 1.92);
          outcome = {
            playerCards: pCards.map(c => c.code),
            playerHand: `${pEval.name} (${pEval.label})`,
            dealerCards: dCards.map(c => c.code),
            dealerHand: `${dEval.name} (${dEval.label})`,
            won,
          };
        } else if (game === "RUMMY") {
          const deck = createShuffledDeck();
          const pCards = [];
          const dCards = [];
          for (let i = 0; i < 7; i++) {
            pCards.push(deck.pop());
            dCards.push(deck.pop());
          }
          const pRes = evalRummyHand(pCards);
          const dRes = evalRummyHand(dCards);
          const won = pRes.deadwood <= dRes.deadwood;
          if (won) winAmount = roundMoney(amount * 1.95);
          outcome = {
            playerCards: pCards.map(c => c.code),
            playerDeadwood: pRes.deadwood,
            playerMelds: pRes.melds,
            dealerCards: dCards.map(c => c.code),
            dealerDeadwood: dRes.deadwood,
            won,
          };
        } else {
          return jsonRes({ error: "Unsupported game" }, 400);
        }

        const finalBal = winAmount > 0
          ? await creditWallet(env, user.id, winAmount, "WIN", game, `${game} win`, now)
          : debited.balance;

        await env.DB.prepare(
          `INSERT INTO game_rounds (id, user_id, game, stake, payout, status, details_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(uid("rnd"), user.id, game, amount, winAmount, winAmount > 0 ? "WON" : "LOST", JSON.stringify(outcome), now).run();

        return jsonRes({
          ok: true,
          win_amount: winAmount,
          balance: finalBal,
          wager_required: debited.wager_required,
          outcome,
        });
      }

      // Admin APIs
      if (path.startsWith("/api/admin/")) {
        const pin = request.headers.get("X-Admin-Pin") || "";
        if (!env.ADMIN_PIN || !pin.trim() || pin.trim() !== String(env.ADMIN_PIN).trim()) {
          return jsonRes({ error: "Invalid Admin PIN" }, 403);
        }

        if (path === "/api/admin/users" && request.method === "GET") {
          const q = String(url.searchParams.get("q") || "").trim().slice(0, 80);
          const like = "%" + q + "%";
          const users = await env.DB.prepare(
            `SELECT id, phone, name, invite_code, wallet_balance, commission_balance, wager_required, created_at
             FROM users
             WHERE (? = '' OR phone LIKE ? OR name LIKE ? OR invite_code LIKE ?)
             ORDER BY created_at DESC LIMIT 100`
          ).bind(q, like, like, like).all();
          return jsonRes({ users: users.results || [] });
        }

        if (path === "/api/admin/user/ledger" && request.method === "GET") {
          const userId = String(url.searchParams.get("user_id") || "").trim();
          if (!userId) return jsonRes({ error: "user_id required" }, 400);
          const target = await env.DB.prepare(
            `SELECT id, phone, name, invite_code, wallet_balance, commission_balance, wager_required, created_at
             FROM users WHERE id = ?`
          ).bind(userId).first();
          if (!target) return jsonRes({ error: "User not found" }, 404);
          const rows = await env.DB.prepare(
            `SELECT id, type, game, amount, balance_after, meta, created_at
             FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`
          ).bind(userId).all();
          return jsonRes({ user: target, transactions: rows.results || [] });
        }

        if (path === "/api/admin/user/adjust" && request.method === "POST") {
          const body = await request.json();
          const userId = String(body.user_id || "").trim();
          const direction = body.direction === "DEDUCT" ? "DEDUCT" : "ADD";
          const amount = roundMoney(body.amount);
          const reason = String(body.reason || "").trim().slice(0, 160);
          if (!userId || !Number.isFinite(amount) || amount <= 0 || amount > 1000000 || !reason) {
            return jsonRes({ error: "User, valid amount (₹0.01–₹1000000), and reason required" }, 400);
          }
          const delta = direction === "ADD" ? amount : -amount;
          const before = await env.DB.prepare(
            `SELECT wallet_balance FROM users WHERE id = ?`
          ).bind(userId).first();
          if (!before) return jsonRes({ error: "User not found" }, 404);
          if (direction === "DEDUCT" && roundMoney(before.wallet_balance) < amount) {
            return jsonRes({ error: "Deduct amount current wallet balance se zyada nahi ho sakta" }, 400);
          }
          const expected = roundMoney(Number(before.wallet_balance || 0) + delta);
          const now = Date.now();
          const txId = uid("admin_tx");
          const batch = await env.DB.batch([
            env.DB.prepare(
              `UPDATE users SET wallet_balance = ROUND(wallet_balance + ?, 2)
               WHERE id = ? AND wallet_balance + ? >= 0 AND ABS(wallet_balance - ?) < 0.001`
            ).bind(delta, userId, delta, roundMoney(before.wallet_balance)),
            env.DB.prepare(
              `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
               SELECT ?, id, 'ADMIN_ADJUSTMENT', 'WALLET', ?, wallet_balance, ?, ?
               FROM users WHERE id = ? AND ABS(wallet_balance - ?) < 0.001`
            ).bind(txId, delta, `Admin ${direction.toLowerCase()}: ${reason}`, now, userId, expected),
          ]);
          if (!batch?.[0]?.meta?.changes) {
            return jsonRes({ error: "Wallet update nahi hua. Balance refresh karke dobara check karein." }, 409);
          }
          const updated = await env.DB.prepare(
            `SELECT wallet_balance FROM users WHERE id = ?`
          ).bind(userId).first();
          return jsonRes({ ok: true, balance: roundMoney(updated?.wallet_balance), transaction_id: txId });
        }

        if (path === "/api/admin/dashboard" && request.method === "GET") {
          const s1 = await ensureAndSettleWingo(env, "1M");
          const s3 = await ensureAndSettleWingo(env, "3M");
          const pendingDep = await env.DB.prepare(
            `SELECT d.*, u.phone, u.name FROM deposits d JOIN users u ON d.user_id = u.id
             WHERE d.status = 'PENDING' ORDER BY d.created_at DESC`
          ).all();
          const pendingWd = await env.DB.prepare(
            `SELECT w.*, u.phone, u.name FROM withdrawals w JOIN users u ON w.user_id = u.id
             WHERE w.status IN ('PENDING', 'APPROVED', 'PROCESSING') ORDER BY w.created_at DESC`
          ).all();
          const usersRes = await env.DB.prepare(
            `SELECT id, phone, name, invite_code, wallet_balance, commission_balance, wager_required, created_at
             FROM users ORDER BY created_at DESC LIMIT 50`
          ).all();
          const totalUsers = await env.DB.prepare(`SELECT COUNT(*) AS total FROM users`).first();

          let gatewayBalance = null;
          if (getRupayexToken(env)) {
            try {
              const balRes = await callRupayex(env, "/wallet-balance", {
                method: "GET",
                params: { user_token: getRupayexToken(env) },
              });
              gatewayBalance = balRes?.balance ?? balRes?.data?.balance ?? null;
            } catch (_) {}
          }

          return jsonRes({
            round1M: s1.activeRound,
            round3M: s3.activeRound,
            gatewayBalance,
            pendingDeposits: pendingDep.results || [],
            pendingWithdrawals: pendingWd.results || [],
            users: usersRes.results || [],
            totalUsers: Number(totalUsers?.total || 0),
          });
        }

        if (path === "/api/admin/deposit/sync" && request.method === "POST") {
          const body = await request.json();
          const orderId = String(body.order_id || "").trim();
          if (!orderId) return jsonRes({ error: "order_id required" }, 400);
          const dep = await env.DB.prepare(`SELECT * FROM deposits WHERE gateway_order_id = ?`).bind(orderId).first();
          if (!dep) return jsonRes({ error: "Order not found" }, 404);

          const stRes = await callRupayex(env, "/order-status", {
            method: "GET",
            params: { user_token: getRupayexToken(env), order_id: orderId },
          });
          const st = String(stRes?.payment_status || stRes?.status || "PENDING").toUpperCase();
          const utrVal = String(stRes?.utr || "").trim();
          const now = Date.now();
          if (st === "SUCCESS" || st === "PAID") {
            await finalizeDepositSuccess(env, dep, utrVal, now);
          } else if (st === "FAILED" || st === "REJECTED") {
            await env.DB.prepare(`UPDATE deposits SET status = ?, reviewed_at = ? WHERE id = ? AND credited = 0`).bind(st, now, dep.id).run();
          }
          return jsonRes({ ok: true, status: st, utr: utrVal });
        }

        if (path === "/api/admin/withdraw/sync" && request.method === "POST") {
          const body = await request.json();
          const payoutId = String(body.payout_id || "").trim();
          if (!payoutId) return jsonRes({ error: "payout_id required" }, 400);
          const wd = await env.DB.prepare(`SELECT * FROM withdrawals WHERE gateway_payout_id = ?`).bind(payoutId).first();
          if (!wd) return jsonRes({ error: "Payout not found" }, 404);

          const stRes = await callRupayex(env, "/payout-status", {
            method: "GET",
            params: { user_token: getRupayexToken(env), payout_id: payoutId },
          });
          const st = String(stRes?.data?.status || stRes?.status || wd.status).toUpperCase();
          const now = Date.now();
          await env.DB.prepare(`UPDATE withdrawals SET status = ?, reviewed_at = ? WHERE id = ?`).bind(st, now, wd.id).run();
          if (st === "REJECTED" || st === "FAILED") {
            await refundFailedPayout(env, { ...wd, status: st }, now);
          }
          return jsonRes({ ok: true, status: st });
        }

        if (path === "/api/admin/round/set-result" && request.method === "POST") {
          const body = await request.json();
          const mode = body.mode === "3M" ? "3M" : "1M";
          const state = await ensureAndSettleWingo(env, mode);
          const num = body.number === null || body.number === "" ? null : Number(body.number);
          if (num !== null && (!Number.isInteger(num) || num < 0 || num > 9)) {
            return jsonRes({ error: "Number 0 se 9 ke beech hona chahiye" }, 400);
          }
          await env.DB.prepare(
            `UPDATE wingo_rounds SET manual_number = ? WHERE id = ?`
          ).bind(num, state.activeRound.id).run();
          return jsonRes({ ok: true, mode, period_id: state.activeRound.period_id, manual_number: num });
        }
      }

      return jsonRes({ error: "Not found" }, 404);
    } catch (err) {
      return jsonRes({ error: err.message || "Server error" }, 500);
    }
  },
};
