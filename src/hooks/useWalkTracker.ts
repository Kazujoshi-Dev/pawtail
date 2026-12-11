import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {HumanBiometrics, TrackPoint, WalkPhoto, WalkRecord, WalkStatus} from '../types/models';
import {calculateCaloriesKcal} from '../utils/calories';
import {haversineKm} from '../utils/geo';
import {compressImageFile} from '../utils/image';
import {useStepCounter} from './useStepCounter';

const DEFAULT_CENTER = {lat: 52.2408, lng: 21.0558};

function getGeoErrorMessage(err: GeolocationPositionError): string {
  if (err.code === err.PERMISSION_DENIED) {
    if (err.message?.toLowerCase().includes('policy')) {
      return 'Podgląd w ramce zablokował GPS. Otwórz aplikację w osobnej karcie lub użyj trybu Symulacji GPS.';
    }
    return 'Brak dostępu do lokalizacji GPS. Zezwól przeglądarce na lokalizację lub użyj trybu Symulacji GPS.';
  }
  if (err.code === err.POSITION_UNAVAILABLE) {
    return 'Urządzenie nie może teraz ustalić pozycji GPS. Spróbuj ponownie lub włącz Symulację.';
  }
  return 'Przekroczono czas oczekiwania na sygnał GPS. Sprawdź połączenie lub użyj Symulacji.';
}

function requestCurrentPosition(highAccuracy: boolean): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: highAccuracy,
      timeout: highAccuracy ? 7000 : 10000,
      maximumAge: highAccuracy ? 5000 : 30000,
    });
  });
}

export function useWalkTracker(userId: string, dogName: string, biometrics?: HumanBiometrics) {
  const [status, setStatus] = useState<WalkStatus>('idle');
  const [isSimulated, setIsSimulated] = useState(false);
  const [locating, setLocating] = useState(false);
  const [points, setPoints] = useState<TrackPoint[]>([]);
  const [photos, setPhotos] = useState<WalkPhoto[]>([]);
  const [distanceKm, setDistanceKm] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [currentPosition, setCurrentPosition] = useState<TrackPoint | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [centerTrigger, setCenterTrigger] = useState(0);

  const startedAtRef = useRef<number>(0);
  const activeAccumulatedMsRef = useRef<number>(0);
  const activeSegmentStartRef = useRef<number | null>(null);
  const simAngleRef = useRef<number>(0);
  const lastSimTickRef = useRef<number>(0);
  const simAnchorRef = useRef<{lat: number; lng: number}>(DEFAULT_CENTER);
  const watchIdRef = useRef<number | null>(null);
  const wakeLockRef = useRef<{release: () => Promise<void>} | null>(null);
  const hiddenAtRef = useRef<number | null>(null);
  const pendingBgReconcileRef = useRef(false);

  const stepCounter = useStepCounter(status === 'active', isSimulated, biometrics?.heightCm);
  const reconcileRef = useRef(stepCounter.reconcileDistanceSteps);
  reconcileRef.current = stepCounter.reconcileDistanceSteps;

  const syncElapsed = useCallback(() => {
    const runningMs =
      activeSegmentStartRef.current !== null ? Date.now() - activeSegmentStartRef.current : 0;
    setElapsedSec(Math.floor((activeAccumulatedMsRef.current + runningMs) / 1000));
  }, []);

  useEffect(() => {
    if (status !== 'active') return;
    if (activeSegmentStartRef.current === null) {
      activeSegmentStartRef.current = Date.now();
    }
    const timer = window.setInterval(syncElapsed, 1000);
    return () => window.clearInterval(timer);
  }, [status, syncElapsed]);

  useEffect(() => {
    if (status !== 'active') {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => undefined);
        wakeLockRef.current = null;
      }
      return;
    }

    const requestWakeLock = async () => {
      const nav = navigator as unknown as {
        wakeLock?: {request: (t: 'screen') => Promise<{release: () => Promise<void>}>};
      };
      if (nav.wakeLock) {
        try {
          wakeLockRef.current = await nav.wakeLock.request('screen');
        } catch {
          // Wake lock optional
        }
      }
    };
    void requestWakeLock();
  }, [status]);

  const appendPoint = useCallback((pt: TrackPoint, ignoreAccuracyFilter = false) => {
    setCurrentPosition(pt);
    setPoints((prev) => {
      if (prev.length === 0) return [pt];
      if (!ignoreAccuracyFilter && pt.accuracy && pt.accuracy > 150) {
        return prev;
      }
      const last = prev[prev.length - 1];
      const delta = haversineKm(last, pt);
      if (!ignoreAccuracyFilter && delta < 0.004) return prev;
      setDistanceKm((d) => d + delta);
      reconcileRef.current(delta, pendingBgReconcileRef.current);
      pendingBgReconcileRef.current = false;
      return [...prev, pt];
    });
  }, []);

  const locateUser = useCallback(async (recordPoint = false): Promise<TrackPoint | null> => {
    if (!('geolocation' in navigator)) {
      setGpsError('Przeglądarka nie obsługuje geolokalizacji. Użyj trybu Symulacji GPS.');
      return null;
    }
    setLocating(true);
    setGpsError(null);
    try {
      let pos: GeolocationPosition;
      try {
        pos = await requestCurrentPosition(true);
      } catch (firstErr) {
        const geoErr = firstErr as GeolocationPositionError;
        if (geoErr?.code === 1) throw firstErr;
        pos = await requestCurrentPosition(false);
      }
      const pt: TrackPoint = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        timestamp: pos.timestamp || Date.now(),
        accuracy: Math.round(pos.coords.accuracy),
      };
      simAnchorRef.current = {lat: pt.lat, lng: pt.lng};
      if (recordPoint) appendPoint(pt);
      else setCurrentPosition(pt);
      setCenterTrigger((c) => c + 1);
      return pt;
    } catch (err) {
      setGpsError(getGeoErrorMessage(err as GeolocationPositionError));
      return null;
    } finally {
      setLocating(false);
    }
  }, [appendPoint]);

  const selectGpsMode = useCallback(
    (simulate: boolean) => {
      setIsSimulated(simulate);
      setGpsError(null);
      if (!simulate) {
        if (status === 'idle') setCurrentPosition(null);
        void locateUser();
      }
    },
    [locateUser, status],
  );

  const initialLocateRef = useRef(false);
  useEffect(() => {
    if (initialLocateRef.current) return;
    initialLocateRef.current = true;
    void locateUser();
  }, [locateUser]);

  useEffect(() => {
    if (status !== 'active') return;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        return;
      }
      if (document.visibilityState === 'visible') {
        syncElapsed();
        if (hiddenAtRef.current !== null && Date.now() - hiddenAtRef.current > 3000) {
          pendingBgReconcileRef.current = true;
        }
        hiddenAtRef.current = null;
        if (!isSimulated) {
          void locateUser(true);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [status, isSimulated, syncElapsed, locateUser]);

  useEffect(() => {
    if (status !== 'active' || isSimulated) {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!('geolocation' in navigator)) {
      setGpsError('Przeglądarka nie obsługuje geolokalizacji. Włącz tryb Symulacji GPS.');
      return;
    }

    setGpsError(null);
    let fallbackTried = false;

    const startWatch = (highAccuracy: boolean) => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          setGpsError(null);
          appendPoint({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            timestamp: pos.timestamp || Date.now(),
            accuracy: Math.round(pos.coords.accuracy),
          });
        },
        (err) => {
          if (err.code !== err.PERMISSION_DENIED && highAccuracy && !fallbackTried) {
            fallbackTried = true;
            startWatch(false);
            return;
          }
          setGpsError(getGeoErrorMessage(err));
        },
        {enableHighAccuracy: highAccuracy, maximumAge: 5000, timeout: 12000},
      );
    };

    startWatch(true);

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [status, isSimulated, appendPoint]);

  useEffect(() => {
    if (status !== 'active' || !isSimulated) return;
    lastSimTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const ticks = Math.max(1, Math.min(20, Math.round((now - lastSimTickRef.current) / 1200)));
      lastSimTickRef.current = now;
      for (let t = 0; t < ticks; t += 1) {
        simAngleRef.current += 0.14;
        const a = simAngleRef.current;
        const anchor = simAnchorRef.current;
        appendPoint(
          {
            lat: anchor.lat + Math.sin(a) * 0.0028 + Math.sin(a * 3) * 0.00025,
            lng: anchor.lng + Math.cos(a) * 0.0042 - Math.cos(a * 2) * 0.0002,
            timestamp: now,
            accuracy: 6,
          },
          true,
        );
      }
    }, 1200);
    return () => window.clearInterval(interval);
  }, [status, isSimulated, appendPoint]);

  const startWalk = useCallback(
    async (simulate = isSimulated) => {
      setIsSimulated(simulate);
      setPoints([]);
      setPhotos([]);
      setDistanceKm(0);
      setElapsedSec(0);
      setGpsError(null);
      stepCounter.resetSteps();
      startedAtRef.current = Date.now();
      activeAccumulatedMsRef.current = 0;
      activeSegmentStartRef.current = Date.now();
      simAngleRef.current = 0;

      if (!simulate) {
        await stepCounter.requestMotionPermission();
        const pt = await locateUser();
        if (pt) appendPoint(pt, true);
      } else {
        const startPt: TrackPoint = {
          lat: simAnchorRef.current.lat,
          lng: simAnchorRef.current.lng + 0.0042,
          timestamp: Date.now(),
          accuracy: 6,
        };
        appendPoint(startPt, true);
        setCenterTrigger((c) => c + 1);
      }

      setStatus('active');
    },
    [isSimulated, appendPoint, locateUser, stepCounter],
  );

  const pauseWalk = useCallback(() => {
    if (activeSegmentStartRef.current !== null) {
      activeAccumulatedMsRef.current += Date.now() - activeSegmentStartRef.current;
      activeSegmentStartRef.current = null;
    }
    syncElapsed();
    setStatus('paused');
  }, [syncElapsed]);

  const resumeWalk = useCallback(() => {
    activeSegmentStartRef.current = Date.now();
    setStatus('active');
  }, []);

  const addPhoto = useCallback(
    async (file: File, caption?: string): Promise<WalkPhoto> => {
      const dataUrl = await compressImageFile(file);
      const fallback = points[points.length - 1] ?? currentPosition ?? {
        ...DEFAULT_CENTER,
        timestamp: Date.now(),
      };
      const photo: WalkPhoto = {
        id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl,
        caption: caption?.trim() || undefined,
        lat: fallback.lat,
        lng: fallback.lng,
        timestamp: Date.now(),
        distanceKmAtPoint: Number(distanceKm.toFixed(2)),
        stepsAtPoint: stepCounter.steps,
      };
      setPhotos((prev) => [...prev, photo]);
      return photo;
    },
    [points, currentPosition, distanceKm, stepCounter.steps],
  );

  const finishWalk = useCallback(
    (customTitle?: string): WalkRecord => {
      if (activeSegmentStartRef.current !== null) {
        activeAccumulatedMsRef.current += Date.now() - activeSegmentStartRef.current;
        activeSegmentStartRef.current = null;
      }
      const totalSec = Math.max(1, Math.floor(activeAccumulatedMsRef.current / 1000));
      const now = Date.now();
      const hour = new Date(startedAtRef.current || now).getHours();
      const autoTitle =
        hour < 11
          ? `Poranny spacer z ${dogName}`
          : hour < 17
            ? `Popołudniowy spacer z ${dogName}`
            : `Wieczorny spacer z ${dogName}`;

      const caloriesKcal = calculateCaloriesKcal({
        distanceKm,
        durationSec: totalSec,
        biometrics,
      });

      const record: WalkRecord = {
        id: `walk-${now}`,
        userId,
        dogName,
        title: customTitle?.trim() || autoTitle,
        startedAt: startedAtRef.current || now - totalSec * 1000,
        endedAt: now,
        durationSec: totalSec,
        distanceKm: Number(distanceKm.toFixed(2)),
        steps: stepCounter.steps,
        caloriesKcal,
        isSimulated,
        points:
          points.length > 0
            ? points
            : [{...(currentPosition ?? DEFAULT_CENTER), timestamp: now, accuracy: 10}],
        photos,
      };
      setStatus('idle');
      return record;
    },
    [userId, dogName, biometrics, distanceKm, stepCounter.steps, isSimulated, points, currentPosition, photos],
  );

  const centerOnUser = useCallback(() => {
    if (!isSimulated) {
      void locateUser();
    } else {
      setCenterTrigger((c) => c + 1);
    }
  }, [isSimulated, locateUser]);

  const caloriesKcal = useMemo(
    () => calculateCaloriesKcal({distanceKm, durationSec: elapsedSec, biometrics}),
    [distanceKm, elapsedSec, biometrics],
  );

  return {
    status,
    isSimulated,
    locating,
    selectGpsMode,
    points,
    photos,
    distanceKm,
    elapsedSec,
    caloriesKcal,
    currentPosition,
    gpsError,
    centerTrigger,
    stepCounter,
    startWalk,
    pauseWalk,
    resumeWalk,
    addPhoto,
    finishWalk,
    centerOnUser,
  };
}
