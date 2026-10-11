import { memo } from 'react';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import type { DiarySummary } from '../types';
import { TripTheme } from '@/constants/triplounge';

export const DiaryCard = memo(function DiaryCard({ diary }: { diary: DiarySummary }) {
  const [main, second, third] = diary.images;
  const dates = [diary.startDate, diary.endDate].filter(Boolean).map((date) => date!.replaceAll('-', '.')).join(' - ');
  return <View style={styles.card}>
    <View style={styles.collage}>
      <View style={styles.mainPhoto}>
        {main ? <Image source={main} contentFit="cover" style={styles.photo} accessibilityLabel={`${diary.location} 여행 사진`} />
          : <View style={styles.noPhoto}><Text style={styles.mates}>여행의 순간</Text></View>}
      </View>
      {(second || third) && <View style={styles.sidePhotos}>
        {[second, third].filter(Boolean).map((source, index) => <Image key={index} source={source} contentFit="cover" style={styles.sidePhoto} accessible={false} />)}
      </View>}
    </View>
    <View style={styles.info}>
      <Text numberOfLines={2} style={styles.title}>{diary.title}</Text>
      {!!dates && <Text style={styles.dates}>{dates}</Text>}
      <View style={styles.footer}>
        {diary.author.avatar ? <Image source={diary.author.avatar} contentFit="contain" style={styles.avatar} accessible={false} />
          : <View style={styles.avatar}><Text>{diary.author.nickname.slice(0, 1)}</Text></View>}
        <Text numberOfLines={1} style={styles.author}>{diary.author.nickname}
          {diary.mateCount !== undefined && <Text style={styles.mates}> · 메이트 {diary.mateCount}명</Text>}
        </Text>
        <View style={styles.likes} accessibilityLabel={`좋아요 ${diary.likeCount}개`}>
          <Ionicons name="heart-outline" size={23} color="#FF6469" accessible={false} />
          <Text style={styles.likeCount}>{diary.likeCount}</Text>
        </View>
      </View>
    </View>
  </View>;
});
const styles = StyleSheet.create({
  card: { backgroundColor: 'white', borderRadius: 17, padding: 7 },
  collage: { flexDirection: 'row', gap: 5, aspectRatio: 1.38 },
  mainPhoto: { flex: 1.12, overflow: 'hidden', borderRadius: 12 },
  photo: { width: '100%', height: '100%' },
  sidePhotos: { flex: 1, gap: 5 }, sidePhoto: { flex: 1, width: '100%', borderRadius: 12 },
  noPhoto: { flex: 1, backgroundColor: '#B8DFE6', alignItems: 'center', justifyContent: 'center' },
  info: { paddingHorizontal: 5, paddingTop: 10, paddingBottom: 4, gap: 3 },
  title: { color: TripTheme.primary, fontSize: 19, lineHeight: 27, fontWeight: '700' },
  dates: { color: '#8F9BA7', fontSize: 15, lineHeight: 23 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 5, minHeight: 32 },
  avatar: { width: 29, height: 29, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  author: { flex: 1, minWidth: 0, color: TripTheme.primary, fontSize: 14, fontWeight: '600' },
  mates: { color: '#8F9BA7', fontWeight: '400' },
  likes: { flexDirection: 'row', alignItems: 'center', gap: 5 }, likeCount: { color: TripTheme.muted, fontSize: 14 },
});
