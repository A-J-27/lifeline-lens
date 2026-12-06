import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env.js';
import { getFallbackAnalysis } from './fallback.js';
import { retrieveRelevantChunks } from './knowledge.js';

const LANGUAGE_LABELS = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  gu: 'Gujarati (ગુજરાતી)',
};

const VALID_CATEGORIES = new Set(['health', 'agri', 'legal', 'finance', 'education', 'other']);
const VALID_URGENCY = new Set(['low', 'medium', 'high']);

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    category: {
      type: Type.STRING,
      description: 'One of: health, agri, legal, finance, education, other',
    },
    subtype: {
      type: Type.STRING,
      description: 'Short 2-4 word lowercase English issue label, e.g. leaf blight, medicine safety, electricity bill',
    },
    summary: {
      type: Type.STRING,
      description: 'Plain-language answer at Grade-5 reading level in requested language, max 80 words.',
    },
    steps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 5 clear next action steps in requested language.',
    },
    urgency: {
      type: Type.STRING,
      description: 'One of: low, medium, high',
    },
    confidence: {
      type: Type.INTEGER,
      description: 'Confidence score from 0 to 100 based on image clarity and certainty.',
    },
    sources: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Exact titles of the provided knowledge chunks used.',
    },
    needs_human: {
      type: Type.BOOLEAN,
      description: 'True when a human expert or helpline should review.',
    },
    red_flags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Urgent danger signs or warnings in requested language; empty array if none.',
    },
  },
  required: [
    'category',
    'subtype',
    'summary',
    'steps',
    'urgency',
    'confidence',
    'sources',
    'needs_human',
    'red_flags',
  ],
};

let sharedAiClient = null;
function getAiClient() {
  if (!env.geminiApiKey) return null;
  if (!sharedAiClient) {
    sharedAiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return sharedAiClient;
}

function capWords(text, maxWords = 80) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  return `${words.slice(0, maxWords).join(' ')}…`;
}

function enforceTrustAndSafety(raw, retrievedChunks, language) {
  const category = VALID_CATEGORIES.has(raw?.category) ? raw.category : 'other';
  const urgency = VALID_URGENCY.has(raw?.urgency) ? raw.urgency : 'medium';
  const confidence = Math.max(0, Math.min(100, Math.round(Number(raw?.confidence ?? 65))));
  const red_flags = Array.isArray(raw?.red_flags)
    ? raw.red_flags.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 5)
    : [];

  const steps = Array.isArray(raw?.steps)
    ? raw.steps.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 5)
    : [];
  while (steps.length < 3) {
    steps.push(
      language === 'hi'
        ? 'संदेह होने पर किसी नजदीकी विशेषज्ञ या हेल्पलाइन से सलाह लें।'
        : language === 'gu'
          ? 'જો કોઈ શંકા હોય તો નજીકના નિષ્ણાત અથવા હેલ્પલાઇનની સલાહ લો.'
          : 'Confirm these details with a qualified local expert or official helpline.'
    );
  }

  let summary = capWords(raw?.summary || '', 80);

  if (category === 'health') {
    const hasCareReminder = /doctor|pharmacist|clinic|104|108|डॉक्टर|फार्मासिस्ट|ડૉક્ટર|ફાર્માસિસ્ટ/i.test(
      `${summary} ${steps.join(' ')}`
    );
    if (!hasCareReminder) {
      const reminder =
        language === 'hi'
          ? ' कृपया सही सलाह के लिए डॉक्टर या फार्मासिस्ट से पूछें।'
          : language === 'gu'
            ? ' કૃપા કરીને યોગ્ય સલાહ માટે ડૉક્ટર અથવા ફાર્માસિસ્ટને પૂછો.'
            : ' Always confirm with a doctor or pharmacist before taking medicine.';
      summary = capWords(`${summary}${reminder}`, 80);
    }
  }

  const allowedTitles = new Set(retrievedChunks.map((c) => c.title));
  let sources = Array.isArray(raw?.sources)
    ? raw.sources.map((s) => String(s || '').trim()).filter(Boolean)
    : [];
  if (sources.length === 0 && retrievedChunks.length > 0) {
    sources = retrievedChunks.slice(0, 2).map((c) => c.title);
  } else if (allowedTitles.size > 0) {
    const matched = sources.filter((t) => allowedTitles.has(t));
    if (matched.length > 0) sources = matched;
  }

  const needs_human =
    Boolean(raw?.needs_human) || confidence < 70 || urgency === 'high' || red_flags.length > 0;

  return {
    category,
    subtype:
      String(raw?.subtype || `${category} query`)
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .slice(0, 40) || 'general guidance',
    summary,
    steps,
    urgency,
    confidence,
    sources: Array.from(new Set(sources)).slice(0, 4),
    needs_human,
    red_flags,
  };
}

async function callGeminiModel(ai, model, parts) {
  const config = {
    responseMimeType: 'application/json',
    responseSchema: RESPONSE_SCHEMA,
    maxOutputTokens: 700,
  };
  // Gemini 3.x models support MINIMAL thinking for lowest latency
  if (model.includes('gemini-3')) {
    config.thinkingConfig = { thinkingLevel: 'MINIMAL' };
  }

  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Gemini API timeout')), env.geminiTimeoutMs);
  });

  return Promise.race([
    ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts }],
      config,
    }),
    timeoutPromise,
  ]);
}

/**
 * Fast multimodal analysis using RAG over /knowledge + Gemini 3.5 Flash-Lite (with live fallback model
 * and cached demo fallback so stage demos never stall or fail).
 */
export async function analyzeDocument({
  imageBase64 = '',
  mimeType = 'image/jpeg',
  question = '',
  language = 'en',
  sampleId = '',
  filename = '',
}) {
  const startedAt = Date.now();
  const safeLang = ['en', 'hi', 'gu'].includes(language) ? language : 'en';
  const cleanQuestion = String(question || '').trim().slice(0, 500);

  const retrievedChunks = await retrieveRelevantChunks(`${cleanQuestion} ${sampleId} ${filename}`, {
    imageBase64,
    mimeType,
    topK: 4,
  });

  const ai = getAiClient();
  if (!ai) {
    const fallbackRaw = getFallbackAnalysis({
      sampleId,
      question: cleanQuestion,
      filename,
      language: safeLang,
      retrievedSources: retrievedChunks.map((c) => c.title),
    });
    return {
      analysis: enforceTrustAndSafety(fallbackRaw, retrievedChunks, safeLang),
      meta: {
        mode: 'demo-fallback',
        reason: 'GEMINI_API_KEY not configured',
        retrievedCount: retrievedChunks.length,
        responseTimeMs: Date.now() - startedAt,
      },
    };
  }

  const contextBlock = retrievedChunks
    .map((c, idx) => `[${idx + 1}] ${c.title} (${c.category}): ${c.content}`)
    .join('\n');

  const promptText = `You are Lifeline Lens, helping low-literacy & multilingual users understand medicines, crop leaves, bills, notices, and govt forms.
Respond in ${LANGUAGE_LABELS[safeLang]} for summary, steps, and red_flags.
Rules:
- summary: plain Grade-5 language, max 80 words.
- Never diagnose disease or give medical dosages; for health items advise seeing a doctor/pharmacist.
- Lower confidence if blurry or uncertain; cite matching titles from Guides in sources.

Guides:
${contextBlock}

User question: ${cleanQuestion || 'Explain what this is and clear next steps.'}`;

  const parts = [];
  if (imageBase64) {
    parts.push({ inlineData: { mimeType, data: imageBase64 } });
  }
  parts.push({ text: promptText });

  const modelsToTry = Array.from(new Set([env.geminiModel, env.geminiFallbackModel].filter(Boolean)));
  for (const model of modelsToTry) {
    try {
      const response = await callGeminiModel(ai, model, parts);
      const parsed = JSON.parse(response.text || '{}');
      return {
        analysis: enforceTrustAndSafety(parsed, retrievedChunks, safeLang),
        meta: {
          mode: 'gemini-live',
          model,
          retrievedCount: retrievedChunks.length,
          responseTimeMs: Date.now() - startedAt,
        },
      };
    } catch (err) {
      console.warn(`[gemini] ${model} failed (${err?.message || err}); trying next...`);
    }
  }

  const fallbackRaw = getFallbackAnalysis({
    sampleId,
    question: cleanQuestion,
    filename,
    language: safeLang,
    retrievedSources: retrievedChunks.map((c) => c.title),
  });
  return {
    analysis: enforceTrustAndSafety(fallbackRaw, retrievedChunks, safeLang),
    meta: {
      mode: 'demo-fallback',
      reason: 'Live Gemini unavailable or timed out',
      retrievedCount: retrievedChunks.length,
      responseTimeMs: Date.now() - startedAt,
    },
  };
}
