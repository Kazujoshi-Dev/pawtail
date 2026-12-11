import {Dog, Footprints} from 'lucide-react';
import React, {useState} from 'react';
import {authService} from '../services/authService';
import {UserAccount} from '../types/models';

interface AuthScreenProps {
  existingUsers: UserAccount[];
  onAuthenticated: (user: UserAccount) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({existingUsers, onAuthenticated}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'guest'>(
    existingUsers.length > 0 ? 'login' : 'register',
  );
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [dogName, setDogName] = useState('');
  const [dogBreed, setDogBreed] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'login') {
      const res = authService.signIn(identifier, password);
      if (res.error || !res.user) {
        setError(res.error ?? 'Błąd logowania.');
        return;
      }
      onAuthenticated(res.user);
      return;
    }

    const res = authService.register({
      username: mode === 'guest' ? identifier || 'Gość' : identifier,
      email: mode === 'register' ? email : undefined,
      password: mode === 'register' ? password : undefined,
      dogName,
      dogBreed,
      isGuest: mode === 'guest',
    });
    if (res.error || !res.user) {
      setError(res.error ?? 'Nie udało się utworzyć profilu.');
      return;
    }
    onAuthenticated(res.user);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F8F6] p-4">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-[#E4E7E2] bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1B6B4A] text-white">
            <Footprints className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#162019]">PawTrail</h1>
            <p className="text-xs text-[#526056]">Spacery z psem bez weryfikacji e-maila</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F1F3EF] p-1">
          {([
            {id: 'login', label: 'Logowanie'},
            {id: 'register', label: 'Nowe konto'},
            {id: 'guest', label: 'Jako gość'},
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setError(null);
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition ${
                mode === tab.id ? 'bg-white text-[#162019] shadow-sm' : 'text-[#526056]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#526056]">
              {mode === 'login' ? 'Nazwa użytkownika lub e-mail' : mode === 'guest' ? 'Twoje imię' : 'Nazwa użytkownika'}
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={mode === 'login' ? 'Twój login lub e-mail' : 'np. Marek'}
              className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#526056]">
                Adres e-mail (opcjonalnie, bez weryfikacji)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="marek@example.pl"
                className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
              />
            </div>
          )}

          {mode !== 'guest' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#526056]">Hasło</label>
              <input
                type="password"
                required={mode === 'register'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
              />
            </div>
          )}

          {mode !== 'login' && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#526056]">Imię psa</label>
                <input
                  type="text"
                  required
                  value={dogName}
                  onChange={(e) => setDogName(e.target.value)}
                  placeholder="np. Luna"
                  className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#526056]">Rasa (opcj.)</label>
                <input
                  type="text"
                  value={dogBreed}
                  onChange={(e) => setDogBreed(e.target.value)}
                  placeholder="np. Beagle"
                  className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-[#1B6B4A] text-sm font-bold text-white transition hover:bg-[#15543A]"
          >
            {mode === 'login' ? 'Zaloguj się' : mode === 'register' ? 'Utwórz konto' : 'Rozpocznij jako gość'}
          </button>
        </form>

        {existingUsers.length > 0 && (
          <div className="border-t border-[#EAECE8] pt-4">
            <p className="mb-2 text-xs font-semibold text-[#526056]">Szybki wybór konta lokalnego</p>
            <div className="space-y-2">
              {existingUsers.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    const switched = authService.switchUser(u.id);
                    if (switched) onAuthenticated(switched);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-[#E4E7E2] px-3.5 py-2 text-left transition hover:border-[#1B6B4A] hover:bg-[#F7F8F6]"
                >
                  <div className="flex items-center gap-2.5">
                    <Dog className="h-4 w-4 text-[#1B6B4A]" />
                    <div>
                      <p className="text-sm font-semibold text-[#162019]">{u.username}</p>
                      <p className="text-xs text-[#526056]">Pies: {u.dog.name}</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#1B6B4A]">Wybierz</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
