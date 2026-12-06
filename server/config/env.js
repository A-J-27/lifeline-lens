import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

// Load .env from project root without overwriting already-set shell env vars
dotenv.config({ path: path.join(ROOT_DIR, '.env') });

/**
 * Validated runtime configuration.
 * Secrets stay strictly on the server and are never exposed to the client.
 */
export const env = {
  rootDir: ROOT_DIR,
  port: Number(process.env.PORT) || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  geminiFallbackModel: process.env.GEMINI_FALLBACK_MODEL || 'gemini-flash-lite-latest',
  geminiEmbeddingModel: process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-2',
  geminiTimeoutMs: Number(process.env.GEMINI_TIMEOUT_MS) || 12000,
  supabaseUrl: (process.env.SUPABASE_URL || '').trim(),
  supabaseKey: (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim(),
};

export function getServiceStatus() {
  return {
    geminiConfigured: Boolean(env.geminiApiKey),
    supabaseConfigured: Boolean(env.supabaseUrl && env.supabaseKey),
  };
}
