import type { DiaryBlock } from '../diary/diary-document';
import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import type { ImageSource } from 'expo-image';
import { photoUri } from './photo-uri';
import { getPost } from './post-api';
import { getProfile } from './profile-api';
import { getFriends } from './friend-api';
import { getNotifications } from './notification-api';
import { useSession, restoreSession } from '@/features/auth/session';
export function photoSource(ref: number | string): ImageSource {
  return typeof ref === 'number' ? photos[ref] : { uri: photoUri(ref) };
}

export const photos: ImageSource[] = [
  require('@/assets/images/home/jinju-1.png'),
  require('@/assets/images/home/jinju-2.png'),
  require('@/assets/images/home/jinju-3.png'),
  require('@/assets/images/home/busan-1.png'),
  require('@/assets/images/home/busan-2.png'),
  require('@/assets/images/home/busan-3.png'),
];
export type PhotoDetails = {
  previewUrl?: string;
  place: string;
  time: string;
  takenAt?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  id?: string;
  locationSource?: 'exif' | 'manual';
  locationStatus?: string;
};
export type Day = {
  blocks?: DiaryBlock[];
  title: string;
  body: string;
  date?: string;
  photos: (number | string)[];
  photoDetails?: Record<string, PhotoDetails>;
  bold: boolean;
  color: boolean;
  highlight: boolean;
  size: number;
};
export type Post = {
  id: string;
  draftKey?: string;
  createdAt?: string;
  startDate?: string;
  endDate?: string;
  memberIds?: string[];
  owner: string;
  author: string;
  authorAvatarUrl?: string | null;
  title: string;
  city: string;
  start: number;
  end: number;
  days: Day[];
  mates: string[];
  visibility: string;
  likes: number;
  liked: boolean;
  commentCount?: number;
  comments: { name: string; text: string }[];
};
export type Mate = {
  id?: string;
  name: string;
  avatarUrl?: string | null;
};
export type Request = {
  avatarUrl?: string | null;
  name: string;
  code: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
};
export type Notice = {
  avatarUrl?: string | null;
  id: string;
  type: 'comment' | 'request' | 'accepted' | 'like';
  createdAt?: string;
  name: string;
  text: string;
  postId?: string;
  read: boolean;
};
const day = (title: string, body: string, photo: number): Day => ({
  title,
  body,
  photos: [photo],
  bold: false,
  color: false,
  highlight: false,
  size: 15,
});
const jinju = [
  day(
    '진주에 와서 좋았던 첫 날',
    '진주성 성곽을 따라 걸으며 남강 풍경을 바라보니 마음이 편안해졌다.\n\n맛있는 진주냉면도 먹고 강변에서 사진도 남겼다. 저녁에는 반짝이는 야경까지 즐길 수 있어 하루가 알찬 진주 여행이었다.',
    0,
  ),
  day(
    '남강을 따라 천천히',
    '자전거를 타고 남강을 달린 뒤 카페에서 쉬었다. 시원한 커피와 강 풍경 덕분에 여유로운 하루였다.',
    1,
  ),
  day(
    '다음 여행을 약속하며',
    '아쉬운 마음으로 진주와 인사했다. 다음 여행도 함께하기로!',
    2,
  ),
];
export const makeDraft = (): Post => ({
  id: '',
  draftKey: `${Date.now()}-${Math.random()}`,
  owner: 'me',
  author: '민섭',
  title: '',
  city: '진주',
  start: 6,
  end: 8,
  days: [0, 1, 2]
    .map(() => day('', '', 0))
    .map((d) => ({ ...d, photos: [] })),
  mates: [],
  visibility: '전체공개',
  likes: 0,
  liked: false,
  comments: [],
});
export const initialState = {
  avatarUrl: null as string | null,
  name: '민섭',
  bio: '나만의 속도로 여행하는 사람',
  posts: [
    {
      id: 'jinju',
      owner: 'me',
      author: '민섭',
      title: '진주에 와서 좋았던 첫 날',
      city: '진주',
      start: 6,
      end: 8,
      days: jinju,
      mates: ['세민', '윤석', '찬민'],
      visibility: '전체공개',
      likes: 111,
      liked: false,
      comments: [{ name: '세민', text: '사진만 봐도 다시 가고 싶다!' }],
    },
    {
      id: 'busan',
      owner: 'me',
      author: '민섭',
      title: '부산 여행갔어요',
      city: '부산',
      start: 12,
      end: 14,
      days: [
        day(
          '부산 여행갔어요',
          '색색의 집들이 모인 골목을 걷고, 바다 앞에서 오랜 이야기를 나눴다.',
          3,
        ),
        day(
          '노을을 기다리는 시간',
          '오늘은 조금 느리게 걸었다. 바다를 바라보는 것만으로 충분했던 하루.',
          4,
        ),
        day('또 만나, 부산', '좋은 기억을 가득 담아 돌아간다.', 5),
      ],
      mates: ['윤석'],
      visibility: '친구공개',
      likes: 82,
      liked: false,
      comments: [],
    },
    {
      id: 'friend',
      owner: 'semin',
      author: '세민',
      title: '부산 골목에서 만난 작은 풍경',
      city: '부산',
      start: 20,
      end: 21,
      days: [
        day(
          '부산 골목에서 만난 작은 풍경',
          '모퉁이마다 다른 색과 다른 풍경을 만났다. 함께 걷는 여행이 참 좋다.',
          4,
        ),
        day('바다 옆 산책', '다음에 다시 오기로 약속했다.', 5),
      ],
      mates: ['민섭'],
      visibility: '전체공개',
      likes: 64,
      liked: false,
      comments: [],
    },
  ] as Post[],
  friends: ['세민', '윤석', '찬민', '은채'].map((name): Mate => ({
    name,
  })),
  received: [
    { name: '은서', code: 'EUNS26', status: 'pending' },
  ] as Request[],
  sent: [] as Request[],
  notices: [
    {
      id: 'notice-comment',
      type: 'comment',
      name: '세민',
      text: '사진만 봐도 다시 가고 싶다!',
      postId: 'jinju',
      read: false,
    },
    {
      id: 'notice-request',
      type: 'request',
      name: '은서',
      text: '메이트 요청을 보냈어요.',
      read: false,
    },
  ] as Notice[],
  draft: makeDraft(),
  deleted: null as Post | null,
  recent: ['진주 경상대 후문', '진주 시외버스 터미널'],
  notificationSettings: [true, true, true, false],
};
export type LoungeState = typeof initialState;
export type Action =
  | { type: 'reset-account' }
  | { type: 'loaded'; post: Post }
  | { type: 'friends'; friends: Mate[] }
  | { type: 'notices'; notices: Notice[]; append?: boolean }
  | { type: 'removed'; id: string }
  | {
      type: 'photo-location';
      day: number;
      photo: string;
      info: PhotoDetails;
      draftKey?: string;
    }
  | { type: 'server-posts'; posts: Post[] }
  | { type: 'saved'; post: Post }
  | {
      type: 'profile';
      name: string;
      bio: string;
      avatarUrl?: string | null;
    }
  | { type: 'like'; id: string }
  | { type: 'delete'; id: string }
  | { type: 'restore' }
  | {
      type: 'comment';
      id: string;
      name: string;
      text: string;
      noticeId: string;
    }
  | { type: 'read'; id?: string }
  | { type: 'send' }
  | {
      type: 'request';
      code: string;
      direction: 'received' | 'sent';
      status: Request['status'];
    }
  | { type: 'remove-friend'; name: string }
  | { type: 'draft'; draft: Post }
  | { type: 'draft-day'; day: number; fields: Partial<Day> }
  | { type: 'draft-editor'; day: number; blocks: DiaryBlock[]; visiblePhotos?: Day['photos']; draftKey: string }
  | { type: 'photo-remove'; day: number; photo: number | string }
  | { type: 'photos-add'; day: number; photos: (number | string)[]; details: Record<string, PhotoDetails>; draftKey: string }
  | { type: 'photo-details'; day: number; photo: number | string; info: PhotoDetails }
  | { type: 'recent'; values: string[] }
  | { type: 'toggle-notification'; index: number };
export function loungeReducer(s: LoungeState, a: Action): LoungeState {
  switch (a.type) {
    case 'friends':
      return { ...s, friends: a.friends };
    case 'reset-account':
      return {
        ...s,
        posts: [],
        draft: makeDraft(),
        name: '여행자',
        avatarUrl: null,
        bio: '',
        friends: [],
        notices: [],
        received: [],
        sent: [],
        deleted: null,
      };
    case 'notices':
      return {
        ...s,
        notices: a.append
          ? [
              ...s.notices,
              ...a.notices.filter(
                (n) => !s.notices.some((p) => p.id === n.id),
              ),
            ]
          : a.notices,
      };
    case 'loaded':
      return {
        ...s,
        posts: [a.post, ...s.posts.filter((p) => p.id !== a.post.id)],
      };
    case 'removed':
      return {
        ...s,
        posts: s.posts.filter((p) => p.id !== a.id),
        deleted: null,
      };
    case 'server-posts':
      return {
        ...s,
        posts: [
          ...s.posts,
          ...a.posts.filter(
            (post) => !s.posts.some((cached) => cached.id === post.id),
          ),
        ],
      };
    case 'saved':
      return {
        ...s,
        posts: [a.post, ...s.posts.filter((p) => p.id !== a.post.id)],
        draft: makeDraft(),
      };
    case 'profile':
      return {
        ...s,
        name: a.name,
        bio: a.bio,
        avatarUrl: a.avatarUrl === undefined ? s.avatarUrl : a.avatarUrl,
      };
    case 'like':
      return {
        ...s,
        posts: s.posts.map((p) =>
          p.id === a.id
            ? {
                ...p,
                liked: !p.liked,
                likes: p.likes + (p.liked ? -1 : 1),
              }
            : p,
        ),
      };
    case 'delete': {
      const p = s.posts.find((p) => p.id === a.id && p.owner === 'me');
      return p
        ? {
            ...s,
            deleted: p,
            posts: s.posts.filter((x) => x.id !== p.id),
          }
        : s;
    }
    case 'restore':
      return s.deleted
        ? { ...s, posts: [s.deleted, ...s.posts], deleted: null }
        : s;
    case 'comment': {
      const post = s.posts.find((p) => p.id === a.id);
      if (!post || !a.text.trim()) return s;
      const incoming = post.owner === 'me' && a.name !== s.name;
      return {
        ...s,
        posts: s.posts.map((p) =>
          p.id === a.id
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  { name: a.name, text: a.text.trim() },
                ],
              }
            : p,
        ),
        notices:
          incoming && s.notificationSettings[0]
            ? [
                {
                  id: a.noticeId,
                  type: 'comment',
                  name: a.name,
                  text: a.text.trim(),
                  postId: a.id,
                  read: false,
                },
                ...s.notices,
              ]
            : s.notices,
      };
    }
    case 'read':
      return {
        ...s,
        notices: s.notices.map((n) =>
          !a.id || n.id === a.id ? { ...n, read: true } : n,
        ),
      };
    case 'send':
      return s.friends.some((friend) => friend.name === '세준') ||
        s.sent.some((r) => r.code === 'TRIP26' && r.status === 'pending')
        ? s
        : {
            ...s,
            sent: [
              { name: '세준', code: 'TRIP26', status: 'pending' },
              ...s.sent.filter((r) => r.code !== 'TRIP26'),
            ],
          };
    case 'request': {
      const request = s[a.direction].find(
        (r) => r.code === a.code && r.status === 'pending',
      );
      if (!request) return s;
      const accepted = a.status === 'accepted';
      return {
        ...s,
        [a.direction]: s[a.direction].map((r) =>
          r.code === a.code ? { ...r, status: a.status } : r,
        ),
        friends:
          accepted &&
          !s.friends.some((friend) => friend.name === request.name)
            ? [
                ...s.friends,
                { name: request.name, avatarUrl: request.avatarUrl },
              ]
            : s.friends,
        notices:
          accepted && a.direction === 'sent'
            ? [
                {
                  id: 'accepted-' + a.code,
                  type: 'accepted',
                  name: request.name,
                  avatarUrl: request.avatarUrl,
                  text: '이제 메이트가 되었어요.',
                  read: false,
                },
                ...s.notices,
              ]
            : s.notices.map((n) =>
                n.type === 'request' && n.name === request.name
                  ? { ...n, read: true }
                  : n,
              ),
      };
    }
    case 'remove-friend':
      return {
        ...s,
        friends: s.friends.filter((friend) => friend.name !== a.name),
      };
    case 'photos-add': {
      if (a.draftKey !== (s.draft.draftKey || s.draft.id)) return s;
      return {
        ...s,
        draft: {
          ...s.draft,
          days: s.draft.days.map((d, i) => {
            if (i !== a.day) return d;
            const added = [...new Set(a.photos)]
              .filter((photo) => !d.photos.includes(photo))
              .slice(0, Math.max(0, 20 - d.photos.length));
            const photoDetails = { ...d.photoDetails };
            for (const photo of added) photoDetails[photo] = a.details[photo];
            return { ...d, photos: [...d.photos, ...added], photoDetails };
          }),
        },
      };
    }
    case 'draft-editor':
      if (a.draftKey !== (s.draft.draftKey || s.draft.id)) return s;
      return {
        ...s,
        draft: {
          ...s.draft,
          days: s.draft.days.map((d, i) => {
            if (i !== a.day) return d;
            // An editor may remove a photo it has seen, but may never restore one
            // or remove a newly added photo that has not reached it yet.
            const inDocument = new Set(a.blocks.flatMap((block) => block.type === 'photo' ? [block.photo] : []));
            const photos = d.photos.filter((photo) => !a.visiblePhotos?.includes(photo) || inDocument.has(photo));
            const photoDetails = { ...d.photoDetails };
            for (const photo of d.photos) if (!photos.includes(photo)) delete photoDetails[photo];
            const blocks = a.blocks.filter((block) => block.type !== 'photo' || photos.includes(block.photo));
            const body = blocks.filter((block) => block.type === 'text')
              .map((block) => block.runs.map((run) => run.text).join('')).join('\n');
            return { ...d, blocks, body, photos, photoDetails };
          }),
        },
      };
    case 'photo-remove':
      return {
        ...s,
        draft: {
          ...s.draft,
          days: s.draft.days.map((d, i) => {
            if (i !== a.day) return d;
            const photoDetails = { ...d.photoDetails };
            delete photoDetails[a.photo];
            return {
              ...d,
              photos: d.photos.filter((photo) => photo !== a.photo),
              photoDetails,
              blocks: d.blocks?.filter((block) => block.type !== 'photo' || block.photo !== a.photo),
            };
          }),
        },
      };
    case 'photo-location':
      if (a.draftKey && a.draftKey !== (s.draft.draftKey || s.draft.id)) return s;
      return {
        ...s,
        draft: {
          ...s.draft,
          days: s.draft.days.map((d, i) =>
            i === a.day &&
            d.photos.includes(a.photo) &&
            !d.photoDetails?.[a.photo]?.locationSource
              ? {
                  ...d,
                  photoDetails: { ...d.photoDetails, [a.photo]: a.info },
                }
              : d,
          ),
        },
      };
    case 'draft-day':
      return {
        ...s,
        draft: {
          ...s.draft,
          days: s.draft.days.map((d, i) =>
            i === a.day ? {
              ...d,
              ...a.fields,
              photoDetails: a.fields.photoDetails
                ? { ...d.photoDetails, ...a.fields.photoDetails }
                : d.photoDetails,
            } : d,
          ),
        },
      };
    case 'photo-details':
      return {
        ...s,
        draft: {
          ...s.draft,
          days: s.draft.days.map((d, i) =>
            i === a.day && d.photos.includes(a.photo) ? {
              ...d,
              photoDetails: {
                ...d.photoDetails,
                [a.photo]: { ...d.photoDetails?.[a.photo], ...a.info },
              },
            } : d,
          ),
        },
      };
    case 'draft':
      return { ...s, draft: a.draft };
    case 'recent':
      return { ...s, recent: a.values };
    case 'toggle-notification':
      return {
        ...s,
        notificationSettings: s.notificationSettings.map((v, i) =>
          i === a.index ? !v : v,
        ),
      };
  }
}
const Context = createContext<{
  state: LoungeState;
  dispatch: React.Dispatch<Action>;
  serverError: string;
  sessionRestore: 'loading' | 'ready' | 'failed';
  retrySessionRestore: () => void;
  retryConnection: () => Promise<void>;
  loadPost: (id: string) => Promise<void>;
  loadFriends: () => Promise<void>;
  loadNotices: (page?: number) => Promise<number>;
} | null>(null);
export function LoungeProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(loungeReducer, {
    ...initialState,
    posts: [],
    friends: [],
    received: [],
    sent: [],
    notices: [],
    name: '여행자',
  });
  const session = useSession();
  const userId = session?.user.id;
  const [serverError, setServerError] = useState('');
  const [sessionRestore, setSessionRestore] = useState<'loading' | 'ready' | 'failed'>('loading');
  const restoreSavedSession = useCallback(() => {
    void restoreSession().then(
      () => setSessionRestore('ready'),
      (error) => {
        setServerError(error instanceof Error ? error.message : '서버 연결 실패');
        setSessionRestore('failed');
      },
    );
  }, []);
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.location?.pathname === '/auth/callback'
    )
      return;
    restoreSavedSession();
  }, [restoreSavedSession]);
  const account = useRef(userId);
  useEffect(() => {
    account.current = userId;
    return () => {
      account.current = undefined;
    };
  }, [userId]);
  const loadFriends = useCallback(async () => {
    if (!userId) return;
    const friends = await getFriends();
    if (account.current === userId)
      dispatch({ type: 'friends', friends });
  }, [userId]);
  const loadNotices = useCallback(
    async (page = 1) => {
      if (!userId) return 0;
      const reply = await getNotifications(page);
      if (account.current === userId)
        dispatch({
          type: 'notices',
          notices: reply.notices,
          append: page > 1,
        });
      return reply.total;
    },
    [userId],
  );
  const retryConnection = useCallback(async () => {
    try {
      const restored = await restoreSession();
      if (!restored) {
        setServerError('');
        return;
      }
      const profile = await getProfile();
      if (account.current !== restored.user.id) return;
      dispatch({
        type: 'profile',
        name: profile.nickname,
        bio: profile.bio || '',
        avatarUrl: profile.avatar_url,
      });
      setServerError('');
    } catch (e) {
      setServerError(e instanceof Error ? e.message : '서버 연결 실패');
    }
  }, []);
  const loadPost = useCallback(
    async (id: string) => {
      if (!userId) throw new Error('로그인 후 이용해 주세요.');
      const post = await getPost(id, userId);
      if (account.current === userId) dispatch({ type: 'loaded', post });
    },
    [userId],
  );
  useEffect(() => {
    let active = true;
    dispatch({ type: 'reset-account' });
    if (userId) {
      getProfile().then(
        (profile) => {
          if (!active) return;
          dispatch({
            type: 'profile',
            name: profile.nickname,
            bio: profile.bio || '',
            avatarUrl: profile.avatar_url,
          });
          setServerError('');
        },
        (e) => {
          if (active) setServerError(e.message);
        },
      );
    }
    return () => {
      active = false;
    };
  }, [userId]);
  return (
    <Context.Provider
      value={{
        state,
        dispatch,
        serverError,
        sessionRestore,
        retrySessionRestore: () => {
          setSessionRestore('loading');
          restoreSavedSession();
        },
        retryConnection,
        loadPost,
        loadNotices,
        loadFriends,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useLounge() {
  const value = useContext(Context);
  if (!value) throw new Error('LoungeProvider is missing');
  return value;
}
