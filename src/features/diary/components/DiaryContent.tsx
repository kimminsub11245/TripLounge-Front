import { Image } from 'expo-image';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { photoSource, type Day, type Post } from '../../lounge/store';
import { Avatar, C, S } from '../../lounge/ui';

export function DayTabs({count, day, onChange}: {count: number; day: number; onChange: (day: number) => void}) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow: 0}} contentContainerStyle={[S.tabs, {minWidth: '100%'}]}>
    {Array.from({length: count}, (_, index) => <Pressable key={index} accessibilityRole="tab" accessibilityState={{selected: day === index}} onPress={() => onChange(index)} style={[S.tab, {minWidth: 80}, day === index && {backgroundColor: 'white'}]}>
      <Text style={{fontSize: 12, color: day === index ? C.navy : C.muted, fontWeight: day === index ? '700' : '400'}}>{index + 1}일차</Text>
    </Pressable>)}
  </ScrollView>;
}

export function DiaryContent({post, day, author}: {post: Post; day: Day; author: string}) {
  return <>
    <Text style={S.small}>{day.date || post.startDate} · {post.city}</Text>
    <Text accessibilityRole="header" style={S.noteTitle}>{day.title || post.title}</Text>
    <View style={[S.row, {marginBottom: 22}]}><Avatar name={author}/><Text style={S.small}>{author} · 여행 기록</Text></View>
    {day.photos.map((photo, index) => <View key={`${photo}-${index}`} style={{marginBottom: 18}}>
      <Image source={photoSource(photo)} style={S.photo} contentFit="cover" accessibilityLabel={day.photoDetails?.[photo]?.place || `${index + 1}번째 여행 사진`}/>
      <Text style={[S.small, {marginTop: 8}]}>{day.photoDetails?.[photo]?.place || `${post.city}에서 남긴 순간`}</Text>
    </View>)}
    <Text style={[S.noteBody, {fontSize: day.size, fontWeight: day.bold ? '700' : '400', color: day.color ? C.navy : undefined, backgroundColor: day.highlight ? '#FFF6C9' : undefined}]}>{day.body}</Text>
  </>;
}
