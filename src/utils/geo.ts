import {TrackPoint} from '../types/models';

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(
  a: {lat: number; lng: number},
  b: {lat: number; lng: number},
): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function buildCumulativeDistances(points: TrackPoint[]): number[] {
  if (points.length === 0) return [];
  const cum: number[] = [0];
  for (let i = 1; i < points.length; i += 1) {
    cum.push(cum[i - 1] + haversineKm(points[i - 1], points[i]));
  }
  return cum;
}

export function calculateRouteDistanceKm(points: TrackPoint[]): number {
  if (points.length < 2) return 0;
  const cum = buildCumulativeDistances(points);
  return cum[cum.length - 1];
}

export function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function interpolatePointAtProgress(
  points: TrackPoint[],
  progress: number,
  cumDistances?: number[],
): {lat: number; lng: number; pointIndex: number} {
  if (points.length === 0) return {lat: 52.237, lng: 21.055, pointIndex: 0};
  if (points.length === 1 || progress <= 0) {
    return {lat: points[0].lat, lng: points[0].lng, pointIndex: 0};
  }
  if (progress >= 1) {
    const last = points[points.length - 1];
    return {lat: last.lat, lng: last.lng, pointIndex: points.length - 1};
  }

  const cum = cumDistances && cumDistances.length === points.length
    ? cumDistances
    : buildCumulativeDistances(points);
  const totalDist = cum[cum.length - 1];

  if (totalDist > 0) {
    const targetDist = progress * totalDist;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= targetDist) lo = mid;
      else hi = mid;
    }
    const segLen = cum[hi] - cum[lo];
    const frac = segLen > 0 ? (targetDist - cum[lo]) / segLen : 0;
    const p1 = points[lo];
    const p2 = points[hi];
    return {
      lat: p1.lat + (p2.lat - p1.lat) * frac,
      lng: p1.lng + (p2.lng - p1.lng) * frac,
      pointIndex: lo,
    };
  }

  const scaled = progress * (points.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const p1 = points[idx];
  const p2 = points[Math.min(idx + 1, points.length - 1)];
  return {
    lat: p1.lat + (p2.lat - p1.lat) * frac,
    lng: p1.lng + (p2.lng - p1.lng) * frac,
    pointIndex: idx,
  };
}

export function findProgressRatioForCoord(
  points: TrackPoint[],
  coord: {lat: number; lng: number},
  cumDistances?: number[],
): number {
  if (points.length < 2) return 0;
  const cum = cumDistances && cumDistances.length === points.length
    ? cumDistances
    : buildCumulativeDistances(points);
  const total = cum[cum.length - 1];
  if (total <= 0) return 0;

  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < points.length; i += 1) {
    const d = haversineKm(points[i], coord);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return Math.min(1, Math.max(0, cum[bestIdx] / total));
}
