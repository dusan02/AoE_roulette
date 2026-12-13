import type { VercelRequest, VercelResponse } from '@vercel/node';
import { pool } from '../_db.js';
import type { SleepScore } from '../../src/types/index.js';

// PUT    /api/sleep-scores/:id  → update an existing score
// DELETE /api/sleep-scores/:id  → delete a score
export default async function handler(req: VercelRequest, res: VercelResponse) {

  const { id } = req.query as { id: string };
  if (!id) {
    return res.status(400).json({ error: 'Chýba ID sleep score.' });
  }

  if (req.method === 'PUT') {
    const body = req.body as Partial<SleepScore>;

    if (typeof body?.score !== 'number') {
      return res.status(400).json({ error: 'Neplatné dáta sleep score.' });
    }

    // Validate score range (integer 0–100)
    if (!Number.isInteger(body.score) || body.score < 0 || body.score > 100) {
      return res.status(400).json({ error: 'Skóre musí byť celé číslo 0–100.' });
    }

    try {
      const result = await pool.query(
        `UPDATE sleep_scores SET score = $2
         WHERE id = $1
         RETURNING id, week_start_date, day_of_week, player, score`,
        [id, body.score]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Sleep score nebol nájdený.' });
      }

      const r = result.rows[0];
      const saved: SleepScore = {
        id: r.id,
        weekStartDate: r.week_start_date,
        dayOfWeek: Number(r.day_of_week),
        player: r.player,
        score: Number(r.score),
      };
      return res.status(200).json({ score: saved });
    } catch (err) {
      console.error('[sleep-scores PUT] Error:', err);
      return res.status(500).json({ error: 'Nepodarilo sa upraviť sleep score.' });
    }
  }

  if (req.method === 'DELETE') {
    try {
      await pool.query('DELETE FROM sleep_scores WHERE id = $1', [id]);
      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error('[sleep-scores DELETE] Error:', err);
      return res.status(500).json({ error: 'Nepodarilo sa vymazať sleep score.' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
