import { Router } from 'express';
import {
  COARSE_DISTRICTS,
  computeTrends,
  extractCoordsFromCoarseLocation,
  listSignals,
  seedDemoSignals,
} from '../services/signals.js';

const router = Router();

/**
 * GET /api/signals
 * Returns anonymized community signals + computed weekly trend alerts.
 */
router.get('/signals', async (req, res) => {
  try {
    const category = String(req.query.category || 'all');
    const urgency = String(req.query.urgency || 'all');
    const { signals, storage } = await listSignals({ category, urgency, limit: 500 });

    const enriched = signals.map((s) => ({
      ...s,
      ...extractCoordsFromCoarseLocation(s.coarse_location),
    }));

    const summary = computeTrends(signals);

    res.json({
      storage,
      districts: COARSE_DISTRICTS,
      signals: enriched,
      ...summary,
    });
  } catch (err) {
    console.error('[GET /api/signals error]', err?.message || err);
    res.status(500).json({ error: 'Unable to load community radar signals.' });
  }
});

/**
 * POST /api/signals/seed
 * One-click demo seeder inserting ~200 realistic anonymized signals.
 */
router.post('/signals/seed', async (_req, res) => {
  try {
    const result = await seedDemoSignals();
    const enriched = result.signals.map((s) => ({
      ...s,
      ...extractCoordsFromCoarseLocation(s.coarse_location),
    }));
    const summary = computeTrends(result.signals);

    res.json({
      ok: true,
      seeded: result.count,
      storage: result.storage,
      districts: COARSE_DISTRICTS,
      signals: enriched,
      ...summary,
    });
  } catch (err) {
    console.error('[POST /api/signals/seed error]', err?.message || err);
    res.status(500).json({ error: 'Unable to seed demo radar data.' });
  }
});

export default router;
