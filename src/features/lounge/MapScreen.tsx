import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from 'react-native';
import DiaryMap from './DiaryMap';
import { apiUrl } from './mock-api';
import { useLounge } from './store';
import { Header, S } from './ui';
export function MapScreen(){
 const {id,day}=useLocalSearchParams<{id:string;day?:string}>();
 const {state,loadPost}=useLounge();
 const [error,setError]=useState('');
 useEffect(()=>{void loadPost(id).catch(e=>setError(e.message));},[id,loadPost]);
 const post=state.posts.find(p=>p.id===id);
 const data=post?encodeURIComponent(JSON.stringify({days:post.days.map(d=>({photos:d.photos,photoDetails:d.photoDetails}))})):'';
 return <SafeAreaView edges={['top','bottom','left','right']} style={S.screen}><Header title="사진 속 여행 장소"/>{post&&apiUrl?<DiaryMap uri={`${apiUrl}/map?day=${encodeURIComponent(day||'0')}#data=${data}`}/>:<Text style={S.empty}>{error||'저장된 사진 위치를 불러오는 중…'}</Text>}</SafeAreaView>;
}
