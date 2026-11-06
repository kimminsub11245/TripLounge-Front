import { useSession, signOut } from '@/features/auth/session';
import {
  router,
  useLocalSearchParams,
  useFocusEffect,
} from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useState, useCallback, useRef, useEffect } from 'react';
import { updateProfile, uploadAvatar } from './profile-api';
import {
  markNotificationsRead,
  getNotificationTarget,
} from './notification-api';
import {
  Alert,
  Pressable,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLounge } from './store';
import {
  Avatar,
  Button,
  C,
  Heading,
  Icon,
  Page,
  Row,
  S,
  Tap,
} from './ui';

export {
  MatesScreen,
  AddMateScreen,
  RequestsScreen,
} from './FriendScreens';

export function NotificationsScreen() {
  const { state, dispatch, loadNotices } = useLounge();
  const session = useSession();
  const account = useRef(session?.user.id);
  useEffect(() => {
    account.current = session?.user.id;
    return () => {
      account.current = undefined;
    };
  }, [session?.user.id]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [opening, setOpening] = useState(false);
  const ticket = useRef(0);
  const busy = useRef(false);
  const load = useCallback(
    async (nextPage = 1) => {
      if (nextPage > 1 && busy.current) return;
      const current = ++ticket.current;
      busy.current = true;
      setLoading(true);
      setError('');
      try {
        const count = await loadNotices(nextPage);
        if (current !== ticket.current) return;
        setTotal(count);
        setPage(nextPage);
      } catch (e) {
        if (current === ticket.current)
          setError(
            e instanceof Error ? e.message : '알림을 불러오지 못했어요.',
          );
      } finally {
        if (current === ticket.current) {
          busy.current = false;
          setLoading(false);
        }
      }
    },
    [loadNotices],
  );
  useFocusEffect(
    useCallback(() => {
      void load();
      return () => {
        ticket.current++;
        busy.current = false;
      };
    }, [load]),
  );
  async function readAll() {
    if (busy.current) return;
    const userId = account.current;
    busy.current = true;
    try {
      await markNotificationsRead();
      if (account.current !== userId) return;
      dispatch({ type: 'read' });
      setError('');
    } catch (e) {
      setError(
        e instanceof Error ? e.message : '읽음 처리하지 못했어요.',
      );
    } finally {
      busy.current = false;
    }
  }
  async function openNotice(id: string) {
    if (busy.current) return;
    busy.current = true;
    setOpening(true);
    setError('');
    try {
      const userId = account.current;
      const target = await getNotificationTarget(id);
      if (account.current !== userId) return;
      await markNotificationsRead(id);
      if (account.current !== userId) return;
      dispatch({ type: 'read', id });
      if (target.type === 'POST' && target.postId !== undefined)
        router.push({
          pathname: '/diary/[id]',
          params: { id: String(target.postId) },
        });
      else if (target.type === 'FRIEND_REQUEST')
        router.push({
          pathname: '/mate/requests',
          params: { tab: 'received' },
        });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : '알림 대상을 열지 못했어요.',
      );
    } finally {
      busy.current = false;
      setOpening(false);
    }
  }
  return (
    <Page title="알림">
      <View
        style={[
          S.row,
          { justifyContent: 'space-between', marginVertical: 18 },
        ]}
      >
        <Text style={S.section}>
          새로운 소식 {state.notices.filter((n) => !n.read).length}
        </Text>
        <Tap label="모두 읽음" onPress={() => void readAll()}>
          <Text style={S.small}>모두 읽음</Text>
        </Tap>
      </View>
      {!!error && (
        <Text accessibilityRole="alert" style={[S.sub, { color: C.red }]}>
          {error}
        </Text>
      )}
      <View style={S.group}>
        {state.notices.map((n) => (
          <Pressable
            key={n.id}
            accessibilityRole="button"
            accessibilityLabel={n.text}
            disabled={opening || loading}
            onPress={() => void openNotice(n.id)}
            style={[S.listRow, !n.read && { backgroundColor: '#F7FBFC' }]}
          >
            <Avatar name={n.name} uri={n.avatarUrl} />
            <View style={{ flex: 1 }}>
              <Text style={S.body}>{n.text}</Text>
              <Text style={[S.small, { marginTop: 4 }]}>
                {n.createdAt
                  ? new Date(n.createdAt).toLocaleString('ko-KR')
                  : ''}
              </Text>
              <Text style={S.small}>
                {n.postId ? '여행일기 보기' : '메이트 요청'}
              </Text>
            </View>
            {!n.read && (
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: C.sky,
                }}
              />
            )}
          </Pressable>
        ))}
      </View>
      <Text style={S.empty}>
        {loading
          ? '알림을 불러오고 있어요.'
          : opening
            ? '알림을 확인하고 있어요.'
            : !state.notices.length && !error
              ? '아직 도착한 알림이 없어요.'
              : '소중한 사람들의 여행 소식을 모았어요.'}
      </Text>
      {!!error && (
        <Button
          secondary
          label="다시 불러오기"
          onPress={() => void load()}
        />
      )}
      {!loading && !error && state.notices.length < total && (
        <Button
          secondary
          label="알림 더 보기"
          onPress={() => void load(page + 1)}
        />
      )}
    </Page>
  );
}
export function SettingsScreen() {
  const { state } = useLounge();
  return (
    <Page>
      <Heading title="설정" />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/profile')}
        style={[S.card, S.row]}
      >
        <Avatar name={state.name} uri={state.avatarUrl} />
        <View style={{ flex: 1 }}>
          <Text style={S.section}>{state.name}</Text>
          <Text style={S.small}>{state.bio}</Text>
        </View>
        <Icon name="chevron-forward" size={18} />
      </Pressable>
      <Text style={S.label}>나의 여행</Text>
      <View style={S.group}>
        <Row
          title="프로필 편집"
          onPress={() => router.push('/profile')}
        />
        <Row
          title="알림 설정"
          onPress={() => router.push('/settings-options')}
        />
        <Row
          title="계정 관리"
          sub="디자인 미리보기 계정"
          onPress={() =>
            router.push({
              pathname: '/service',
              params: { page: 'account' },
            })
          }
        />
      </View>
      <Text style={S.label}>Trip Lounge</Text>
      <View style={S.group}>
        <Row
          title="공지사항"
          sub="새로워진 라운지에 오신 것을 환영해요"
          onPress={() =>
            router.push({
              pathname: '/service',
              params: { page: 'notice' },
            })
          }
        />
        <Row
          title="도움말 및 서비스 정보"
          onPress={() => router.push('/service')}
        />
        <Row
          title="디자인 시스템"
          sub="컬러 · 타이포 · 모티브"
          onPress={() =>
            router.push({
              pathname: '/service',
              params: { page: 'design' },
            })
          }
        />
      </View>
      <Text style={S.empty}>Trip Lounge · Design Preview 1.0</Text>
    </Page>
  );
}
export function ProfileScreen() {
  const { state, dispatch } = useLounge();
  const [name, setName] = useState(state.name);
  const [bio, setBio] = useState(state.bio);
  const [avatarUrl, setAvatarUrl] = useState(state.avatarUrl);
  const [photoError, setPhotoError] = useState('');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const session = useSession();
  const account = useRef(session?.user.id);
  useEffect(() => {
    account.current = session?.user.id;
    return () => {
      account.current = undefined;
    };
  }, [session?.user.id]);

  async function choosePhoto() {
    setPhotoError('');
    try {
      const selection = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!selection.canceled) {
        const selected = selection.assets[0];
        if ((selected.fileSize || 0) > 5 * 1024 * 1024) {
          setPhotoError('프로필 사진은 5MB 이하로 선택해 주세요.');
          return;
        }
        setPhoto(selected);
        setAvatarUrl(selected.uri);
      }
    } catch {
      setPhotoError(
        '사진을 열지 못했어요. 사진 접근 권한을 확인하고 다시 시도해 주세요.',
      );
    }
  }

  async function save() {
    if (busy.current) return;
    const userId = account.current;
    if (!userId) return;
    busy.current = true;
    setSaving(true);
    setPhotoError('');
    try {
      let savedAvatar = avatarUrl;
      if (photo) {
        const uploaded = await uploadAvatar(photo);
        if (account.current !== userId) return;
        savedAvatar = uploaded.avatar_url;
        setPhoto(null);
        setAvatarUrl(savedAvatar);
        dispatch({
          type: 'profile',
          name: state.name,
          bio: state.bio,
          avatarUrl: savedAvatar,
        });
      }
      const profile = await updateProfile(name.trim(), bio, savedAvatar);
      if (account.current !== userId) return;
      dispatch({
        type: 'profile',
        name: profile.nickname,
        bio: profile.bio || '',
        avatarUrl: profile.avatar_url,
      });
      router.back();
    } catch (e) {
      setPhotoError(
        e instanceof Error ? e.message : '프로필을 저장하지 못했어요.',
      );
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  return (
    <Page
      title="프로필 편집"
      bottom={
        <Button
          label={saving ? '저장 중…' : '변경사항 저장'}
          disabled={saving || name.trim().length < 2}
          onPress={() => void save()}
        />
      }
    >
      <View style={{ alignItems: 'center', padding: 25 }}>
        <Tap
          label="프로필 사진 변경"
          onPress={() => {
            if (!saving) void choosePhoto();
          }}
        >
          <Avatar name={name || state.name} uri={avatarUrl} />
          <Text style={[S.small, { color: C.navy, marginTop: 8 }]}>
            사진 변경
          </Text>
        </Tap>
        {!!avatarUrl && (
          <Tap
            label="프로필 사진 삭제"
            onPress={() => {
              if (saving) return;
              setPhoto(null);
              setAvatarUrl(null);
              setPhotoError('');
            }}
          >
            <Text style={S.small}>기본 이미지로 변경</Text>
          </Tap>
        )}
        {!!photoError && (
          <Text
            accessibilityRole="alert"
            style={[S.small, { color: C.red }]}
          >
            {photoError}
          </Text>
        )}
        <Text style={[S.small, { textAlign: 'center', marginTop: 8 }]}>
          사진을 선택한 뒤 변경사항 저장을 눌러 주세요.
        </Text>
      </View>
      <Text style={S.label}>닉네임</Text>
      <TextInput
        accessibilityLabel="닉네임"
        value={name}
        editable={!saving}
        onChangeText={setName}
        maxLength={12}
        style={S.input}
      />
      <Text style={S.label}>한 줄 소개</Text>
      <TextInput
        accessibilityLabel="한 줄 소개"
        value={bio}
        editable={!saving}
        onChangeText={setBio}
        maxLength={60}
        style={S.input}
      />
    </Page>
  );
}
export function SettingsOptionsScreen() {
  const { state, dispatch } = useLounge();
  return (
    <Page title="알림 설정">
      <Heading
        title="필요한 소식만 받아요"
        sub="여행 소식을 내 취향에 맞게 설정해요."
      />
      <View style={S.group}>
        {[
          '좋아요와 댓글',
          '메이트의 새 여행일기',
          '메이트 추가 소식',
          '이벤트 및 혜택',
        ].map((label, i) => (
          <Row key={label} title={label}>
            <Switch
              accessibilityLabel={label}
              value={state.notificationSettings[i]}
              onValueChange={() =>
                dispatch({ type: 'toggle-notification', index: i })
              }
              trackColor={{ true: C.navy, false: '#D9E3E6' }}
            />
          </Row>
        ))}
      </View>
      <Text style={S.small}>앱 디자인 미리보기의 알림 설정입니다.</Text>
    </Page>
  );
}
export function ServiceScreen() {
  const session = useSession();
  const logout = async () => {
    try {
      await signOut();
      router.replace('/login');
    } catch (e) {
      Alert.alert(
        '로그아웃 실패',
        e instanceof Error ? e.message : '다시 시도해 주세요.',
      );
    }
  };
  const { page } = useLocalSearchParams<{ page?: string }>();
  if (page === 'account')
    return (
      <Page title="계정 관리">
        <Heading
          title={session ? '로그인한 계정' : '로그인이 필요해요'}
          sub={session?.user.email}
        />
        {session && <Button label="로그아웃" onPress={logout} />}
      </Page>
    );
  if (page === 'notice')
    return (
      <Page title="공지사항">
        <Text style={S.tag}>업데이트</Text>
        <Heading title={'새로워진 라운지에\n오신 것을 환영해요.'} />
        <Text style={S.body}>
          여행의 사진이 더 잘 보이도록 화면을 정돈했어요. 카드형과
          단축형을 자유롭게 바꾸고, 메이트와 함께한 순간을 기록해 보세요.
        </Text>
      </Page>
    );
  if (page === 'design')
    return (
      <Page title="디자인 가이드">
        <Heading
          title="여행이 주인공인 화면"
          sub="Trip Lounge의 민트·하늘색 정체성을 유지했어요."
        />
        <View style={S.card}>
          <Text style={S.section}>컬러</Text>
          {[
            ['Mint', C.mint],
            ['Sky', C.sky],
            ['Navy', C.navy],
            ['Ink', C.ink],
          ].map(([name, color]) => (
            <View key={name} style={[S.row, { marginTop: 15 }]}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: color,
                }}
              />
              <Text style={S.body}>
                {name} · {color}
              </Text>
            </View>
          ))}
        </View>
        <View style={S.card}>
          <Text style={S.section}>타이포와 형태</Text>
          <Text style={S.sub}>
            제목 22–25 · 섹션 18 · 본문 14–15{'\n'}간격 8 · 12 · 16 · 24
            {'\n'}
            카드 18 · 입력 13 · 아이콘 22
          </Text>
        </View>
        <View style={S.card}>
          <Text style={S.section}>참고한 디자인 원칙</Text>
          <Text style={S.sub}>
            토스: 읽기 쉬운 정보 위계와 명확한 다음 행동.{'\n\n'}트리플:
            여행 사진을 중심으로 한 탐색, 날짜·장소 중심의 여행 기록.
            {'\n\n'}Trip Lounge의 컬러와 커뮤니티 흐름에 맞춰
            재구성했습니다.
          </Text>
        </View>
      </Page>
    );
  return (
    <Page title="서비스 정보">
      <Heading title="Trip Lounge" />
      <Text style={S.body}>
        여행의 순간을 기록하고 메이트와 나누는 공간입니다.{'\n\n'}현재
        화면은 앱 디자인을 검토하기 위한 미리보기입니다. 입력 내용과 친구
        요청, 댓글 알림은 실행 중인 앱 안에서만 유지됩니다. 실제 로그인,
        서버 저장, 알림 전송은 연결되지 않았어요.
      </Text>
    </Page>
  );
}
