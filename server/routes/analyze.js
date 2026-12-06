import { Router } from 'express';
import { analyzeDocument } from '../services/gemini.js';
import { recordSignal } from '../services/signals.js';

const router = Router();

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB raw decoded image limit

/**
 * POST /api/analyze
 * Accepts optional base64 image + optional question + chosen language + optional coarse_location.
 * Returns structured plain-language explanation and logs ONLY an anonymized signal.
 */
router.post('/analyze', async (req, res) => {
  try {
    const {
      imageBase64 = '',
      mimeType = 'image/jpeg',
      question = '',
      language = 'en',
      coarse_location = 'anand',
      sampleId = '',
      filename = '',
    } = req.body || {};

    const cleanImage = String(imageBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
    const cleanQuestion = String(question || '').trim();

    if (!cleanImage && !cleanQuestion && !sampleId) {
      return res.status(400).json({
        error: 'Please take a photo, upload an image, or ask a question first.',
      });
    }

    if (cleanQuestion.length > 500) {
      return res.status(400).json({
        error: 'Question is too long. Please keep it under 500 characters.',
      });
    }

    if (cleanImage) {
      if (!ALLOWED_MIME_TYPES.has(String(mimeType).toLowerCase())) {
        return res.status(400).json({
          error: 'Unsupported image format. Please use JPG, PNG, or WebP.',
        });
      }
      const approxBytes = Math.ceil((cleanImage.length * 3) / 4);
      if (approxBytes > MAX_IMAGE_BYTES) {
        return res.status(413).json({
          error: 'Image exceeds 5 MB limit. Please upload a smaller photo.',
        });
      }
    }

    const { analysis, meta } = await analyzeDocument({
      imageBase64: cleanImage,
      mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
      question: cleanQuestion,
      language,
      sampleId,
      filename: String(filename || '').slice(0, 80),
    });

    // Store ONLY anonymized community signal — zero photos, zero raw questions, zero PII
    const signalResult = await recordSignal({
      category: analysis.category,
      subtype: analysis.subtype,
      urgency: analysis.urgency,
      coarse_location,
      language,
      timestamp: new Date().toISOString(),
    });

    return res.json({
      analysis,
      meta,
      signalRecorded: signalResult.signal,
    });
  } catch (err) {
    console.error('[/api/analyze error]', err?.message || err);
    return res.status(500).json({
      error: 'Could not analyze right now. Please try again.',
    });
  }
});

export default router;
