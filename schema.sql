-- FieWin v4 D1 Schema (Rupayex Payment + Payout Gateway Integration + Atomic Wallet + Real Games)
-- Apply: npx wrangler d1 execute fiewin-new-db --file=./schema.sql --remote

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  phone TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL,
  referred_by TEXT,
  wallet_balance REAL NOT NULL DEFAULT 0.00,
  commission_balance REAL NOT NULL DEFAULT 0.00,
  wager_required REAL NOT NULL DEFAULT 0.00,
  last_checkin_date TEXT,
  checkin_streak INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS deposits (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  amount REAL NOT NULL,
  utr TEXT,
  gateway TEXT NOT NULL DEFAULT 'RUPAYEX', -- RUPAYEX or MANUAL_UTR
  gateway_order_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, SUCCESS, APPROVED, FAILED, REJECTED
  credited INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  reviewed_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS withdrawals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  amount REAL NOT NULL,
  method TEXT NOT NULL DEFAULT 'upi', -- upi or bank
  account_holder TEXT NOT NULL DEFAULT '',
  upi_id TEXT,
  account_number TEXT,
  ifsc_code TEXT,
  bank_name TEXT,
  gateway TEXT NOT NULL DEFAULT 'RUPAYEX',
  gateway_payout_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, PROCESSING, SUCCESS, PAID, FAILED, REJECTED
  refunded INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  reviewed_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL, -- DEPOSIT, WITHDRAW, BET, WIN, REFUND, BONUS, COMMISSION
  game TEXT NOT NULL, -- WALLET, WINGO_1M, WINGO_3M, SLOTS, ANDAR_BAHAR, DRAGON_TIGER, TEEN_PATTI, RUMMY, PROMO
  amount REAL NOT NULL,
  balance_after REAL NOT NULL,
  meta TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS wingo_rounds (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL, -- 1M or 3M
  period_id TEXT NOT NULL,
  end_time INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'BETTING',
  winning_number INTEGER,
  winning_colour TEXT,
  winning_size TEXT,
  manual_number INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS wingo_bets (
  id TEXT PRIMARY KEY,
  round_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  period_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  bet_type TEXT NOT NULL, -- COLOUR, NUMBER, SIZE
  bet_value TEXT NOT NULL, -- GREEN, RED, VIOLET, BIG, SMALL, or 0-9
  amount REAL NOT NULL,
  payout REAL NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'PENDING',
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS game_rounds (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  game TEXT NOT NULL,
  stake REAL NOT NULL,
  payout REAL NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL, -- WON, LOST
  details_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
