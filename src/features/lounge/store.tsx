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
import { makeDraft } from './draft';
import { draftReducer } from './draft-reducer';
import { postReducer } from './post-reducer';
import { mateReducer } from './mate-reducer';
import { noticeReducer } from './notice-reducer';
import type { Action, LoungeState } from './types';

export { makeDraft };
export type { Action, Day, LoungeState, Mate, Notice, PhotoDetails, Post, Request } from './types';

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

export const initialState: LoungeState = {
  avatarUrl: null,
  name: '여행자',
  bio: '',
  posts: [],
  friends: [],
  received: [],
  sent: [],
  notices: [],
  draft: makeDraft(),
  deleted: null,
  recent: [],
  notificationSettings: [true, true, true, false],
};

export function loungeReducer(state: LoungeState, action: Action): LoungeState {
  switch (action.type) {
    case 'photos-add':
    case 'draft-editor':
    case 'photo-remove':
    case 'photo-location':
    case 'draft-day':
    case 'photo-details':
    case 'draft':
      return draftReducer(state, action);
    case 'loaded':
    case 'removed':
    case 'server-posts':
    case 'saved':
    case 'like':
    case 'delete':
    case 'restore':
    case 'comment':
      return postReducer(state, action);
    case 'friends':
    case 'send':
    case 'request':
    case 'remove-friend':
      return mateReducer(state, action);
    case 'notices':
    case 'read':
    case 'toggle-notification':
      return noticeReducer(state, action);
    case 'reset-account':
      return {
        ...state,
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
    case 'profile':
      return {
        ...state,
        name: action.name,
        bio: action.bio,
        avatarUrl: action.avatarUrl === undefined ? state.avatarUrl : action.avatarUrl,
      };
    case 'recent':
      return { ...state, recent: action.values };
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
  const [state, dispatch] = useReducer(loungeReducer, initialState);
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
