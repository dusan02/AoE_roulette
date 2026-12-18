import type { VercelRequest, VercelResponse } from '@vercel/node';
import { pool } from './_db.js';

export interface RemoteSettings {
  player1Name?: string;
  player2Name?: string;
  strongCivIds?: string[];
  civTier?: 'strong' | 'weak';
  enabledMapIds?: string[];
  allowDuplicateCivs?: boolean;
}

async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_settings (
      id         TEXT PRIMARY KEY DEFAULT 'default',
      settings   JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

// GET /api/settings  → fetch persisted shared settings (or null if not saved yet)
// PUT /api/settings  → upsert shared settings
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    try {
      await ensureTable();
      const result = await pool.query(
        `SELECT settings, updated_at FROM app_settings WHERE id = 'default' LIMIT 1`
      );
      if (result.rows.length === 0) {
        return res.status(200).json({ settings: null });
      }
      return res.status(200).json({
        settings: result.rows[0].settings as RemoteSettings,
        updatedAt: result.rows[0].updated_at,
      });
    } catch (err) {
      console.error('[settings GET] Error:', err);
      return res.status(500).json({ error: 'Nepodarilo sa načítať nastavenia.' });
    }
  }

  if (req.method === 'PUT') {
    const body = req.body as RemoteSettings | null;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Neplatné nastavenia.' });
    }

    const sanitized: RemoteSettings = {};
    if (typeof body.player1Name === 'string' && body.player1Name.trim()) {
      sanitized.player1Name = body.player1Name.trim().slice(0, 40);
    }
    if (typeof body.player2Name === 'string' && body.player2Name.trim()) {
      sanitized.player2Name = body.player2Name.trim().slice(0, 40);
    }
    if (Array.isArray(body.strongCivIds)) {
      sanitized.strongCivIds = body.strongCivIds.filter((x): x is string => typeof x === 'string');
    }
    if (body.civTier === 'strong' || body.civTier === 'weak') {
      sanitized.civTier = body.civTier;
    }
    if (Array.isArray(body.enabledMapIds)) {
      sanitized.enabledMapIds = body.enabledMapIds.filter((x): x is string => typeof x === 'string');
    }
    if (typeof body.allowDuplicateCivs === 'boolean') {
      sanitized.allowDuplicateCivs = body.allowDuplicateCivs;
    }

    try {
      await ensureTable();
      await pool.query(
        `INSERT INTO app_settings (id, settings, updated_at)
         VALUES ('default', $1::jsonb, NOW())
         ON CONFLICT (id)
         DO UPDATE SET settings = EXCLUDED.settings, updated_at = NOW()`,
        [JSON.stringify(sanitized)]
      );
      return res.status(200).json({ settings: sanitized });
    } catch (err) {
      console.error('[settings PUT] Error:', err);
      return res.status(500).json({ error: 'Nepodarilo sa uložiť nastavenia.' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
