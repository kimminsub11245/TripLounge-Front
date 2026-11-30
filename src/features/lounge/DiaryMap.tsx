import { useState } from 'react';
import { Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import {
  mapUrl,
  isMapMessageSource,
  selectedLocation,
  type NaverMapProps,
} from '../maps/naver-map';
import { Button, S } from './ui';
export default function DiaryMap({
  points,
  picker,
  onSelect,
  onAddressResolved,
}: NaverMapProps) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const uri = mapUrl(process.env.EXPO_PUBLIC_WEB_URL || '', points, picker);
  if (!uri)
    return (
      <Text style={S.empty}>
        모바일 지도용 웹 주소가 아직 준비되지 않았어요.
      </Text>
    );
  if (failed)
    return (
      <View style={S.content}>
        <Text style={S.sub}>네이버 지도를 불러오지 못했어요.</Text>
        <Button
          secondary
          label="다시 시도"
          onPress={() => {
            setFailed(false);
            setAttempt(attempt + 1);
          }}
        />
      </View>
    );
  return (
    <WebView
      key={`${uri}:${attempt}`}
      source={{ uri }}
      style={{ flex: 1 }}
      onError={() => setFailed(true)}
      onHttpError={() => setFailed(true)}
      startInLoadingState
      onMessage={(event) => {
        if (!isMapMessageSource(event.nativeEvent.url, uri)) return;
        let message: unknown;
        try {
          message = JSON.parse(event.nativeEvent.data);
        } catch {
          return;
        }
        const resolved = selectedLocation(
          message,
          'triplounge-resolved-address',
        );
        if (resolved) {
          onAddressResolved?.(resolved);
          return;
        }
        const point = selectedLocation(message);
        if (point) onSelect?.(point);
      }}
      onShouldStartLoadWithRequest={(request) =>
        request.url.split('#')[0] === uri.split('#')[0] ||
        request.url === 'about:blank'
      }
    />
  );
}
