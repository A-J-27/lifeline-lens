import { Globe, Download, ShieldCheck, ArrowLeft, Cpu } from 'lucide-react';
import { LANGUAGES } from '../i18n/strings.js';

export default function Header({
  t,
  language,
  onLanguageChange,
  showBack,
  onBack,
  canInstall,
  onInstall,
  health,
}) {
  const isLiveGemini = health?.services?.gemini === 'configured';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-stone-200 px-4 py-3">
      <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {showBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label={t.backHome}
              className="min-h-11 min-w-11 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="hidden sm:inline text-sm">{t.backHome}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onBack}
              className="w-11 h-11 rounded-xl bg-teal-700 text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0 cursor-pointer"
            >
              LL
            </button>
          )}
          <div className="truncate">
            <h1 className="text-lg font-bold tracking-tight text-slate-900 truncate">
              {t.appName}
            </h1>
            <p className="text-xs text-slate-600 truncate">{t.tagline}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canInstall && (
            <button
              type="button"
              onClick={onInstall}
              className="min-h-11 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">{t.installApp}</span>
            </button>
          )}

          <label className="relative inline-flex items-center">
            <span className="sr-only">Language</span>
            <Globe className="w-4 h-4 text-teal-700 absolute left-3 pointer-events-none" />
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="min-h-11 pl-9 pr-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-300 text-sm font-semibold text-slate-900 cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="max-w-3xl mx-auto mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-teal-900 bg-teal-50 border border-teal-200 rounded-lg px-3 py-1.5">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" />
          <span>{t.privacyNote}</span>
        </span>
        {health && (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
              isLiveGemini
                ? 'bg-emerald-100 text-emerald-900'
                : 'bg-amber-100 text-amber-900'
            }`}
          >
            <Cpu className="w-3 h-3" />
            {isLiveGemini ? 'Gemini Live AI' : 'Demo Fallback Mode'}
          </span>
        )}
      </div>
    </header>
  );
}
