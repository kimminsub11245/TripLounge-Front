import type { Day } from '../lounge/store';
export type MapPoint = {
  latitude: number;
  longitude: number;
  place?: string;
  address?: string;
  time?: string;
};
export type NaverMapProps = {
  points: MapPoint[];
  picker?: boolean;
  onSelect?: (point: MapPoint) => void;
  onAddressResolved?: (point: MapPoint) => void;
};
export function mapUrl(base: string, points: MapPoint[], picker = false) {
  const key = process.env.EXPO_PUBLIC_NAVER_MAP_KEY_ID;
  if (!base || !key) return '';
  return `${base.replace(/\/$/, '')}/naver-map.html#${encodeURIComponent(JSON.stringify({ key, points, picker }))}`;
}
export function isMapMessageSource(source: unknown, mapPage: string): boolean {
  if (typeof source !== 'string') return false;
  try {
    const actual = new URL(source), expected = new URL(mapPage);
    if (actual.origin !== expected.origin || actual.username || actual.password) return false;
    // Android WEB_MESSAGE_LISTENER sends sourceOrigin only. The legacy Android
    // bridge and iOS send the full document URL. Accept both, on this origin only.
    return (actual.pathname === '/' && !actual.search) ||
      (actual.pathname === expected.pathname && actual.search === expected.search);
  } catch {
    return false;
  }
}
export function selectedLocation(message: unknown, type = 'triplounge-location'): MapPoint | null {
  if (
    !message ||
    typeof message !== 'object' ||
    !('type' in message) ||
    message.type !== type ||
    !('location' in message)
  )
    return null;
  const point = message.location as MapPoint | null;
  if (
    !point ||
    !Number.isFinite(point.latitude) ||
    Math.abs(point.latitude) > 90 ||
    !Number.isFinite(point.longitude) ||
    Math.abs(point.longitude) > 180
  )
    return null;
  return {
    latitude: point.latitude,
    longitude: point.longitude,
    place: typeof point.place === 'string' ? point.place : '',
    address: typeof point.address === 'string' ? point.address : '',
  };
}

export function dayMapPoints(day?: Day): MapPoint[] {
  return (
    day?.photos.flatMap((photo) => {
      const info = day.photoDetails?.[photo];
      return info &&
        Number.isFinite(info.latitude) &&
        Number.isFinite(info.longitude)
        ? [
            {
              latitude: info.latitude!,
              longitude: info.longitude!,
              place: info.place,
              address: info.address,
              time: info.time,
            },
          ]
        : [];
    }) || []
  ).sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
}
