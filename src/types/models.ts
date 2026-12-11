export type AppTab = 'walk' | 'history' | 'journal' | 'stats' | 'profile';

export type StepSensitivity = 'low' | 'medium' | 'high';

export type Timeframe = 'day' | 'week' | 'month' | 'year';

export type WalkStatus = 'idle' | 'active' | 'paused';

export type BiologicalSex = 'female' | 'male' | 'other';

export interface HumanBiometrics {
  weightKg?: number;
  heightCm?: number;
  age?: number;
  sex?: BiologicalSex;
}

export interface DogProfile {
  name: string;
  breed?: string;
  photoUrl?: string;
}

export interface UserAccount {
  id: string;
  username: string;
  email?: string;
  password?: string;
  isGuest: boolean;
  createdAt: number;
  dog: DogProfile;
  biometrics?: HumanBiometrics;
}

export interface TrackPoint {
  lat: number;
  lng: number;
  timestamp: number;
  accuracy?: number;
}

export interface WalkPhoto {
  id: string;
  dataUrl: string;
  caption?: string;
  lat: number;
  lng: number;
  timestamp: number;
  distanceKmAtPoint: number;
  stepsAtPoint: number;
}

export interface WalkRecord {
  id: string;
  userId: string;
  dogName: string;
  title: string;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  distanceKm: number;
  steps: number;
  caloriesKcal?: number;
  isSimulated: boolean;
  points: TrackPoint[];
  photos: WalkPhoto[];
}

export interface AuthSession {
  currentUserId: string | null;
}

export type JournalEntryType = 'vet' | 'vaccine' | 'deworming';

export type RepeatUnit = 'days' | 'weeks' | 'months' | 'years';

export interface RepeatConfig {
  interval: number;
  unit: RepeatUnit;
}

export interface JournalEntry {
  id: string;
  userId: string;
  dogName: string;
  type: JournalEntryType;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  notes?: string;
  repeat?: RepeatConfig;
  completed: boolean;
  createdAt: number;
}
