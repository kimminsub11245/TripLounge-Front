import {
  DayTabs as Days,
  DiaryContent,
} from '../diary/components/DiaryContent';
import { CopyPostLink } from '../share/CopyPostLink';
import { useSession } from '@/features/auth/session';
import {
  savePost,
  deletePost,
  rememberUpload,
  uploadPostPhoto,
} from './post-api';
import { TripDates } from './TripDates';
import { readPhotoMetadata } from './photo-metadata';
import { PhotoInfo } from './PhotoInfo';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  makeDraft,
  photos,
  photoSource,
  useLounge,
  type Day,
  type Post,
} from './store';
import {
  Avatar,
  Button,
  C,
  Header,
  Heading,
  Icon,
  Page,
  Row,
  S,
  Sheet,
  Tap,
} from './ui';

export function RecordScreen() {
  const { state, dispatch } = useLounge();
  return (
    <Page>
      <Heading
        title={'어떤 순간을\n간직하고 싶나요?'}
        sub="사진과 이야기로 나만의 여행을 완성해요."
      />
      <View style={D.hero}>
        <Image source={photos[0]} style={D.heroLeft} contentFit="cover" />
        <Image source={photos[4]} style={D.heroRight} contentFit="cover" />
      </View>
      <Button
        label="새 여행일기 쓰기"
        onPress={() => {
          dispatch({ type: 'draft', draft: makeDraft() });
          router.push('/diary/create');
        }}
      />
      <View style={{ height: 12 }} />
      <Button
        secondary
        label="작성 중인 일기 이어쓰기"
        onPress={() =>
          router.push({ pathname: '/diary/create', params: { step: 'editor' } })
        }
      />
      <Text style={S.empty}>한 장의 사진부터, 천천히 시작해도 좋아요.</Text>
      <Text style={S.small}>
        로그인 후 발행한 일기는 서버에 저장됩니다. 작성 중인 내용은 새로고침하면
        사라져요.
      </Text>
      {state.draft.days[0].title ? (
        <Text style={[S.tag, { marginTop: 15 }]}>
          작성 중: {state.draft.days[0].title}
        </Text>
      ) : null}
    </Page>
  );
}
export function CreateScreen() {
  const session = useSession();
  const {
    step: routeStep,
    day: routeDay,
    photo: routePhoto,
  } = useLocalSearchParams<{ step?: string; day?: string; photo?: string }>();
  const step = routeStep || 'dates';
  const { state, dispatch } = useLounge();
  const draft = state.draft;
  const [selectedDay, setDay] = useState(Number(routeDay) || 0);
  const day = Math.min(selectedDay, draft.days.length - 1);
  const current = draft.days[day];
  const [error, setError] = useState('');
  const [photoMenu, setPhotoMenu] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const go = (next: string) =>
    router.push({
      pathname: '/diary/create',
      params: { step: next, day: String(day), photo: String(photoMenu ?? 0) },
    });
  const update = (next: Post) => dispatch({ type: 'draft', draft: next });
  const updateDay = (fields: Partial<Day>) =>
    update({
      ...draft,
      days: draft.days.map((d, i) => (i === day ? { ...d, ...fields } : d)),
    });
  const pickPhotos = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const remaining = 20 - current.photos.length;
      if (remaining <= 0) {
        Alert.alert('사진 개수', '하루에 최대 20장까지 추가할 수 있어요.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 1,
        exif: true,
      });
      if (result.canceled) return;
      const assets = result.assets.slice(0, remaining);
      if (assets.some((a) => (a.fileSize || 0) > 10 * 1024 * 1024)) {
        Alert.alert(
          '사진 확인',
          '사진 한 장은 최대 10MB까지 선택할 수 있어요. 더 작은 사진으로 다시 시도해 주세요.',
        );
        return;
      }
      assets.forEach(rememberUpload);
      const details = { ...current.photoDetails };
      for (const asset of assets) {
        const meta = readPhotoMetadata(asset.exif);
        details[asset.uri] = {
          place: '',
          time: meta.time,
          ...meta.gps,
          locationStatus: '사진을 업로드하고 촬영 위치를 확인하고 있어요…',
        };
      }
      updateDay({
        photos: [...current.photos, ...assets.map((asset) => asset.uri)],
        photoDetails: details,
      });
      void (async () => {
        for (const asset of assets) {
          const meta = readPhotoMetadata(asset.exif);
          try {
            const photo = await uploadPostPhoto(asset.uri);
            const latitude = photo.latitude ?? meta.gps?.latitude,
              longitude = photo.longitude ?? meta.gps?.longitude;
            const hasGps = latitude !== undefined && longitude !== undefined;
            dispatch({
              type: 'photo-location',
              day,
              photo: asset.uri,
              info: {
                place: photo.address || '',
                address: photo.address || undefined,
                latitude,
                longitude,
                takenAt: photo.takenAt,
                time:
                  meta.time ||
                  (photo.takenAt
                    ? new Date(photo.takenAt).toLocaleTimeString('ko-KR', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                      })
                    : ''),
                locationSource: 'exif',
                locationStatus: photo.address
                  ? '사진 GPS로 네이버 주소를 찾았어요.'
                  : hasGps
                    ? '사진 좌표를 찾았어요. 주소는 지도에서 확인해 주세요.'
                    : '사진 GPS가 없어요. 주소를 검색하거나 지도에서 선택해 주세요.',
              },
            });
          } catch (e) {
            dispatch({
              type: 'photo-location',
              day,
              photo: asset.uri,
              info: {
                place: '',
                time: meta.time,
                ...meta.gps,
                locationStatus:
                  e instanceof Error
                    ? e.message
                    : '사진 위치를 확인하지 못했어요.',
              },
            });
          }
        }
      })();
    } catch (e) {
      Alert.alert(
        '사진 선택 실패',
        e instanceof Error
          ? e.message
          : '사진첩을 열지 못했어요. 기기 설정에서 사진 접근 권한을 확인해 주세요.',
      );
    } finally {
      busy.current = false;
    }
  };
  const publish = async () => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      if (!session) throw new Error('로그인 후 일기를 발행해 주세요.');
      const post = await savePost(draft, session.user.id);
      dispatch({ type: 'saved', post });
      router.replace({ pathname: '/diary/[id]', params: { id: post.id } });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : '저장하지 못했어요. 다시 시도해 주세요.',
      );
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  const continueWriting = () => {
    if (!draft.days[0].title.trim()) {
      setDay(0);
      setError('첫날의 일기 제목을 입력해 주세요.');
      return;
    }
    setError('');
    go('privacy');
  };
  const dateLabel = current.date || draft.startDate || '';
  if (!session)
    return (
      <Page title="여행일기">
        <Heading title="로그인이 필요해요" />
        <Button label="로그인하기" onPress={() => router.push('/login')} />
      </Page>
    );
  if (step === 'success')
    return (
      <Page
        title="작성 완료"
        bottom={
          <Button
            label="나의 여행일기 보기"
            onPress={() => router.dismissTo('/diaries')}
          />
        }
      >
        <View style={{ alignItems: 'center', paddingTop: 75 }}>
          <View style={D.success}>
            <Icon name="checkmark" size={46} />
          </View>
          <Heading
            title={'우리의 순간,\n오래도록 간직해요.'}
            sub="여행일기가 서버에 저장됐어요."
          />
          <Button
            secondary
            label="라운지로 돌아가기"
            onPress={() => router.dismissTo('/home')}
          />
        </View>
      </Page>
    );
  if (step === 'photos')
    return (
      <Page title="사진 선택">
        <Text style={S.small}>
          선택한 사진은 위치 확인을 위해 서버에 업로드됩니다.
        </Text>
        <Heading
          title="사진첩에서 여행 사진을 골라요"
          sub={`이날의 사진 ${current.photos.length}장`}
        />
        <Button label="사진첩 열기" onPress={pickPhotos} />
        <Button label="선택 완료" onPress={() => router.back()} />
      </Page>
    );
  if (step === 'photo-info') {
    const photo = current.photos[Number(routePhoto) || 0] ?? 0;
    return (
      <PhotoInfo
        date={dateLabel}
        image={photoSource(photo)}
        initial={current.photoDetails?.[photo]}
        onSave={(info) =>
          updateDay({
            photoDetails: { ...current.photoDetails, [photo]: info },
          })
        }
      />
    );
  }
  if (step === 'editor' && !draft.startDate)
    return <TripDates draft={draft} onNext={(next) => update(next)} />;
  if (step === 'editor')
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={S.screen}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Header
            title={`${day + 1}일차 일기 작성`}
            right={
              <Tap label="다음 · 공개 범위" onPress={continueWriting}>
                <Text style={{ color: C.navy, fontWeight: '700' }}>다음</Text>
              </Tap>
            }
          />
          <Days count={draft.days.length} day={day} onChange={setDay} />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={D.paperScroll}
            contentContainerStyle={[
              S.paper,
              { width: '100%', maxWidth: 540, alignSelf: 'center' },
            ]}
          >
            <View style={[S.row, { justifyContent: 'space-between' }]}>
              <Text style={S.small}>{dateLabel}</Text>
              <Text style={S.small}>여행의 {day + 1}번째 페이지</Text>
            </View>
            <TextInput
              accessibilityLabel="일기 제목"
              placeholder="제목을 입력하세요"
              value={current.title}
              onChangeText={(title) => updateDay({ title })}
              style={S.noteTitle}
            />
            <TextInput
              accessibilityLabel="일기 내용"
              placeholder="오늘의 여행 이야기를 남겨보세요."
              value={current.body}
              onChangeText={(body) => updateDay({ body })}
              multiline
              style={[
                S.noteBody,
                {
                  minHeight: 150,
                  fontSize: current.size,
                  fontWeight: current.bold ? '700' : '400',
                  color: current.color ? C.navy : C.ink,
                  backgroundColor: current.highlight
                    ? '#FFF6C9'
                    : 'transparent',
                },
              ]}
            />
            {error ? (
              <Text style={{ color: C.red, marginBottom: 18 }}>{error}</Text>
            ) : null}
            {current.photos.map((p, i) => (
              <View key={`${p}-${i}`} style={{ marginBottom: 22 }}>
                <Image
                  source={photoSource(p)}
                  contentFit="cover"
                  style={S.photo}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`사진 ${i + 1} 관리`}
                  style={D.photoMenu}
                  onPress={() => setPhotoMenu(i)}
                >
                  <Text>•••</Text>
                </Pressable>
                <Text style={[S.small, { marginTop: 8 }]}>
                  {current.photoDetails?.[p]?.place ||
                    current.photoDetails?.[p]?.locationStatus ||
                    '장소를 입력해 주세요'}
                </Text>
              </View>
            ))}
            {!current.photos.length && (
              <Pressable
                accessibilityRole="button"
                onPress={pickPhotos}
                style={D.addPhoto}
              >
                <Icon name="add" />
                <Text style={S.small}>첫 여행 사진을 추가해 보세요</Text>
              </Pressable>
            )}
            <Text style={S.empty}>소중한 순간을 천천히 기록해요.</Text>
          </ScrollView>
          <SafeAreaView edges={['bottom']} style={D.toolbar}>
            <Tool label="사진 추가" icon="image-outline" onPress={pickPhotos} />
            <Tool
              label={`${current.size}px`}
              text="Aa"
              onPress={() =>
                updateDay({ size: current.size >= 19 ? 13 : current.size + 2 })
              }
            />
            <Tool
              label="글자색"
              text="●"
              active={current.color}
              onPress={() => updateDay({ color: !current.color })}
            />
            <Tool
              label="굵게"
              text="B"
              active={current.bold}
              onPress={() => updateDay({ bold: !current.bold })}
            />
            <Tool
              label="형광펜"
              text="▰"
              active={current.highlight}
              onPress={() => updateDay({ highlight: !current.highlight })}
            />
          </SafeAreaView>
        </KeyboardAvoidingView>
        {photoMenu !== null && (
          <Sheet title="사진 관리" onClose={() => setPhotoMenu(null)}>
            <Button
              label="사진 정보 편집"
              secondary
              onPress={() => {
                go('photo-info');
                setPhotoMenu(null);
              }}
            />
            <Button
              label="본문에서 사진 빼기"
              danger
              onPress={() => {
                updateDay({
                  photos: current.photos.filter((_, i) => i !== photoMenu),
                });
                setPhotoMenu(null);
              }}
            />
          </Sheet>
        )}
      </SafeAreaView>
    );
  if (step === 'privacy')
    return (
      <Page
        title="공개 범위"
        bottom={
          <View style={{ gap: 8 }}>
            {error ? (
              <Text accessibilityRole="alert" style={{ color: C.red }}>
                {error}
              </Text>
            ) : null}
            <Button
              disabled={saving}
              label={
                saving
                  ? '사진 업로드 및 저장 중…'
                  : draft.id
                    ? '변경사항 저장'
                    : '여행일기 발행하기'
              }
              onPress={publish}
            />
          </View>
        }
      >
        <Progress step={3} />
        <Heading
          title="누구에게 보여줄까요?"
          sub="여행의 이야기를 나눌 범위를 선택해 주세요."
        />
        <View style={S.group}>
          {['전체공개', '친구공개', '같이 여행간 메이트만 공개', '비공개'].map(
            (v, i) => (
              <Row
                key={v}
                title={v}
                sub={
                  [
                    '모든 여행자에게 영감을 나눠요',
                    '내 메이트들과 함께 나눠요',
                    '이번 여행을 함께한 사람에게만 보여요',
                    '나만 볼 수 있는 기록으로 남겨요',
                  ][i]
                }
                onPress={() => update({ ...draft, visibility: v })}
              >
                <Icon
                  name={
                    draft.visibility === v
                      ? 'checkmark-circle'
                      : 'ellipse-outline'
                  }
                  color={draft.visibility === v ? C.navy : '#C4D4D9'}
                />
              </Row>
            ),
          )}
        </View>
        <View style={S.card}>
          <Text style={S.small}>발행할 일기</Text>
          <Text style={[S.section, { marginVertical: 10 }]}>
            {draft.days[0].title}
          </Text>
          <Text style={S.small}>
            {draft.startDate} – {draft.endDate} · 사진{' '}
            {draft.days.reduce((n, d) => n + d.photos.length, 0)}장 · 메이트{' '}
            {draft.mates.length}명
          </Text>
        </View>
      </Page>
    );
  if (step === 'mates')
    return (
      <Page
        title="함께한 메이트"
        bottom={
          <Button
            label={`${draft.mates.length}명과 기록 시작하기`}
            onPress={() => go('editor')}
          />
        }
      >
        <Progress step={1} />
        <Heading
          title="누구와 함께했나요?"
          sub="소중한 여행을 함께한 메이트를 선택해요."
        />
        <View style={S.group}>
          {state.friends.map((n) => (
            <Row
              key={n}
              title={n}
              onPress={() =>
                update({
                  ...draft,
                  mates: draft.mates.includes(n)
                    ? draft.mates.filter((x) => x !== n)
                    : [...draft.mates, n],
                })
              }
            >
              <Icon
                name={
                  draft.mates.includes(n)
                    ? 'checkmark-circle'
                    : 'ellipse-outline'
                }
                color={draft.mates.includes(n) ? C.navy : '#C4D4D9'}
              />
            </Row>
          ))}
        </View>
        <Text style={S.sub}>
          혼자 떠난 여행이라면 선택 없이 넘어가도 좋아요.
        </Text>
      </Page>
    );
  return (
    <TripDates
      draft={draft}
      onNext={(next) => {
        update(next);
        go('editor');
      }}
    />
  );
}
function Progress({ step }: { step: number }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={S.small}>STEP 0{step + 1} / 04</Text>
      <View style={[S.row, { marginTop: 10, marginBottom: 12, gap: 5 }]}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              height: 4,
              borderRadius: 3,
              flex: 1,
              backgroundColor: i <= step ? C.navy : '#C8E4E5',
            }}
          />
        ))}
      </View>
    </View>
  );
}
function Tool({
  label,
  icon,
  text,
  onPress,
  active = false,
}: {
  label: string;
  icon?: 'image-outline';
  text?: string;
  onPress: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[D.tool, active && { backgroundColor: '#E4F3F4' }]}
    >
      {icon ? (
        <Icon name={icon} />
      ) : (
        <Text style={{ fontSize: 20, color: C.navy, fontWeight: '600' }}>
          {text}
        </Text>
      )}
      <Text style={[S.small, { fontSize: 9 }]}>{label}</Text>
    </Pressable>
  );
}

export function DetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch, loadPost } = useLounge();
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    void loadPost(id).catch((e) => setLoadError(e.message));
  }, [id, loadPost]);
  const post = state.posts.find((p) => p.id === id);
  const [day, setDay] = useState(0);
  const [menu, setMenu] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState('');
  const remove = async () => {
    if (removing) return;
    setRemoving(true);
    setRemoveError('');
    try {
      await deletePost(id);
      dispatch({ type: 'removed', id });
      router.dismissTo('/diaries');
    } catch (e) {
      Alert.alert(
        '삭제 실패',
        e instanceof Error ? e.message : '다시 시도해 주세요.',
      );
    } finally {
      setRemoving(false);
    }
  };
  if (!post)
    return (
      <Page title="여행일기">
        <Heading title={loadError || '일기를 불러오는 중…'} />
        <Button
          label="일기 목록으로"
          onPress={() => router.replace('/diaries')}
        />
      </Page>
    );
  const current = post.days[Math.min(day, post.days.length - 1)];
  const author = post.owner === 'me' ? state.name : post.author;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={S.screen}>
      <Header
        title="여행일기"
        right={
          post.owner === 'me' ? (
            <Tap label="내 일기 메뉴" onPress={() => setMenu(true)}>
              <Icon name="ellipsis-horizontal" />
            </Tap>
          ) : (
            <CopyPostLink id={post.id} visibility={post.visibility} />
          )
        }
      />
      <Days count={post.days.length} day={day} onChange={setDay} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={D.paperScroll}
        contentContainerStyle={[
          S.paper,
          { width: '100%', maxWidth: 540, alignSelf: 'center' },
        ]}
      >
        <DiaryContent post={post} day={current} author={author} />
        <Row
          title="이날의 여행 경로 보기"
          onPress={() =>
            router.push({
              pathname: '/diary/map',
              params: { id: post.id, day: String(day) },
            })
          }
        >
          <Icon name="location-outline" size={18} />
        </Row>
        <View
          style={[
            S.row,
            {
              justifyContent: 'space-between',
              paddingVertical: 15,
              borderBottomWidth: 1,
              borderColor: C.line,
            },
          ]}
        >
          <Tap
            label={`좋아요 ${post.likes}`}
            onPress={() => dispatch({ type: 'like', id: post.id })}
          >
            <View style={S.row}>
              <Icon
                name={post.liked ? 'heart' : 'heart-outline'}
                size={20}
                color={post.liked ? '#CE7D87' : C.muted}
              />
              <Text style={S.small}>{post.likes}</Text>
            </View>
          </Tap>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: '/diary/comments',
                params: { id: post.id },
              })
            }
          >
            <Text style={S.small}>댓글 {post.comments.length}개</Text>
          </Pressable>
          <CopyPostLink id={post.id} visibility={post.visibility} />
        </View>
        {post.comments.slice(-1).map((c, i) => (
          <Row
            key={i}
            title={`${c.name}  ${c.text}`}
            onPress={() =>
              router.push({
                pathname: '/diary/comments',
                params: { id: post.id },
              })
            }
          />
        ))}
        <View
          style={[S.row, { justifyContent: 'space-between', marginTop: 20 }]}
        >
          <Tap label="이전 날" onPress={() => setDay(Math.max(0, day - 1))}>
            <Text style={S.small}>‹ 이전 날</Text>
          </Tap>
          <Text style={S.small}>
            {day + 1} / {post.days.length}
          </Text>
          <Tap
            label="다음 날"
            onPress={() => setDay(Math.min(post.days.length - 1, day + 1))}
          >
            <Text style={S.small}>다음 날 ›</Text>
          </Tap>
        </View>
      </ScrollView>
      {menu && (
        <Sheet title="내 여행일기" onClose={() => setMenu(false)}>
          <Button
            secondary
            label="일기 수정하기"
            onPress={() => {
              dispatch({ type: 'draft', draft: post });
              setMenu(false);
              router.push({
                pathname: '/diary/create',
                params: { step: 'editor' },
              });
            }}
          />
          <Button
            danger
            label="여행일기 삭제"
            onPress={() => {
              setMenu(false);
              setDeleting(true);
            }}
          />
        </Sheet>
      )}
      {deleting && (
        <Sheet
          title="이 여행일기를 삭제할까요?"
          onClose={() => setDeleting(false)}
        >
          <Text style={S.sub}>
            ‘{post.title}’ 일기가 목록에서 사라져요. 삭제 후에는 되돌릴 수
            없어요.
          </Text>
          <Button secondary label="취소" onPress={() => setDeleting(false)} />
          <Text accessibilityRole="alert" style={{ color: C.red }}>
            {removeError}
          </Text>
          <Button
            danger
            label={removing ? '삭제 중…' : '삭제하기'}
            disabled={removing}
            onPress={remove}
          />
        </Sheet>
      )}
    </SafeAreaView>
  );
}
export function CommentsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useLounge();
  const post = state.posts.find((p) => p.id === id);
  const [text, setText] = useState('');
  const [preview, setPreview] = useState(false);
  if (!post)
    return (
      <Page title="댓글">
        <Text style={S.empty}>삭제된 여행일기입니다.</Text>
      </Page>
    );
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Page
        title="댓글"
        bottom={
          <View style={S.row}>
            <TextInput
              value={text}
              onChangeText={setText}
              accessibilityLabel="댓글"
              placeholder="따뜻한 한마디를 남겨주세요"
              style={[S.input, { flex: 1 }]}
            />
            <Button
              label="등록"
              disabled={!text.trim()}
              onPress={() => {
                dispatch({
                  type: 'comment',
                  id: post.id,
                  name: state.name,
                  text,
                  noticeId: `comment-${Date.now()}`,
                });
                setText('');
                if (post.owner !== 'me') setPreview(true);
              }}
            />
          </View>
        }
      >
        <Text style={S.tag}>{post.title}</Text>
        <Heading
          title="함께 나눈 이야기"
          sub={`댓글 ${post.comments.length}개`}
        />
        <View style={S.group}>
          {post.comments.map((c, i) => (
            <View key={i} style={S.listRow}>
              <Avatar name={c.name} />
              <View style={{ flex: 1 }}>
                <Text style={S.body}>{c.name}</Text>
                <Text style={S.small}>방금 전</Text>
                <Text style={[S.body, { marginTop: 8 }]}>{c.text}</Text>
              </View>
            </View>
          ))}
        </View>
        {post.owner === 'me' && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              dispatch({
                type: 'comment',
                id: post.id,
                name: '세민',
                text: '다음 여행도 같이 가자!',
                noticeId: `comment-${Date.now()}`,
              });
              router.push('/notifications');
            }}
          >
            <Text style={[S.small, { textDecorationLine: 'underline' }]}>
              미리보기 · 메이트 댓글 도착시키기
            </Text>
          </Pressable>
        )}
      </Page>
      {preview && (
        <Sheet title="댓글 알림 디자인" onClose={() => setPreview(false)}>
          <View style={S.card}>
            <Text style={S.body}>{state.name}님이 댓글을 남겼어요.</Text>
            <Text style={S.small}>{post.title}</Text>
          </View>
          <Text style={S.sub}>
            작성자에게 전달되는 알림 예시입니다. 실제 서버와는 연결되지
            않았어요.
          </Text>
          <Button label="확인" onPress={() => setPreview(false)} />
        </Sheet>
      )}
    </KeyboardAvoidingView>
  );
}
const D = StyleSheet.create({
  paperScroll: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'white',
    paddingTop: 10,
    paddingHorizontal: 10,
    borderTopWidth: 1,
    borderColor: C.line,
  },
  tool: {
    minWidth: 48,
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 9,
  },
  photoMenu: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhoto: {
    minHeight: 100,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#C4DFE4',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  photoCell: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  photoCheck: {
    position: 'absolute',
    right: 7,
    top: 7,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendar: { flexDirection: 'row', flexWrap: 'wrap' },
  dateCell: {
    width: '14.285%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    paddingTop: 8,
  },
  hero: { height: 260, marginVertical: 20, alignItems: 'center' },
  heroLeft: {
    position: 'absolute',
    width: 150,
    height: 190,
    borderRadius: 12,
    left: 20,
    top: 15,
    transform: [{ rotate: '-8deg' }],
    borderWidth: 6,
    borderColor: 'white',
  },
  heroRight: {
    position: 'absolute',
    width: 150,
    height: 190,
    borderRadius: 12,
    right: 15,
    top: 45,
    transform: [{ rotate: '8deg' }],
    borderWidth: 6,
    borderColor: 'white',
  },
  success: {
    width: 86,
    height: 86,
    borderRadius: 30,
    backgroundColor: '#BCE5E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  map: {
    height: 240,
    backgroundColor: '#EAF1E6',
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 20,
  },
  river: {
    position: 'absolute',
    width: 470,
    height: 80,
    backgroundColor: '#A4DBE4',
    transform: [{ rotate: '-30deg' }],
    top: 100,
    left: -40,
  },
  pin: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
