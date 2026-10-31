import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

export const backendUrl =
  process.env.EXPO_PUBLIC_BACKEND_URL?.replace(/\/$/, '') || '';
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

async function authRequest<T>(path: string, body?: unknown): Promise<T> {
  if (!backendUrl)
    throw new Error('로그인 서버 주소가 아직 설정되지 않았어요.');
  const response = await fetch(backendUrl + path, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  if (response.status === 204) return undefined as T;
  const reply = await response.json();
  if (!response.ok)
    throw Object.assign(
      new Error(reply.error?.message || '로그인 요청에 실패했어요.'),
      { status: response.status },
    );
  return reply.data;
}

export const getAuthConfig = () =>
  authRequest<{ appleEnabled: boolean }>('/auth/web/config');
let renewing: Promise<Session | null> | null = null;
export function restoreSession(): Promise<Session | null> {
  if (Platform.OS !== 'web' || !backendUrl) return Promise.resolve(null);
  if (renewing) return renewing;
  renewing = authRequest<Session>('/auth/web/session/refresh', {})
    .then((next) => {
      updateSession(next);
      return next;
    })
    .catch((error) => {
      if (error.status !== 401) throw error;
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
  if (Platform.OS !== 'web')
    throw new Error(
      '앱 로그인은 연결 준비 중이에요. 지금은 웹에서 로그인해 주세요.',
    );
  const { url } = await authRequest<{ url: string }>(`/auth/oauth/${provider}`);
  window.location.assign(url);
}
let completing: Promise<void> | null = null;
export function completeSignIn(code: string): Promise<void> {
  if (Platform.OS !== 'web')
    return Promise.reject(new Error('앱 로그인은 연결 준비 중이에요.'));
  if (completing) return completing;
  completing = (async () => {
    if (!code)
      throw new Error('로그인 인증 코드가 없어요. 다시 로그인해 주세요.');
    updateSession(await authRequest<Session>('/auth/web/session', { code }));
  })();
  return completing;
}
export function resetSignIn() {
  completing = null;
}
export async function signOut() {
  await authRequest('/auth/web/logout', {});
  updateSession(null);
}
