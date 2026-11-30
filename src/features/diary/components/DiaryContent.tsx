import { Image } from 'expo-image';
import { Pressable, ScrollView, Text, View } from 'react-native';
import DiaryMap from '../../lounge/DiaryMap';
import { photoSource, type Day, type Post } from '../../lounge/store';
import { Avatar, C, S } from '../../lounge/ui';
import { dayMapPoints } from '../../maps/naver-map';
import { dayBlocks } from '../diary-document';
import { postCreatedLabel } from '../post-date';

export function DayTabs({
  count,
  day,
  onChange,
}: {
  count: number;
  day: number;
  onChange: (day: number) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={[S.tabs, { minWidth: '100%' }]}
    >
      {Array.from({ length: count }, (_, index) => (
        <Pressable
          key={index}
          accessibilityRole="tab"
          accessibilityState={{ selected: day === index }}
          onPress={() => onChange(index)}
          style={[
            S.tab,
            { minWidth: 80 },
            day === index && { backgroundColor: 'white' },
          ]}
        >
          <Text
            style={{
              fontSize: 12,
              color: day === index ? C.navy : C.muted,
              fontWeight: day === index ? '700' : '400',
            }}
          >
            {index + 1}일차
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function DiaryContent({
  post,
  day,
  author,
  avatarUrl = post.authorAvatarUrl,
}: {
  post: Post;
  day: Day;
  author: string;
  avatarUrl?: string | null;
}) {
  const points = dayMapPoints(day);
  return (
    <>
      <Text style={S.small}>
        여행 {day.date || post.startDate} · {post.city}
      </Text>
      <Text accessibilityRole="header" style={S.noteTitle}>
        {day.title || post.title}
      </Text>
      <View style={[S.row, { marginBottom: 22 }]}>
        <Avatar name={author} uri={avatarUrl} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={S.small}>{author} · 여행 기록</Text>
          <Text style={S.small}>{postCreatedLabel(post.createdAt)}</Text>
        </View>
      </View>
      {dayBlocks(day).map((block, index) => {
        if (block.type === 'text')
          return (
            <Text key={index} style={[S.noteBody, { marginBottom: 12 }]}>
              {block.runs.map((run, runIndex) => (
                <Text
                  key={runIndex}
                  style={{
                    fontSize: run.size || 16,
                    lineHeight: (run.size || 16) * 1.8,
                    fontWeight: run.bold ? '700' : '400',
                    color: run.color || C.ink,
                    backgroundColor: run.highlight || 'transparent',
                  }}
                >
                  {run.text}
                </Text>
              ))}
            </Text>
          );
        const photo = block.photo;
        const info = day.photoDetails?.[photo];
        return (
          <View key={index} style={{ marginBottom: 18 }}>
            <Image
              source={photoSource(photo)}
              style={S.photo}
              contentFit="cover"
              accessibilityLabel={info?.place || '여행 사진'}
            />
            <Text style={[S.small, { marginTop: 8 }]}>
              {[
                info?.time,
                info?.address || info?.place || `${post.city}에서 남긴 순간`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        );
      })}
      {points.length > 0 && (
        <View style={{ marginTop: 24 }}>
          <Text style={S.label}>이날의 사진 위치</Text>
          <Text style={S.small}>
            촬영 시간순으로 연결했어요. 시간이 없는 사진은 마지막에 표시돼요.
            선은 실제 이동 경로가 아니에요.
          </Text>
          <View
            style={{
              height: 340,
              marginTop: 12,
              borderRadius: 16,
              overflow: 'hidden',
            }}
          >
            <DiaryMap points={points} />
          </View>
        </View>
      )}
    </>
  );
}
