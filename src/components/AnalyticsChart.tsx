import React, {useState} from 'react';
import {ChartBucket} from '../utils/analytics';
import {formatKm, formatSteps} from '../utils/format';

interface AnalyticsChartProps {
  buckets: ChartBucket[];
  mode: 'both' | 'steps' | 'distance';
}

export const AnalyticsChart: React.FC<AnalyticsChartProps> = ({buckets, mode}) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const maxSteps = Math.max(100, ...buckets.map((b) => b.steps));
  const maxKm = Math.max(0.5, ...buckets.map((b) => b.distanceKm));

  const activeBucket = activeIdx !== null ? buckets[activeIdx] : null;
  const compactLabels = buckets.length > 14;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526056]">
        <div className="flex items-center gap-4">
          {(mode === 'both' || mode === 'steps') && (
            <span className="flex items-center gap-1.5 font-medium text-[#162019]">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#1B6B4A]" />
              Kroki
            </span>
          )}
          {(mode === 'both' || mode === 'distance') && (
            <span className="flex items-center gap-1.5 font-medium text-[#162019]">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#D97706]" />
              Dystans (km)
            </span>
          )}
        </div>
        {activeBucket && (
          <div className="font-mono-num text-xs font-semibold text-[#162019]">
            {activeBucket.label}: {formatSteps(activeBucket.steps)} kr. · {formatKm(activeBucket.distanceKm)} km
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto pb-1">
        <div
          className="flex h-52 items-end gap-1.5 border-b border-[#E4E7E2] px-1 pt-4"
          style={{minWidth: buckets.length > 15 ? `${buckets.length * 24}px` : '100%'}}
        >
          {buckets.map((bucket, idx) => {
            const stepPct = Math.round((bucket.steps / maxSteps) * 100);
            const kmPct = Math.round((bucket.distanceKm / maxKm) * 100);
            const isSelected = activeIdx === idx;
            return (
              <button
                key={`${bucket.label}-${idx}`}
                type="button"
                onClick={() => setActiveIdx(isSelected ? null : idx)}
                onMouseEnter={() => setActiveIdx(idx)}
                className={`group flex h-full flex-1 flex-col items-center justify-end gap-1 rounded-t-lg px-0.5 transition ${
                  isSelected ? 'bg-[#F1F3EF]' : 'hover:bg-[#F7F8F6]'
                }`}
              >
                <div className="flex h-40 w-full items-end justify-center gap-0.5">
                  {(mode === 'both' || mode === 'steps') && (
                    <div
                      className="w-full max-w-[14px] rounded-t bg-[#1B6B4A] transition-all"
                      style={{height: `${Math.max(bucket.steps > 0 ? 6 : 2, stepPct)}%`, opacity: bucket.steps > 0 ? 1 : 0.18}}
                    />
                  )}
                  {(mode === 'both' || mode === 'distance') && (
                    <div
                      className="w-full max-w-[14px] rounded-t bg-[#D97706] transition-all"
                      style={{height: `${Math.max(bucket.distanceKm > 0 ? 6 : 2, kmPct)}%`, opacity: bucket.distanceKm > 0 ? 1 : 0.18}}
                    />
                  )}
                </div>
                <span
                  className={`font-mono-num text-[10px] font-medium ${
                    compactLabels && idx % 2 !== 0 ? 'text-transparent sm:text-[#526056]' : 'text-[#526056]'
                  }`}
                >
                  {bucket.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
