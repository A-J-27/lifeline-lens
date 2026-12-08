import { useEffect, useState } from 'react';
import AnalysisResult from './components/AnalysisResult.jsx';
import Header from './components/Header.jsx';
import HomeScreen from './components/HomeScreen.jsx';
import RadarPage from './components/RadarPage.jsx';
import ScanCapture from './components/ScanCapture.jsx';
import { getStrings } from './i18n/strings.js';
import { DISTRICT_PRESETS } from './utils/location.js';

function getInitialView() {
  if (typeof window !== 'undefined' && window.location.pathname === '/radar') {
    return 'radar';
  }
  return 'home';
}

export default function App() {
  const [view, setView] = useState(getInitialView);
  const [voiceMode, setVoiceMode] = useState(false);
  const [language, setLanguage] = useState('en');
  const [coarseLocation, setCoarseLocation] = useState(DISTRICT_PRESETS[0].label);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [health, setHealth] = useState(null);

  const t = getStrings(language);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ok) setHealth(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onPopState = () => {
      setView(window.location.pathname === '/radar' ? 'radar' : 'home');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  function navigateTo(nextView, { voice = false } = {}) {
    setVoiceMode(voice);
    setView(nextView);
    const targetPath = nextView === 'radar' ? '/radar' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleInstall() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  }

  return (
    <div className="min-h-screen bg-stone-50 text-slate-900 flex flex-col">
      <Header
        t={t}
        language={language}
        onLanguageChange={setLanguage}
        showBack={view !== 'home'}
        onBack={() => navigateTo('home')}
        canInstall={Boolean(installPrompt)}
        onInstall={handleInstall}
        health={health}
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-4">
        {view === 'home' && (
          <HomeScreen
            t={t}
            onScan={() => navigateTo('scan', { voice: false })}
            onSpeak={() => navigateTo('scan', { voice: true })}
            onRadar={() => navigateTo('radar')}
          />
        )}

        {view === 'scan' && (
          <ScanCapture
            t={t}
            language={language}
            initialVoiceMode={voiceMode}
            coarseLocation={coarseLocation}
            onLocationChange={setCoarseLocation}
            health={health}
            onAnalysisComplete={(result) => {
              setAnalysisResult(result);
              setView('result');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'result' && analysisResult && (
          <AnalysisResult
            t={t}
            language={language}
            result={analysisResult}
            coarseLocation={coarseLocation}
            onScanAgain={() => navigateTo('scan', { voice: false })}
            onOpenRadar={() => navigateTo('radar')}
          />
        )}

        {view === 'radar' && <RadarPage t={t} />}
      </main>

      <footer className="border-t border-stone-200 bg-white px-4 py-4">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-600">
          <p>
            Built by{' '}
            <a
              href="https://github.com/A-J-27"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-teal-800 hover:underline"
            >
              Ashish Anand (A-J-27)
            </a>
          </p>
          <a
            href="https://github.com/A-J-27/lifeline-lens"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-teal-800 hover:underline"
          >
            Source code
          </a>
        </div>
      </footer>
    </div>
  );
}
