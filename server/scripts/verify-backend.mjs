import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';
import { analyzeDocument } from '../services/gemini.js';
import { getKnowledgeStats, initKnowledgeBase, retrieveRelevantChunks } from '../services/knowledge.js';
import { computeTrends, listSignals, seedDemoSignals } from '../services/signals.js';

async function run() {
  console.log('1) Testing Knowledge Base (Phase 3)...');
  await initKnowledgeBase();
  const stats = getKnowledgeStats();
  assert.ok(stats.chunkCount >= 30, `Expected >= 30 knowledge chunks, got ${stats.chunkCount}`);
  console.log(`   Loaded ${stats.chunkCount} chunks (${stats.mode})`);

  const agChunks = await retrieveRelevantChunks('brown spots yellow halo leaf blight tomato');
  assert.ok(agChunks.length > 0, 'Expected agricultural chunks');
  assert.ok(agChunks[0].title.toLowerCase().includes('blight'), `Expected leaf blight top hit, got ${agChunks[0].title}`);
  console.log(`   Top agri retrieval: "${agChunks[0].title}" (score ${agChunks[0].score})`);

  console.log('2) Testing 5 Sample Images through Analyze + Trust Layer (Phase 2 & 3)...');
  const samples = [
    { id: 'medicine-strip', file: 'medicine-strip.jpg', q: 'What is this medicine tablet for?', lang: 'en', expectCats: ['health'] },
    { id: 'crop-leaf', file: 'crop-leaf.jpg', q: 'Why does my crop leaf have brown spots?', lang: 'hi', expectCats: ['agri'] },
    { id: 'electricity-bill', file: 'electricity-bill.jpg', q: 'Why is my electricity bill so high?', lang: 'gu', expectCats: ['finance'] },
    { id: 'legal-notice', file: 'legal-notice.jpg', q: 'Will police arrest me for this notice?', lang: 'en', expectCats: ['legal', 'finance'] },
    { id: 'govt-form', file: 'govt-form.jpg', q: 'How do I fill this PM-KISAN form?', lang: 'en', expectCats: ['education', 'agri', 'legal'] },
  ];

  for (const s of samples) {
    const imgPath = path.join(env.rootDir, 'sample-images', s.file);
    const b64 = fs.readFileSync(imgPath).toString('base64');
    const { analysis, meta } = await analyzeDocument({
      imageBase64: b64,
      mimeType: 'image/jpeg',
      question: s.q,
      language: s.lang,
      sampleId: s.id,
    });

    assert.ok(s.expectCats.includes(analysis.category), `${s.id} category mismatch: got ${analysis.category}`);
    assert.ok(analysis.summary.split(/\s+/).length <= 82, `${s.id} summary exceeded 80 words`);
    assert.ok(analysis.steps.length >= 3 && analysis.steps.length <= 5, `${s.id} steps count invalid`);
    assert.ok(analysis.confidence >= 0 && analysis.confidence <= 100, `${s.id} confidence out of range`);
    assert.ok(analysis.sources.length > 0, `${s.id} missing cited sources`);
    if (analysis.confidence < 70 || analysis.urgency === 'high' || analysis.red_flags.length > 0) {
      assert.equal(analysis.needs_human, true, `${s.id} must escalate to human`);
    }
    console.log(
      `   [${s.id}] (${s.lang}) cat=${analysis.category} urgency=${analysis.urgency} conf=${analysis.confidence}% needs_human=${analysis.needs_human} mode=${meta.mode} (${meta.responseTimeMs}ms)`
    );
  }

  console.log('3) Testing Anonymized Signal Seed & Radar Trends (Phase 5)...');
  const seeded = await seedDemoSignals();
  assert.ok(seeded.count >= 200, `Expected >= 200 seeded signals, got ${seeded.count}`);
  const listed = await listSignals({ limit: 500 });
  assert.ok(listed.signals.length >= 200, 'Expected >= 200 listed signals');
  for (const row of listed.signals.slice(0, 10)) {
    const keys = Object.keys(row).sort();
    assert.deepEqual(
      keys,
      ['category', 'coarse_location', 'language', 'subtype', 'timestamp', 'urgency'],
      'Signal record must ONLY contain anonymized 6 fields'
    );
  }
  const trends = computeTrends(listed.signals);
  assert.ok(trends.trends.length > 0, 'Expected at least 1 trend alert');
  console.log(`   Seeded ${seeded.count} signals (${seeded.storage}). Top trend: "${trends.trends[0].headline}"`);
  console.log('ALL BACKEND CHECKS PASSED!');
}

run().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
