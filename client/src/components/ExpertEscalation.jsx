import { useState } from 'react';
import { X, Copy, Check, PhoneCall, MessageCircle, ShieldAlert } from 'lucide-react';
import { buildEscalationMessage, getHelplineForCategory } from '../utils/helplines.js';

export default function ExpertEscalation({ t, analysis, coarseLocation, onClose }) {
  const [copied, setCopied] = useState(false);
  const helpline = getHelplineForCategory(analysis?.category);
  const shareText = buildEscalationMessage(analysis, coarseLocation);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback textarea selection if clipboard permission is blocked
      const el = document.createElement('textarea');
      el.value = shareText;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.expertModalTitle}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-stone-200 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.expertModalTitle}</h3>
              <p className="text-sm font-medium text-teal-800">{helpline.expertRole}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-10 min-w-10 rounded-xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-teal-50 border border-teal-200 p-4 flex flex-col gap-1">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
            Recommended Public Helpline
          </span>
          <span className="text-base font-bold text-slate-900">{helpline.helplineName}</span>
          <span className="text-xs text-slate-600">{helpline.altNote}</span>
        </div>

        <div className="rounded-xl bg-stone-50 border border-stone-200 p-3 text-xs text-slate-700 whitespace-pre-wrap font-mono leading-relaxed">
          {shareText}
        </div>

        <div className="flex flex-col gap-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-13 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base inline-flex items-center justify-center gap-2 shadow-sm transition"
          >
            <MessageCircle className="w-5 h-5" />
            <span>{t.expertWhatsApp}</span>
          </a>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-12 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? t.expertCopied : t.expertCopy}</span>
            </button>

            <a
              href={`tel:${helpline.phone}`}
              className="min-h-12 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <PhoneCall className="w-4 h-4" />
              <span>
                {t.expertCall}: {helpline.displayPhone || helpline.phone}
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
