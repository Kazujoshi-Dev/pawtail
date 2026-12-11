import {X} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {JournalEntry, JournalEntryType, RepeatUnit} from '../types/models';

interface JournalEntryModalProps {
  open: boolean;
  initialDate: string;
  editingEntry: JournalEntry | null;
  userId: string;
  dogName: string;
  onClose: () => void;
  onSave: (entry: JournalEntry) => void;
}

const TYPE_OPTIONS: {id: JournalEntryType; label: string}[] = [
  {id: 'vet', label: 'Weterynarz'},
  {id: 'vaccine', label: 'Szczepienie'},
  {id: 'deworming', label: 'Odrobaczanie'},
];

const UNIT_OPTIONS: {id: RepeatUnit; label: string}[] = [
  {id: 'days', label: 'dni'},
  {id: 'weeks', label: 'tygodnie'},
  {id: 'months', label: 'miesiące'},
  {id: 'years', label: 'lata'},
];

export const JournalEntryModal: React.FC<JournalEntryModalProps> = ({
  open,
  initialDate,
  editingEntry,
  userId,
  dogName,
  onClose,
  onSave,
}) => {
  const [type, setType] = useState<JournalEntryType>('vet');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');
  const [repeatEnabled, setRepeatEnabled] = useState(false);
  const [repeatInterval, setRepeatInterval] = useState('3');
  const [repeatUnit, setRepeatUnit] = useState<RepeatUnit>('months');

  useEffect(() => {
    if (!open) return;
    if (editingEntry) {
      setType(editingEntry.type);
      setTitle(editingEntry.title);
      setDate(editingEntry.date);
      setTime(editingEntry.time ?? '');
      setNotes(editingEntry.notes ?? '');
      setRepeatEnabled(Boolean(editingEntry.repeat));
      setRepeatInterval(String(editingEntry.repeat?.interval ?? 3));
      setRepeatUnit(editingEntry.repeat?.unit ?? 'months');
    } else {
      setType('vet');
      setTitle('');
      setDate(initialDate);
      setTime('');
      setNotes('');
      setRepeatEnabled(false);
      setRepeatInterval('3');
      setRepeatUnit('months');
    }
  }, [open, editingEntry, initialDate]);

  if (!open) return null;

  const handleTypeSelect = (nextType: JournalEntryType) => {
    setType(nextType);
    if (!editingEntry) {
      if (nextType === 'vaccine') {
        setRepeatEnabled(true);
        setRepeatInterval('1');
        setRepeatUnit('years');
      } else if (nextType === 'deworming') {
        setRepeatEnabled(true);
        setRepeatInterval('3');
        setRepeatUnit('months');
      } else {
        setRepeatEnabled(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    const parsedInterval = Math.max(1, Math.min(365, Math.round(Number(repeatInterval) || 1)));

    const entry: JournalEntry = {
      id: editingEntry?.id ?? `journal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      dogName,
      type,
      title: title.trim(),
      date,
      time: time.trim() || undefined,
      notes: notes.trim() || undefined,
      repeat: repeatEnabled ? {interval: parsedInterval, unit: repeatUnit} : undefined,
      completed: editingEntry?.completed ?? false,
      createdAt: editingEntry?.createdAt ?? Date.now(),
    };
    onSave(entry);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#E4E7E2] bg-white p-5 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#162019]">
            {editingEntry ? 'Edytuj wpis w dzienniczku' : 'Nowy wpis w dzienniczku'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#526056] hover:bg-[#F7F8F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F1F3EF] p-1">
            {TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleTypeSelect(opt.id)}
                className={`min-h-[40px] truncate rounded-lg px-2 text-xs font-semibold transition ${
                  type === opt.id ? 'bg-white text-[#162019] shadow-sm' : 'text-[#526056]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#526056]">Nazwa / cel</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'vet'
                  ? 'np. Kontrola okresowa'
                  : type === 'vaccine'
                    ? 'np. Szczepienie przeciw wściekliźnie'
                    : 'np. Tabletka na odrobaczanie'
              }
              className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#526056]">Data</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[#D8DDD5] px-3 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#526056]">
                Godzina (opcj.)
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-xl border border-[#D8DDD5] px-3 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-[#E4E7E2] bg-[#F7F8F6] p-3.5">
            <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-semibold text-[#162019]">
              <span>Powtarzaj cyklicznie</span>
              <input
                type="checkbox"
                checked={repeatEnabled}
                onChange={(e) => setRepeatEnabled(e.target.checked)}
                className="h-5 w-5 accent-[#1B6B4A]"
              />
            </label>

            {repeatEnabled && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#526056]">
                    Co ile
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={repeatInterval}
                    onChange={(e) => setRepeatInterval(e.target.value)}
                    className="w-full rounded-xl border border-[#D8DDD5] bg-white px-3 py-2.5 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#526056]">
                    Jednostka
                  </label>
                  <select
                    value={repeatUnit}
                    onChange={(e) => setRepeatUnit(e.target.value as RepeatUnit)}
                    className="w-full rounded-xl border border-[#D8DDD5] bg-white px-3 py-2.5 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
                  >
                    {UNIT_OPTIONS.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#526056]">
              Notatki / gabinet (opcjonalnie)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="np. Nazwa preparatu, adres gabinetu, dawka..."
              className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-2.5 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-[#1B6B4A] text-sm font-bold text-white transition hover:bg-[#15543A]"
          >
            {editingEntry ? 'Zapisz zmiany' : 'Dodaj do dzienniczka'}
          </button>
        </form>
      </div>
    </div>
  );
};
