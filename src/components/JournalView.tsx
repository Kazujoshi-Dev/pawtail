import {Check, Pencil, Plus, Repeat, Stethoscope, Syringe, Trash2} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {JournalEntry, JournalEntryType} from '../types/models';
import {
  expandEntriesForRange,
  formatDaysUntilPl,
  formatIsoDatePl,
  formatRepeatLabel,
  toIsoDate,
} from '../utils/journalDates';
import {JournalCalendar} from './JournalCalendar';
import {JournalEntryModal} from './JournalEntryModal';

interface JournalViewProps {
  entries: JournalEntry[];
  userId: string;
  dogName: string;
  onSaveEntry: (entry: JournalEntry) => void;
  onToggleComplete: (entryId: string) => void;
  onDeleteEntry: (entryId: string) => void;
}

const TYPE_LABEL: Record<JournalEntryType, string> = {
  vet: 'Wizyta u weterynarza',
  vaccine: 'Szczepienie',
  deworming: 'Odrobaczanie',
};

export const JournalView: React.FC<JournalViewProps> = ({
  entries,
  userId,
  dogName,
  onSaveEntry,
  onToggleComplete,
  onDeleteEntry,
}) => {
  const todayIso = toIsoDate(new Date());
  const [monthDate, setMonthDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);

  const monthOccurrences = useMemo(() => {
    const start = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const end = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
    return expandEntriesForRange(entries, toIsoDate(start), toIsoDate(end));
  }, [entries, monthDate]);

  const selectedDayItems = useMemo(
    () => monthOccurrences.filter((o) => o.date === selectedDate),
    [monthOccurrences, selectedDate],
  );

  const upcomingEntries = useMemo(
    () =>
      entries
        .filter((e) => !e.completed)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 6),
    [entries],
  );

  const handleChangeMonth = (delta: number) => {
    setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() + delta, 1));
  };

  const handleJumpToday = () => {
    const now = new Date();
    setMonthDate(now);
    setSelectedDate(toIsoDate(now));
  };

  const openAddModal = () => {
    setEditingEntry(null);
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#162019] sm:text-2xl">Dzienniczek {dogName}</h1>
          <p className="text-sm text-[#526056]">
            Kalendarz wizyt u weterynarza, szczepień i odrobaczania
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B6B4A] px-4 text-sm font-bold text-white transition hover:bg-[#15543A]"
        >
          <Plus className="h-4 w-4" />
          <span>Dodaj termin</span>
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <JournalCalendar
            monthDate={monthDate}
            selectedDate={selectedDate}
            occurrences={monthOccurrences}
            onChangeMonth={handleChangeMonth}
            onJumpToday={handleJumpToday}
            onSelectDate={setSelectedDate}
          />
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#162019]">{formatIsoDatePl(selectedDate)}</h2>
              <button
                type="button"
                onClick={openAddModal}
                className="min-h-[36px] rounded-lg px-2.5 text-xs font-semibold text-[#1B6B4A] hover:bg-[#EBF5EF]"
              >
                + Dodaj na ten dzień
              </button>
            </div>

            {selectedDayItems.length === 0 ? (
              <p className="text-xs text-[#526056]">Brak zaplanowanych wpisów w tym dniu.</p>
            ) : (
              <div className="space-y-2.5">
                {selectedDayItems.map(({entry, isProjected}, idx) => {
                  const Icon = entry.type === 'vet' ? Stethoscope : Syringe;
                  return (
                    <div
                      key={`${entry.id}-${idx}`}
                      className="rounded-xl border border-[#E4E7E2] bg-[#F7F8F6] p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <Icon
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              entry.type === 'vet' ? 'text-[#1B6B4A]' : 'text-[#D97706]'
                            }`}
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-bold ${
                                entry.completed ? 'line-through text-[#526056]' : 'text-[#162019]'
                              }`}
                            >
                              {entry.title}
                            </p>
                            <p className="text-xs text-[#526056]">
                              {TYPE_LABEL[entry.type]}
                              {entry.time ? ` · ${entry.time}` : ''}
                              {entry.repeat ? ` · ${formatRepeatLabel(entry.repeat)}` : ''}
                              {isProjected ? ' · Kolejny cykl' : ''}
                            </p>
                            {entry.notes && (
                              <p className="mt-1 text-xs text-[#526056]">{entry.notes}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {!isProjected && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#E4E7E2] pt-2">
                          <button
                            type="button"
                            onClick={() => onToggleComplete(entry.id)}
                            className={`flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold ${
                              entry.completed
                                ? 'bg-white text-[#526056]'
                                : 'bg-[#1B6B4A] text-white'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>
                              {entry.completed
                                ? 'Cofnij'
                                : entry.repeat
                                  ? 'Wykonane (+następny)'
                                  : 'Wykonane'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEntry(entry);
                              setModalOpen(true);
                            }}
                            aria-label="Edytuj wpis"
                            className="flex min-h-[36px] items-center gap-1 rounded-lg border border-[#D8DDD5] bg-white px-2.5 text-xs font-semibold text-[#162019]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edytuj</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            aria-label="Usuń wpis"
                            className="flex min-h-[36px] items-center gap-1 rounded-lg border border-[#D8DDD5] bg-white px-2.5 text-xs font-semibold text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E4E7E2] bg-white p-4 sm:p-5">
            <h2 className="mb-3 text-sm font-bold text-[#162019]">Nadchodzące terminy</h2>
            {upcomingEntries.length === 0 ? (
              <p className="text-xs text-[#526056]">Wszystkie zaplanowane terminy zostały ukończone.</p>
            ) : (
              <div className="divide-y divide-[#EAECE8]">
                {upcomingEntries.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      const [y, m] = entry.date.split('-').map(Number);
                      setMonthDate(new Date(y, (m || 1) - 1, 1));
                      setSelectedDate(entry.date);
                    }}
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 py-2.5 text-left transition hover:bg-[#F7F8F6]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#162019]">{entry.title}</p>
                      <p className="flex items-center gap-1.5 text-xs text-[#526056]">
                        <span>{TYPE_LABEL[entry.type]}</span>
                        {entry.repeat && (
                          <>
                            <span aria-hidden="true">·</span>
                            <Repeat className="h-3 w-3 text-[#D97706]" />
                            <span>{formatRepeatLabel(entry.repeat)}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono-num text-xs font-bold text-[#1B6B4A]">
                        {formatDaysUntilPl(entry.date)}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#526056]">{entry.date}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <JournalEntryModal
        open={modalOpen}
        initialDate={selectedDate}
        editingEntry={editingEntry}
        userId={userId}
        dogName={dogName}
        onClose={() => setModalOpen(false)}
        onSave={onSaveEntry}
      />
    </div>
  );
};
