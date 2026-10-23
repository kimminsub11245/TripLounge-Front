import { useEffect, useRef, useState } from 'react';
import { Image, type ImageSource } from 'expo-image';
import { router } from 'expo-router';
import { Text, TextInput, View } from 'react-native';
import DiaryMap from './DiaryMap';
import type { PhotoDetails } from './store';
import { Button, Page, S } from './ui';

export function PhotoInfo({image, initial, onSave}: {image: ImageSource; initial?: PhotoDetails; onSave: (info: PhotoDetails) => void}) {
 const [time,setTime]=useState(initial?.time||'');
 const [location,setLocation]=useState<PhotoDetails|null>(initial||null);
 const edited=useRef(false);const timeEdited=useRef(false);
 useEffect(()=>{
  if(!edited.current&&initial?.locationSource==='exif')setLocation(initial);
  if(!timeEdited.current&&initial?.time)setTime(initial.time);
 },[initial]);
 const points=location&&Number.isFinite(location.latitude)&&Number.isFinite(location.longitude)?[{latitude:location.latitude!,longitude:location.longitude!,place:location.place,address:location.address}]:[];
 return <Page title="사진 정보" bottom={<Button label="저장하기" onPress={()=>{onSave({...location,place:location?.place||'',time,locationSource:edited.current?'manual':location?.locationSource});router.back();}}/>}>
  <Image source={image} style={S.photo} contentFit="cover"/>
  <Text style={S.label}>사진 속 장소</Text>
  <Text style={S.sub}>{location?.locationSource==='manual'?'선택한 위치를 저장해 주세요.':initial?.locationStatus}</Text>
  <Text style={S.small}>도로명·지번 주소로 검색하거나 지도를 눌러 위치를 선택하세요.</Text>
  <View style={{height:420,marginVertical:12,borderRadius:14,overflow:'hidden'}}>
   <DiaryMap points={points} picker onSelect={point=>{edited.current=true;setLocation({...point,place:point.place||point.address||'',time,locationSource:'manual'});}}/>
  </View>
  {location&&<View style={S.card}>
   <Text style={S.body}>{location.address||location.place||'주소 없는 사진 위치'}</Text>
   {points.length>0&&<Text style={S.small}>이 좌표가 일기의 지도에 표시돼요.</Text>}
   <Button secondary label="위치 지우기" onPress={()=>{edited.current=true;setLocation(null);}}/>
  </View>}
  <Text style={S.small}>지도·주소 검색 제공: NAVER · 가게 이름 검색은 아직 준비 중이에요.</Text>
  <Text style={S.label}>촬영 시간</Text>
  <TextInput accessibilityLabel="촬영 시간" value={time} onChangeText={value=>{timeEdited.current=true;setTime(value);}} style={S.input}/>
 </Page>;
}
