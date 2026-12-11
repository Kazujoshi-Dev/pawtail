import {ChevronLeft, ChevronRight} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {Timeframe, WalkRecord} from '../types/models';
import {computeAnalytics} from '../utils/analytics';
import {formatDurationShort, formatKm, formatSteps, pluralWalks} from '../utils/format';
import {AnalyticsChart} from './AnalyticsChart';

interface StatsViewProps {
  walks: WalkRecord[];
}

const TIMEFRAMES: {id: Timeframe; label: string}[] = [
  {id: 'day', label: 'Dzień'},
  {id: 'week', label: 'Tydzień'},
  {id: 'month', label: 'Miesiąc'},
  {id: 'year', label: 'Rok'},
];

export const StatsView: React.FC<StatsViewProps> = ({walks}) => {
  const [timeframe, setTimeframe] = useState<Timeframe>('week');
  const [offset, setOffset] = useState(0);
  const [chartMode, setChartMode] = useState<'both' | 'steps' | 'distance'>('both');

  const summary = useMemo(
    () => computeAnalytics(walks, timeframe, offset),
    [walks, timeframe, offset],
  );

  const handleTimeframeChange = (next: Timeframe) => {
    setTimeframe(next);
    setOffset(0);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#162019] sm:text-2xl">Statystyki spacerów</h1>
          <p className="text-sm text-[#526056]">Podsumowanie kroków i przebytych kilometrów</p>
        </div>

        <div className="grid w-full grid-cols-4 gap-1 rounded-xl bg-[#EAECE8] p-1 sm:flex sm:w-auto">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => handleTimeframeChange(tf.id)}
              className={`min-h-[38px] rounded-lg px-2 text-xs font-semibold whitespace-nowrap transition sm:px-3.5 ${
                timeframe === tf.id
                  ? 'bg-white text-[#162019] shadow-sm'
                  : 'text-[#526056] hover:text-[#162019]'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-[#E4E7E2] bg-white px-4 py-3">
        <button
          type="button"
          onClick={() => setOffset((o) => o - 1)}
          aria-label="Poprzedni okres"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#162019] hover:bg-[#F7F8F6]"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="text-center">
          <p className="text-sm font-bold capitalize text-[#162019]">{summary.periodLabel}</p>
          <p className="text-xs text-[#526056]">
            {pluralWalks(summary.walkCount)}
            {summary.totalDurationSec > 0 ? ` · ${formatDurationShort(summary.totalDurationSec)}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOffset((o) => Math.min(0, o + 1))}
          disabled={offset >= 0}
          aria-label="Następny okres"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#162019] hover:bg-[#F7F8F6] disabled:opacity-35"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4">
          <p className="text-xs font-medium text-[#526056]">Łączne kroki</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#162019]">
            {formatSteps(summary.totalSteps)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4">
          <p className="text-xs font-medium text-[#526056]">Łączny dystans</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#162019]">
            {formatKm(summary.totalDistanceKm)} <span className="text-sm font-semibold">km</span>
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4">
          <p className="text-xs font-medium text-[#526056]">Spalone kalorie</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#162019]">
            {formatSteps(summary.totalCaloriesKcal)} <span className="text-sm font-semibold">kcal</span>
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4">
          <p className="text-xs font-medium text-[#526056]">Liczba spacerów</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#162019]">
            {summary.walkCount}
          </p>
        </div>
        <div className="col-span-2 rounded-2xl border border-[#E4E7E2] bg-white p-4 lg:col-span-1">
          <p className="text-xs font-medium text-[#526056]">Czas w ruchu</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#162019]">
            {summary.totalDurationSec > 0 ? formatDurationShort(summary.totalDurationSec) : '0 min'}
          </p>
        </div>
      </div>

      <div className="min-w-0 rounded-2xl border border-[#E4E7E2] bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#162019]">Porównanie kroków i kilometrów</h2>
          <div className="flex items-center gap-1 rounded-xl bg-[#F1F3EF] p-1">
            {([
              {id: 'both', label: 'Oba'},
              {id: 'steps', label: 'Kroki'},
              {id: 'distance', label: 'Kilometry'},
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setChartMode(m.id)}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition ${
                  chartMode === m.id ? 'bg-white text-[#162019] shadow-sm' : 'text-[#526056]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <AnalyticsChart buckets={summary.buckets} mode={chartMode} />
      </div>
    </div>
  );
};
