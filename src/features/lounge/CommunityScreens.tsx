import { useSession, signOut } from '@/features/auth/session';
import { router, useFocusEffect } from 'expo-router';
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
          onPress={() => router.push('/service')}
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
  return (
    <Page title="계정 관리">
      <Heading
        title={session ? '로그인한 계정' : '로그인이 필요해요'}
        sub={session?.user.email}
      />
      {session && <Button label="로그아웃" onPress={logout} />}
    </Page>
  );
}
