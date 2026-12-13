import type { VercelRequest, VercelResponse } from '@vercel/node';
import { pool } from '../_db.js';
import type { SleepScore } from '../../src/types/index.js';

// Auto-create the table on first request (idempotent).
// Avoids requiring a manual SQL migration step.
let tableReady = false;

async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS sleep_scores (
      id              TEXT PRIMARY KEY,
      week_start_date TEXT NOT NULL,
      day_of_week     SMALLINT NOT NULL,
      player          TEXT NOT NULL,
      score           SMALLINT NOT NULL,
      score_date      DATE NOT NULL,
      created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT sleep_scores_score_range CHECK (score >= 0 AND score <= 100),
      CONSTRAINT sleep_scores_day_range CHECK (day_of_week >= 0 AND day_of_week <= 6),
      CONSTRAINT sleep_scores_player_valid CHECK (player IN ('dusan', 'michal')),
      CONSTRAINT sleep_scores_unique UNIQUE (week_start_date, day_of_week, player)
    );
    CREATE INDEX IF NOT EXISTS idx_sleep_scores_week
      ON sleep_scores (week_start_date, day_of_week, player);
  `);
  tableReady = true;
}

// GET  /api/sleep-scores  → list all sleep scores (newest week first)
// POST /api/sleep-scores  → create a sleep score (immutable: ON CONFLICT DO NOTHING)
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await ensureTable();
  } catch (err) {
    console.error('[sleep-scores] Table creation failed:', err);
    return res.status(500).json({ error: 'Nepodarilo sa inicializovať sleep scores.' });
  }

  if (req.method === 'GET') {
    try {
      const result = await pool.query(
        `SELECT id, week_start_date, day_of_week, player, score
         FROM sleep_scores
         ORDER BY week_start_date DESC, day_of_week ASC, player ASC`
      );
      const scores: SleepScore[] = result.rows.map((r) => ({
        id: r.id,
        weekStartDate: r.week_start_date,
        dayOfWeek: Number(r.day_of_week),
        player: r.player,
        score: Number(r.score),
      }));
      return res.status(200).json({ scores });
    } catch (err) {
      console.error('[sleep-scores GET] Error:', err);
      return res.status(500).json({ error: 'Nepodarilo sa načítať sleep scores.' });
    }
  }

  if (req.method === 'POST') {
    const body = req.body as Partial<SleepScore>;

    // ── Validate all required fields ──
    if (
      !body ||
      typeof body.weekStartDate !== 'string' ||
      typeof body.dayOfWeek !== 'number' ||
      typeof body.player !== 'string' ||
      typeof body.score !== 'number'
    ) {
      return res.status(400).json({ error: 'Neplatné dáta sleep score.' });
    }

    // Validate weekStartDate format (YYYY-MM-DD)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.weekStartDate)) {
      return res.status(400).json({ error: 'weekStartDate musí byť vo formáte YYYY-MM-DD.' });
    }

    // Validate that weekStartDate is a real date
    const parsed = new Date(body.weekStartDate + 'T00:00:00Z');
    if (isNaN(parsed.getTime())) {
      return res.status(400).json({ error: 'Neplatný dátum.' });
    }

    // Validate score range (integer 0–100)
    if (!Number.isInteger(body.score) || body.score < 0 || body.score > 100) {
      return res.status(400).json({ error: 'Skóre musí byť celé číslo 0–100.' });
    }

    // Validate day of week (integer 0–6)
    if (!Number.isInteger(body.dayOfWeek) || body.dayOfWeek < 0 || body.dayOfWeek > 6) {
      return res.status(400).json({ error: 'Deň v týždni musí byť 0–6.' });
    }

    // Validate player
    if (body.player !== 'dusan' && body.player !== 'michal') {
      return res.status(400).json({ error: 'Hráč musí byť dusan alebo michal.' });
    }

    // ── Server generates the id (don't trust client-supplied id) ──
    const id = `${body.weekStartDate}_${body.player}_${body.dayOfWeek}`;

    // Compute the actual calendar date (week_start_date + day_of_week days)
    // week_start_date is a Monday; adding day_of_week gives the actual date.
    const scoreDate = new Date(body.weekStartDate + 'T00:00:00Z');
    scoreDate.setUTCDate(scoreDate.getUTCDate() + body.dayOfWeek);
    const scoreDateStr = scoreDate.toISOString().slice(0, 10); // YYYY-MM-DD

    try {
      // Insert with ON CONFLICT DO NOTHING → once saved, a score is immutable.
      // We return the row as it exists in the DB afterwards so the client can
      // detect whether the insert was a no-op (score already existed).
      const result = await pool.query(
        `INSERT INTO sleep_scores (id, week_start_date, day_of_week, player, score, score_date, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING
         RETURNING id, week_start_date, day_of_week, player, score`,
        [id, body.weekStartDate, body.dayOfWeek, body.player, body.score, scoreDateStr, null]
      );

      if (result.rowCount && result.rowCount > 0) {
        const r = result.rows[0];
        const saved: SleepScore = {
          id: r.id,
          weekStartDate: r.week_start_date,
          dayOfWeek: Number(r.day_of_week),
          player: r.player,
          score: Number(r.score),
        };
        return res.status(201).json({ score: saved, created: true });
      }

      // Row already existed — fetch it so the client stays in sync with the
      // actual DB value (the client's submitted score was silently ignored).
      const existing = await pool.query(
        `SELECT id, week_start_date, day_of_week, player, score
         FROM sleep_scores WHERE id = $1`,
        [id]
      );
      if (existing.rows.length > 0) {
        const r = existing.rows[0];
        const saved: SleepScore = {
          id: r.id,
          weekStartDate: r.week_start_date,
          dayOfWeek: Number(r.day_of_week),
          player: r.player,
          score: Number(r.score),
        };
        return res.status(200).json({ score: saved, created: false });
      }

      // Should not reach here, but handle gracefully
      return res.status(500).json({ error: 'Nepodarilo sa uložiť sleep score.' });
    } catch (err) {
      console.error('[sleep-scores POST] Error:', err);
      return res.status(500).json({ error: 'Nepodarilo sa uložiť sleep score.' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
