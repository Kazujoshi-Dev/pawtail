import {MapPin, X} from 'lucide-react';
import React from 'react';
import {WalkPhoto} from '../types/models';
import {formatDateTimePl, formatKm, formatSteps} from '../utils/format';
import {formatCoords} from '../utils/geo';

interface PhotoModalProps {
  photo: WalkPhoto | null;
  onClose: () => void;
}

export const PhotoModal: React.FC<PhotoModalProps> = ({photo, onClose}) => {
  if (!photo) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E4E7E2] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[4/3] w-full bg-[#EAECE8]">
          <img
            src={photo.dataUrl}
            alt={photo.caption || 'Zdjęcie ze spaceru'}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij podgląd zdjęcia"
            className="absolute right-3 top-3 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black/80"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-2 p-4">
          <p className="text-base font-semibold text-[#162019]">
            {photo.caption || 'Zdjęcie na trasie spaceru'}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#526056]">
            <span>{formatDateTimePl(photo.timestamp)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{formatKm(photo.distanceKmAtPoint)} km</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{formatSteps(photo.stepsAtPoint)} kroków</span>
          </div>
          <div className="flex items-center gap-1.5 pt-1 text-xs text-[#526056]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1B6B4A]" />
            <span className="font-mono-num">{formatCoords(photo.lat, photo.lng)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
