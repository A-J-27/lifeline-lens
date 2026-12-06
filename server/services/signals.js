import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

const LOCAL_SIGNALS_FILE = path.join(env.rootDir, 'server', 'data', 'signals.local.json');

// Reference coarse ~5 km grid districts across India for location privacy + demo clusters
export const COARSE_DISTRICTS = [
  { id: 'anand', name: 'Anand, Gujarat', lat: 22.55, lng: 72.95 },
  { id: 'kheda', name: 'Kheda, Gujarat', lat: 22.75, lng: 72.68 },
  { id: 'barabanki', name: 'Barabanki, UP', lat: 26.92, lng: 81.2 },
  { id: 'nashik', name: 'Nashik, Maharashtra', lat: 20.0, lng: 73.78 },
  { id: 'sikar', name: 'Sikar, Rajasthan', lat: 27.61, lng: 75.14 },
  { id: 'cuttack', name: 'Cuttack, Odisha', lat: 20.46, lng: 85.88 },
];

let supabaseClient = null;
if (env.supabaseUrl && env.supabaseKey) {
  supabaseClient = createClient(env.supabaseUrl, env.supabaseKey, {
    auth: { persistSession: false },
  });
}

/**
 * Round coordinates to 0.05 degrees (~5.5 km grid) so exact GPS is never stored.
 */
export function roundToFiveKmGrid(num) {
  return Number((Math.round(Number(num) / 0.05) * 0.05).toFixed(2));
}

/**
 * Normalize incoming coarse_location into a privacy-safe string:
 * e.g. "Anand, Gujarat (22.55, 72.95)"
 */
export function sanitizeCoarseLocation(input) {
  if (typeof input === 'string' && input.trim()) {
    const matchPreset = COARSE_DISTRICTS.find(
      (d) =>
        d.id === input.trim().toLowerCase() ||
        d.name.toLowerCase() === input.trim().toLowerCase()
    );
    if (matchPreset) {
      return `${matchPreset.name} (${matchPreset.lat.toFixed(2)}, ${matchPreset.lng.toFixed(2)})`;
    }
    const coordMatch = input.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    if (coordMatch) {
      const lat = roundToFiveKmGrid(coordMatch[1]);
      const lng = roundToFiveKmGrid(coordMatch[2]);
      const label = input.replace(/\(.*?\)/, '').trim() || 'Local Area';
      return `${label} (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
    }
  }
  if (input && typeof input === 'object' && input.lat != null && input.lng != null) {
    const lat = roundToFiveKmGrid(input.lat);
    const lng = roundToFiveKmGrid(input.lng);
    const label = String(input.district || 'Local Grid').slice(0, 40);
    return `${label} (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
  }
  const fallback = COARSE_DISTRICTS[0];
  return `${fallback.name} (${fallback.lat.toFixed(2)}, ${fallback.lng.toFixed(2)})`;
}

export function extractCoordsFromCoarseLocation(coarseLocation) {
  const match = String(coarseLocation || '').match(/\((-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)\)/);
  if (match) {
    return {
      district: String(coarseLocation).replace(/\s*\(.*?\)\s*$/, '').trim() || 'India',
      lat: Number(match[1]),
      lng: Number(match[2]),
    };
  }
  return { district: COARSE_DISTRICTS[0].name, lat: COARSE_DISTRICTS[0].lat, lng: COARSE_DISTRICTS[0].lng };
}

function readLocalSignals() {
  try {
    if (fs.existsSync(LOCAL_SIGNALS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_SIGNALS_FILE, 'utf8'));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // Return empty list if file does not exist or is unreadable
  }
  return [];
}

function writeLocalSignals(signals) {
  fs.mkdirSync(path.dirname(LOCAL_SIGNALS_FILE), { recursive: true });
  fs.writeFileSync(LOCAL_SIGNALS_FILE, JSON.stringify(signals, null, 2), 'utf8');
}

/**
 * Store ONLY the 6 anonymized signal fields:
 * { category, subtype, urgency, coarse_location, language, timestamp }
 */
export async function recordSignal({ category, subtype, urgency, coarse_location, language, timestamp }) {
  const cleanSignal = {
    category: ['health', 'agri', 'legal', 'finance', 'education', 'other'].includes(category)
      ? category
      : 'other',
    subtype: String(subtype || 'general query').toLowerCase().slice(0, 48),
    urgency: ['low', 'medium', 'high'].includes(urgency) ? urgency : 'medium',
    coarse_location: sanitizeCoarseLocation(coarse_location),
    language: ['en', 'hi', 'gu'].includes(language) ? language : 'en',
    timestamp: timestamp || new Date().toISOString(),
  };

  if (supabaseClient) {
    try {
      const { error } = await supabaseClient.from('community_signals').insert([cleanSignal]);
      if (!error) return { signal: cleanSignal, storage: 'supabase' };
      console.warn('[signals] Supabase insert fallback to local:', error.message);
    } catch (err) {
      console.warn('[signals] Supabase insert error:', err.message);
    }
  }

  const existing = readLocalSignals();
  existing.unshift(cleanSignal);
  writeLocalSignals(existing.slice(0, 2000));
  return { signal: cleanSignal, storage: 'local' };
}

export async function listSignals({ category = '', urgency = '', limit = 500 } = {}) {
  let rows = null;
  let storage = 'local';

  if (supabaseClient) {
    try {
      let query = supabaseClient
        .from('community_signals')
        .select('category, subtype, urgency, coarse_location, language, timestamp')
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (category && category !== 'all') query = query.eq('category', category);
      if (urgency && urgency !== 'all') query = query.eq('urgency', urgency);

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        rows = data;
        storage = 'supabase';
      }
    } catch {
      rows = null;
    }
  }

  if (!rows) {
    rows = readLocalSignals();
    if (category && category !== 'all') rows = rows.filter((r) => r.category === category);
    if (urgency && urgency !== 'all') rows = rows.filter((r) => r.urgency === urgency);
    rows = rows
      .slice()
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);
  }

  return { signals: rows, storage };
}

/**
 * Build week-over-week trend alerts from anonymized community signals.
 */
export function computeTrends(signals) {
  const now = Date.now();
  const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
  const recentCutoff = now - oneWeekMs;
  const prevCutoff = now - 2 * oneWeekMs;

  const buckets = new Map();
  const categoryTotals = {};

  for (const s of signals) {
    categoryTotals[s.category] = (categoryTotals[s.category] || 0) + 1;
    const ts = new Date(s.timestamp).getTime();
    if (Number.isNaN(ts)) continue;

    const { district } = extractCoordsFromCoarseLocation(s.coarse_location);
    const key = `${s.category}::${s.subtype}::${district}`;
    if (!buckets.has(key)) {
      buckets.set(key, {
        category: s.category,
        subtype: s.subtype,
        district,
        recentCount: 0,
        prevCount: 0,
        highUrgencyCount: 0,
      });
    }
    const item = buckets.get(key);
    if (s.urgency === 'high') item.highUrgencyCount += 1;
    if (ts >= recentCutoff) item.recentCount += 1;
    else if (ts >= prevCutoff) item.prevCount += 1;
  }

  const trends = Array.from(buckets.values())
    .filter((b) => b.recentCount >= 3)
    .map((b) => {
      const baseline = Math.max(1, b.prevCount);
      const growthPct = Math.round(((b.recentCount - baseline) / baseline) * 100);
      const labelTitle = b.subtype.replace(/\b\w/g, (c) => c.toUpperCase());
      const headline =
        growthPct > 0
          ? `${labelTitle} reports up ${growthPct}% this week in ${b.district}`
          : `${b.recentCount} ${b.subtype} reports this week in ${b.district}`;
      return {
        ...b,
        growthPct,
        headline,
      };
    })
    .sort((a, b) => b.growthPct - a.growthPct || b.recentCount - a.recentCount)
    .slice(0, 6);

  return {
    totalSignals: signals.length,
    categoryTotals,
    trends,
  };
}

function jitterGridCoord(base) {
  const offset = (Math.floor(Math.random() * 5) - 2) * 0.05; // +/- 0.10 deg (~10km around district)
  return roundToFiveKmGrid(base + offset);
}

/**
 * Generate ~200 realistic anonymized signals so /radar has compelling clusters & week-over-week trends.
 */
export async function seedDemoSignals() {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const generated = [];

  const pushSignals = (count, template, dayStart, dayEnd) => {
    for (let i = 0; i < count; i += 1) {
      const daysAgo = dayStart + Math.random() * (dayEnd - dayStart);
      const lat = jitterGridCoord(template.district.lat);
      const lng = jitterGridCoord(template.district.lng);
      generated.push({
        category: template.category,
        subtype: template.subtype,
        urgency: template.urgency,
        coarse_location: `${template.district.name} (${lat.toFixed(2)}, ${lng.toFixed(2)})`,
        language: template.language,
        timestamp: new Date(now - daysAgo * dayMs).toISOString(),
      });
    }
  };

  // Cluster 1: Anand & Kheda (Gujarat) — strong +240% week-over-week Leaf Blight surge!
  pushSignals(34, { district: COARSE_DISTRICTS[0], category: 'agri', subtype: 'leaf blight', urgency: 'high', language: 'gu' }, 0.1, 6.5);
  pushSignals(10, { district: COARSE_DISTRICTS[0], category: 'agri', subtype: 'leaf blight', urgency: 'medium', language: 'gu' }, 7.1, 13.5);
  pushSignals(18, { district: COARSE_DISTRICTS[1], category: 'agri', subtype: 'sucking pests', urgency: 'medium', language: 'gu' }, 0.2, 6.8);
  pushSignals(7, { district: COARSE_DISTRICTS[1], category: 'agri', subtype: 'sucking pests', urgency: 'low', language: 'gu' }, 7.2, 13.5);

  // Cluster 2: Barabanki (UP) — fever medicine & ORS safety queries
  pushSignals(24, { district: COARSE_DISTRICTS[2], category: 'health', subtype: 'medicine safety', urgency: 'medium', language: 'hi' }, 0.2, 6.5);
  pushSignals(10, { district: COARSE_DISTRICTS[2], category: 'health', subtype: 'medicine safety', urgency: 'low', language: 'hi' }, 7.1, 13.5);
  pushSignals(14, { district: COARSE_DISTRICTS[2], category: 'health', subtype: 'ors dehydration', urgency: 'high', language: 'hi' }, 0.3, 6.0);
  pushSignals(5, { district: COARSE_DISTRICTS[2], category: 'health', subtype: 'ors dehydration', urgency: 'medium', language: 'hi' }, 7.5, 13.0);

  // Cluster 3: Nashik (Maharashtra) — electricity bill arrears & loan notices
  pushSignals(22, { district: COARSE_DISTRICTS[3], category: 'finance', subtype: 'electricity bill', urgency: 'high', language: 'en' }, 0.2, 6.7);
  pushSignals(10, { district: COARSE_DISTRICTS[3], category: 'finance', subtype: 'electricity bill', urgency: 'medium', language: 'en' }, 7.2, 13.4);
  pushSignals(14, { district: COARSE_DISTRICTS[3], category: 'legal', subtype: 'loan notice', urgency: 'high', language: 'hi' }, 0.3, 6.8);
  pushSignals(8, { district: COARSE_DISTRICTS[3], category: 'legal', subtype: 'loan notice', urgency: 'medium', language: 'hi' }, 7.2, 13.4);
  pushSignals(6, { district: COARSE_DISTRICTS[3], category: 'finance', subtype: 'upi scam alert', urgency: 'high', language: 'en' }, 0.5, 6.9);
  pushSignals(4, { district: COARSE_DISTRICTS[3], category: 'finance', subtype: 'upi scam alert', urgency: 'medium', language: 'en' }, 7.3, 13.5);

  // Cluster 4: Sikar (Rajasthan) — PM-KISAN & scheme form confusion
  pushSignals(18, { district: COARSE_DISTRICTS[4], category: 'education', subtype: 'scheme form', urgency: 'low', language: 'hi' }, 0.2, 6.9);
  pushSignals(9, { district: COARSE_DISTRICTS[4], category: 'education', subtype: 'scheme form', urgency: 'low', language: 'hi' }, 7.2, 13.5);

  // Cluster 5: Cuttack (Odisha) — waterlogging & crop insurance
  pushSignals(8, { district: COARSE_DISTRICTS[5], category: 'agri', subtype: 'crop insurance', urgency: 'medium', language: 'en' }, 0.4, 6.5);
  pushSignals(4, { district: COARSE_DISTRICTS[5], category: 'agri', subtype: 'crop insurance', urgency: 'low', language: 'en' }, 7.3, 13.2);

  // Total: 34+10+18+7+24+10+14+5+22+8+14+6+18+6+8 = 204 signals!
  generated.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  if (supabaseClient) {
    try {
      await supabaseClient.from('community_signals').delete().neq('subtype', '__never__');
      const { error } = await supabaseClient.from('community_signals').insert(generated);
      if (!error) {
        return { count: generated.length, storage: 'supabase', signals: generated };
      }
      console.warn('[signals] Supabase seed fallback to local:', error.message);
    } catch (err) {
      console.warn('[signals] Supabase seed error:', err.message);
    }
  }

  writeLocalSignals(generated);
  return { count: generated.length, storage: 'local', signals: generated };
}
