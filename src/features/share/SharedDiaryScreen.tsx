import { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from '@/components/safe-area';
import { getSharedPost } from './share-api';
import type { Post } from '../lounge/store';
import { DayTabs, DiaryContent } from '../diary/components/DiaryContent';
import { Button, C, S } from '../lounge/ui';

export default function SharedDiaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SharedDiary key={id} id={id} />;
}

function SharedDiary({ id }: { id: string }) {
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState('');
  const [day, setDay] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [installNotice, setInstallNotice] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    let active = true;
    getSharedPost(id, controller.signal)
      .then(setPost, (failure) => {
        if (active)
          setError(
            controller.signal.aborted
              ? '연결이 지연되고 있어요. 다시 시도해 주세요.'
              : failure instanceof TypeError
                ? '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'
                : failure.message,
          );
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [id, attempt]);
  function changeDay(index: number) {
    setDay(index);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  async function install() {
    const url = process.env.EXPO_PUBLIC_APP_INSTALL_URL;
    if (!url) {
      setInstallNotice('앱 출시를 준비하고 있어요. 조금만 기다려 주세요.');
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      setInstallNotice(
        '설치 페이지를 열지 못했어요. 잠시 후 다시 시도해 주세요.',
      );
    }
  }
  const current = post?.days[day];
  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={S.screen}>
      <ScrollView
        ref={scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: '100%',
          maxWidth: 540,
          alignSelf: 'center',
          flexGrow: 1,
        }}
      >
        <View style={[S.header, { justifyContent: 'center' }]}>
          <Image
            source={require('@/assets/images/brand/logo-home side.png')}
            contentFit="contain"
            style={{ width: 154, height: 54 }}
            accessibilityLabel="Trip Lounge"
          />
        </View>
        {!!post?.days.length && (
          <DayTabs count={post.days.length} day={day} onChange={changeDay} />
        )}
        <View
          style={[
            S.paper,
            { borderTopLeftRadius: 20, borderTopRightRadius: 20 },
          ]}
        >
          {current && post ? (
            <>
              <DiaryContent
                key={day}
                post={post}
                day={current}
                author={post.author}
              />
              {post.days.length > 1 && (
                <View
                  style={[
                    S.row,
                    { justifyContent: 'space-between', marginTop: 20 },
                  ]}
                >
                  <Button
                    secondary
                    label="이전 날"
                    disabled={day === 0}
                    onPress={() => changeDay(day - 1)}
                  />
                  <Text style={S.small}>
                    {day + 1} / {post.days.length}
                  </Text>
                  <Button
                    secondary
                    label="다음 날"
                    disabled={day === post.days.length - 1}
                    onPress={() => changeDay(day + 1)}
                  />
                </View>
              )}
            </>
          ) : error ? (
            <>
              <Text accessibilityRole="alert" style={S.empty}>
                {error}
              </Text>
              <Button
                secondary
                label="다시 불러오기"
                onPress={() => {
                  setError('');
                  setAttempt(attempt + 1);
                }}
              />
            </>
          ) : post ? (
            <Text style={S.empty}>아직 작성된 내용이 없는 일기예요.</Text>
          ) : (
            <View style={{ paddingVertical: 48 }}>
              <ActivityIndicator color={C.navy} />
              <Text style={S.empty}>여행일기를 불러오고 있어요.</Text>
            </View>
          )}
        </View>
        <View
          style={{ paddingHorizontal: 24, paddingTop: 32, paddingBottom: 32 }}
        >
          <Text style={[S.section, { textAlign: 'center' }]}>
            다음 여행 이야기도 만나보세요
          </Text>
          <Text style={[S.sub, { textAlign: 'center' }]}>
            Trip Lounge에서 나의 여행을 기록하고 함께 나눠요.
          </Text>
          <Button
            label="앱 설치하고 다른 사람의 일기도 보러가기"
            onPress={install}
          />
          {!!installNotice && (
            <Text
              accessibilityLiveRegion="polite"
              style={[S.sub, { textAlign: 'center' }]}
            >
              {installNotice}
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
