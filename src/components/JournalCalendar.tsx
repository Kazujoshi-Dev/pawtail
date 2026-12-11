import {ChevronLeft, ChevronRight} from 'lucide-react';
import React, {useMemo} from 'react';
import {CalendarOccurrence, toIsoDate} from '../utils/journalDates';

interface JournalCalendarProps {
  monthDate: Date;
  selectedDate: string;
  occurrences: CalendarOccurrence[];
  onChangeMonth: (delta: number) => void;
  onJumpToday: () => void;
  onSelectDate: (isoDate: string) => void;
}

const WEEKDAYS = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nd'];

export const JournalCalendar: React.FC<JournalCalendarProps> = ({
  monthDate,
  selectedDate,
  occurrences,
  onChangeMonth,
  onJumpToday,
  onSelectDate,
}) => {
  const todayIso = toIsoDate(new Date());

  const byDate = useMemo(() => {
    const map = new Map<string, CalendarOccurrence[]>();
    for (const occ of occurrences) {
      const list = map.get(occ.date) ?? [];
      list.push(occ);
      map.set(occ.date, list);
    }
    return map;
  }, [occurrences]);

  const cells = useMemo(() => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalSlots = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    return Array.from({length: totalSlots}, (_, idx) => {
      const dayNum = idx - startOffset + 1;
      if (dayNum < 1 || dayNum > daysInMonth) return null;
      const d = new Date(year, month, dayNum);
      return {dayNum, iso: toIsoDate(d)};
    });
  }, [monthDate]);

  const monthTitle = new Intl.DateTimeFormat('pl-PL', {
    month: 'long',
    year: 'numeric',
  }).format(monthDate);

  return (
    <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeMonth(-1)}
            aria-label="Poprzedni miesiąc"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#162019] hover:bg-[#F7F8F6]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <h2 className="text-base font-bold capitalize text-[#162019] sm:text-lg">{monthTitle}</h2>
          <button
            type="button"
            onClick={() => onChangeMonth(1)}
            aria-label="Następny miesiąc"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#162019] hover:bg-[#F7F8F6]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onJumpToday}
          className="min-h-[38px] rounded-xl border border-[#D8DDD5] px-3 text-xs font-semibold text-[#162019] hover:bg-[#F7F8F6]"
        >
          Dzisiaj
        </button>
      </div>

      <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-semibold text-[#526056]">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} className="min-h-[48px]" />;
          const items = byDate.get(cell.iso) ?? [];
          const isSelected = cell.iso === selectedDate;
          const isToday = cell.iso === todayIso;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelectDate(cell.iso)}
              className={`flex min-h-[48px] flex-col items-center justify-between rounded-xl border p-1.5 transition sm:min-h-[56px] ${
                isSelected
                  ? 'border-[#1B6B4A] bg-[#EBF5EF]'
                  : isToday
                    ? 'border-[#1B6B4A]/40 bg-[#F7F8F6]'
                    : 'border-transparent hover:bg-[#F7F8F6]'
              }`}
            >
              <span
                className={`font-mono-num text-xs font-bold ${
                  isSelected ? 'text-[#15543A]' : isToday ? 'text-[#1B6B4A]' : 'text-[#162019]'
                }`}
              >
                {cell.dayNum}
              </span>

              <div className="flex min-h-[8px] flex-wrap items-center justify-center gap-1">
                {items.slice(0, 3).map((occ, i) => (
                  <span
                    key={`${occ.entry.id}-${i}`}
                    className={`h-2 w-2 rounded-full ${
                      occ.entry.completed
                        ? 'bg-[#A4AFA7]'
                        : occ.entry.type === 'vet'
                          ? 'bg-[#1B6B4A]'
                          : 'bg-[#D97706]'
                    } ${occ.isProjected ? 'opacity-55' : ''}`}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#EAECE8] pt-3 text-xs text-[#526056]">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#1B6B4A]" />
          Weterynarz
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
          Szczepienie / odrobaczanie
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#A4AFA7]" />
          Wykonane
        </span>
      </div>
    </div>
  );
};
