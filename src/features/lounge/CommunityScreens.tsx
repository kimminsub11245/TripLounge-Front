import { useSession, signOut } from '@/features/auth/session';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  Share,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLounge, type Request } from './store';
import {
  Avatar,
  Button,
  C,
  Heading,
  Icon,
  Page,
  Row,
  S,
  Sheet,
  Tap,
} from './ui';

export function MatesScreen() {
  const { state, dispatch } = useLounge();
  const [manage, setManage] = useState<string | null>(null);
  return (
    <Page>
      <Heading
        title="함께라서 더 좋은 여행"
        sub={`여행을 나누는 나의 메이트 ${state.friends.length}명`}
      />
      <View style={S.card}>
        <View style={[S.row, { justifyContent: 'space-between' }]}>
          <Text style={S.small}>나의 메이트 코드</Text>
          <Tap
            label="메이트 코드 공유"
            onPress={() =>
              Share.share({ message: 'Trip Lounge 메이트 코드: KKENB3E' })
            }
          >
            <Icon name="share-outline" size={18} />
          </Tap>
        </View>
        <Text
          selectable
          style={{
            fontSize: 24,
            letterSpacing: 3,
            fontWeight: '700',
            color: C.navy,
          }}
        >
          KKENB3E
        </Text>
        <Text style={S.sub}>코드로 요청을 받고, 수락하면 메이트가 돼요.</Text>
      </View>
      <View style={S.group}>
        <Row
          title="메이트 요청"
          sub={`받은 요청 ${state.received.filter((r) => r.status === 'pending').length} · 보낸 요청 ${state.sent.filter((r) => r.status === 'pending').length}`}
          onPress={() => router.push('/mate/requests')}
        />
      </View>
      <View
        style={[S.row, { justifyContent: 'space-between', marginBottom: 16 }]}
      >
        <Text style={S.section}>나의 메이트</Text>
        <Pressable
          accessibilityRole="button"
          style={S.pill}
          onPress={() => router.push('/mate/add')}
        >
          <Text style={{ fontSize: 12, color: C.navy }}>+ 코드로 추가</Text>
        </Pressable>
      </View>
      <View style={S.group}>
        {state.friends.map((n) => (
          <View key={n} style={S.listRow}>
            <Avatar name={n} />
            <View style={{ flex: 1 }}>
              <Text style={S.body}>{n}</Text>
              <Text style={S.small}>함께 남길 여행이 기다리고 있어요</Text>
            </View>
            <Tap label={`${n} 관리`} onPress={() => setManage(n)}>
              <Icon name="ellipsis-horizontal" size={18} />
            </Tap>
          </View>
        ))}
      </View>
      {manage && (
        <Sheet title="메이트 관리" onClose={() => setManage(null)}>
          <Text style={S.sub}>
            {manage}님과 함께한 여행 기록은 그대로 남아요.
          </Text>
          <Button secondary label="취소" onPress={() => setManage(null)} />
          <Button
            danger
            label="메이트에서 삭제"
            onPress={() => {
              dispatch({ type: 'remove-friend', name: manage });
              setManage(null);
            }}
          />
        </Sheet>
      )}
    </Page>
  );
}
export function AddMateScreen() {
  const { state, dispatch } = useLounge();
  const [code, setCode] = useState('');
  const [found, setFound] = useState(false);
  const [error, setError] = useState('');
  const pending = state.sent.some(
    (r) => r.code === 'TRIP26' && r.status === 'pending',
  );
  const exists = state.friends.includes('세준');
  return (
    <Page title="코드로 메이트 추가">
      <Heading
        title="코드로 친구를 찾아요"
        sub={'요청을 보낸 뒤 상대방이 수락하면\n서로의 메이트 목록에 추가돼요.'}
      />
      <Text style={S.label}>친구의 메이트 코드</Text>
      <TextInput
        accessibilityLabel="친구의 메이트 코드"
        style={S.input}
        placeholder="메이트 코드 입력"
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        maxLength={8}
      />
      <Text style={S.sub}>디자인 미리보기 코드: TRIP26</Text>
      {error ? (
        <Text style={{ color: C.red, marginBottom: 15 }}>{error}</Text>
      ) : null}
      <Button
        label="메이트 찾기"
        onPress={() => {
          if (code.trim().toUpperCase() === 'TRIP26') {
            setFound(true);
            setError('');
          } else setError('코드를 확인해 주세요. 예시 코드: TRIP26');
        }}
      />
      <Text style={[S.small, { marginTop: 30 }]}>
        01 코드 검색　 →　02 요청 보내기　 →　03 수락
      </Text>
      {found && (
        <Sheet title="메이트를 찾았어요" onClose={() => setFound(false)}>
          <View style={[S.row, { marginVertical: 18 }]}>
            <Avatar name="세준" />
            <View>
              <Text style={S.section}>세준</Text>
              <Text style={S.small}>TRIP26</Text>
            </View>
          </View>
          <Text style={S.sub}>수락 전에는 메이트 목록에 추가되지 않아요.</Text>
          <Button
            label={
              exists
                ? '이미 메이트예요'
                : pending
                  ? '수락 대기 중'
                  : '메이트 요청 보내기'
            }
            disabled={pending || exists}
            onPress={() => {
              dispatch({ type: 'send' });
              setFound(false);
              router.replace({
                pathname: '/mate/requests',
                params: { tab: 'sent' },
              });
            }}
          />
        </Sheet>
      )}
    </Page>
  );
}
export function RequestsScreen() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const [direction, setDirection] = useState<'received' | 'sent'>(
    tab === 'sent' ? 'sent' : 'received',
  );
  const { state, dispatch } = useLounge();
  const [preview, setPreview] = useState<Request | null>(null);
  const requests = state[direction];
  const setStatus = (r: Request, status: Request['status']) =>
    dispatch({ type: 'request', code: r.code, direction, status });
  return (
    <Page title="메이트 요청">
      <Heading title="새로운 여행 친구" sub="서로의 수락으로 시작하는 메이트" />
      <View style={[S.row, { marginBottom: 20 }]}>
        {(['received', 'sent'] as const).map((d) => (
          <Pressable
            key={d}
            accessibilityRole="button"
            style={[S.pill, d === direction && { backgroundColor: C.navy }]}
            onPress={() => setDirection(d)}
          >
            <Text
              style={{
                fontSize: 12,
                color: d === direction ? 'white' : C.muted,
              }}
            >
              {d === 'received' ? '받은 요청' : '보낸 요청'}{' '}
              {state[d].filter((r) => r.status === 'pending').length}
            </Text>
          </Pressable>
        ))}
      </View>
      {!requests.length && (
        <Text style={S.empty}>
          아직 요청이 없어요. 친구의 코드로 인사를 건네보세요.
        </Text>
      )}
      {requests.map((r) => (
        <View key={r.code} style={S.card}>
          <View style={S.row}>
            <Avatar name={r.name} />
            <View style={{ flex: 1 }}>
              <Text style={S.section}>{r.name}</Text>
              <Text style={S.small}>
                {direction === 'sent' ? '내가 보낸' : '코드로 도착한'} 메이트
                요청
              </Text>
            </View>
            <Text style={S.tag}>
              {
                {
                  pending: '수락 대기',
                  accepted: '수락 완료',
                  declined: '거절됨',
                  cancelled: '취소됨',
                }[r.status]
              }
            </Text>
          </View>
          {r.status === 'pending' && (
            <>
              <Text style={S.sub}>
                {direction === 'sent'
                  ? '상대방이 수락하면 목록에 추가돼요.'
                  : '함께 여행 이야기를 나눌까요?'}
              </Text>
              {direction === 'received' ? (
                <View style={S.row}>
                  <View style={{ flex: 1 }}>
                    <Button
                      secondary
                      label="거절"
                      onPress={() => setStatus(r, 'declined')}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      label="수락"
                      onPress={() => setStatus(r, 'accepted')}
                    />
                  </View>
                </View>
              ) : (
                <>
                  <Button
                    secondary
                    label="요청 취소"
                    onPress={() => setStatus(r, 'cancelled')}
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPreview(r)}
                    style={{ paddingVertical: 16 }}
                  >
                    <Text
                      style={[S.small, { textDecorationLine: 'underline' }]}
                    >
                      상대방의 수신 화면 미리보기 ↗
                    </Text>
                  </Pressable>
                </>
              )}
            </>
          )}
        </View>
      ))}
      {requests.some((r) => r.status === 'accepted') && (
        <Button
          secondary
          label="메이트 목록 보기"
          onPress={() => router.dismissTo('/mates')}
        />
      )}
      <Text style={S.small}>디자인 검토용 예시 요청입니다.</Text>
      {preview && (
        <Sheet
          title="상대방의 수신 화면 미리보기"
          onClose={() => setPreview(null)}
        >
          <Text style={S.sub}>{preview.name}님에게는 이렇게 보여요.</Text>
          <View style={S.row}>
            <Avatar name={state.name} />
            <Text style={S.section}>{state.name}</Text>
          </View>
          <Text style={S.sub}>
            메이트 요청이 도착했어요. 함께 여행 이야기를 나눌까요?
          </Text>
          <Button
            label="수락"
            onPress={() => {
              dispatch({
                type: 'request',
                code: preview.code,
                direction: 'sent',
                status: 'accepted',
              });
              setPreview(null);
              router.dismissTo('/mates');
            }}
          />
        </Sheet>
      )}
    </Page>
  );
}
export function NotificationsScreen() {
  const { state, dispatch } = useLounge();
  const [missing, setMissing] = useState(false);
  return (
    <Page title="알림">
      <View
        style={[S.row, { justifyContent: 'space-between', marginVertical: 18 }]}
      >
        <Text style={S.section}>
          새로운 소식 {state.notices.filter((n) => !n.read).length}
        </Text>
        <Tap label="모두 읽음" onPress={() => dispatch({ type: 'read' })}>
          <Text style={S.small}>모두 읽음</Text>
        </Tap>
      </View>
      <View style={S.group}>
        {state.notices.map((n) => (
          <Pressable
            key={n.id}
            accessibilityRole="button"
            accessibilityLabel={`${n.name} ${n.text}`}
            onPress={() => {
              dispatch({ type: 'read', id: n.id });
              if (n.type === 'comment') {
                if (!state.posts.some((p) => p.id === n.postId)) {
                  setMissing(true);
                  return;
                }
                router.push({
                  pathname: '/diary/comments',
                  params: { id: n.postId! },
                });
              } else
                router.push({
                  pathname: '/mate/requests',
                  params: { tab: n.type === 'accepted' ? 'sent' : 'received' },
                });
            }}
            style={[S.listRow, !n.read && { backgroundColor: '#F7FBFC' }]}
          >
            <Avatar name={n.name} />
            <View style={{ flex: 1 }}>
              <Text style={S.body}>
                {n.name}님
                {n.type === 'comment'
                  ? '이 내 여행일기에 댓글을 남겼어요.'
                  : n.type === 'accepted'
                    ? '이 메이트 요청을 수락했어요.'
                    : '이 메이트 요청을 보냈어요.'}
              </Text>
              <Text style={[S.small, { marginTop: 4 }]}>{n.text}</Text>
              <Text style={S.small}>
                방금 전 · {n.type === 'comment' ? '댓글 보기' : '메이트 요청'}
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
      <Text style={S.empty}>소중한 사람들의 여행 소식을 모았어요.</Text>
      {missing && (
        <Sheet title="삭제된 여행일기" onClose={() => setMissing(false)}>
          <Text style={S.sub}>
            이 알림의 여행일기는 삭제되어 확인할 수 없어요.
          </Text>
          <Button label="확인" onPress={() => setMissing(false)} />
        </Sheet>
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
        <Avatar name={state.name} />
        <View style={{ flex: 1 }}>
          <Text style={S.section}>{state.name}</Text>
          <Text style={S.small}>{state.bio}</Text>
        </View>
        <Icon name="chevron-forward" size={18} />
      </Pressable>
      <Text style={S.label}>나의 여행</Text>
      <View style={S.group}>
        <Row title="프로필 편집" onPress={() => router.push('/profile')} />
        <Row
          title="알림 설정"
          onPress={() => router.push('/settings-options')}
        />
        <Row
          title="계정 관리"
          sub="디자인 미리보기 계정"
          onPress={() =>
            router.push({ pathname: '/service', params: { page: 'account' } })
          }
        />
      </View>
      <Text style={S.label}>Trip Lounge</Text>
      <View style={S.group}>
        <Row
          title="공지사항"
          sub="새로워진 라운지에 오신 것을 환영해요"
          onPress={() =>
            router.push({ pathname: '/service', params: { page: 'notice' } })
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
            router.push({ pathname: '/service', params: { page: 'design' } })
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
  return (
    <Page
      title="프로필 편집"
      bottom={
        <Button
          label="변경사항 저장"
          disabled={!name.trim()}
          onPress={() => {
            dispatch({ type: 'profile', name: name.trim(), bio });
            router.back();
          }}
        />
      }
    >
      <View style={{ alignItems: 'center', padding: 25 }}>
        <Avatar name={name || '민섭'} />
      </View>
      <Text style={S.label}>닉네임</Text>
      <TextInput
        accessibilityLabel="닉네임"
        value={name}
        onChangeText={setName}
        maxLength={12}
        style={S.input}
      />
      <Text style={S.label}>한 줄 소개</Text>
      <TextInput
        accessibilityLabel="한 줄 소개"
        value={bio}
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
        <Button
          label="로그인 화면 보기"
          onPress={() => router.push('/login')}
        />
      </Page>
    );
  if (page === 'notice')
    return (
      <Page title="공지사항">
        <Text style={S.tag}>업데이트</Text>
        <Heading title={'새로워진 라운지에\n오신 것을 환영해요.'} />
        <Text style={S.body}>
          여행의 사진이 더 잘 보이도록 화면을 정돈했어요. 카드형과 단축형을
          자유롭게 바꾸고, 메이트와 함께한 순간을 기록해 보세요.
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
            제목 22–25 · 섹션 18 · 본문 14–15{'\n'}간격 8 · 12 · 16 · 24{'\n'}
            카드 18 · 입력 13 · 아이콘 22
          </Text>
        </View>
        <View style={S.card}>
          <Text style={S.section}>참고한 디자인 원칙</Text>
          <Text style={S.sub}>
            토스: 읽기 쉬운 정보 위계와 명확한 다음 행동.{'\n\n'}트리플: 여행
            사진을 중심으로 한 탐색, 날짜·장소 중심의 여행 기록.{'\n\n'}Trip
            Lounge의 컬러와 커뮤니티 흐름에 맞춰 재구성했습니다.
          </Text>
        </View>
      </Page>
    );
  return (
    <Page title="서비스 정보">
      <Heading title="Trip Lounge" />
      <Text style={S.body}>
        여행의 순간을 기록하고 메이트와 나누는 공간입니다.{'\n\n'}현재 화면은 앱
        디자인을 검토하기 위한 미리보기입니다. 입력 내용과 친구 요청, 댓글
        알림은 실행 중인 앱 안에서만 유지됩니다. 실제 로그인, 서버 저장, 알림
        전송은 연결되지 않았어요.
      </Text>
    </Page>
  );
}
