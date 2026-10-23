import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from 'react-native';
import DiaryMap from './DiaryMap';
import type { MapPoint } from '../maps/naver-map';
import { useLounge } from './store';
import { Header, S } from './ui';
export function MapScreen(){
 const {id,day}=useLocalSearchParams<{id:string;day?:string}>();
 const {state,loadPost}=useLounge();
 const [error,setError]=useState('');
 useEffect(()=>{void loadPost(id).catch(e=>setError(e.message));},[id,loadPost]);
 const post=state.posts.find(p=>p.id===id);
 const selectedDay=post?.days[Math.max(0,Number(day)||0)];
 const points:MapPoint[]=selectedDay?.photos.flatMap(photo=>{const info=selectedDay.photoDetails?.[photo];return info&&Number.isFinite(info.latitude)&&Number.isFinite(info.longitude)?[{latitude:info.latitude!,longitude:info.longitude!,place:info.place,address:info.address}]:[];})||[];
 return <SafeAreaView edges={['top','bottom','left','right']} style={S.screen}><Header title="사진 속 여행 장소"/>{post?<DiaryMap points={points}/>:<Text style={S.empty}>{error||'저장된 사진 위치를 불러오는 중…'}</Text>}</SafeAreaView>;
}
