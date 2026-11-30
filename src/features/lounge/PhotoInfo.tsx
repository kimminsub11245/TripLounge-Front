import { useEffect, useRef, useState } from 'react';
import { Image, type ImageSource } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { MapPoint } from '../maps/naver-map';
import DiaryMap from './DiaryMap';
import type { PhotoDetails } from './store';
import { Button, C, Page, S } from './ui';

export function PhotoInfo({
  image,
  date,
  initial,
  onSave,
}: {
  date: string;
  image: ImageSource;
  initial?: PhotoDetails;
  onSave: (info: PhotoDetails) => void;
}) {
  const [time, setTime] = useState(initial?.time || '12:00');
  const [location, setLocation] = useState<PhotoDetails | null>(
    initial || null,
  );
  const [resolved, setResolved] = useState<MapPoint | null>(null);
  const [error, setError] = useState('');
  const edited = useRef(false);
  const timeEdited = useRef(false);
  useEffect(() => {
    if (!edited.current && initial?.locationSource === 'exif')
      setLocation(initial);
    if (!timeEdited.current && initial?.time) setTime(initial.time);
  }, [initial]);
  const points =
    location &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude)
      ? [
          {
            latitude: location.latitude!,
            longitude: location.longitude!,
            place: location.place,
            address: location.address,
          },
        ]
      : [];
  const resolvedAddress =
    location &&
    !location.address &&
    !location.place &&
    resolved &&
    resolved.latitude === location.latitude &&
    resolved.longitude === location.longitude
      ? resolved.address
      : undefined;
  return (
    <Page
      title="사진 정보"
      bottom={
        <Button
          label="저장하기"
          onPress={() => {
            const takenAt = new Date(`${date}T${time}:00`);
            if (!Number.isFinite(takenAt.getTime())) {
              setError('여행 날짜와 사진 시간을 확인해 주세요.');
              return;
            }
            onSave({
              ...location,
              address: resolvedAddress || location?.address,
              place: resolvedAddress || location?.place || '',
              latitude: location?.latitude,
              longitude: location?.longitude,
              locationStatus: edited.current
                ? location ? '직접 선택한 사진 위치예요.' : '사진 위치를 지웠어요.'
                : resolvedAddress
                  ? '사진 GPS로 네이버 주소를 찾았어요.'
                  : location?.locationStatus,
              time,
              takenAt: takenAt.toISOString(),
              locationSource: edited.current
                ? 'manual'
                : location?.locationSource,
            });
            router.back();
          }}
        />
      }
    >
      <Image source={image} style={S.photo} contentFit="cover" />
      {error ? <Text accessibilityRole="alert" style={{ color: C.red }}>{error}</Text> : null}
      <Text style={S.label}>사진 속 장소</Text>
      <Text style={S.sub}>
        {location?.locationSource === 'manual'
          ? '선택한 위치를 저장해 주세요.'
          : resolvedAddress
            ? '사진 GPS로 네이버 주소를 찾았어요.'
            : initial?.locationStatus}
      </Text>
      <Text style={S.small}>
        도로명·지번 주소로 검색하거나 지도를 눌러 위치를 선택하세요.
      </Text>
      <View
        style={{
          height: 420,
          marginVertical: 12,
          borderRadius: 14,
          overflow: 'hidden',
        }}
      >
        <DiaryMap
          points={points}
          picker
          onAddressResolved={(point) => {
            // A manually chosen pin may resolve its address after selection.
            // Only matching coordinates without an existing address use it.
            if (point.address) setResolved(point);
          }}
          onSelect={(point) => {
            edited.current = true;
            setLocation((previous) => ({
              ...previous,
              ...point,
              place: point.place || point.address || '',
              time,
              locationSource: 'manual',
              locationStatus: '직접 선택한 사진 위치예요.',
            }));
          }}
        />
      </View>
      {location && (
        <View style={S.card}>
          <Text style={S.body}>
            {resolvedAddress ||
              location.address ||
              location.place ||
              '주소 없는 사진 위치'}
          </Text>
          {points.length > 0 && (
            <Text style={S.small}>이 좌표가 일기의 지도에 표시돼요.</Text>
          )}
          <Button
            secondary
            label="위치 지우기"
            onPress={() => {
              edited.current = true;
              setLocation(null);
            }}
          />
        </View>
      )}
      <Text style={S.small}>
        지도·주소 검색 제공: NAVER · 가게 이름 검색은 아직 준비 중이에요.
      </Text>
      <Text style={S.label}>사진 날짜 · 시간</Text>
      <Text style={S.body}>
        {date} · {time}
      </Text>
      <Text style={S.small}>
        작성 중인 일차의 날짜예요. 시·분을 스크롤해서 눌러 주세요.
      </Text>
      <View style={{ flexDirection: 'row', gap: 12, marginVertical: 16 }}>
        {[
          { label: '시', count: 24, part: 0 },
          { label: '분', count: 60, part: 1 },
        ].map(({ label, count, part }) => (
          <View key={label} style={{ flex: 1 }}>
            <Text style={[S.label, { textAlign: 'center' }]}>{label}</Text>
            <ScrollView
              nestedScrollEnabled
              style={{
                height: 176,
                backgroundColor: 'white',
                borderRadius: 12,
              }}
              contentOffset={{ x: 0, y: Number(time.split(':')[part]) * 44 }}
            >
              {Array.from({ length: count }, (_, n) =>
                String(n).padStart(2, '0'),
              ).map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={`${value}${label}`}
                  accessibilityState={{
                    selected: time.split(':')[part] === value,
                  }}
                  onPress={() => {
                    timeEdited.current = true;
                    const parts = time.split(':');
                    parts[part] = value;
                    setTime(parts.join(':'));
                  }}
                  style={{
                    height: 44,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor:
                      time.split(':')[part] === value ? C.navy : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 18,
                      color: time.split(':')[part] === value ? 'white' : C.ink,
                    }}
                  >
                    {value}
                    {label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ))}
      </View>
    </Page>
  );
}
