-- ============================================================
-- AoE IV Roulette – Database Schema
-- Run this once in your Vercel Postgres / Neon console
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matches (
  id               TEXT PRIMARY KEY,
  date             TEXT NOT NULL,
  map_id           TEXT NOT NULL,
  player1_civ_id   TEXT NOT NULL,
  player1_color_id TEXT NOT NULL DEFAULT '',
  player2_civ_id   TEXT NOT NULL,
  player2_color_id TEXT NOT NULL DEFAULT '',
  winner           TEXT NOT NULL,
  created_by       UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for listing matches newest-first
CREATE INDEX IF NOT EXISTS idx_matches_created_at ON matches (created_at DESC);

-- ============================================================
-- Sleep Score – weekly competition between Dušan and Michal
-- ============================================================
--
-- If the table does NOT exist yet (fresh install):
--   Just run the CREATE TABLE below — that's it.
--
-- If an earlier version of the table already exists (created during
-- development before the score_date column / unique constraint were added):
--   DROP TABLE sleep_scores;
--   Then run the CREATE TABLE below.
--   (The table only holds test data at this point, so dropping is safe.
--    If you have real data you need to keep, inspect it first and back it up.)

CREATE TABLE IF NOT EXISTS sleep_scores (
  id              TEXT PRIMARY KEY,          -- `${weekStartDate}_${player}_${dayOfWeek}`
  week_start_date TEXT NOT NULL,             -- ISO date (Monday) e.g. "2026-09-07"
  day_of_week     SMALLINT NOT NULL,          -- 0=Mon … 6=Sun
  player          TEXT NOT NULL,              -- 'dusan' | 'michal'
  score           SMALLINT NOT NULL,          -- 0–100
  score_date      DATE NOT NULL,             -- actual calendar date (week_start_date + day_of_week)
  created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT sleep_scores_score_range CHECK (score >= 0 AND score <= 100),
  CONSTRAINT sleep_scores_day_range CHECK (day_of_week >= 0 AND day_of_week <= 6),
  CONSTRAINT sleep_scores_player_valid CHECK (player IN ('dusan', 'michal')),
  -- Defense-in-depth: even if the id generation logic changes, this ensures
  -- only one score per player per day per week.
  CONSTRAINT sleep_scores_unique UNIQUE (week_start_date, day_of_week, player)
);

-- Index for listing scores by week
CREATE INDEX IF NOT EXISTS idx_sleep_scores_week ON sleep_scores (week_start_date, day_of_week, player);


-- ============================================================
-- Shared App Settings (strong/weak civs, maps, player names)
-- ============================================================
CREATE TABLE IF NOT EXISTS app_settings (
  id         TEXT PRIMARY KEY DEFAULT 'default',
  settings   JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
