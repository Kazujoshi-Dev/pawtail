import {Download, WifiOff} from 'lucide-react';
import React, {useState} from 'react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{compact?: boolean}> = ({compact = false}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1B6B4A] font-semibold text-white transition hover:bg-[#15543A] whitespace-nowrap shrink-0 ${
          compact ? 'px-3 text-xs' : 'w-full px-4 text-sm'
        }`}
      >
        <Download className="h-4 w-4" />
        <span>Zainstaluj aplikację</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#D8DDD5] bg-white font-semibold text-[#162019] transition hover:bg-[#F7F8F6] whitespace-nowrap shrink-0 ${
            compact ? 'px-3 text-xs' : 'w-full px-4 text-sm'
          }`}
        >
          <Download className="h-4 w-4 text-[#1B6B4A]" />
          <span>Dodaj do ekranu (iOS)</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-[#E4E7E2] bg-white p-5 shadow-xl">
              <h3 className="text-base font-bold text-[#162019]">Instalacja na iPhone / iPad</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#526056]">
                1. Naciśnij ikonę <strong>Udostępnij</strong> na pasku Safari.
                <br />
                2. Przewiń w dół i wybierz <strong>Do ekranu początkowego</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[44px] w-full rounded-xl bg-[#1B6B4A] text-sm font-semibold text-white"
              >
                Rozumiem
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg lg:bottom-4">
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Tryb offline — dane zapisywane lokalnie</span>
    </div>
  );
};
