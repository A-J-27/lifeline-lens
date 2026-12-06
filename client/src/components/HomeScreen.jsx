import { Camera, Mic, Radar } from 'lucide-react';

/**
 * HomeScreen strictly presents the three primary actions: Scan, Speak, Radar.
 */
export default function HomeScreen({ t, onScan, onSpeak, onRadar }) {
  return (
    <div className="flex flex-col gap-6 py-2">
      <section className="rounded-2xl bg-white border border-stone-200 p-6 shadow-sm">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug mb-2">
          {t.homeHeroTitle}
        </h2>
        <p className="text-base sm:text-lg text-slate-700 leading-relaxed">
          {t.homeHeroSubtitle}
        </p>
      </section>

      <section aria-label="Main actions" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={onScan}
          className="min-h-44 rounded-3xl bg-teal-700 hover:bg-teal-800 active:scale-[0.99] text-white p-6 flex flex-col items-center justify-center gap-3 shadow-lg transition cursor-pointer"
        >
          <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center">
            <Camera className="w-10 h-10" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">{t.actionScan}</span>
          <span className="text-sm text-teal-100 text-center font-medium">
            {t.actionScanDesc}
          </span>
        </button>

        <button
          type="button"
          onClick={onSpeak}
          className="min-h-44 rounded-3xl bg-amber-600 hover:bg-amber-700 active:scale-[0.99] text-white p-6 flex flex-col items-center justify-center gap-3 shadow-lg transition cursor-pointer"
        >
          <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center">
            <Mic className="w-10 h-10" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">{t.actionSpeak}</span>
          <span className="text-sm text-amber-50 text-center font-medium">
            {t.actionSpeakDesc}
          </span>
        </button>

        <button
          type="button"
          onClick={onRadar}
          className="min-h-44 rounded-3xl bg-slate-800 hover:bg-slate-900 active:scale-[0.99] text-white p-6 flex flex-col items-center justify-center gap-3 shadow-lg transition cursor-pointer"
        >
          <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center">
            <Radar className="w-10 h-10" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">{t.actionRadar}</span>
          <span className="text-sm text-slate-200 text-center font-medium">
            {t.actionRadarDesc}
          </span>
        </button>
      </section>
    </div>
  );
}
