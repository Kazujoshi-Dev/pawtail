import {Check, Flame} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {authService} from '../services/authService';
import {BiologicalSex, UserAccount} from '../types/models';
import {calculateCaloriesKcal, formatKcal} from '../utils/calories';

interface BiometricsTabProps {
  user: UserAccount;
  onUserUpdated: (user: UserAccount) => void;
}

const SEX_OPTIONS: {id: BiologicalSex; label: string}[] = [
  {id: 'female', label: 'Kobieta'},
  {id: 'male', label: 'Mężczyzna'},
  {id: 'other', label: 'Inna'},
];

export const BiometricsTab: React.FC<BiometricsTabProps> = ({user, onUserUpdated}) => {
  const [weightKg, setWeightKg] = useState(
    user.biometrics?.weightKg ? String(user.biometrics.weightKg) : '',
  );
  const [heightCm, setHeightCm] = useState(
    user.biometrics?.heightCm ? String(user.biometrics.heightCm) : '',
  );
  const [age, setAge] = useState(user.biometrics?.age ? String(user.biometrics.age) : '');
  const [sex, setSex] = useState<BiologicalSex>(user.biometrics?.sex ?? 'female');
  const [saved, setSaved] = useState(false);

  const previewKcal = useMemo(() => {
    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);
    const a = parseFloat(age);
    return calculateCaloriesKcal({
      distanceKm: 2.2,
      durationSec: 1800,
      biometrics: {
        weightKg: Number.isFinite(w) && w > 0 ? w : undefined,
        heightCm: Number.isFinite(h) && h > 0 ? h : undefined,
        age: Number.isFinite(a) && a > 0 ? a : undefined,
        sex,
      },
    });
  }, [weightKg, heightCm, age, sex]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);
    const a = parseFloat(age);
    const updated = authService.updateBiometrics(user.id, {
      weightKg: Number.isFinite(w) && w > 0 ? Math.round(w * 10) / 10 : undefined,
      heightCm: Number.isFinite(h) && h > 0 ? Math.round(h) : undefined,
      age: Number.isFinite(a) && a > 0 ? Math.round(a) : undefined,
      sex,
    });
    if (updated) {
      onUserUpdated(updated);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-[#E4E7E2] bg-white p-5"
    >
      <div>
        <h2 className="text-base font-bold text-[#162019]">Dane do szacowania kalorii (człowiek)</h2>
        <p className="mt-0.5 text-xs text-[#526056]">
          Wykorzystywane do obliczania spalonych kilokalorii na podstawie tempa marszu i czasu spaceru.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#526056]">Waga (kg)</label>
          <input
            type="number"
            min={25}
            max={250}
            step={0.5}
            required
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            placeholder="np. 68"
            className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#526056]">Wzrost (cm)</label>
          <input
            type="number"
            min={100}
            max={235}
            required
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            placeholder="np. 174"
            className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#526056]">Wiek (lata)</label>
          <input
            type="number"
            min={10}
            max={110}
            required
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="np. 31"
            className="w-full rounded-xl border border-[#D8DDD5] px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#526056]">Płeć (do wzoru BMR)</span>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F1F3EF] p-1 sm:max-w-sm">
          {SEX_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSex(opt.id)}
              className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold transition ${
                sex === opt.id ? 'bg-white text-[#162019] shadow-sm' : 'text-[#526056]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2.5 rounded-xl border border-[#E4E7E2] bg-[#F7F8F6] px-4 py-3 text-xs text-[#526056]">
        <Flame className="h-4 w-4 shrink-0 text-[#D97706]" />
        <span>
          Przykładowy spacer 30 min (2,2 km): szacunkowo{' '}
          <strong className="font-mono-num text-[#162019]">{formatKcal(previewKcal)}</strong>
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="min-h-[46px] rounded-xl bg-[#1B6B4A] px-5 text-sm font-bold text-white transition hover:bg-[#15543A]"
        >
          Zapisz dane do kalorii
        </button>
        {saved && (
          <span className="flex items-center gap-1 text-xs font-semibold text-[#1B6B4A]">
            <Check className="h-4 w-4" />
            Zapisano
          </span>
        )}
      </div>
    </form>
  );
};
