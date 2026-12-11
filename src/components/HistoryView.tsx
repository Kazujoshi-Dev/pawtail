import {ChevronRight, Footprints} from 'lucide-react';
import React from 'react';
import {WalkRecord} from '../types/models';
import {calculateCaloriesKcal} from '../utils/calories';
import {
  formatDateTimePl,
  formatDurationShort,
  formatKm,
  formatSteps,
  pluralPhotos,
} from '../utils/format';

interface HistoryViewProps {
  walks: WalkRecord[];
  onSelectWalk: (walk: WalkRecord) => void;
  onStartNewWalk: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  walks,
  onSelectWalk,
  onStartNewWalk,
}) => {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[#162019] sm:text-2xl">Historia spacerów</h1>
        <p className="text-sm text-[#526056]">
          Wybierz spacer, aby odtworzyć trasę i zdjęcia na mapie
        </p>
      </div>

      {walks.length === 0 ? (
        <div className="rounded-2xl border border-[#E4E7E2] bg-white p-8 text-center">
          <Footprints className="mx-auto h-8 w-8 text-[#1B6B4A]" />
          <h2 className="mt-3 text-base font-bold text-[#162019]">Brak zapisanych spacerów</h2>
          <p className="mt-1 text-sm text-[#526056]">
            Rozpocznij pierwszy spacer na żywo lub w trybie symulacji GPS.
          </p>
          <button
            type="button"
            onClick={onStartNewWalk}
            className="mt-4 min-h-[46px] rounded-xl bg-[#1B6B4A] px-5 text-sm font-bold text-white hover:bg-[#15543A]"
          >
            Przejdź do mapy
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#EAECE8] overflow-hidden rounded-2xl border border-[#E4E7E2] bg-white">
          {walks.map((walk) => {
            const thumb = walk.photos[0]?.dataUrl;
            return (
              <button
                key={walk.id}
                type="button"
                onClick={() => onSelectWalk(walk)}
                className="flex min-h-[76px] w-full items-center gap-3.5 p-4 text-left transition hover:bg-[#F7F8F6]"
              >
                {thumb ? (
                  <img
                    src={thumb}
                    alt={walk.title}
                    className="h-14 w-14 shrink-0 rounded-xl border border-[#E4E7E2] object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#E4E7E2] bg-[#F7F8F6] text-[#1B6B4A]">
                    <Footprints className="h-5 w-5" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#162019]">{walk.title}</p>
                  <p className="mt-0.5 text-xs text-[#526056]">
                    {formatDateTimePl(walk.startedAt)} · {walk.dogName}
                    {walk.photos.length > 0 ? ` · ${pluralPhotos(walk.photos.length)}` : ''}
                    {walk.isSimulated ? ' · Symulacja' : ''}
                  </p>
                  <p className="font-mono-num mt-1 text-xs font-semibold text-[#162019]">
                    {formatKm(walk.distanceKm)} km · {formatSteps(walk.steps)} kr. · {formatDurationShort(walk.durationSec)} ·{' '}
                    {walk.caloriesKcal ?? calculateCaloriesKcal({distanceKm: walk.distanceKm, durationSec: walk.durationSec})} kcal
                  </p>
                </div>

                <ChevronRight className="h-5 w-5 shrink-0 text-[#8A968D]" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
