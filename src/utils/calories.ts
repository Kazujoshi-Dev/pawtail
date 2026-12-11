import {BiologicalSex, HumanBiometrics} from '../types/models';

const FALLBACK_BIOMETRICS: Required<HumanBiometrics> = {
  weightKg: 70,
  heightCm: 172,
  age: 32,
  sex: 'other',
};

export function hasCompleteBiometrics(b?: HumanBiometrics): boolean {
  return Boolean(b?.weightKg && b.weightKg > 0 && b?.heightCm && b.heightCm > 0 && b?.age && b.age > 0);
}

export function getWalkSpeedKmh(distanceKm: number, durationSec: number): number {
  if (durationSec <= 0 || distanceKm <= 0) return 4.2;
  const speed = distanceKm / (durationSec / 3600);
  return Math.min(9.5, Math.max(2.0, speed));
}

export function getWalkingMet(speedKmh: number): number {
  if (speedKmh <= 3.2) return 2.5 + ((speedKmh - 2.0) / 1.2) * 0.5;
  if (speedKmh <= 4.5) return 3.0 + ((speedKmh - 3.2) / 1.3) * 0.5;
  if (speedKmh <= 5.5) return 3.5 + ((speedKmh - 4.5) / 1.0) * 0.8;
  if (speedKmh <= 6.5) return 4.3 + ((speedKmh - 5.5) / 1.0) * 1.0;
  return 5.3 + Math.min(1, (speedKmh - 6.5) / 1.5) * 1.7;
}

function getSexOffset(sex: BiologicalSex): number {
  if (sex === 'male') return 5;
  if (sex === 'female') return -161;
  return -78;
}

export function calculateCaloriesKcal(params: {
  distanceKm: number;
  durationSec: number;
  biometrics?: HumanBiometrics;
}): number {
  const {distanceKm, durationSec, biometrics} = params;
  if (durationSec <= 0) return 0;

  const weight = biometrics?.weightKg || FALLBACK_BIOMETRICS.weightKg;
  const height = biometrics?.heightCm || FALLBACK_BIOMETRICS.heightCm;
  const age = biometrics?.age || FALLBACK_BIOMETRICS.age;
  const sex = biometrics?.sex || FALLBACK_BIOMETRICS.sex;

  const bmrDaily = 10 * weight + 6.25 * height - 5 * age + getSexOffset(sex);
  const rmrPerHour = Math.max(40, bmrDaily / 24);
  const speedKmh = getWalkSpeedKmh(distanceKm, durationSec);
  const met = getWalkingMet(speedKmh);

  return Math.max(0, Math.round(met * rmrPerHour * (durationSec / 3600)));
}

export function formatKcal(kcal: number): string {
  return `${Math.round(kcal).toLocaleString('pl-PL')} kcal`;
}
