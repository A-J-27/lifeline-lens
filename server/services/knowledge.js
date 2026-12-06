import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';

const KNOWLEDGE_DIR = path.join(env.rootDir, 'knowledge');
const CACHE_FILE = path.join(env.rootDir, 'server', 'data', 'embeddings-cache.json');
const EMBED_DIM = 512;

let chunks = [];
let embeddingMode = 'local-tfidf-cosine';
let loaded = false;
let warmupPromise = null;
let sharedAiClient = null;
let idfWeights = new Map();

function getAiClient() {
  if (!env.geminiApiKey) return null;
  if (!sharedAiClient) {
    sharedAiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return sharedAiClient;
}

function parseKnowledgeFile(filename, rawText) {
  const match = rawText.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const meta = {};
  let body = rawText;

  if (match) {
    for (const line of match[1].split(/\r?\n/)) {
      const idx = line.indexOf(':');
      if (idx > 0) {
        meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
    }
    body = match[2].trim();
  }

  const headingMatch = body.match(/^#\s+(.+)$/m);
  const title = meta.title || headingMatch?.[1]?.trim() || filename.replace(/\.md$/, '');
  const cleanContent = body.replace(/^#\s+.+\r\n+/, '').trim();

  return {
    id: filename.replace(/\.md$/, ''),
    title,
    category: meta.category || 'other',
    keywords: meta.keywords || '',
    content: cleanContent,
    searchableText: `${title}\nCategory: ${meta.category || 'other'}\nKeywords: ${meta.keywords || ''}\n${cleanContent}`,
    hash: crypto
      .createHash('sha1')
      .update(`${env.geminiEmbeddingModel}:${EMBED_DIM}:${rawText}`)
      .digest('hex'),
    embedding: null,
    localTokens: null,
  };
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function buildLocalSparseVector(text, idfMap) {
  const tokens = tokenize(text);
  const counts = new Map();
  for (const t of tokens) counts.set(t, (counts.get(t) || 0) + 1);
  const vec = new Map();
  for (const [term, tf] of counts.entries()) {
    vec.set(term, tf * (idfMap.get(term) || 1.0));
  }
  return vec;
}

function sparseCosine(mapA, mapB) {
  if (!mapA || !mapB) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [k, v] of mapA.entries()) {
    normA += v * v;
    if (mapB.has(k)) dot += v * mapB.get(k);
  }
  for (const v of mapB.values()) normB += v * v;
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function cosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length !== vecB.length || !vecA.length) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i += 1) {
    const a = vecA[i];
    const b = vecB[i];
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function buildLocalIndex(loadedChunks) {
  const df = new Map();
  for (const chunk of loadedChunks) {
    for (const term of new Set(tokenize(chunk.searchableText))) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }
  const n = loadedChunks.length || 1;
  idfWeights = new Map();
  for (const [term, count] of df.entries()) {
    idfWeights.set(term, Math.log((n + 1) / (count + 1)) + 1);
  }
  for (const chunk of loadedChunks) {
    chunk.localTokens = buildLocalSparseVector(chunk.searchableText, idfWeights);
  }
}

function loadCachedEmbeddings() {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
    }
  } catch {
    // Ignore corrupted cache
  }
  return {};
}

function saveCachedEmbeddings(cacheObj) {
  try {
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cacheObj), 'utf8');
  } catch (err) {
    console.warn('[knowledge] Unable to persist embeddings cache:', err.message);
  }
}

async function computeGeminiEmbedding(ai, contents) {
  const result = await ai.models.embedContent({
    model: env.geminiEmbeddingModel,
    contents,
    config: { outputDimensionality: EMBED_DIM },
  });
  return result?.embeddings?.[0]?.values || result?.embedding?.values || null;
}

/**
 * Load all /knowledge/*.md files instantaneously and warm Gemini embeddings in parallel batches
 * in the background so requests never block at cold start.
 */
export async function initKnowledgeBase() {
  if (!loaded) {
    if (fs.existsSync(KNOWLEDGE_DIR)) {
      const files = fs.readdirSync(KNOWLEDGE_DIR).filter((f) => f.endsWith('.md')).sort();
      chunks = files.map((file) =>
        parseKnowledgeFile(file, fs.readFileSync(path.join(KNOWLEDGE_DIR, file), 'utf8'))
      );
      buildLocalIndex(chunks);

      // Hydrate any cached vectors immediately from disk (0 ms network)
      const cache = loadCachedEmbeddings();
      for (const chunk of chunks) {
        const cached = cache[chunk.id];
        if (cached && cached.hash === chunk.hash && Array.isArray(cached.embedding)) {
          chunk.embedding = cached.embedding;
        }
      }
      if (chunks.length > 0 && chunks.every((c) => Array.isArray(c.embedding))) {
        embeddingMode = 'gemini-embeddings-cosine';
      }
    }
    loaded = true;
    console.log(`[knowledge] Loaded ${chunks.length} chunks (${embeddingMode})`);
  }

  const ai = getAiClient();
  if (ai && chunks.some((c) => !Array.isArray(c.embedding)) && !warmupPromise) {
    warmupPromise = (async () => {
      try {
        const cache = loadCachedEmbeddings();
        const missing = chunks.filter((c) => !Array.isArray(c.embedding));
        const batchSize = 8;

        for (let i = 0; i < missing.length; i += batchSize) {
          const batch = missing.slice(i, i + batchSize);
          await Promise.all(
            batch.map(async (chunk) => {
              const vec = await computeGeminiEmbedding(ai, chunk.searchableText);
              if (Array.isArray(vec) && vec.length > 0) {
                chunk.embedding = vec;
                cache[chunk.id] = { hash: chunk.hash, embedding: vec };
              }
            })
          );
        }

        saveCachedEmbeddings(cache);
        if (chunks.every((c) => Array.isArray(c.embedding))) {
          embeddingMode = 'gemini-embeddings-cosine';
          console.log(`[knowledge] Warmed ${chunks.length} Gemini embeddings (${env.geminiEmbeddingModel})`);
        }
      } catch (err) {
        console.warn('[knowledge] Background embedding warm-up skipped:', err.message);
      }
    })();
  }

  return chunks;
}

/**
 * Retrieve top-K chunks via Gemini multimodal/text embedding cosine similarity (with 1500ms budget)
 * or instant local TF-IDF cosine similarity.
 */
export async function retrieveRelevantChunks(
  queryText,
  { categoryHint = '', imageBase64 = '', mimeType = 'image/jpeg', topK = 4 } = {}
) {
  await initKnowledgeBase();
  if (!chunks.length) return [];

  const cleanQuery = `${queryText || ''} ${categoryHint || ''}`.trim();
  const ai = getAiClient();
  let queryVec = null;

  if (ai && embeddingMode === 'gemini-embeddings-cosine' && (cleanQuery || imageBase64)) {
    try {
      const parts = [];
      // Only send image bytes to embedding model when there is no text query (avoids uploading image twice)
      if (!cleanQuery && imageBase64 && env.geminiEmbeddingModel.includes('embedding-2')) {
        parts.push({ inlineData: { mimeType, data: imageBase64 } });
      }
      if (cleanQuery) {
        parts.push({ text: cleanQuery });
      }
      if (parts.length > 0) {
        const timeout = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('embed timeout')), 900)
        );
        queryVec = await Promise.race([
          computeGeminiEmbedding(ai, [{ parts }]),
          timeout,
        ]);
      }
    } catch {
      queryVec = null;
    }
  }

  const localQueryVec = buildLocalSparseVector(cleanQuery, idfWeights);

  const scored = chunks.map((chunk) => {
    let score = 0;
    if (queryVec && Array.isArray(chunk.embedding)) {
      score = cosineSimilarity(queryVec, chunk.embedding);
    } else {
      score = sparseCosine(localQueryVec, chunk.localTokens);
    }

    if (categoryHint && chunk.category === categoryHint) {
      score += 0.08;
    }

    return {
      id: chunk.id,
      title: chunk.title,
      category: chunk.category,
      content: chunk.content,
      score: Number(score.toFixed(4)),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

export function getKnowledgeStats() {
  return {
    chunkCount: chunks.length,
    mode: embeddingMode,
  };
}
