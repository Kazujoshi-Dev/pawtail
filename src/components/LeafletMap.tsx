import L from 'leaflet';
import React, {useEffect, useRef} from 'react';
import {TrackPoint, WalkPhoto} from '../types/models';

interface LeafletMapProps {
  points: TrackPoint[];
  photos: WalkPhoto[];
  currentPosition?: TrackPoint | null;
  replayPosition?: {lat: number; lng: number} | null;
  centerTrigger?: number;
  fitBoundsOnLoad?: boolean;
  onPhotoClick?: (photo: WalkPhoto) => void;
  className?: string;
}

const DEFAULT_POS: [number, number] = [52.2408, 21.0558];

const REPLAY_PAW_ICON = L.divIcon({
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  html: '<div style="width:28px;height:28px;border-radius:9999px;background:#D97706;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;font-weight:700;">🐾</div>',
});

export const LeafletMap: React.FC<LeafletMapProps> = ({
  points,
  photos,
  currentPosition,
  replayPosition,
  centerTrigger = 0,
  fitBoundsOnLoad = false,
  onPhotoClick,
  className = 'h-[360px] w-full',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const replayMarkerRef = useRef<L.Marker | null>(null);
  const photoLayerRef = useRef<L.LayerGroup | null>(null);
  const hasFittedRef = useRef(false);
  const onPhotoClickRef = useRef(onPhotoClick);

  onPhotoClickRef.current = onPhotoClick;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const initial: [number, number] = currentPosition
      ? [currentPosition.lat, currentPosition.lng]
      : points[0]
        ? [points[0].lat, points[0].lng]
        : DEFAULT_POS;

    const map = L.map(containerRef.current, {
      center: initial,
      zoom: 15,
      zoomControl: false,
    });
    L.control.zoom({position: 'topright'}).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    polylineRef.current = L.polyline([], {
      color: '#1B6B4A',
      weight: 5,
      opacity: 0.92,
      lineJoin: 'round',
    }).addTo(map);

    photoLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      polylineRef.current = null;
      userMarkerRef.current = null;
      accuracyCircleRef.current = null;
      replayMarkerRef.current = null;
      photoLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !polylineRef.current) return;
    const latLngs = points.map((p) => [p.lat, p.lng] as [number, number]);
    polylineRef.current.setLatLngs(latLngs);

    if (fitBoundsOnLoad && latLngs.length > 1 && !hasFittedRef.current) {
      hasFittedRef.current = true;
      map.fitBounds(L.latLngBounds(latLngs), {padding: [36, 36]});
    }
  }, [points, fitBoundsOnLoad]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !currentPosition) return;
    const pos: [number, number] = [currentPosition.lat, currentPosition.lng];
    const circleRadius = Math.min(currentPosition.accuracy ?? 12, 250);

    if (!accuracyCircleRef.current) {
      accuracyCircleRef.current = L.circle(pos, {
        radius: circleRadius,
        color: '#1B6B4A',
        fillColor: '#1B6B4A',
        fillOpacity: 0.12,
        weight: 1,
      }).addTo(map);
    } else {
      accuracyCircleRef.current.setLatLng(pos);
      accuracyCircleRef.current.setRadius(circleRadius);
    }

    if (!userMarkerRef.current) {
      userMarkerRef.current = L.circleMarker(pos, {
        radius: 8,
        color: '#FFFFFF',
        weight: 3,
        fillColor: '#1B6B4A',
        fillOpacity: 1,
      }).addTo(map);
    } else {
      userMarkerRef.current.setLatLng(pos);
    }
  }, [currentPosition]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || centerTrigger === 0) return;
    const target = currentPosition ?? points[points.length - 1];
    if (target) {
      map.setView([target.lat, target.lng], Math.max(map.getZoom(), 16), {animate: true});
    }
  }, [centerTrigger, currentPosition, points]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!replayPosition) {
      if (replayMarkerRef.current) {
        replayMarkerRef.current.remove();
        replayMarkerRef.current = null;
      }
      return;
    }

    if (!replayMarkerRef.current) {
      replayMarkerRef.current = L.marker([replayPosition.lat, replayPosition.lng], {
        icon: REPLAY_PAW_ICON,
        zIndexOffset: 500,
      }).addTo(map);
    } else {
      replayMarkerRef.current.setLatLng([replayPosition.lat, replayPosition.lng]);
    }
  }, [replayPosition]);

  useEffect(() => {
    const layer = photoLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    photos.forEach((photo, idx) => {
      const icon = L.divIcon({
        className: '',
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        html: `<button type="button" style="width:34px;height:34px;border-radius:9999px;background:#FFFFFF;border:2.5px solid #1B6B4A;box-shadow:0 2px 8px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#162019;cursor:pointer;">📷${idx + 1}</button>`,
      });
      const marker = L.marker([photo.lat, photo.lng], {icon, zIndexOffset: 300});
      marker.on('click', () => onPhotoClickRef.current?.(photo));
      marker.addTo(layer);
    });
  }, [photos]);

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden rounded-2xl border border-[#E4E7E2] bg-[#EAECE8] ${className}`}
    />
  );
};
