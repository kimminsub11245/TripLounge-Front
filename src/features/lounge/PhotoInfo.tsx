import { useEffect, useRef, useState } from 'react';
import { Image, type ImageSource } from 'expo-image';
import { router } from 'expo-router';
import { Text, TextInput, Pressable, View } from 'react-native';
import { searchPlaces, type PlaceResult } from './mock-api';
import type { PhotoDetails } from './store';
import { Button, C, Page, S } from './ui';

export function PhotoInfo({ image, initial, onSave }: { image: ImageSource; initial?: PhotoDetails; onSave: (info: PhotoDetails) => void }) {
  const [query, setQuery] = useState(initial?.place || '');
  const [time, setTime] = useState(initial?.time || '');
  const [location, setLocation] = useState<PhotoDetails | null>(initial || null);
  const [kind, setKind] = useState<'keyword' | 'address'>('keyword');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const sequence = useRef(0);
  const edited = useRef(false);
  useEffect(()=>{if(!edited.current&&initial?.locationSource==='exif'){setLocation(initial);setQuery(initial.place);setTime(initial.time);}},[initial]);
  const resetSearch = () => { sequence.current++; setResults([]); setLoading(false); setSearched(false); setError(''); };
  const search = async () => {
    if (!query.trim()) return;
    const request = ++sequence.current;
    setLoading(true); setError(''); setResults([]); setSearched(false);
    try { const found = await searchPlaces(query, kind); if (request === sequence.current) { setResults(found); setSearched(true); } }
    catch (e) { if (request === sequence.current) setError(e instanceof Error ? e.message : '검색하지 못했어요.'); }
    finally { if (request === sequence.current) setLoading(false); }
  };
  const unresolved = !!query.trim() && !location;
  return <Page title="사진 정보" bottom={<Button label="저장하기" disabled={loading || unresolved} onPress={() => { onSave({ ...location, place: location?.place || '', time, locationSource: location?.locationSource || 'manual' }); router.back(); }} />}>
    <Image source={image} style={S.photo} contentFit="cover" />
    <Text style={S.label}>사진 속 장소</Text><Text style={S.small}>{initial?.locationStatus}</Text>
    <View style={[S.row, { marginBottom: 12 }]}>
      <Button label="장소명" secondary={kind !== 'keyword'} onPress={() => { resetSearch(); setKind('keyword'); }} />
      <Button label="주소" secondary={kind !== 'address'} onPress={() => { resetSearch(); setKind('address'); }} />
    </View>
    <TextInput accessibilityLabel="사진 장소 검색" value={query} maxLength={100} placeholder={kind === 'keyword' ? '예: 진주성, 해운대 카페' : '도로명 또는 지번 주소'} onChangeText={text => { edited.current=true; resetSearch(); setQuery(text); setLocation(null); }} style={S.input} returnKeyType="search" onSubmitEditing={search} />
    <Button label={loading ? '검색 중…' : '검색하기'} disabled={loading || !query.trim()} onPress={search} />
    {error ? <Text accessibilityRole="alert" style={{ color: C.red, marginVertical: 12 }}>{error}</Text> : null}
    {searched && !results.length ? <Text style={S.empty}>검색 결과가 없어요. 지역명이나 정확한 주소로 다시 검색해 주세요.</Text> : null}
    {results.map(result => <Pressable key={result.id} accessibilityRole="button" accessibilityLabel={`${result.place}, ${result.address} 선택`} style={[S.card, { marginTop: 10 }]} onPress={() => { resetSearch(); setLocation({ ...result, time, locationSource:'manual' }); edited.current=true; setQuery(result.place); }}>
      <Text style={S.body}>{result.place}</Text><Text style={S.small}>{result.address}</Text>
    </Pressable>)}
    {location ? <View style={[S.card, { marginTop: 12 }]}><Text style={S.body}>{location.place}</Text><Text style={S.small}>{location.address}</Text><Text style={S.small}>{location.latitude !== undefined ? '지도에 표시할 위치가 선택됐어요.' : '기존 장소명입니다. 검색 결과를 선택하면 지도 위치도 저장돼요.'}</Text><Button secondary label="위치 지우기" onPress={() => { edited.current=true; resetSearch(); setLocation(null); setQuery(''); }} /></View> : <Text style={[S.small, { marginTop: 12 }]}>검색 결과를 선택해 주세요. 위치 없이 저장하려면 입력칸을 비워 주세요.</Text>}
    <Text style={S.small}>장소 검색 제공: Kakao</Text>
    <Text style={S.label}>촬영 시간</Text><TextInput accessibilityLabel="촬영 시간" value={time} onChangeText={value=>{edited.current=true;setTime(value)}} style={S.input} />
  </Page>;
}
