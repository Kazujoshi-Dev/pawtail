import {Camera, Check, Dog, LogOut, UserPlus} from 'lucide-react';
import React, {useRef, useState} from 'react';
import {authService} from '../services/authService';
import {UserAccount} from '../types/models';
import {hasCompleteBiometrics} from '../utils/calories';
import {compressImageFile} from '../utils/image';
import {BiometricsTab} from './BiometricsTab';
import {PWAInstallButton} from './PWAInstallButton';

export type ProfileSection = 'dog' | 'calories' | 'account';

interface ProfileViewProps {
  user: UserAccount;
  allUsers: UserAccount[];
  activeSection: ProfileSection;
  onChangeSection: (section: ProfileSection) => void;
  onUserUpdated: (user: UserAccount) => void;
  onSwitchUser: (userId: string) => void;
  onLogout: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  allUsers,
  activeSection,
  onChangeSection,
  onUserUpdated,
  onSwitchUser,
  onLogout,
}) => {
  const [dogName, setDogName] = useState(user.dog.name);
  const [dogBreed, setDogBreed] = useState(user.dog.breed ?? '');
  const [dogPhoto, setDogPhoto] = useState(user.dog.photoUrl);
  const [savedMsg, setSavedMsg] = useState(false);

  const [upgradeUsername, setUpgradeUsername] = useState(user.username);
  const [upgradeEmail, setUpgradeEmail] = useState('');
  const [upgradePassword, setUpgradePassword] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bioComplete = hasCompleteBiometrics(user.biometrics);

  const handlePhotoUpload = async (file?: File) => {
    if (!file) return;
    const dataUrl = await compressImageFile(file, 480, 0.8);
    setDogPhoto(dataUrl);
  };

  const handleSaveDog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dogName.trim()) return;
    const updated = authService.updateDogProfile(user.id, {
      name: dogName.trim(),
      breed: dogBreed.trim() || undefined,
      photoUrl: dogPhoto,
    });
    if (updated) {
      onUserUpdated(updated);
      setSavedMsg(true);
      window.setTimeout(() => setSavedMsg(false), 2500);
    }
  };

  const handleUpgradeGuest = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = authService.upgradeGuestAccount(
      user.id,
      upgradeUsername,
      upgradeEmail,
      upgradePassword,
    );
    if (updated) onUserUpdated(updated);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#162019] sm:text-2xl">Profil i ustawienia</h1>
          <p className="text-sm text-[#526056]">
            {user.username}
            {user.email ? ` · ${user.email}` : ''}
            {user.isGuest ? ' · Konto gościa' : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8DDD5] bg-white px-4 text-xs font-semibold text-[#162019] hover:bg-[#F7F8F6]"
        >
          <LogOut className="h-4 w-4 text-[#526056]" />
          <span>Wyloguj</span>
        </button>
      </div>

      <div className="grid w-full grid-cols-3 gap-1 rounded-xl bg-[#EAECE8] p-1 sm:flex sm:w-fit">
        {([
          {id: 'dog', label: 'Profil psa'},
          {id: 'calories', label: bioComplete ? 'Kalorie i dane' : 'Kalorie'},
          {id: 'account', label: 'Konto'},
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeSection(tab.id)}
            className={`min-h-[40px] truncate rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition sm:px-4 ${
              activeSection === tab.id
                ? 'bg-white text-[#162019] shadow-sm'
                : 'text-[#526056] hover:text-[#162019]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeSection === 'dog' && (
        <form
          onSubmit={handleSaveDog}
          className="w-full space-y-4 rounded-2xl border border-[#E4E7E2] bg-white p-5"
        >
          <h2 className="text-base font-bold text-[#162019]">Profil Twojego psa</h2>

          <div className="flex items-center gap-4">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#E4E7E2] bg-[#F7F8F6]">
              {dogPhoto ? (
                <img
                  src={dogPhoto}
                  alt={dogName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#1B6B4A]">
                  <Dog className="h-8 w-8" />
                </div>
              )}
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8DDD5] bg-[#F7F8F6] px-4 text-xs font-semibold text-[#162019] hover:border-[#1B6B4A]"
              >
                <Camera className="h-4 w-4 text-[#1B6B4A]" />
                <span>Zmień zdjęcie psa</span>
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#526056]">Imię psa</label>
              <input
                type="text"
                required
                value={dogName}
                onChange={(e) => setDogName(e.target.value)}
                className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#526056]">Rasa (opcjonalnie)</label>
              <input
                type="text"
                value={dogBreed}
                onChange={(e) => setDogBreed(e.target.value)}
                placeholder="np. Golden Retriever"
                className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="min-h-[46px] rounded-xl bg-[#1B6B4A] px-5 text-sm font-bold text-white transition hover:bg-[#15543A]"
            >
              Zapisz profil psa
            </button>
            {savedMsg && (
              <span className="flex items-center gap-1 text-xs font-semibold text-[#1B6B4A]">
                <Check className="h-4 w-4" />
                Zapisano
              </span>
            )}
          </div>
        </form>
      )}

      {activeSection === 'calories' && (
        <div className="w-full">
          <BiometricsTab user={user} onUserUpdated={onUserUpdated} />
        </div>
      )}

      {activeSection === 'account' && (
        <div className="w-full space-y-4">
          {user.isGuest && (
            <form
              onSubmit={handleUpgradeGuest}
              className="space-y-3 rounded-2xl border border-[#1B6B4A]/30 bg-[#EBF5EF] p-5"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#1B6B4A]" />
                <h2 className="text-sm font-bold text-[#162019]">Zapisz konto na stałe</h2>
              </div>
              <input
                type="text"
                required
                value={upgradeUsername}
                onChange={(e) => setUpgradeUsername(e.target.value)}
                placeholder="Nazwa użytkownika"
                className="w-full rounded-xl border border-[#D8DDD5] bg-white px-3 py-2.5 text-sm"
              />
              <input
                type="email"
                value={upgradeEmail}
                onChange={(e) => setUpgradeEmail(e.target.value)}
                placeholder="E-mail (opcjonalnie)"
                className="w-full rounded-xl border border-[#D8DDD5] bg-white px-3 py-2.5 text-sm"
              />
              <input
                type="password"
                required
                value={upgradePassword}
                onChange={(e) => setUpgradePassword(e.target.value)}
                placeholder="Ustaw hasło"
                className="w-full rounded-xl border border-[#D8DDD5] bg-white px-3 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="min-h-[44px] w-full rounded-xl bg-[#1B6B4A] text-xs font-bold text-white"
              >
                Przekształć profil gościa w konto
              </button>
            </form>
          )}

          <div className="space-y-3 rounded-2xl border border-[#E4E7E2] bg-white p-5">
            <h2 className="text-sm font-bold text-[#162019]">Przełącz konto</h2>
            <div className="space-y-2">
              {allUsers.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => onSwitchUser(acc.id)}
                  className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-left transition ${
                    acc.id === user.id
                      ? 'border-[#1B6B4A] bg-[#EBF5EF]'
                      : 'border-[#E4E7E2] hover:bg-[#F7F8F6]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#162019]">{acc.username}</p>
                    <p className="text-xs text-[#526056]">Pies: {acc.dog.name}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#1B6B4A]">
                    {acc.id === user.id ? 'Aktywne' : 'Przełącz'}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] w-full rounded-xl border border-[#D8DDD5] text-xs font-semibold text-[#162019] hover:bg-[#F7F8F6]"
            >
              Dodaj lub zaloguj inne konto
            </button>
          </div>

          <PWAInstallButton />
        </div>
      )}
    </div>
  );
};
