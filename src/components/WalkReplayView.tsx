import {
  ArrowLeft,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {WalkPhoto, WalkRecord} from '../types/models';
import {calculateCaloriesKcal} from '../utils/calories';
import {
  formatDateTimePl,
  formatDurationShort,
  formatKm,
  formatSteps,
  formatTimePl,
} from '../utils/format';
import {
  buildCumulativeDistances,
  findProgressRatioForCoord,
  formatCoords,
  interpolatePointAtProgress,
} from '../utils/geo';
import {LeafletMap} from './LeafletMap';
import {PhotoModal} from './PhotoModal';

interface WalkReplayViewProps {
  walk: WalkRecord;
  onBack: () => void;
  onDelete: (walkId: string) => void;
}

const SPEEDS = [1, 2, 4] as const;

export const WalkReplayView: React.FC<WalkReplayViewProps> = ({walk, onBack, onDelete}) => {
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [activeMomentPhoto, setActiveMomentPhoto] = useState<WalkPhoto | null>(null);
  const [modalPhoto, setModalPhoto] = useState<WalkPhoto | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const triggeredIdsRef = useRef<Set<string>>(new Set());
  const resumeAfterModalRef = useRef(false);

  const cumDistances = useMemo(() => buildCumulativeDistances(walk.points), [walk.points]);

  const photoStops = useMemo(() => {
    const totalDist = cumDistances[cumDistances.length - 1] ?? 0;
    const span = Math.max(1, walk.endedAt - walk.startedAt);
    return walk.photos.map((photo) => {
      const ratio =
        totalDist > 0
          ? findProgressRatioForCoord(walk.points, photo, cumDistances)
          : Math.min(1, Math.max(0, (photo.timestamp - walk.startedAt) / span));
      return {photo, ratio};
    });
  }, [walk, cumDistances]);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.04, Math.max(0, (now - last) / 1000));
      last = now;
      setProgress((prev) => {
        const next = prev + dt * 0.07 * speed;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, speed]);

  useEffect(() => {
    if (!playing) return;
    for (const stop of photoStops) {
      const triggerAt = stop.ratio <= 0 ? 0.01 : stop.ratio;
      if (progress >= triggerAt && !triggeredIdsRef.current.has(stop.photo.id)) {
        triggeredIdsRef.current.add(stop.photo.id);
        resumeAfterModalRef.current = true;
        setPlaying(false);
        setProgress(stop.ratio);
        setActiveMomentPhoto(stop.photo);
        setModalPhoto(stop.photo);
        break;
      }
    }
  }, [playing, progress, photoStops]);

  const replayPos = useMemo(
    () => interpolatePointAtProgress(walk.points, progress, cumDistances),
    [walk.points, progress, cumDistances],
  );

  const handleMapPhotoClick = useCallback(
    (photo: WalkPhoto) => {
      if (playing) {
        resumeAfterModalRef.current = true;
        setPlaying(false);
      }
      setActiveMomentPhoto(photo);
      setModalPhoto(photo);
    },
    [playing],
  );

  const handleRestart = () => {
    triggeredIdsRef.current.clear();
    resumeAfterModalRef.current = false;
    setActiveMomentPhoto(null);
    setModalPhoto(null);
    setProgress(0);
    setPlaying(true);
  };

  const handleScrub = (val: number) => {
    triggeredIdsRef.current.clear();
    for (const stop of photoStops) {
      if (val >= stop.ratio) triggeredIdsRef.current.add(stop.photo.id);
    }
    setProgress(val);
  };

  const handleClosePhotoModal = () => {
    setModalPhoto(null);
    if (resumeAfterModalRef.current) {
      resumeAfterModalRef.current = false;
      if (progress < 1) setPlaying(true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Wróć do historii"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#D8DDD5] bg-white text-[#162019] hover:bg-[#F7F8F6]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-[#162019] sm:text-xl">{walk.title}</h1>
            <p className="truncate text-xs text-[#526056]">
              {formatDateTimePl(walk.startedAt)} · {walk.dogName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConfirmDeleteOpen(true)}
          className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#D8DDD5] bg-white px-3.5 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap"
        >
          <Trash2 className="h-4 w-4" />
          <span className="hidden sm:inline">Usuń spacer</span>
          <span className="sm:hidden">Usuń</span>
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 space-y-3 lg:col-span-8">
          <LeafletMap
            points={walk.points}
            photos={walk.photos}
            replayPosition={replayPos}
            fitBoundsOnLoad={true}
            onPhotoClick={handleMapPhotoClick}
            className="h-[340px] w-full sm:h-[420px]"
          />

          <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (progress >= 1) handleRestart();
                    else setPlaying((p) => !p);
                  }}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B6B4A] px-4 text-sm font-bold text-white hover:bg-[#15543A]"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                  <span>{playing ? 'Pauza' : 'Odtwórz trasę'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  aria-label="Od początku"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D8DDD5] text-[#162019] hover:bg-[#F7F8F6]"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-1 rounded-xl bg-[#F1F3EF] p-1">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className={`min-h-[36px] rounded-lg px-3 text-xs font-bold ${
                      speed === s ? 'bg-white text-[#162019] shadow-sm' : 'text-[#526056]'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            <div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.005}
                value={progress}
                onChange={(e) => handleScrub(parseFloat(e.target.value))}
                aria-label="Postęp odtwarzania trasy"
                className="w-full accent-[#1B6B4A]"
              />
              <div className="font-mono-num mt-1 flex justify-between text-xs text-[#526056]">
                <span>{formatKm(walk.distanceKm * progress)} km</span>
                <span>{Math.round(progress * 100)}% trasy</span>
                <span>{formatKm(walk.distanceKm)} km</span>
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-4">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-[#E4E7E2] bg-white p-3">
              <p className="text-[11px] font-medium text-[#526056]">Dystans</p>
              <p className="font-mono-num mt-1 text-base font-bold text-[#162019]">
                {formatKm(walk.distanceKm)} km
              </p>
            </div>
            <div className="rounded-2xl border border-[#E4E7E2] bg-white p-3">
              <p className="text-[11px] font-medium text-[#526056]">Kroki</p>
              <p className="font-mono-num mt-1 text-base font-bold text-[#162019]">
                {formatSteps(walk.steps)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E4E7E2] bg-white p-3">
              <p className="text-[11px] font-medium text-[#526056]">Czas</p>
              <p className="font-mono-num mt-1 text-base font-bold text-[#162019]">
                {formatDurationShort(walk.durationSec)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E4E7E2] bg-white p-3">
              <p className="text-[11px] font-medium text-[#526056]">Kalorie</p>
              <p className="font-mono-num mt-1 text-base font-bold text-[#162019]">
                {walk.caloriesKcal ?? calculateCaloriesKcal({distanceKm: walk.distanceKm, durationSec: walk.durationSec})} kcal
              </p>
            </div>
          </div>

          {activeMomentPhoto && (
            <div className="overflow-hidden rounded-2xl border border-[#1B6B4A]/40 bg-white">
              <button
                type="button"
                onClick={() => setModalPhoto(activeMomentPhoto)}
                className="block aspect-[4/3] w-full bg-[#EAECE8]"
              >
                <img
                  src={activeMomentPhoto.dataUrl}
                  alt={activeMomentPhoto.caption || 'Moment ze spaceru'}
                  className="h-full w-full object-cover"
                />
              </button>
              <div className="space-y-1 p-3.5">
                <p className="text-sm font-bold text-[#162019]">
                  {activeMomentPhoto.caption || 'Zdjęcie z trasy'}
                </p>
                <p className="text-xs text-[#526056]">
                  {formatTimePl(activeMomentPhoto.timestamp)} · {formatKm(activeMomentPhoto.distanceKmAtPoint)} km · {formatSteps(activeMomentPhoto.stepsAtPoint)} kr.
                </p>
                <p className="font-mono-num flex items-center gap-1 text-[11px] text-[#526056]">
                  <MapPin className="h-3 w-3 text-[#1B6B4A]" />
                  <span>{formatCoords(activeMomentPhoto.lat, activeMomentPhoto.lng)}</span>
                </p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4">
            <h2 className="mb-3 text-sm font-bold text-[#162019]">
              Momenty fotograficzne ({photoStops.length})
            </h2>
            {photoStops.length === 0 ? (
              <p className="text-xs text-[#526056]">Brak zdjęć przypiętych do tego spaceru.</p>
            ) : (
              <div className="space-y-2.5">
                {photoStops.map(({photo, ratio}, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => {
                      handleScrub(ratio);
                      setActiveMomentPhoto(photo);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition ${
                      activeMomentPhoto?.id === photo.id
                        ? 'border-[#1B6B4A] bg-[#EBF5EF]'
                        : 'border-[#E4E7E2] hover:bg-[#F7F8F6]'
                    }`}
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.caption || `Zdjęcie ${idx + 1}`}
                      className="h-12 w-14 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#162019]">
                        {photo.caption || `Przystanek #${idx + 1}`}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#526056]">
                        {formatTimePl(photo.timestamp)} · {formatKm(photo.distanceKmAtPoint)} km
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <PhotoModal photo={modalPhoto} onClose={handleClosePhotoModal} />

      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setConfirmDeleteOpen(false)}
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-2xl border border-[#E4E7E2] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h2 className="text-base font-bold text-[#162019]">Usunąć ten spacer?</h2>
              <p className="mt-1.5 text-sm text-[#526056]">
                Spacer „{walk.title}” oraz przypisane do niego zdjęcia zostaną trwale usunięte.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="min-h-[44px] flex-1 rounded-xl border border-[#D8DDD5] bg-white px-4 text-sm font-semibold text-[#162019] hover:bg-[#F7F8F6]"
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  onDelete(walk.id);
                }}
                className="min-h-[44px] flex-1 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
              >
                Usuń spacer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
