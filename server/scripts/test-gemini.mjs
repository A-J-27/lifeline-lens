import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env.js';

async function testGen(ai, model, sampleImg, extraConfig = {}) {
  const t0 = Date.now();
  const r = await ai.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: sampleImg } },
          { text: 'Identify the main crop leaf issue briefly.' },
        ],
      },
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          issue: { type: Type.STRING },
          confidence: { type: Type.INTEGER },
        },
        required: ['issue', 'confidence'],
      },
      ...extraConfig,
    },
  });
  console.log(`${model} (${JSON.stringify(extraConfig)}) OK in ${Date.now() - t0} ms:`, r.text);
}

async function main() {
  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  const sampleImg = fs.readFileSync(path.join(env.rootDir, 'sample-images', 'crop-leaf.jpg')).toString('base64');

  for (const [m, cfg] of [
    ['gemini-3.5-flash-lite', {}],
    ['gemini-3.5-flash-lite', { thinkingConfig: { thinkingLevel: 'MINIMAL' } }],
    ['gemini-flash-lite-latest', {}],
  ]) {
    try {
      await testGen(ai, m, sampleImg, cfg);
    } catch (e) {
      console.error(`${m} (${JSON.stringify(cfg)}) ERR:`, e?.message || e);
    }
  }

  for (const embModel of ['gemini-embedding-001', 'gemini-embedding-2']) {
    try {
      const t1 = Date.now();
      const embRes = await ai.models.embedContent({
        model: embModel,
        contents: ['Crop leaf blight brown spots', 'Paracetamol 650 mg tablet strip'],
      });
      console.log(
        `${embModel} OK in ${Date.now() - t1} ms, count:`,
        embRes?.embeddings?.length,
        'dim:',
        embRes?.embeddings?.[0]?.values?.length
      );
    } catch (e) {
      console.error(`${embModel} ERR:`, e?.message || e);
    }
  }
}

main();
