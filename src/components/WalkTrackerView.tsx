import {
  Camera,
  LocateFixed,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
import React, {useState} from 'react';
import {useWalkTracker} from '../hooks/useWalkTracker';
import {HumanBiometrics, StepSensitivity, WalkPhoto, WalkRecord} from '../types/models';
import {hasCompleteBiometrics} from '../utils/calories';
import {formatDurationClock, formatKm, formatSteps} from '../utils/format';
import {AddPhotoSheet} from './AddPhotoSheet';
import {LeafletMap} from './LeafletMap';
import {PhotoModal} from './PhotoModal';

interface WalkTrackerViewProps {
  tracker: ReturnType<typeof useWalkTracker>;
  dogName: string;
  biometrics?: HumanBiometrics;
  onWalkSaved: (walk: WalkRecord) => void;
  onOpenCalorieSettings: () => void;
}

const SENSITIVITY_LABELS: Record<StepSensitivity, string> = {
  low: 'Niska',
  medium: 'Średnia',
  high: 'Wysoka',
};

export const WalkTrackerView: React.FC<WalkTrackerViewProps> = ({
  tracker,
  dogName,
  biometrics,
  onWalkSaved,
  onOpenCalorieSettings,
}) => {
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<WalkPhoto | null>(null);
  const [showSensorPanel, setShowSensorPanel] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const {
    status,
    isSimulated,
    locating,
    points,
    photos,
    distanceKm,
    elapsedSec,
    caloriesKcal,
    currentPosition,
    gpsError,
    centerTrigger,
    stepCounter,
  } = tracker;

  const bioReady = hasCompleteBiometrics(biometrics);

  const handleStart = () => {
    setSavedNotice(null);
    tracker.startWalk(isSimulated);
  };

  const handleFinish = () => {
    const saved = tracker.finishWalk();
    onWalkSaved(saved);
    setSavedNotice(
      `Zapisano spacer: ${formatKm(saved.distanceKm)} km · ${formatSteps(saved.steps)} kroków · ${saved.caloriesKcal ?? 0} kcal`,
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#162019] sm:text-2xl">
            Spacer z {dogName}
          </h1>
          <p className="text-sm text-[#526056]">
            {status === 'idle' && 'Wybierz tryb GPS i ruszaj w trasę'}
            {status === 'active' && (isSimulated ? 'Aktywny spacer w trybie symulacji GPS' : 'Rejestrowanie GPS na żywo')}
            {status === 'paused' && 'Spacer wstrzymany — wznów, aby kontynuować'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowSensorPanel((v) => !v)}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8DDD5] bg-white px-3.5 py-2 text-xs font-semibold text-[#162019] transition hover:border-[#1B6B4A]"
        >
          <SlidersHorizontal className="h-4 w-4 text-[#1B6B4A]" />
          <span>Czujniki</span>
        </button>
      </div>

      {showSensorPanel && (
        <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-[#162019]">Licznik kroków i czujniki</p>
              <p className="text-xs text-[#526056]">
                Źródło:{' '}
                {stepCounter.motionStatus === 'pedometer'
                  ? 'licznik sprzętowy (Pedometer API)'
                  : stepCounter.motionStatus === 'active'
                    ? 'akcelerometr + korekta GPS w tle'
                    : stepCounter.motionStatus === 'denied'
                      ? 'brak zgody na czujnik (szacowanie z GPS)'
                      : 'szacowanie z trasy GPS i czasu'}
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-[#F1F3EF] p-1">
              {(['low', 'medium', 'high'] as StepSensitivity[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => stepCounter.setSensitivity(lvl)}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition ${
                    stepCounter.sensitivity === lvl
                      ? 'bg-white text-[#162019] shadow-sm'
                      : 'text-[#526056] hover:text-[#162019]'
                  }`}
                >
                  {SENSITIVITY_LABELS[lvl]}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 pt-1 text-sm text-[#162019]">
            <span className="text-xs text-[#526056]">
              Uzupełniaj kroki z dystansu GPS w tle i po zminimalizowaniu ({stepCounter.stepsPerKm} kr./km)
            </span>
            <input
              type="checkbox"
              checked={stepCounter.fallbackEnabled}
              onChange={(e) => stepCounter.setFallbackEnabled(e.target.checked)}
              className="h-5 w-5 accent-[#1B6B4A]"
            />
          </label>
          <p className="text-[11px] leading-relaxed text-[#526056]">
            Przeglądarki mobilne nie udostępniają systemowego krokomierza (Apple Health / Google Fit) w tle — po powrocie do aplikacji kroki są automatycznie uzupełniane na podstawie przebytego dystansu GPS.
          </p>
        </div>
      )}

      {gpsError && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          {gpsError}
        </div>
      )}

      {savedNotice && (
        <div className="rounded-2xl border border-[#1B6B4A]/30 bg-[#EBF5EF] px-4 py-3 text-sm font-semibold text-[#15543A]">
          {savedNotice}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="relative min-w-0 lg:col-span-8">
          <LeafletMap
            points={points}
            photos={photos}
            currentPosition={currentPosition}
            centerTrigger={centerTrigger}
            onPhotoClick={setSelectedPhoto}
            className="h-[340px] w-full sm:h-[420px] lg:h-[480px]"
          />
          <button
            type="button"
            onClick={tracker.centerOnUser}
            disabled={locating}
            aria-label="Wyśrodkuj na mnie"
            className="absolute bottom-4 right-4 z-[400] flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8DDD5] bg-white px-3.5 py-2 text-xs font-semibold text-[#162019] shadow-md transition hover:bg-[#F7F8F6] disabled:opacity-70"
          >
            <LocateFixed className="h-4 w-4 text-[#1B6B4A]" />
            <span>{locating ? 'Szukam GPS...' : 'Wyśrodkuj'}</span>
          </button>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-4 lg:col-span-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4">
              <p className="text-xs font-medium text-[#526056]">Czas trwania</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[#162019]">
                {formatDurationClock(elapsedSec)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4">
              <p className="text-xs font-medium text-[#526056]">Dystans</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[#162019]">
                {formatKm(distanceKm)} <span className="text-sm font-semibold">km</span>
              </p>
            </div>
            <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4">
              <p className="text-xs font-medium text-[#526056]">Kroki</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[#162019]">
                {formatSteps(stepCounter.steps)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4">
              <p className="text-xs font-medium text-[#526056]">Spalone kalorie</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[#162019]">
                {caloriesKcal} <span className="text-sm font-semibold">kcal</span>
              </p>
            </div>
            <div className="col-span-2 flex items-center justify-between rounded-2xl border border-[#E4E7E2] bg-white px-4 py-3">
              <p className="text-xs font-medium text-[#526056]">Sygnał GPS</p>
              <p className="font-mono-num text-base font-bold text-[#162019]">
                {locating
                  ? 'Szukam...'
                  : currentPosition?.accuracy
                    ? `±${currentPosition.accuracy} m`
                    : isSimulated
                      ? 'Symulacja'
                      : 'Gotowy'}
              </p>
            </div>
            {!bioReady && (
              <button
                type="button"
                onClick={onOpenCalorieSettings}
                className="col-span-2 flex min-h-[44px] items-center justify-between rounded-xl border border-[#D8DDD5] bg-white px-3.5 py-2 text-left text-xs font-semibold text-[#1B6B4A] hover:border-[#1B6B4A]"
              >
                <span>Uzupełnij wagę, wzrost i wiek do dokładnych kcal</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>

          {status === 'idle' ? (
            <div className="space-y-3 rounded-2xl border border-[#E4E7E2] bg-white p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-semibold text-[#526056]">Źródło lokalizacji</span>
                <div className="grid w-full grid-cols-2 gap-1 rounded-xl bg-[#F1F3EF] p-1 sm:flex sm:w-auto">
                  <button
                    type="button"
                    onClick={() => tracker.selectGpsMode(false)}
                    className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap ${
                      !isSimulated ? 'bg-white text-[#162019] shadow-sm' : 'text-[#526056]'
                    }`}
                  >
                    Prawdziwy GPS
                  </button>
                  <button
                    type="button"
                    onClick={() => tracker.selectGpsMode(true)}
                    className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap ${
                      isSimulated ? 'bg-white text-[#162019] shadow-sm' : 'text-[#526056]'
                    }`}
                  >
                    Symulacja GPS
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStart}
                className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#1B6B4A] px-5 text-base font-bold text-white shadow-sm transition hover:bg-[#15543A] active:scale-[0.99]"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Rozpocznij spacer</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-[#E4E7E2] bg-white p-4">
              <button
                type="button"
                onClick={() => setPhotoSheetOpen(true)}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#1B6B4A] bg-[#EBF5EF] px-4 text-sm font-bold text-[#15543A] transition hover:bg-[#DDEEE4]"
              >
                <Camera className="h-5 w-5" />
                <span>Dodaj zdjęcie ({photos.length})</span>
              </button>

              <div className="grid grid-cols-2 gap-3">
                {status === 'active' ? (
                  <button
                    type="button"
                    onClick={tracker.pauseWalk}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D8DDD5] bg-white px-4 text-sm font-bold text-[#162019] hover:bg-[#F7F8F6]"
                  >
                    <Pause className="h-4 w-4" />
                    <span>Pauza</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={tracker.resumeWalk}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1B6B4A] px-4 text-sm font-bold text-white hover:bg-[#15543A]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Wznów</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleFinish}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#162019] px-4 text-sm font-bold text-white hover:bg-black"
                >
                  <Square className="h-4 w-4 fill-current" />
                  <span>Zakończ</span>
                </button>
              </div>
            </div>
          )}

          {photos.length > 0 && (
            <div className="rounded-2xl border border-[#E4E7E2] bg-white p-3">
              <p className="mb-2 text-xs font-semibold text-[#526056]">
                Zdjęcia na bieżącej trasie ({photos.length})
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {photos.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPhoto(p)}
                    className="h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-[#E4E7E2]"
                  >
                    <img
                      src={p.dataUrl}
                      alt={p.caption || 'Zdjęcie ze spaceru'}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <AddPhotoSheet
        open={photoSheetOpen}
        onClose={() => setPhotoSheetOpen(false)}
        onSavePhoto={async (file, caption) => {
          await tracker.addPhoto(file, caption);
        }}
      />
      <PhotoModal photo={selectedPhoto} onClose={() => setSelectedPhoto(null)} />
    </div>
  );
};
