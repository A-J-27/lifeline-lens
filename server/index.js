import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import analyzeRouter from './routes/analyze.js';
import healthRouter from './routes/health.js';
import signalsRouter from './routes/signals.js';
import { initKnowledgeBase } from './services/knowledge.js';

const app = express();

app.set('trust proxy', 1);

// Basic security headers without heavy middleware overhead
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(
  cors({
    origin: env.nodeEnv === 'production' ? true : env.clientOrigin,
  })
);

// Input size limit (protects server against oversized image payloads)
app.use(express.json({ limit: '8mb' }));

// Global API rate limiter (protects free-tier Gemini quota during demos)
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests right now. Please wait a minute and try again.',
  },
});
app.use('/api', apiLimiter);

// API Routes
app.use('/api', healthRouter);
app.use('/api', analyzeRouter);
app.use('/api', signalsRouter);

// Serve built PWA client in production mode
const clientDistDir = path.join(env.rootDir, 'client', 'dist');
if (env.nodeEnv === 'production' && fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

// Centralized error handler so JSON errors stay clean and safe
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Image is too large. Please use a photo smaller than 5 MB.',
    });
  }
  console.error('[server error]', err?.message || err);
  return res.status(500).json({
    error: 'Something went wrong on the server. Please try again.',
  });
});

// Warm up knowledge retrieval chunks on server start
initKnowledgeBase().catch((err) => {
  console.warn('[knowledge] Initial load error:', err?.message || err);
});

app.listen(env.port, () => {
  console.log(`Lifeline Lens API listening on http://localhost:${env.port}`);
});
