import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';

export const backendUrl = (
  (Platform.OS !== 'web' && process.env.EXPO_PUBLIC_NATIVE_BACKEND_URL) ||
  process.env.EXPO_PUBLIC_BACKEND_URL ||
  ''
).replace(/\/$/, '');
const refreshKey = 'triplounge.refresh';
const oauthKey = 'triplounge.oauth';
type Session = {
  accessToken: string;
  expiresAt: number;
  user: { id: string; email?: string };
};
let session: Session | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export function useSession() {
  return useSyncExternalStore(
    subscribe,
    () => session,
    () => null,
  );
}
function updateSession(next: Session | null) {
  session = next;
  listeners.forEach((listener) => listener());
}

async function authReply<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const reply = await response.json();
  if (__DEV__ && !response.ok)
    console.info('[auth] 서버 오류:', response.status, reply.error?.code, reply.error?.message);
  if (!response.ok)
    throw Object.assign(
      new Error(reply.error?.message || '로그인 요청에 실패했어요.'),
      { status: response.status },
    );
  return reply.data;
}

function checkBackendUrl() {
  if (!backendUrl)
    throw new Error('로그인 서버 주소가 아직 설정되지 않았어요.');
  if (
    Platform.OS !== 'web' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(new URL(backendUrl).hostname)
  )
    throw new Error(
      '앱용 서버 주소를 설정해 주세요. 아이폰의 localhost는 Mac에 연결되지 않아요.',
    );
}

async function authRequest<T>(
  path: string,
  body?: unknown,
  method = body === undefined ? 'GET' : 'POST',
  headers: Record<string, string> = {},
): Promise<T> {
  checkBackendUrl();
  return authReply<T>(
    await fetch(backendUrl + path, {
      method,
      credentials: Platform.OS === 'web' ? 'include' : 'omit',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    }),
  );
}

async function saveNativeSession(next: Session & { refreshToken: string }) {
  await SecureStore.setItemAsync(
    refreshKey,
    JSON.stringify({ backendUrl, refreshToken: next.refreshToken }),
  );
  return {
    accessToken: next.accessToken,
    expiresAt: next.expiresAt,
    user: next.user,
  };
}

export const getAuthConfig = () =>
  authRequest<{ appleEnabled: boolean }>('/auth/web/config');
let renewing: Promise<Session | null> | null = null;
export function restoreSession(): Promise<Session | null> {
  if (!backendUrl) return Promise.resolve(null);
  if (renewing) return renewing;
  renewing = (async () => {
    if (Platform.OS === 'web')
      return authRequest<Session>('/auth/web/session/refresh', {});
    const stored = await SecureStore.getItemAsync(refreshKey);
    if (!stored) return null;
    const saved = JSON.parse(stored);
    if (saved.backendUrl !== backendUrl) return null;
    const next = await authRequest<Session & { refreshToken: string }>(
      '/auth/sessions/refresh',
      { refreshToken: saved.refreshToken },
    );
    return saveNativeSession(next);
  })()
    .then((next) => {
      updateSession(next);
      return next;
    })
    .catch(async (error) => {
      if (error.status !== 401) throw error;
      if (Platform.OS !== 'web') await SecureStore.deleteItemAsync(refreshKey);
      updateSession(null);
      return null;
    })
    .finally(() => {
      renewing = null;
    });
  return renewing;
}

export async function apiRequest<T>(
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<T> {
  if (!session) throw new Error('로그인 후 이용해 주세요.');
  if (session.expiresAt * 1000 < Date.now() + 30000) await restoreSession();
  const send = () => {
    if (!session) throw new Error('로그인이 만료됐어요. 다시 로그인해 주세요.');
    return fetch(backendUrl + path, {
      method,
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        ...(body instanceof FormData
          ? {}
          : { 'Content-Type': 'application/json' }),
      },
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  };
  let response = await send();
  if (response.status === 401) {
    await restoreSession();
    response = await send();
  }
  if (response.status === 204) return undefined as T;
  const reply = await response.json();
  if (!response.ok)
    throw new Error(reply.error?.message || '요청을 처리하지 못했어요.');
  return reply.data;
}

export async function signIn(provider: 'google' | 'kakao' | 'apple') {
  if (Platform.OS === 'web') {
    const { url } = await authRequest<{ url: string }>(
      `/auth/oauth/${provider}`,
    );
    window.location.assign(url);
    return false;
  }
  checkBackendUrl();
  if (__DEV__) console.info('[auth] 로그인 시작:', backendUrl);
  const response = await fetch(`${backendUrl}/auth/oauth/${provider}`, {
    credentials: 'omit',
    signal: AbortSignal.timeout(20000),
  });
  const { url } = await authReply<{ url: string }>(response);
  // PKCE 인증 쿠키는 앱의 요청과 인증 브라우저가 공유하지 않으므로 코드 교환 때 직접 전달한다.
  const cookie = response.headers
    .get('set-cookie')
    ?.match(/trip_lounge_oauth=[^;,]+/)?.[0];
  if (__DEV__)
    console.info('[auth] 인증 쿠키 수신:', Boolean(cookie));
  if (!cookie)
    throw new Error(
      '로그인 인증 쿠키를 받지 못했어요. 서버 응답을 확인해 주세요.',
    );
  await SecureStore.setItemAsync(
    oauthKey,
    JSON.stringify({ backendUrl, cookie }),
  );
  const redirectUrl = Linking.createURL('auth/callback');
  if (__DEV__) console.info('[auth] Supabase Redirect URL:', redirectUrl);
  const oauthUrl = new URL(url);
  oauthUrl.searchParams.set('redirect_to', redirectUrl);
  const result = await WebBrowser.openAuthSessionAsync(
    oauthUrl.toString(),
    redirectUrl,
  );
  if (result.type !== 'success') {
    if (completing) {
      await completing;
      return true;
    }
    await SecureStore.deleteItemAsync(oauthKey);
    return false;
  }
  const callback = new URL(result.url);
  const expected = new URL(redirectUrl);
  if (
    callback.protocol !== expected.protocol ||
    callback.host !== expected.host ||
    callback.pathname !== expected.pathname
  )
    throw new Error('로그인 복귀 주소가 일치하지 않아요.');
  const error =
    callback.searchParams.get('error_description') ||
    callback.searchParams.get('error');
  if (error) throw new Error(error);
  await completeSignIn(callback.searchParams.get('code') || '');
  return true;
}
let completing: Promise<void> | null = null;
export function completeSignIn(code: string): Promise<void> {
  if (completing) return completing;
  completing = (async () => {
    if (!code)
      throw new Error('로그인 인증 코드가 없어요. 다시 로그인해 주세요.');
    if (Platform.OS === 'web') {
      updateSession(await authRequest<Session>('/auth/web/session', { code }));
      return;
    }
    const stored = await SecureStore.getItemAsync(oauthKey);
    const pending = stored && JSON.parse(stored);
    if (!pending || pending.backendUrl !== backendUrl)
      throw new Error(
        '로그인을 시작한 정보가 없어요. 앱에서 다시 로그인해 주세요.',
      );
    if (__DEV__)
      console.info('[auth] 인증 코드 교환:', {
        backendUrl,
        hasCode: Boolean(code),
        hasCookie: Boolean(pending.cookie),
      });
    const next = await authRequest<Session & { refreshToken: string }>(
      '/auth/sessions',
      { code },
      'POST',
      { Cookie: pending.cookie },
    );
    updateSession(await saveNativeSession(next));
    await SecureStore.deleteItemAsync(oauthKey);
  })();
  return completing;
}
export function resetSignIn() {
  completing = null;
}
export async function signOut() {
  if (Platform.OS === 'web') {
    await authRequest('/auth/web/logout', {});
    updateSession(null);
    return;
  }
  try {
    if (session)
      await authRequest('/auth/sessions/current', undefined, 'DELETE', {
        Authorization: `Bearer ${session.accessToken}`,
      });
  } finally {
    await SecureStore.deleteItemAsync(refreshKey);
    await SecureStore.deleteItemAsync(oauthKey);
    resetSignIn();
    updateSession(null);
  }
}
