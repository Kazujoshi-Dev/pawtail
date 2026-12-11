import {JournalEntry, RepeatConfig, RepeatUnit} from '../types/models';

export interface CalendarOccurrence {
  entry: JournalEntry;
  date: string; // YYYY-MM-DD
  isProjected: boolean;
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addRepeatInterval(isoDate: string, repeat: RepeatConfig): string {
  const dt = parseIsoDate(isoDate);
  const amount = Math.max(1, Math.floor(repeat.interval));
  if (repeat.unit === 'days') dt.setDate(dt.getDate() + amount);
  else if (repeat.unit === 'weeks') dt.setDate(dt.getDate() + amount * 7);
  else if (repeat.unit === 'months') dt.setMonth(dt.getMonth() + amount);
  else dt.setFullYear(dt.getFullYear() + amount);
  return toIsoDate(dt);
}

export function formatRepeatLabel(repeat?: RepeatConfig): string {
  if (!repeat) return 'Jednorazowo';
  const n = repeat.interval;
  const units: Record<RepeatUnit, [string, string, string]> = {
    days: ['dzień', 'dni', 'dni'],
    weeks: ['tydzień', 'tygodnie', 'tygodni'],
    months: ['miesiąc', 'miesiące', 'miesięcy'],
    years: ['rok', 'lata', 'lat'],
  };
  const [one, few, many] = units[repeat.unit];
  if (n === 1) return `Co 1 ${one}`;
  const mod10 = n % 10;
  const mod100 = n % 100;
  const word = mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? few : many;
  return `Co ${n} ${word}`;
}

export function expandEntriesForRange(
  entries: JournalEntry[],
  rangeStartIso: string,
  rangeEndIso: string,
): CalendarOccurrence[] {
  const result: CalendarOccurrence[] = [];
  for (const entry of entries) {
    if (entry.date >= rangeStartIso && entry.date <= rangeEndIso) {
      result.push({entry, date: entry.date, isProjected: false});
    }
    if (!entry.repeat || entry.repeat.interval <= 0 || entry.completed) continue;

    let cursor = entry.date;
    let guard = 0;
    while (guard < 60) {
      guard += 1;
      cursor = addRepeatInterval(cursor, entry.repeat);
      if (cursor > rangeEndIso) break;
      if (cursor >= rangeStartIso) {
        result.push({entry, date: cursor, isProjected: true});
      }
    }
  }
  return result.sort((a, b) => a.date.localeCompare(b.date));
}

export function formatDaysUntilPl(isoDate: string): string {
  const today = new Date();
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  const target = parseIsoDate(isoDate);
  const diffDays = Math.round((target.getTime() - todayMid.getTime()) / 86400000);
  if (diffDays === 0) return 'Dzisiaj';
  if (diffDays === 1) return 'Jutro';
  if (diffDays > 1) return `Za ${diffDays} dni`;
  if (diffDays === -1) return 'Wczoraj';
  return `${Math.abs(diffDays)} dni temu`;
}

export function formatIsoDatePl(isoDate: string): string {
  return new Intl.DateTimeFormat('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseIsoDate(isoDate));
}
