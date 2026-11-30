import { useEffect, useRef } from 'react';
import { Text } from 'react-native';
import {
  mapUrl,
  selectedLocation,
  type NaverMapProps,
} from '../maps/naver-map';
import { S } from './ui';
export default function DiaryMap({
  points,
  picker,
  onSelect,
  onAddressResolved,
}: NaverMapProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const uri = mapUrl(origin, points, picker);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== origin
      )
        return;
      const resolved = selectedLocation(
        event.data,
        'triplounge-resolved-address',
      );
      if (resolved) {
        onAddressResolved?.(resolved);
        return;
      }
      const point = selectedLocation(event.data);
      if (point) onSelect?.(point);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [origin, onSelect, onAddressResolved]);
  if (!uri) return <Text style={S.empty}>네이버 지도 설정이 필요해요.</Text>;
  return (
    <iframe
      key={uri}
      ref={frame}
      title="사진 위치 네이버 지도"
      src={uri}
      style={{ width: '100%', height: '100%', flex: 1, border: 0 }}
    />
  );
}
