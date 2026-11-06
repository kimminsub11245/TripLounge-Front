import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Share, Text, TextInput, View } from 'react-native';
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
} from 'expo-router';
import { useSession } from '../auth/session';
import { useLounge, type Mate } from './store';
import {
  getFriendCode,
  getFriendRequests,
  sendFriendRequest,
  respondFriendRequest,
  removeFriend,
  type FriendRequest,
} from './friend-api';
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
  const { state, loadFriends } = useLounge();
  const userId = useSession()?.user.id;
  const [code, setCode] = useState('');
  const [counts, setCounts] = useState([0, 0]);
  const [error, setError] = useState('');
  const [manage, setManage] = useState<Mate | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const ticket = ++generation.current;
    setError('');
    try {
      const [own, received, sent] = await Promise.all([
        getFriendCode(),
        getFriendRequests('RECEIVED'),
        getFriendRequests('SENT'),
        loadFriends(),
      ]);
      if (ticket !== generation.current) return;
      setCode(own.friendCode);
      setCounts([received.total, sent.total]);
    } catch (e) {
      if (ticket === generation.current)
        setError(
          e instanceof Error ? e.message : '메이트를 불러오지 못했어요.',
        );
    }
  }, [loadFriends]);
  useFocusEffect(
    useCallback(() => {
      setCode('');
      setManage(null);
      setCounts([0, 0]);
      if (userId) void refresh();
      return () => {
        generation.current++;
      };
    }, [userId, refresh]),
  );
  const remove = async () => {
    if (!manage?.id || locked.current) return;
    locked.current = true;
    setBusy(true);
    const ticket = generation.current;
    try {
      await removeFriend(manage.id);
      if (ticket !== generation.current) return;
      setManage(null);
      await refresh();
    } catch (e) {
      if (ticket === generation.current)
        setError(e instanceof Error ? e.message : '삭제하지 못했어요.');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };
  return (
    <Page>
      <Heading
        title="함께라서 더 좋은 여행"
        sub={`여행을 나누는 나의 메이트 ${state.friends.length}명`}
      />
      {error ? (
        <>
          <Text style={{ color: C.red }}>{error}</Text>
          <Button
            secondary
            label="다시 불러오기"
            onPress={() => void refresh()}
          />
        </>
      ) : null}
      <View style={S.card}>
        <View style={[S.row, { justifyContent: 'space-between' }]}>
          <Text style={S.small}>나의 메이트 코드</Text>
          <Tap
            label="메이트 코드 공유"
            onPress={() => {
              if (code)
                void Share.share({
                  message: `Trip Lounge 메이트 코드: ${code}`,
                }).catch((e) => setError(e.message));
            }}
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
          {code || '불러오는 중'}
        </Text>
        <Text style={S.sub}>
          코드로 요청을 받고, 수락하면 메이트가 돼요.
        </Text>
      </View>
      <View style={S.group}>
        <Row
          title="메이트 요청"
          sub={`받은 요청 ${counts[0]} · 보낸 요청 ${counts[1]}`}
          onPress={() => router.push('/mate/requests')}
        />
      </View>
      <View
        style={[
          S.row,
          { justifyContent: 'space-between', marginBottom: 16 },
        ]}
      >
        <Text style={S.section}>나의 메이트</Text>
        <Pressable
          style={S.pill}
          onPress={() => router.push('/mate/add')}
        >
          <Text style={{ color: C.navy }}>+ 코드로 추가</Text>
        </Pressable>
      </View>
      <View style={S.group}>
        {state.friends.map((friend) => (
          <View key={friend.id} style={S.listRow}>
            <Avatar name={friend.name} uri={friend.avatarUrl} />
            <View style={{ flex: 1 }}>
              <Text style={S.body}>{friend.name}</Text>
              <Text style={S.small}>
                함께 남길 여행이 기다리고 있어요
              </Text>
            </View>
            <Tap
              label={`${friend.name} 관리`}
              onPress={() => setManage(friend)}
            >
              <Icon name="ellipsis-horizontal" size={18} />
            </Tap>
          </View>
        ))}
      </View>
      {manage && (
        <Sheet
          title="메이트 관리"
          onClose={() => {
            if (!busy) setManage(null);
          }}
        >
          <Text style={S.sub}>
            {manage.name}님과 함께한 여행 기록은 그대로 남아요.
          </Text>
          {error ? <Text style={{ color: C.red }}>{error}</Text> : null}
          <Button
            secondary
            label="취소"
            disabled={busy}
            onPress={() => setManage(null)}
          />
          <Button
            danger
            label={busy ? '삭제 중' : '메이트에서 삭제'}
            disabled={busy}
            onPress={() => void remove()}
          />
        </Sheet>
      )}
    </Page>
  );
}

export function AddMateScreen() {
  const session = useSession();
  const account = useRef(session?.user.id);
  useEffect(() => {
    account.current = session?.user.id;
    return () => {
      account.current = undefined;
    };
  }, [session?.user.id]);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const send = async () => {
    if (locked.current || !session) return;
    if (!/^[A-Z0-9]{7}$/.test(code.trim().toUpperCase())) {
      setError('영문·숫자 7자리 코드를 입력해 주세요.');
      return;
    }
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      await sendFriendRequest(code);
      if (account.current === session.user.id)
        router.replace({
          pathname: '/mate/requests',
          params: { tab: 'sent' },
        });
    } catch (e) {
      if (account.current === session.user.id)
        setError(
          e instanceof Error ? e.message : '요청을 보내지 못했어요.',
        );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };
  return (
    <Page title="코드로 메이트 추가">
      <Heading
        title="코드로 친구를 찾아요"
        sub={
          '요청을 보낸 뒤 상대방이 수락하면\n서로의 메이트 목록에 추가돼요.'
        }
      />
      <Text style={S.label}>친구의 메이트 코드</Text>
      <TextInput
        accessibilityLabel="친구의 메이트 코드"
        style={S.input}
        placeholder="메이트 코드 입력"
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={7}
        editable={!busy}
      />
      {error ? <Text style={{ color: C.red }}>{error}</Text> : null}
      <Button
        label={busy ? '요청 보내는 중' : '메이트 요청 보내기'}
        disabled={busy || !code.trim()}
        onPress={() => void send()}
      />
      <Text style={[S.small, { marginTop: 30 }]}>
        01 코드 입력　 →　02 요청 보내기　 →　03 수락
      </Text>
    </Page>
  );
}

export function RequestsScreen() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const userId = useSession()?.user.id;
  const { loadFriends } = useLounge();
  const [direction, setDirection] = useState<'RECEIVED' | 'SENT'>(
    tab === 'sent' ? 'SENT' : 'RECEIVED',
  );
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const generation = useRef(0);
  const load = useCallback(
    async (next = 1) => {
      const ticket = generation.current;
      setBusy(true);
      setError('');
      try {
        const reply = await getFriendRequests(direction, next);
        if (ticket !== generation.current) return;
        setRequests((old) =>
          next === 1
            ? reply.items
            : [
                ...old,
                ...reply.items.filter(
                  (r) => !old.some((p) => p.id === r.id),
                ),
              ],
        );
        setPage(next);
        setTotal(reply.total);
      } catch (e) {
        if (ticket === generation.current)
          setError(
            e instanceof Error ? e.message : '요청을 불러오지 못했어요.',
          );
      } finally {
        if (ticket === generation.current) setBusy(false);
      }
    },
    [direction],
  );
  useFocusEffect(
    useCallback(() => {
      generation.current++;
      setRequests([]);
      setTotal(0);
      setPage(1);
      if (userId) void load();
      return () => {
        generation.current++;
      };
    }, [userId, load]),
  );
  const respond = async (
    id: string,
    status: 'ACCEPTED' | 'REJECTED' | 'CANCELLED',
  ) => {
    if (locked.current || busy) return;
    locked.current = true;
    setBusy(true);
    setError('');
    const ticket = generation.current;
    try {
      await respondFriendRequest(id, status);
      if (ticket !== generation.current) return;
      setRequests((old) => old.filter((r) => r.id !== id));
      await Promise.all([load(), loadFriends()]);
    } catch (e) {
      if (ticket === generation.current)
        setError(e instanceof Error ? e.message : '처리하지 못했어요.');
    } finally {
      locked.current = false;
      if (ticket === generation.current) setBusy(false);
    }
  };
  return (
    <Page title="메이트 요청">
      <Heading
        title="새로운 여행 친구"
        sub="서로의 수락으로 시작하는 메이트"
      />
      <View style={[S.row, { marginBottom: 20 }]}>
        {(['RECEIVED', 'SENT'] as const).map((d) => (
          <Pressable
            key={d}
            disabled={busy}
            style={[
              S.pill,
              d === direction && { backgroundColor: C.navy },
            ]}
            onPress={() => setDirection(d)}
          >
            <Text style={{ color: d === direction ? 'white' : C.muted }}>
              {d === 'RECEIVED' ? '받은 요청' : '보낸 요청'}
            </Text>
          </Pressable>
        ))}
      </View>
      {error ? (
        <>
          <Text style={{ color: C.red }}>{error}</Text>
          <Button
            secondary
            label="다시 불러오기"
            disabled={busy}
            onPress={() => void load()}
          />
        </>
      ) : null}
      {!requests.length && (
        <Text style={S.empty}>
          {busy
            ? '요청을 불러오는 중이에요.'
            : '대기 중인 메이트 요청이 없어요.'}
        </Text>
      )}
      {requests.map((request) => (
        <View key={request.id} style={S.card}>
          <View style={S.row}>
            <Avatar name="메이트" />
            <View style={{ flex: 1 }}>
              <Text style={S.section}>메이트 요청</Text>
              <Text selectable style={S.small}>
                사용자{' '}
                {direction === 'RECEIVED'
                  ? request.sender_id
                  : request.receiver_id}
              </Text>
              <Text style={S.small}>
                {new Date(request.created_at).toLocaleString('ko-KR')}
              </Text>
            </View>
            <Text style={S.tag}>수락 대기</Text>
          </View>
          <Text style={S.sub}>
            {direction === 'RECEIVED'
              ? '함께 여행 이야기를 나눌까요?'
              : '상대방이 수락하면 목록에 추가돼요.'}
          </Text>
          {direction === 'RECEIVED' ? (
            <View style={S.row}>
              <View style={{ flex: 1 }}>
                <Button
                  secondary
                  label="거절"
                  disabled={busy}
                  onPress={() => void respond(request.id, 'REJECTED')}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label="수락"
                  disabled={busy}
                  onPress={() => void respond(request.id, 'ACCEPTED')}
                />
              </View>
            </View>
          ) : (
            <Button
              secondary
              label="요청 취소"
              disabled={busy}
              onPress={() => void respond(request.id, 'CANCELLED')}
            />
          )}
        </View>
      ))}
      {requests.length < total && (
        <Button
          secondary
          label="요청 더 보기"
          disabled={busy}
          onPress={() => void load(page + 1)}
        />
      )}
    </Page>
  );
}
