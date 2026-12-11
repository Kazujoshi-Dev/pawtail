import {JournalEntry} from '../types/models';
import {addRepeatInterval} from '../utils/journalDates';
import {storageService} from './storageService';

const JOURNAL_KEY = 'pawtrail_journal_v1';

function loadEntries(): JournalEntry[] {
  const existing = storageService.get<JournalEntry[]>(JOURNAL_KEY, []);
  const filtered = existing.filter(
    (e) => !e.id.startsWith('demo-journal-') && e.userId !== 'demo-user-kasia',
  );
  if (filtered.length !== existing.length) {
    storageService.set(JOURNAL_KEY, filtered);
  }
  return filtered;
}

export const journalService = {
  getEntriesForUser(userId: string): JournalEntry[] {
    return loadEntries()
      .filter((e) => e.userId === userId)
      .sort((a, b) => a.date.localeCompare(b.date));
  },

  saveEntry(entry: JournalEntry): void {
    const all = loadEntries();
    const exists = all.some((e) => e.id === entry.id);
    const next = exists ? all.map((e) => (e.id === entry.id ? entry : e)) : [entry, ...all];
    storageService.set(JOURNAL_KEY, next);
  },

  toggleComplete(entryId: string): {nextScheduledDate?: string} {
    const all = loadEntries();
    const target = all.find((e) => e.id === entryId);
    if (!target) return {};

    const becomingCompleted = !target.completed;
    let nextList = all.map((e) => (e.id === entryId ? {...e, completed: becomingCompleted} : e));
    let nextScheduledDate: string | undefined;

    if (becomingCompleted && target.repeat && target.repeat.interval > 0) {
      nextScheduledDate = addRepeatInterval(target.date, target.repeat);
      const nextEntry: JournalEntry = {
        ...target,
        id: `journal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: nextScheduledDate,
        completed: false,
        createdAt: Date.now(),
      };
      nextList = [nextEntry, ...nextList];
    }

    storageService.set(JOURNAL_KEY, nextList);
    return {nextScheduledDate};
  },

  deleteEntry(entryId: string): void {
    const all = loadEntries();
    storageService.set(
      JOURNAL_KEY,
      all.filter((e) => e.id !== entryId),
    );
  },
};
