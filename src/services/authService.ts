import {AuthSession, DogProfile, HumanBiometrics, UserAccount} from '../types/models';
import {storageService} from './storageService';

const USERS_KEY = 'pawtrail_users_v1';
const SESSION_KEY = 'pawtrail_session_v1';
const LEGACY_DEMO_USER_ID = 'demo-user-kasia';

function loadUsers(): UserAccount[] {
  const existing = storageService.get<UserAccount[]>(USERS_KEY, []);
  const filtered = existing.filter((u) => u.id !== LEGACY_DEMO_USER_ID);
  if (filtered.length !== existing.length) {
    storageService.set(USERS_KEY, filtered);
  }
  return filtered;
}

export const authService = {
  listUsers(): UserAccount[] {
    return loadUsers();
  },

  getCurrentUser(): UserAccount | null {
    const users = loadUsers();
    const session = storageService.get<AuthSession>(SESSION_KEY, {currentUserId: null});
    if (!session.currentUserId || session.currentUserId === LEGACY_DEMO_USER_ID) {
      if (session.currentUserId === LEGACY_DEMO_USER_ID) {
        storageService.set<AuthSession>(SESSION_KEY, {currentUserId: null});
      }
      return null;
    }
    return users.find((u) => u.id === session.currentUserId) ?? null;
  },

  signIn(identifier: string, password: string): {user?: UserAccount; error?: string} {
    const users = loadUsers();
    const norm = identifier.trim().toLowerCase();
    const match = users.find(
      (u) =>
        u.username.toLowerCase() === norm ||
        (u.email && u.email.toLowerCase() === norm),
    );
    if (!match) return {error: 'Nie znaleziono konta o takim loginie lub e-mailu.'};
    if (match.password && match.password !== password) {
      return {error: 'Nieprawidłowe hasło.'};
    }
    storageService.set<AuthSession>(SESSION_KEY, {currentUserId: match.id});
    return {user: match};
  },

  register(params: {
    username: string;
    email?: string;
    password?: string;
    dogName: string;
    dogBreed?: string;
    isGuest?: boolean;
  }): {user?: UserAccount; error?: string} {
    const users = loadUsers();
    const username = params.username.trim();
    const email = params.email?.trim() || undefined;
    if (!username) return {error: 'Podaj nazwę użytkownika.'};
    if (!params.dogName.trim()) return {error: 'Podaj imię swojego psa.'};

    const duplicate = users.find(
      (u) =>
        u.username.toLowerCase() === username.toLowerCase() ||
        (email && u.email?.toLowerCase() === email.toLowerCase()),
    );
    if (duplicate) return {error: 'Konto z taką nazwą lub adresem e-mail już istnieje.'};

    const newUser: UserAccount = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      username,
      email,
      password: params.password || undefined,
      isGuest: Boolean(params.isGuest),
      createdAt: Date.now(),
      dog: {
        name: params.dogName.trim(),
        breed: params.dogBreed?.trim() || undefined,
      },
    };
    storageService.set(USERS_KEY, [...users, newUser]);
    storageService.set<AuthSession>(SESSION_KEY, {currentUserId: newUser.id});
    return {user: newUser};
  },

  switchUser(userId: string): UserAccount | null {
    const users = loadUsers();
    const target = users.find((u) => u.id === userId) ?? null;
    if (target) {
      storageService.set<AuthSession>(SESSION_KEY, {currentUserId: target.id});
    }
    return target;
  },

  updateDogProfile(userId: string, dog: DogProfile): UserAccount | null {
    const users = loadUsers();
    let updatedUser: UserAccount | null = null;
    const next = users.map((u) => {
      if (u.id !== userId) return u;
      updatedUser = {...u, dog};
      return updatedUser;
    });
    storageService.set(USERS_KEY, next);
    return updatedUser;
  },

  updateBiometrics(userId: string, biometrics: HumanBiometrics): UserAccount | null {
    const users = loadUsers();
    let updatedUser: UserAccount | null = null;
    const next = users.map((u) => {
      if (u.id !== userId) return u;
      updatedUser = {...u, biometrics};
      return updatedUser;
    });
    storageService.set(USERS_KEY, next);
    return updatedUser;
  },

  upgradeGuestAccount(
    userId: string,
    username: string,
    email: string,
    password: string,
  ): UserAccount | null {
    const users = loadUsers();
    let updatedUser: UserAccount | null = null;
    const next = users.map((u) => {
      if (u.id !== userId) return u;
      updatedUser = {
        ...u,
        username: username.trim() || u.username,
        email: email.trim() || u.email,
        password: password || u.password,
        isGuest: false,
      };
      return updatedUser;
    });
    storageService.set(USERS_KEY, next);
    return updatedUser;
  },

  logout(): void {
    storageService.set<AuthSession>(SESSION_KEY, {currentUserId: null});
  },
};
