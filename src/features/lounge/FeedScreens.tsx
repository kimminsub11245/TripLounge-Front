import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState, useEffect } from 'react';
import { useSession } from '../auth/session';
import { getPosts, getPopularPosts } from './post-api';
import { postCreatedLabel } from '../diary/post-date';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from '@/components/safe-area';
import { photoSource, useLounge, type Post } from './store';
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

export const openPost = (id: string) =>
  router.push({ pathname: '/diary/[id]', params: { id } });
export function TravelCard({
  post,
  compact = false,
  collage = false,
}: {
  post: Post;
  compact?: boolean;
  collage?: boolean;
}) {
  const { state } = useLounge();
  const pictures = post.days.flatMap((d) => d.photos);
  const author = post.owner === 'me' ? state.name : post.author;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${post.title} 열기`}
      onPress={() => openPost(post.id)}
      style={compact ? F.compact : S.card}
    >
      {compact ? (
        <>
          {pictures.length ? (
            <Image
              source={photoSource(pictures[0])}
              contentFit="cover"
              style={F.thumb}
            />
          ) : (
            <View style={[F.thumb, F.noPhoto]}>
              <Icon name="image-outline" color={C.muted} />
            </View>
          )}
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={F.cardTitle} numberOfLines={2}>
              {post.title}
            </Text>
            <Text style={S.small}>{postCreatedLabel(post.createdAt)}</Text>
            <Text style={S.small}>여행 {post.startDate} – {post.endDate}</Text>
            <Text style={S.small}>
              사진 {pictures.length}장 · 메이트 {post.mates.length}명
            </Text>
          </View>
          <Icon name="chevron-forward" size={16} color={C.muted} />
        </>
      ) : (
        <>
          {!pictures.length ? (
            <View style={[F.collage, F.noPhoto]}>
              <Icon name="image-outline" color={C.muted} />
              <Text style={S.small}>사진 없이 남긴 여행일기</Text>
            </View>
          ) : collage ? (
            <View style={F.collage}>
              <Image
                source={photoSource(pictures[0] ?? 0)}
                contentFit="cover"
                style={F.mainImage}
              />
              <View style={F.sideImages}>
                {[
                  pictures[1] ?? pictures[0] ?? 1,
                  pictures[2] ?? pictures[0] ?? 2,
                ].map((p, i) => (
                  <Image
                    key={i}
                    source={photoSource(p)}
                    contentFit="cover"
                    style={F.sideImage}
                  />
                ))}
              </View>
            </View>
          ) : (
            <>
              <View
                style={[
                  S.row,
                  { justifyContent: 'space-between', marginBottom: 12 },
                ]}
              >
                <Text style={S.tag}>{post.city}</Text>
                <Text style={S.small}>{post.startDate}</Text>
              </View>
              <View style={F.strip}>
                {pictures.slice(0, 3).map((p, i) => (
                  <Image
                    key={i}
                    source={photoSource(p)}
                    contentFit="cover"
                    style={F.stripPhoto}
                  />
                ))}
              </View>
            </>
          )}
          <Text style={[F.cardTitle, { marginTop: 13, marginBottom: 8 }]}>
            {post.title}
          </Text>
          <Text style={[S.small, { marginBottom: 8 }]}>
            {postCreatedLabel(post.createdAt)}
          </Text>
          <View style={[S.row, { justifyContent: 'space-between' }]}>
            <Text style={S.small}>
              여행 {post.startDate} – {post.endDate}
            </Text>
            <View style={S.row}>
              <Icon name="heart-outline" size={14} color={C.muted} />
              <Text style={S.small}>{post.likes}</Text>
            </View>
          </View>
          {collage && (
            <View style={[S.row, { marginTop: 13 }]}>
              <Avatar
                name={author}
                uri={
                  post.owner === 'me' ? state.avatarUrl : post.authorAvatarUrl
                }
              />
              <Text style={S.small}>
                {author} · 함께한 메이트 {post.mates.length}명
              </Text>
            </View>
          )}
        </>
      )}
    </Pressable>
  );
}
function SearchBar({ mine = false }: { mine?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({ pathname: '/search', params: { mine: mine ? '1' : '0' } })
      }
      style={F.search}
    >
      <Icon name="search-outline" size={20} />
      <Text style={{ color: C.muted, fontSize: 13 }}>
        {mine ? '내가 쓴 일기 검색하기' : '어디로 떠나볼까요?'}
      </Text>
    </Pressable>
  );
}
function Feed({ mine = false }: { mine?: boolean }) {
  const { state, dispatch, serverError, retryConnection } = useLounge();
  const [compact, setCompact] = useState(false);
  const [sort, setSort] = useState('recent');
  const [sorting, setSorting] = useState(false);
  const session = useSession();
  const userId = session?.user.id;
  const [feed, setFeed] = useState({
    userId: '',
    sort: 'recent',
    posts: [] as Post[],
    total: 0,
    page: 0,
    loading: false,
    error: '',
  });
  const request = useRef(0);
  const pending = useRef(false);
  const total = useRef(0);
  const loadPage = useCallback(
    async (page: number, append = false) => {
      if (!userId || (append && pending.current)) return;
      const ticket = ++request.current;
      pending.current = true;
      setFeed((previous) => ({
        ...previous,
        userId,
        sort,
        posts: append && previous.userId === userId && previous.sort === sort ? previous.posts : [],
        total: append && previous.userId === userId && previous.sort === sort ? previous.total : 0,
        page: append && previous.userId === userId && previous.sort === sort ? previous.page : 0,
        loading: true,
        error: '',
      }));
      try {
        const next = sort === 'likes'
          ? await getPopularPosts(mine ? 'ME' : 'ALL', userId, () => ticket === request.current)
          : await getPosts(mine ? 'ME' : 'ALL', page, userId, '', {
              oldest: sort === 'oldest',
              total: append ? total.current : undefined,
            });
        if (ticket !== request.current) return;
        total.current = next.total;
        setFeed((previous) => ({
          userId,
          sort,
          total: next.total,
          page,
          loading: false,
          error: '',
          posts: append
            ? [
                ...previous.posts,
                ...next.posts.filter(
                  (post) =>
                    !previous.posts.some((cached) => cached.id === post.id),
                ),
              ]
            : next.posts,
        }));
        dispatch({ type: 'server-posts', posts: next.posts });
      } catch (error) {
        if (ticket !== request.current) return;
        setFeed((previous) => ({
          ...previous,
          loading: false,
          error:
            error instanceof Error
              ? error.message
              : '일기 목록을 불러오지 못했어요.',
        }));
      } finally {
        if (ticket === request.current) pending.current = false;
      }
    },
    [dispatch, mine, sort, userId],
  );
  useFocusEffect(
    useCallback(() => {
      if (userId) void loadPage(1);
      else
        setFeed({
          userId: '',
          sort,
          posts: [],
          total: 0,
          page: 0,
          loading: false,
          error: '',
        });
      return () => {
        request.current++;
        pending.current = false;
      };
    }, [loadPage, sort, userId]),
  );
  const items = userId && feed.userId === userId && feed.sort === sort
    ? feed.posts
    : [];
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={S.screen}>
      <Header />
      <FlatList
        data={items}
        refreshing={feed.loading && items.length > 0}
        onRefresh={() => void loadPage(1)}
        onEndReached={() => {
          if (feed.sort === sort && feed.page > 0 && !feed.loading && !feed.error && items.length < feed.total)
            void loadPage(feed.page + 1, true);
        }}
        onEndReachedThreshold={0.4}
        keyExtractor={(p) => p.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={F.feed}
        renderItem={({ item }) => (
          <TravelCard post={item} compact={mine && compact} collage={!mine} />
        )}
        ListHeaderComponent={
          <>
            {serverError ? (
              <View style={S.card}>
                <Text style={{ color: C.red }}>{serverError}</Text>
                <Button
                  secondary
                  label="서버 다시 연결"
                  onPress={() => void retryConnection()}
                />
              </View>
            ) : null}
            {feed.error ? (
              <View style={S.card}>
                <Text accessibilityRole="alert" style={{ color: C.red }}>
                  {feed.error}
                </Text>
                <Button
                  secondary
                  label="일기 목록 다시 불러오기"
                  onPress={() => void loadPage(1)}
                />
              </View>
            ) : null}
            <Heading
              title={mine ? '내 여행일기' : '여행 이야기'}
              sub={
                mine
                  ? '내가 기록한 여행을 다시 만나보세요.'
                  : '여행자들이 남긴 이야기를 만나보세요.'
              }
            />
            <SearchBar mine={mine} />
            {mine ? (
              <View
                style={[
                  S.row,
                  { justifyContent: 'space-between', marginBottom: 16 },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSorting(true)}
                  style={S.pill}
                >
                  <Text style={{ color: C.navy }}>
                    {sort === 'oldest' ? '오래된순' : '최신순'} ⌄
                  </Text>
                </Pressable>
                <View style={F.segment}>
                  <Tap label="카드형 보기" onPress={() => setCompact(false)}>
                    <Icon
                      name="grid-outline"
                      color={!compact ? C.navy : C.muted}
                    />
                  </Tap>
                  <Tap label="단축형 보기" onPress={() => setCompact(true)}>
                    <Icon
                      name="list-outline"
                      color={compact ? C.navy : C.muted}
                    />
                  </Tap>
                </View>
              </View>
            ) : (
              <View style={[S.row, { marginBottom: 20 }]}>
                {[
                  ['recent', '최신순'],
                  ['oldest', '오래된순'],
                  ['likes', '좋아요순'],
                ].map(([key, label]) => (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    onPress={() => setSort(key)}
                    style={[
                      S.pill,
                      sort === key && { backgroundColor: C.navy },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        color: sort === key ? 'white' : C.muted,
                      }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
            {mine && state.deleted && (
              <View style={S.card}>
                <Text style={S.sub}>삭제한 일기를 되돌릴 수 있어요.</Text>
                <Button
                  label="삭제 되돌리기"
                  secondary
                  onPress={() => dispatch({ type: 'restore' })}
                />
              </View>
            )}
          </>
        }
        ListEmptyComponent={
          feed.loading ? (
            <ActivityIndicator style={{ padding: 24 }} color={C.navy} />
          ) : !feed.error ? (
            <View style={S.card}>
              <Text style={S.empty}>
                {!userId
                  ? '로그인 후 여행일기를 확인해 주세요.'
                  : mine
                    ? '아직 작성한 일기가 없어요.'
                    : '아직 표시할 여행일기가 없어요.'}
              </Text>
              <Button
                label={userId ? '여행일기 쓰기' : '로그인하기'}
                onPress={() => router.push(userId ? '/diary/create' : '/login')}
              />
            </View>
          ) : undefined
        }
        ListFooterComponent={
          <View>
            {feed.loading && items.length > 0 ? (
              <ActivityIndicator color={C.navy} />
            ) : null}
            {!feed.loading && !feed.error && items.length < feed.total ? (
              <Button
                secondary
                label="일기 더 보기"
                onPress={() => void loadPage(feed.page + 1, true)}
              />
            ) : null}
            <Text style={S.empty}>
              작은 순간이 모여, 오래 남을 여행이 돼요.
            </Text>
          </View>
        }
        keyboardShouldPersistTaps="handled"
      />
      {sorting && (
        <Sheet title="일기 정렬" onClose={() => setSorting(false)}>
          {[
            ['recent', '최신순'],
            ['oldest', '오래된순'],
          ].map(([key, label]) => (
            <Row
              key={key}
              title={label}
              onPress={() => {
                setSort(key);
                setSorting(false);
              }}
            >
              {sort === key ? <Icon name="checkmark" /> : <View />}
            </Row>
          ))}
        </Sheet>
      )}
    </SafeAreaView>
  );
}
export function HomeScreen() {
  return <Feed />;
}
export function DiariesScreen() {
  return <Feed mine />;
}
export function SearchScreen() {
  const { mine } = useLocalSearchParams<{ mine?: string }>();
  const { state, dispatch } = useLounge();
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const session = useSession();
  const userId = session?.user.id;
  const account = useRef(userId);
  useEffect(() => {
    account.current = userId;
    return () => {
      account.current = undefined;
    };
  }, [userId]);
  const [results, setResults] = useState({
    owner: '',
    query: '',
    posts: [] as Post[],
    total: 0,
    page: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(0);
  const pending = useRef(false);
  async function loadSearch(value: string, page = 1) {
    if (!userId || (page > 1 && pending.current)) return;
    const current = ++request.current;
    pending.current = true;
    setLoading(true);
    setError('');
    try {
      const reply = await getPosts(
        mine === '1' ? 'ME' : 'ALL',
        page,
        userId,
        value,
      );
      if (current !== request.current || account.current !== userId) return;
      setResults((previous) => ({
        owner: userId,
        query: value,
        posts:
          page > 1
            ? [
                ...previous.posts,
                ...reply.posts.filter(
                  (p) => !previous.posts.some((old) => old.id === p.id),
                ),
              ]
            : reply.posts,
        total: reply.total,
        page,
      }));
      dispatch({ type: 'server-posts', posts: reply.posts });
    } catch (e) {
      if (current === request.current && account.current === userId)
        setError(e instanceof Error ? e.message : '검색하지 못했어요.');
    } finally {
      if (current === request.current) {
        pending.current = false;
        setLoading(false);
      }
    }
  }
  useFocusEffect(
    useCallback(
      () => () => {
        request.current++;
        pending.current = false;
      },
      [],
    ),
  );
  function search(text: string) {
    const value = text.trim();
    setQuery(value);
    setSubmitted(value);
    if (value) void loadSearch(value);
    if (value)
      dispatch({
        type: 'recent',
        values: [value, ...state.recent.filter((x) => x !== value)].slice(0, 8),
      });
  }
  const items =
    results.owner === userId && results.query === submitted
      ? results.posts
      : [];
  return (
    <Page title="검색">
      <View style={F.search}>
        <Icon name="search-outline" />
        <TextInput
          accessibilityLabel="검색어"
          style={{ flex: 1, color: C.ink }}
          value={query}
          onChangeText={setQuery}
          placeholder="장소, 여행일기를 검색해 보세요"
          returnKeyType="search"
          onSubmitEditing={() => search(query)}
        />
        <Tap label="검색" onPress={() => search(query)}>
          <Icon name="arrow-forward" size={18} />
        </Tap>
      </View>
      {submitted ? (
        <>
          <Heading
            title={`‘${submitted}’`}
            sub={
              loading
                ? '검색 중이에요.'
                : `여행일기 ${results.query === submitted && results.owner === userId ? results.total : 0}개의 검색 결과`
            }
          />
          {items.map((p) => (
            <TravelCard key={p.id} post={p} collage />
          ))}
          {!!error && (
            <Text accessibilityRole="alert" style={[S.sub, { color: C.red }]}>
              {error}
            </Text>
          )}
          {!!error && (
            <Button
              secondary
              label="다시 검색"
              onPress={() => void loadSearch(submitted)}
            />
          )}
          {!loading &&
            !error &&
            items.length < results.total &&
            results.query === submitted && (
              <Button
                secondary
                label="검색 결과 더 보기"
                onPress={() => void loadSearch(submitted, results.page + 1)}
              />
            )}
          {!loading && !error && !items.length && (
            <Text style={S.empty}>다른 여행지로 검색해 보세요.</Text>
          )}
        </>
      ) : (
        <>
          <View
            style={[
              S.row,
              { justifyContent: 'space-between', marginBottom: 16 },
            ]}
          >
            <Text style={S.section}>최근 검색어</Text>
            <Tap
              label="최근 검색어 전체삭제"
              onPress={() => dispatch({ type: 'recent', values: [] })}
            >
              <Text style={S.small}>전체삭제</Text>
            </Tap>
          </View>
          <View style={S.group}>
            {state.recent.map((t) => (
              <View key={t} style={S.listRow}>
                <Icon name="time-outline" size={18} color={C.muted} />
                <Pressable style={{ flex: 1 }} onPress={() => search(t)}>
                  <Text style={S.body}>{t}</Text>
                </Pressable>
                <Tap
                  label={`${t} 삭제`}
                  onPress={() =>
                    dispatch({
                      type: 'recent',
                      values: state.recent.filter((x) => x !== t),
                    })
                  }
                >
                  <Icon name="close" size={18} color={C.muted} />
                </Tap>
              </View>
            ))}
          </View>
          <Text style={S.label}>추천 여행지</Text>
          <View style={S.row}>
            {['진주', '부산'].map((t) => (
              <Button
                key={t}
                secondary
                label={`#${t}`}
                onPress={() => search(t)}
              />
            ))}
          </View>
        </>
      )}
    </Page>
  );
}
const F = StyleSheet.create({
  feed: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'white',
    borderRadius: 14,
    minHeight: 52,
    paddingHorizontal: 15,
    marginBottom: 24,
  },
  cardTitle: { fontSize: 15, lineHeight: 23, fontWeight: '600', color: C.ink },
  collage: { flexDirection: 'row', height: 200, gap: 5 },
  mainImage: { flex: 1.1, borderRadius: 12 },
  sideImages: { flex: 1, gap: 5 },
  sideImage: { flex: 1, borderRadius: 12 },
  strip: { flexDirection: 'row', gap: 6 },
  stripPhoto: { flex: 1, height: 136, borderRadius: 11 },
  compact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 18,
    marginBottom: 10,
  },
  noPhoto: {
    backgroundColor: '#EDF5F7',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
  },
  thumb: { width: 76, height: 80, borderRadius: 12 },
  segment: {
    flexDirection: 'row',
    backgroundColor: '#CBE8E8',
    borderRadius: 10,
  },
});
