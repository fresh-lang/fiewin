-- Upgrade the existing FieWin D1 schema without losing account or wallet history.
-- Rebuild deposits so generated gateway orders can use blank/NULL UTR values safely.
-- Rebuild withdrawals so bank payouts can store bank details without a required UPI ID.

CREATE TABLE deposits_new (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  amount REAL NOT NULL,
  utr TEXT,
  gateway TEXT NOT NULL DEFAULT 'RUPAYEX',
  gateway_order_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'PENDING',
  credited INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  reviewed_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

INSERT INTO deposits_new (id, user_id, amount, utr, gateway, gateway_order_id, status, credited, created_at, reviewed_at)
SELECT id, user_id, amount, NULLIF(utr, ''), COALESCE(gateway, 'RUPAYEX'), gateway_order_id, status, COALESCE(credited, 0), created_at, reviewed_at
FROM deposits;

DROP TABLE deposits;
ALTER TABLE deposits_new RENAME TO deposits;
CREATE UNIQUE INDEX IF NOT EXISTS idx_deposits_utr_unique ON deposits(utr) WHERE utr IS NOT NULL AND utr <> '';

CREATE TABLE withdrawals_new (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  amount REAL NOT NULL,
  method TEXT NOT NULL DEFAULT 'upi',
  account_holder TEXT NOT NULL DEFAULT '',
  upi_id TEXT,
  account_number TEXT,
  ifsc_code TEXT,
  bank_name TEXT,
  gateway TEXT NOT NULL DEFAULT 'RUPAYEX',
  gateway_payout_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'PENDING',
  refunded INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  reviewed_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

INSERT INTO withdrawals_new (id, user_id, amount, method, account_holder, upi_id, status, created_at, reviewed_at)
SELECT id, user_id, amount, 'upi', '', upi_id, status, created_at, reviewed_at
FROM withdrawals;

DROP TABLE withdrawals;
ALTER TABLE withdrawals_new RENAME TO withdrawals;

CREATE INDEX IF NOT EXISTS idx_sessions_user_expiry ON sessions(user_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_deposits_user_created ON deposits(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_deposits_status_created ON deposits(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_withdrawals_user_created ON withdrawals(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_withdrawals_status_created ON withdrawals(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_user_created ON transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wingo_rounds_mode_status_end ON wingo_rounds(mode, status, end_time);
CREATE INDEX IF NOT EXISTS idx_wingo_bets_round_status ON wingo_bets(round_id, status);
CREATE INDEX IF NOT EXISTS idx_wingo_bets_user_created ON wingo_bets(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_game_rounds_user_created ON game_rounds(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_referred_by ON users(referred_by);
