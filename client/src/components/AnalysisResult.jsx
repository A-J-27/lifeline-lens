import { useEffect, useState } from 'react';
import {
  Volume2,
  Square,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  UserCheck,
  Camera,
  Radar,
  ShieldCheck,
} from 'lucide-react';
import { getSpeechLocale } from '../i18n/strings.js';
import { isSpeechSynthesisSupported, speakText, stopSpeaking } from '../utils/speech.js';
import ExpertEscalation from './ExpertEscalation.jsx';

const URGENCY_STYLES = {
  low: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  medium: 'bg-amber-100 text-amber-900 border-amber-300',
  high: 'bg-rose-100 text-rose-900 border-rose-300',
};

export default function AnalysisResult({
  t,
  language,
  result,
  coarseLocation,
  onScanAgain,
  onOpenRadar,
}) {
  const { analysis, meta, signalRecorded, previewUrl, askedWithVoice } = result;
  const [speaking, setSpeaking] = useState(false);
  const [meterWidth, setMeterWidth] = useState(0);
  const [showExpertModal, setShowExpertModal] = useState(false);

  const ttsSupported = isSpeechSynthesisSupported();
  const shouldHighlightHuman =
    Boolean(analysis.needs_human) ||
    analysis.confidence < 70 ||
    analysis.urgency === 'high' ||
    (analysis.red_flags && analysis.red_flags.length > 0);

  // Smooth confidence meter animation on mount
  useEffect(() => {
    const id = setTimeout(() => setMeterWidth(analysis.confidence), 60);
    return () => clearTimeout(id);
  }, [analysis.confidence]);

  // Auto-read aloud if user started from voice-first Speak mode
  useEffect(() => {
    if (askedWithVoice && ttsSupported) {
      handleReadAloud();
    }
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleReadAloud() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const textToRead = `${analysis.summary}. ${analysis.steps.join('. ')}`;
    speakText(textToRead, getSpeechLocale(language), {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  }

  const meterColor =
    analysis.confidence >= 75
      ? 'bg-emerald-600'
      : analysis.confidence >= 55
        ? 'bg-amber-500'
        : 'bg-rose-600';

  return (
    <div className="flex flex-col gap-4 py-2">
      {/* Main Answer Card */}
      <section className="rounded-3xl bg-white border border-stone-200 p-5 sm:p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-900 border border-teal-200 text-xs font-bold uppercase tracking-wider">
              {analysis.category} · {analysis.subtype}
            </span>
            <span
              className={`px-3 py-1 rounded-full border text-xs font-bold uppercase tracking-wider ${
                URGENCY_STYLES[analysis.urgency] || URGENCY_STYLES.medium
              }`}
            >
              {t.urgencyLabel}: {t.urgencyLevels[analysis.urgency] || analysis.urgency}
            </span>
          </div>

          {meta?.mode === 'demo-fallback' && (
            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-stone-100 text-slate-600 border border-stone-200">
              Cached Offline Demo Mode
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-start">
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Scanned document thumbnail"
              className="w-24 h-24 rounded-2xl object-cover border border-stone-200 shrink-0"
            />
          )}
          <p className="text-lg sm:text-xl font-medium text-slate-900 leading-relaxed">
            {analysis.summary}
          </p>
        </div>

        {ttsSupported && (
          <button
            type="button"
            onClick={handleReadAloud}
            className={`min-h-13 w-full sm:w-auto px-5 rounded-2xl font-bold text-base inline-flex items-center justify-center gap-2.5 transition cursor-pointer ${
              speaking
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
            }`}
          >
            {speaking ? <Square className="w-5 h-5" /> : <Volume2 className="w-6 h-6" />}
            <span>{speaking ? t.stopReading : t.readAloud}</span>
          </button>
        )}
      </section>

      {/* Red Flags Warning Card */}
      {analysis.red_flags?.length > 0 && (
        <section
          role="alert"
          className="rounded-2xl bg-rose-50 border-2 border-rose-300 p-4 sm:p-5 flex flex-col gap-2"
        >
          <div className="flex items-center gap-2 text-rose-900 font-bold text-base">
            <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0" />
            <span>{t.redFlagsTitle}</span>
          </div>
          <ul className="list-disc pl-6 text-sm sm:text-base text-rose-900 space-y-1 font-medium">
            {analysis.red_flags.map((flag, i) => (
              <li key={i}>{flag}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Clear Next Steps */}
      <section className="rounded-2xl bg-white border border-stone-200 p-5 shadow-sm flex flex-col gap-3">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-teal-700" />
          <span>{t.stepsTitle}</span>
        </h3>
        <ol className="flex flex-col gap-2.5">
          {analysis.steps.map((step, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200"
            >
              <span className="w-7 h-7 rounded-full bg-teal-700 text-white font-bold text-sm flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span className="text-base text-slate-800 leading-snug">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Trust Layer: Animated Confidence Meter + Cited Sources + Ask Human Escalation */}
      <section className="rounded-2xl bg-white border border-stone-200 p-5 shadow-sm flex flex-col gap-4">
        <div>
          <div className="flex items-center justify-between text-sm font-bold text-slate-800 mb-2">
            <span>{t.confidenceLabel}</span>
            <span className="text-base">{analysis.confidence}%</span>
          </div>
          <div className="w-full h-4 rounded-full bg-stone-200 overflow-hidden">
            <div
              style={{ width: `${meterWidth}%` }}
              className={`h-full rounded-full transition-all duration-700 ease-out ${meterColor}`}
            />
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2">
            <BookOpen className="w-4 h-4 text-teal-700" />
            <span>{t.sourcesTitle}</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {analysis.sources.map((src, idx) => (
              <span
                key={idx}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-teal-50 text-teal-900 border border-teal-200"
              >
                {src}
              </span>
            ))}
          </div>
        </div>

        {/* Prominent "Ask a human expert" Escalation */}
        <div
          className={`rounded-2xl p-4 flex flex-col gap-2.5 ${
            shouldHighlightHuman
              ? 'bg-rose-50 border-2 border-rose-300'
              : 'bg-stone-50 border border-stone-200'
          }`}
        >
          {shouldHighlightHuman && (
            <p className="text-sm font-semibold text-rose-900">{t.askHumanUrgentHint}</p>
          )}
          <button
            type="button"
            onClick={() => setShowExpertModal(true)}
            className={`min-h-14 w-full rounded-2xl font-bold text-base inline-flex items-center justify-center gap-2.5 shadow-sm transition cursor-pointer ${
              shouldHighlightHuman
                ? 'bg-rose-700 hover:bg-rose-800 text-white'
                : 'bg-slate-800 hover:bg-slate-900 text-white'
            }`}
          >
            <UserCheck className="w-5 h-5" />
            <span>{t.askHumanBtn}</span>
          </button>
        </div>
      </section>

      {/* Privacy Transparency Receipt */}
      {signalRecorded && (
        <section className="rounded-xl bg-teal-50 border border-teal-200 px-4 py-3 text-xs text-teal-900 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" />
            <span>{t.signalSavedNote}</span>
          </div>
          <code className="text-[11px] text-teal-800 break-all">
            {`${signalRecorded.category} / ${signalRecorded.subtype} · ${signalRecorded.urgency} · ${signalRecorded.coarse_location} · ${signalRecorded.language}`}
          </code>
        </section>
      )}

      {/* Navigation Footer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4">
        <button
          type="button"
          onClick={onScanAgain}
          className="min-h-13 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Camera className="w-5 h-5" />
          <span>{t.scanAnother}</span>
        </button>

        <button
          type="button"
          onClick={onOpenRadar}
          className="min-h-13 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Radar className="w-5 h-5" />
          <span>{t.openRadar}</span>
        </button>
      </div>

      {showExpertModal && (
        <ExpertEscalation
          t={t}
          analysis={analysis}
          coarseLocation={coarseLocation}
          onClose={() => setShowExpertModal(false)}
        />
      )}
    </div>
  );
}
