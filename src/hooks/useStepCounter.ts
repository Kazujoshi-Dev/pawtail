import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {StepSensitivity} from '../types/models';

export type MotionStatus = 'idle' | 'pedometer' | 'active' | 'denied' | 'unavailable';

const THRESHOLDS: Record<StepSensitivity, number> = {
  low: 2.8,
  medium: 1.9,
  high: 1.3,
};

interface DeviceMotionConstructor {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface PedometerReading {
  steps?: number;
}

interface PedometerSensor {
  steps?: number;
  start: () => void;
  stop: () => void;
  addEventListener: (type: string, listener: (e?: PedometerReading) => void) => void;
  removeEventListener: (type: string, listener: (e?: PedometerReading) => void) => void;
}

export function useStepCounter(isTracking: boolean, isSimulated: boolean, heightCm?: number) {
  const [steps, setSteps] = useState(0);
  const [sensitivity, setSensitivity] = useState<StepSensitivity>('medium');
  const [motionStatus, setMotionStatus] = useState<MotionStatus>('idle');
  const [fallbackEnabled, setFallbackEnabled] = useState(true);

  const lastPeakRef = useRef(0);
  const gravityRef = useRef(9.81);
  const prevDynRef = useRef(0);
  const sensorDetectedRef = useRef(false);
  const lastMotionAtRef = useRef(0);
  const pedometerBaseRef = useRef<number | null>(null);
  const stepsBeforePedometerRef = useRef(0);
  const lastTickAtRef = useRef<number>(Date.now());

  const stepsPerKm = useMemo(() => {
    if (!heightCm || heightCm <= 0) return 1350;
    const strideMeters = (heightCm * 0.415) / 100;
    return Math.min(1650, Math.max(1150, Math.round(1000 / strideMeters)));
  }, [heightCm]);

  const requestMotionPermission = useCallback(async () => {
    if (typeof window === 'undefined') return false;
    if ('Pedometer' in window) {
      setMotionStatus('pedometer');
      return true;
    }
    if (!('DeviceMotionEvent' in window)) {
      setMotionStatus('unavailable');
      return false;
    }
    const DME = window.DeviceMotionEvent as unknown as DeviceMotionConstructor;
    if (typeof DME.requestPermission === 'function') {
      try {
        const res = await DME.requestPermission();
        if (res === 'granted') {
          setMotionStatus('active');
          return true;
        }
        setMotionStatus('denied');
        return false;
      } catch {
        setMotionStatus('denied');
        return false;
      }
    }
    setMotionStatus('active');
    return true;
  }, []);

  useEffect(() => {
    if (!isTracking || isSimulated || typeof window === 'undefined') return;

    const win = window as unknown as {Pedometer?: new () => PedometerSensor};
    if (win.Pedometer) {
      try {
        const sensor = new win.Pedometer();
        pedometerBaseRef.current = null;
        stepsBeforePedometerRef.current = steps;
        const onReading = () => {
          if (typeof sensor.steps !== 'number') return;
          sensorDetectedRef.current = true;
          lastMotionAtRef.current = Date.now();
          setMotionStatus('pedometer');
          if (pedometerBaseRef.current === null) {
            pedometerBaseRef.current = sensor.steps;
          }
          const delta = Math.max(0, sensor.steps - pedometerBaseRef.current);
          setSteps(stepsBeforePedometerRef.current + delta);
        };
        const onError = () => setMotionStatus('unavailable');
        sensor.addEventListener('reading', onReading);
        sensor.addEventListener('error', onError);
        sensor.start();
        return () => {
          sensor.removeEventListener('reading', onReading);
          sensor.removeEventListener('error', onError);
          sensor.stop();
        };
      } catch {
        // Fall through to DeviceMotion
      }
    }

    if (!('DeviceMotionEvent' in window)) {
      setMotionStatus('unavailable');
      return;
    }

    const DME = window.DeviceMotionEvent as unknown as DeviceMotionConstructor;
    if (typeof DME.requestPermission === 'function' && motionStatus === 'idle') {
      return;
    }

    const handler = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;
      const now = Date.now();
      sensorDetectedRef.current = true;
      lastMotionAtRef.current = now;
      setMotionStatus('active');

      const mag = Math.sqrt(acc.x * acc.x + acc.y * acc.y + acc.z * acc.z);
      gravityRef.current = gravityRef.current * 0.85 + mag * 0.15;
      const dyn = Math.abs(mag - gravityRef.current);
      const threshold = THRESHOLDS[sensitivity];

      if (dyn > threshold && prevDynRef.current <= threshold && now - lastPeakRef.current > 320) {
        lastPeakRef.current = now;
        setSteps((s) => s + 1);
      }
      prevDynRef.current = dyn;
    };

    window.addEventListener('devicemotion', handler);
    const checkTimer = window.setTimeout(() => {
      if (!sensorDetectedRef.current) setMotionStatus('unavailable');
    }, 2200);

    return () => {
      window.removeEventListener('devicemotion', handler);
      window.clearTimeout(checkTimer);
    };
  }, [isTracking, isSimulated, sensitivity, motionStatus]);

  useEffect(() => {
    if (!isTracking) return;
    if (!isSimulated && !fallbackEnabled) return;
    lastTickAtRef.current = Date.now();

    const tickSteps = () => {
      const now = Date.now();
      const motionPaused =
        !isSimulated &&
        (motionStatus === 'active' || motionStatus === 'pedometer') &&
        now - lastMotionAtRef.current < 3000;
      if (motionPaused) {
        lastTickAtRef.current = now;
        return;
      }
      const elapsedMs = now - lastTickAtRef.current;
      if (elapsedMs < 900) return;
      const units = Math.floor(elapsedMs / 1000);
      lastTickAtRef.current += units * 1000;
      if (isSimulated) {
        setSteps((s) => s + units * 2);
      } else if (motionStatus !== 'active' && motionStatus !== 'pedometer') {
        setSteps((s) => s + units);
      }
    };

    const interval = window.setInterval(tickSteps, 1000);
    const onVis = () => {
      if (document.visibilityState === 'visible') tickSteps();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [isTracking, isSimulated, fallbackEnabled, motionStatus]);

  const reconcileDistanceSteps = useCallback(
    (deltaKm: number, force = false) => {
      if (deltaKm <= 0 || isSimulated || !fallbackEnabled) return;
      const motionRecent =
        !force &&
        (motionStatus === 'active' || motionStatus === 'pedometer') &&
        Date.now() - lastMotionAtRef.current < 4000;
      if (motionRecent) return;
      const estimated = Math.round(deltaKm * stepsPerKm);
      if (estimated > 0) {
        setSteps((s) => s + estimated);
      }
    },
    [isSimulated, fallbackEnabled, motionStatus, stepsPerKm],
  );

  const resetSteps = useCallback(() => {
    pedometerBaseRef.current = null;
    stepsBeforePedometerRef.current = 0;
    lastMotionAtRef.current = 0;
    setSteps(0);
  }, []);

  return {
    steps,
    stepsPerKm,
    setSteps,
    resetSteps,
    reconcileDistanceSteps,
    sensitivity,
    setSensitivity,
    motionStatus,
    requestMotionPermission,
    fallbackEnabled,
    setFallbackEnabled,
  };
}
