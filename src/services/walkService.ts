import {WalkRecord} from '../types/models';
import {storageService} from './storageService';

const WALKS_KEY = 'pawtrail_walks_v1';

function loadWalks(): WalkRecord[] {
  const existing = storageService.get<WalkRecord[]>(WALKS_KEY, []);
  const filtered = existing.filter(
    (w) => !w.id.startsWith('demo-walk-') && w.userId !== 'demo-user-kasia',
  );
  if (filtered.length !== existing.length) {
    storageService.set(WALKS_KEY, filtered);
  }
  return filtered;
}

export const walkService = {
  getWalksForUser(userId: string): WalkRecord[] {
    return loadWalks()
      .filter((w) => w.userId === userId)
      .sort((a, b) => b.startedAt - a.startedAt);
  },

  saveWalk(walk: WalkRecord): boolean {
    const all = loadWalks();
    return storageService.set(WALKS_KEY, [walk, ...all]);
  },

  deleteWalk(walkId: string): void {
    const all = loadWalks();
    storageService.set(
      WALKS_KEY,
      all.filter((w) => w.id !== walkId),
    );
  },
};
