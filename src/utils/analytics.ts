import {Timeframe, WalkRecord} from '../types/models';
import {calculateCaloriesKcal} from './calories';

export interface ChartBucket {
  label: string;
  steps: number;
  distanceKm: number;
  walks: number;
}

export interface AnalyticsSummary {
  periodLabel: string;
  totalSteps: number;
  totalDistanceKm: number;
  totalDurationSec: number;
  totalCaloriesKcal: number;
  walkCount: number;
  buckets: ChartBucket[];
}

const MONTH_SHORT = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'];
const WEEK_SHORT = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nd'];

export function computeAnalytics(
  walks: WalkRecord[],
  timeframe: Timeframe,
  offset: number,
): AnalyticsSummary {
  const now = new Date();
  let start: Date;
  let end: Date;
  let periodLabel = '';
  let buckets: ChartBucket[] = [];

  if (timeframe === 'day') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 0, 0, 0, 0);
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1, 0, 0, 0, 0);
    periodLabel = new Intl.DateTimeFormat('pl-PL', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(start);
    buckets = ['00–04', '04–08', '08–12', '12–16', '16–20', '20–24'].map((label) => ({
      label,
      steps: 0,
      distanceKm: 0,
      walks: 0,
    }));
  } else if (timeframe === 'week') {
    const dayIdx = (now.getDay() + 6) % 7;
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayIdx + offset * 7, 0, 0, 0, 0);
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7, 0, 0, 0, 0);
    const endDisplay = new Date(end.getTime() - 1);
    const fmt = new Intl.DateTimeFormat('pl-PL', {day: 'numeric', month: 'short'});
    periodLabel = `${fmt.format(start)} – ${fmt.format(endDisplay)}`;
    buckets = WEEK_SHORT.map((label) => ({label, steps: 0, distanceKm: 0, walks: 0}));
  } else if (timeframe === 'month') {
    start = new Date(now.getFullYear(), now.getMonth() + offset, 1, 0, 0, 0, 0);
    end = new Date(start.getFullYear(), start.getMonth() + 1, 1, 0, 0, 0, 0);
    periodLabel = new Intl.DateTimeFormat('pl-PL', {month: 'long', year: 'numeric'}).format(start);
    const daysInMonth = Math.round((end.getTime() - start.getTime()) / 86400000);
    buckets = Array.from({length: daysInMonth}, (_, i) => ({
      label: String(i + 1),
      steps: 0,
      distanceKm: 0,
      walks: 0,
    }));
  } else {
    const year = now.getFullYear() + offset;
    start = new Date(year, 0, 1, 0, 0, 0, 0);
    end = new Date(year + 1, 0, 1, 0, 0, 0, 0);
    periodLabel = `Rok ${year}`;
    buckets = MONTH_SHORT.map((label) => ({label, steps: 0, distanceKm: 0, walks: 0}));
  }

  const filtered = walks.filter(
    (w) => w.startedAt >= start.getTime() && w.startedAt < end.getTime(),
  );

  let totalSteps = 0;
  let totalDistanceKm = 0;
  let totalDurationSec = 0;
  let totalCaloriesKcal = 0;

  for (const w of filtered) {
    totalSteps += w.steps;
    totalDistanceKm += w.distanceKm;
    totalDurationSec += w.durationSec;
    totalCaloriesKcal +=
      w.caloriesKcal ?? calculateCaloriesKcal({distanceKm: w.distanceKm, durationSec: w.durationSec});

    const dt = new Date(w.startedAt);
    let idx = 0;
    if (timeframe === 'day') idx = Math.floor(dt.getHours() / 4);
    else if (timeframe === 'week') idx = (dt.getDay() + 6) % 7;
    else if (timeframe === 'month') idx = dt.getDate() - 1;
    else idx = dt.getMonth();

    if (buckets[idx]) {
      buckets[idx].steps += w.steps;
      buckets[idx].distanceKm += w.distanceKm;
      buckets[idx].walks += 1;
    }
  }

  return {
    periodLabel,
    totalSteps,
    totalDistanceKm,
    totalDurationSec,
    totalCaloriesKcal,
    walkCount: filtered.length,
    buckets,
  };
}
