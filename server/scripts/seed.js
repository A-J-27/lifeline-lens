import { initKnowledgeBase } from '../services/knowledge.js';
import { seedDemoSignals, computeTrends } from '../services/signals.js';

async function main() {
  await initKnowledgeBase();
  const result = await seedDemoSignals();
  const summary = computeTrends(result.signals);
  console.log(`Seeded ${result.count} anonymized signals into ${result.storage} store.`);
  console.log('Top trends:');
  for (const t of summary.trends) {
    console.log(`- ${t.headline}`);
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
