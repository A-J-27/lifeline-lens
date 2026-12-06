import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Database, RefreshCw, TrendingUp, AlertCircle, MapPin } from 'lucide-react';

const CATEGORY_COLORS = {
  agri: '#15803d',
  health: '#dc2626',
  finance: '#d97706',
  legal: '#7c3aed',
  education: '#0284c7',
  other: '#475569',
};

const DISTRICT_COORDS = {
  'Anand, Gujarat': [22.55, 72.95],
  'Kheda, Gujarat': [22.75, 72.68],
  'Barabanki, UP': [26.92, 81.2],
  'Nashik, Maharashtra': [20.0, 73.78],
  'Sikar, Rajasthan': [27.61, 75.14],
  'Cuttack, Odisha': [20.46, 85.88],
};

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { error: text.slice(0, 200) };
  }
}

export default function RadarPage({ t }) {
  const [data, setData] = useState(null);
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState('');

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const markersByDistrictRef = useRef(new Map());

  async function fetchSignals(selectedCategory = category) {
    setLoading(true);
    setError('');
    try {
      const qs = selectedCategory !== 'all' ? `?category=${encodeURIComponent(selectedCategory)}` : '';
      const res = await fetch(`/api/signals${qs}`);
      const json = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(json.error || `Server error (${res.status}) loading radar signals.`);
      }
      setData(json);
    } catch (err) {
      setError(err.message || 'Unable to load radar signals.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSignals(category);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [23.2, 77.5],
      zoom: 5,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group || !data?.signals) return;

    group.clearLayers();
    markersByDistrictRef.current.clear();

    const clusters = new Map();
    for (const s of data.signals) {
      const key = `${s.lat.toFixed(2)},${s.lng.toFixed(2)}`;
      if (!clusters.has(key)) {
        clusters.set(key, {
          lat: s.lat,
          lng: s.lng,
          district: s.district || s.coarse_location,
          count: 0,
          highUrgency: 0,
          subtypes: {},
          categories: {},
        });
      }
      const c = clusters.get(key);
      c.count += 1;
      if (s.urgency === 'high') c.highUrgency += 1;
      c.subtypes[s.subtype] = (c.subtypes[s.subtype] || 0) + 1;
      c.categories[s.category] = (c.categories[s.category] || 0) + 1;
    }

    for (const cluster of clusters.values()) {
      const topCat = Object.entries(cluster.categories).sort((a, b) => b[1] - a[1])[0]?.[0] || 'other';
      const topSubtype = Object.entries(cluster.subtypes).sort((a, b) => b[1] - a[1])[0]?.[0] || 'reports';
      const color = CATEGORY_COLORS[topCat] || CATEGORY_COLORS.other;
      const radius = Math.min(28, Math.max(9, 7 + cluster.count * 0.9));

      const marker = L.circleMarker([cluster.lat, cluster.lng], {
        radius,
        color,
        fillColor: color,
        fillOpacity: 0.45,
        weight: 2,
      });

      marker.bindPopup(
        `<div style="font-family:system-ui,sans-serif;min-width:170px">
          <div style="font-weight:700;font-size:13px;margin-bottom:4px">${cluster.district}</div>
          <div style="font-size:12px">Top issue: <strong>${topSubtype}</strong></div>
          <div style="font-size:12px">Reports: <strong>${cluster.count}</strong> (${cluster.highUrgency} high urgency)</div>
        </div>`
      );
      marker.addTo(group);

      if (!markersByDistrictRef.current.has(cluster.district)) {
        markersByDistrictRef.current.set(cluster.district, marker);
      }
    }
  }, [data]);

  function focusDistrict(district) {
    const map = mapInstanceRef.current;
    if (!map) return;
    const marker = markersByDistrictRef.current.get(district);
    if (marker) {
      const latLng = marker.getLatLng();
      map.flyTo([latLng.lat, latLng.lng], 9, { duration: 0.7 });
      marker.openPopup();
    } else if (DISTRICT_COORDS[district]) {
      map.flyTo(DISTRICT_COORDS[district], 9, { duration: 0.7 });
    }
  }

  async function handleSeedDemo() {
    setSeeding(true);
    setError('');
    try {
      const res = await fetch('/api/signals/seed', { method: 'POST' });
      const json = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(json.error || `Server error (${res.status}) seeding demo data.`);
      }
      setCategory('all');
      setData(json);
    } catch (err) {
      setError(err.message || 'Unable to seed demo data.');
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 py-2">
      {/* Header + Seed CTA */}
      <section className="rounded-2xl bg-white border border-stone-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t.radarTitle}</h2>
          <p className="text-sm text-slate-600">{t.radarSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSeedDemo}
            disabled={seeding}
            className="min-h-12 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Database className="w-4 h-4" />
            <span>{seeding ? t.seedingBtn : t.seedBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => fetchSignals(category)}
            aria-label="Refresh radar"
            className="min-h-12 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 border border-stone-300 inline-flex items-center justify-center cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-800 flex items-center gap-2"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter + Summary Stats */}
      <section className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200 px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2 flex-wrap">
          {['all', 'agri', 'health', 'finance', 'legal', 'education'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-10 px-3.5 rounded-xl text-xs font-bold uppercase tracking-wide transition cursor-pointer inline-flex items-center gap-1.5 ${
                category === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-stone-100 hover:bg-stone-200 text-slate-700'
              }`}
            >
              {cat !== 'all' && (
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                />
              )}
              <span>{cat === 'all' ? t.allCategories : cat}</span>
            </button>
          ))}
        </div>

        <div className="text-xs font-semibold text-slate-600">
          {t.totalSignals}: <span className="text-slate-900 font-bold">{data?.totalSignals ?? 0}</span>
          {data?.storage && (
            <span className="ml-2 px-2 py-0.5 rounded bg-stone-100 border border-stone-200">
              {data.storage === 'supabase' ? 'Supabase' : 'Local Store'}
            </span>
          )}
        </div>
      </section>

      {/* Leaflet OpenStreetMap Cluster Map */}
      <section className="rounded-2xl overflow-hidden border border-stone-200 bg-white shadow-sm">
        <div ref={mapContainerRef} className="w-full h-80 sm:h-96 z-0" />
      </section>

      {/* Trend Alerts Panel */}
      <section className="rounded-2xl bg-white border border-stone-200 p-5 shadow-sm flex flex-col gap-3">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-teal-700" />
          <span>{t.trendsHeading}</span>
        </h3>

        {data?.trends?.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.trends.map((trend, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => focusDistrict(trend.district)}
                className="text-left rounded-xl border border-stone-200 hover:border-teal-400 bg-stone-50 hover:bg-teal-50/40 p-3.5 flex flex-col gap-1 transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className="text-[11px] font-bold uppercase px-2 py-0.5 rounded text-white"
                    style={{ backgroundColor: CATEGORY_COLORS[trend.category] || '#475569' }}
                  >
                    {trend.category}
                  </span>
                  {trend.growthPct > 0 && (
                    <span className="text-xs font-extrabold text-rose-700">
                      +{trend.growthPct}% WoW
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-slate-900 mt-1">{trend.headline}</p>
                <p className="text-xs text-slate-600 flex items-center justify-between w-full">
                  <span>
                    {trend.recentCount} reports in last 7 days ({trend.highUrgencyCount} high urgency)
                  </span>
                  <MapPin className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                </p>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 text-sm text-slate-600">
            No clusters yet. Tap <strong>{t.seedBtn}</strong> above to populate ~225 realistic
            anonymized community signals.
          </div>
        )}
      </section>
    </div>
  );
}
