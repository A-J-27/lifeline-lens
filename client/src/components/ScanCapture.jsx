import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Mic,
  MicOff,
  Sparkles,
  X,
  MapPin,
  AlertCircle,
  Loader2,
  Video,
  Info,
} from 'lucide-react';
import { getSpeechLocale } from '../i18n/strings.js';
import { DISTRICT_PRESETS, requestCoarseGridLocation } from '../utils/location.js';
import { isSpeechRecognitionSupported, startVoiceRecognition } from '../utils/speech.js';

const DEMO_SAMPLES = [
  { id: 'medicine-strip', label: 'Medicine Strip', src: '/samples/medicine-strip.jpg' },
  { id: 'crop-leaf', label: 'Crop Leaf Blight', src: '/samples/crop-leaf.jpg' },
  { id: 'electricity-bill', label: 'Electricity Bill', src: '/samples/electricity-bill.jpg' },
  { id: 'legal-notice', label: 'Loan Notice', src: '/samples/legal-notice.jpg' },
  { id: 'govt-form', label: 'PM-KISAN Form', src: '/samples/govt-form.jpg' },
];

const QUICK_VOICE_CHIPS = {
  en: [
    'What is this medicine tablet for?',
    'Why does my crop leaf have brown spots?',
    'Why is my electricity bill high?',
  ],
  hi: [
    'यह दवाई किस काम आती है?',
    'मेरी फसल की पत्ती पर भूरे धब्बे क्यों हैं?',
    'मेरा बिजली बिल इतना ज्यादा क्यों आया?',
  ],
  gu: [
    'આ દવા શેના માટે છે?',
    'મારા પાકના પાંદડા પર બદામી ડાઘ કેમ છે?',
    'મારું વીજ બિલ કેમ વધારે આવ્યું છે?',
  ],
};

function compressImageToBase64(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 896;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      const outUrl = canvas.toDataURL('image/jpeg', 0.78);
      resolve({
        previewUrl: outUrl,
        base64: outUrl.split(',')[1],
        mimeType: 'image/jpeg',
      });
    };
    img.onerror = () => {
      resolve({
        previewUrl: dataUrl,
        base64: dataUrl.split(',')[1] || '',
        mimeType: 'image/jpeg',
      });
    };
    img.src = dataUrl;
  });
}

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { error: text.slice(0, 200) };
  }
}

export default function ScanCapture({
  t,
  language,
  initialVoiceMode = false,
  coarseLocation,
  onLocationChange,
  onAnalysisComplete,
  health,
}) {
  const [previewUrl, setPreviewUrl] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [filename, setFilename] = useState('');
  const [sampleId, setSampleId] = useState('');
  const [question, setQuestion] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [preparingImage, setPreparingImage] = useState(false);
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const stopListeningRef = useRef(null);

  const micSupported = isSpeechRecognitionSupported();
  const isDemoFallbackMode = health && health?.services?.gemini !== 'configured';

  useEffect(() => {
    return () => {
      stopListeningRef.current?.();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSampleId('');
    setFilename(file.name || '');

    if (file.size > 10 * 1024 * 1024) {
      setError('Image is larger than 10 MB. Please choose a smaller photo.');
      return;
    }

    setPreparingImage(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const compressed = await compressImageToBase64(String(reader.result));
      setPreviewUrl(compressed.previewUrl);
      setImageBase64(compressed.base64);
      setMimeType(compressed.mimeType);
      setPreparingImage(false);
    };
    reader.onerror = () => {
      setPreparingImage(false);
      setError('Could not read selected image file.');
    };
    reader.readAsDataURL(file);
  }

  async function selectDemoSample(sample) {
    setError('');
    setSampleId(sample.id);
    setFilename(`${sample.id}.jpg`);
    setPreviewUrl(sample.src);
    setPreparingImage(true);
    try {
      const res = await fetch(sample.src);
      const blob = await res.blob();
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      const compressed = await compressImageToBase64(dataUrl);
      setImageBase64(compressed.base64);
      setMimeType(compressed.mimeType);
    } catch {
      setImageBase64('');
    } finally {
      setPreparingImage(false);
    }
  }

  async function openLiveCamera() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      fileInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      fileInputRef.current?.click();
    }
  }

  function closeLiveCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }

  function snapLivePhoto() {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 720;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setPreviewUrl(dataUrl);
    setImageBase64(dataUrl.split(',')[1]);
    setMimeType('image/jpeg');
    setSampleId('');
    setFilename('camera-capture.jpg');
    closeLiveCamera();
  }

  function toggleMic() {
    setVoiceError('');
    if (listening) {
      stopListeningRef.current?.();
      setListening(false);
      return;
    }
    setListening(true);
    stopListeningRef.current = startVoiceRecognition({
      locale: getSpeechLocale(language),
      onTranscript: (text) => {
        setQuestion(text);
      },
      onError: (msg) => {
        setVoiceError(msg);
        setListening(false);
      },
      onEnd: () => {
        setListening(false);
      },
    });
  }

  async function handleDetectGridLocation() {
    setLocating(true);
    setError('');
    try {
      const grid = await requestCoarseGridLocation();
      onLocationChange(grid);
    } catch (err) {
      setError(err.message);
    } finally {
      setLocating(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (preparingImage) return;
    if (!imageBase64 && !question.trim() && !sampleId) {
      setError('Please take/upload a photo, pick a demo sample, or ask a question.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          question: question.trim(),
          language,
          coarse_location: coarseLocation,
          sampleId,
          filename,
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(
          data.error || `Server error (${res.status}). Make sure the Express backend is running.`
        );
      }
      onAnalysisComplete({
        ...data,
        previewUrl,
        askedWithVoice: initialVoiceMode,
      });
    } catch (err) {
      setError(err.message || 'Could not reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const promptChips = QUICK_VOICE_CHIPS[language] || QUICK_VOICE_CHIPS.en;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 py-2">
      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-slate-900">
            {initialVoiceMode ? t.speakTitle : t.scanTitle}
          </h2>
        </div>

        {isDemoFallbackMode && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950 flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Running in <strong>Demo Fallback Mode</strong> (no <code>GEMINI_API_KEY</code> in{' '}
              <code>.env</code>). Use the 5 built-in demo samples or ask a question; add a free
              Gemini key in <code>.env</code> anytime to analyze brand-new custom photos.
            </span>
          </div>
        )}

        {/* Voice-first mic area */}
        <div
          className={`rounded-2xl border p-4 flex flex-col gap-3 ${
            initialVoiceMode
              ? 'bg-amber-50 border-amber-300 order-first'
              : 'bg-stone-50 border-stone-200 order-2'
          }`}
        >
          <span className="text-sm font-semibold text-slate-800">{t.voicePromptLabel}</span>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            {micSupported ? (
              <button
                type="button"
                onClick={toggleMic}
                className={`min-h-14 px-5 rounded-2xl font-bold text-base inline-flex items-center justify-center gap-2.5 transition cursor-pointer shrink-0 ${
                  listening
                    ? 'bg-rose-600 text-white animate-pulse shadow-md'
                    : 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
                }`}
              >
                {listening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                <span>{listening ? t.listening : t.tapToSpeak}</span>
              </button>
            ) : (
              <p className="text-xs text-amber-900 bg-amber-100 px-3 py-2 rounded-lg">
                {t.voiceUnsupported}
              </p>
            )}

            <textarea
              rows={2}
              maxLength={500}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t.questionPlaceholder}
              className="flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {promptChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setQuestion(chip)}
                className="text-xs px-2.5 py-1 rounded-full bg-white hover:bg-stone-100 border border-stone-300 text-slate-700 font-medium cursor-pointer"
              >
                “{chip}”
              </button>
            ))}
          </div>

          {voiceError && <p className="text-xs font-medium text-rose-700">{voiceError}</p>}
        </div>

        {/* Camera / Upload Box */}
        <div className={`flex flex-col gap-3 ${initialVoiceMode ? 'order-2' : 'order-first'}`}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelect}
            className="hidden"
          />

          {cameraOpen ? (
            <div className="rounded-2xl overflow-hidden bg-black relative">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-72 object-cover"
              />
              <div className="p-3 bg-slate-900 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={snapLivePhoto}
                  className="min-h-12 px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Camera className="w-5 h-5" />
                  {t.snapPhoto}
                </button>
                <button
                  type="button"
                  onClick={closeLiveCamera}
                  className="min-h-12 px-4 rounded-xl bg-slate-700 text-white font-semibold cursor-pointer"
                >
                  {t.cancelCamera}
                </button>
              </div>
            </div>
          ) : previewUrl ? (
            <div className="relative rounded-2xl overflow-hidden border border-stone-300 bg-stone-100">
              <img
                src={previewUrl}
                alt="Selected item preview"
                className="w-full max-h-64 object-contain mx-auto"
              />
              <button
                type="button"
                onClick={() => {
                  setPreviewUrl('');
                  setImageBase64('');
                  setSampleId('');
                  setFilename('');
                }}
                className="absolute top-3 right-3 min-h-10 px-3 rounded-xl bg-slate-900/80 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
                {t.removePhoto}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-24 rounded-2xl border-2 border-dashed border-teal-400 bg-teal-50/70 hover:bg-teal-100/70 text-teal-900 p-4 flex items-center justify-center gap-3 font-bold text-base transition cursor-pointer"
              >
                <Upload className="w-6 h-6 text-teal-700 shrink-0" />
                <span>{t.takeOrUpload}</span>
              </button>

              <button
                type="button"
                onClick={openLiveCamera}
                className="min-h-24 rounded-2xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-slate-800 p-4 flex items-center justify-center gap-3 font-bold text-base transition cursor-pointer"
              >
                <Video className="w-6 h-6 text-slate-700 shrink-0" />
                <span>{t.liveCamera}</span>
              </button>
            </div>
          )}

          {/* Quick 5 Demo Samples */}
          <div className="pt-1">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              {t.sampleHeading}
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {DEMO_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => selectDemoSample(sample)}
                  className={`shrink-0 rounded-xl border p-1.5 flex items-center gap-2 text-xs font-semibold transition cursor-pointer ${
                    sampleId === sample.id
                      ? 'border-teal-700 bg-teal-50 text-teal-900 ring-2 ring-teal-600/30'
                      : 'border-stone-200 bg-white hover:bg-stone-50 text-slate-700'
                  }`}
                >
                  <img
                    src={sample.src}
                    alt={sample.label}
                    className="w-9 h-9 rounded-lg object-cover"
                  />
                  <span className="pr-1">{sample.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Coarse ~5km Grid Selector */}
        <div className="order-3 rounded-xl bg-stone-50 border border-stone-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <MapPin className="w-4 h-4 text-teal-700 shrink-0" />
            <span>{t.areaLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Approximate area"
              value={
                DISTRICT_PRESETS.some((d) => d.label === coarseLocation || d.id === coarseLocation)
                  ? coarseLocation
                  : '__custom__'
              }
              onChange={(e) => {
                if (e.target.value !== '__custom__') onLocationChange(e.target.value);
              }}
              className="min-h-10 px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-slate-800"
            >
              {DISTRICT_PRESETS.map((d) => (
                <option key={d.id} value={d.label}>
                  {d.label}
                </option>
              ))}
              {!DISTRICT_PRESETS.some((d) => d.label === coarseLocation || d.id === coarseLocation) && (
                <option value="__custom__">{coarseLocation}</option>
              )}
            </select>

            <button
              type="button"
              onClick={handleDetectGridLocation}
              disabled={locating}
              className="min-h-10 px-3 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 text-xs font-semibold text-teal-800 cursor-pointer shrink-0"
            >
              {locating ? '...' : t.useMyGrid}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="order-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-800 flex items-center gap-2"
          >
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || preparingImage}
          className="order-5 min-h-14 w-full rounded-2xl bg-teal-700 hover:bg-teal-800 disabled:opacity-70 text-white font-bold text-lg shadow-md inline-flex items-center justify-center gap-2.5 transition cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              <span>{t.analyzingBtn}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-6 h-6" />
              <span>{t.analyzeBtn}</span>
            </>
          )}
        </button>

        {loading && (
          <div className="order-6 rounded-xl bg-teal-50 border border-teal-200 p-4 text-sm text-teal-900 animate-pulse text-center">
            {t.analyzingHint}
          </div>
        )}
      </div>
    </form>
  );
}
