import { Router } from 'express';
import { env, getServiceStatus } from '../config/env.js';

const router = Router();

/**
 * GET /api/health
 * Basic readiness endpoint reporting server uptime and safe configuration booleans.
 * Never returns API keys or sensitive values.
 */
router.get('/health', (_req, res) => {
  const services = getServiceStatus();
  res.json({
    ok: true,
    app: 'Lifeline Lens API',
    version: '1.0.0',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    services: {
      gemini: services.geminiConfigured ? 'configured' : 'demo-fallback-mode',
      supabase: services.supabaseConfigured ? 'configured' : 'local-store-mode',
    },
    privacy: 'No photos, raw questions, or personal identifiers are ever stored.',
  });
});

export default router;
