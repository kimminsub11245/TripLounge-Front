import Constants from 'expo-constants';
import { Platform } from 'react-native';
import type { ImagePickerAsset } from 'expo-image-picker';
import type { Post } from './store';

const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
export const apiUrl = configured || (Platform.OS === 'web' ? 'http://localhost:3001' : devHost && !devHost.includes('exp.direct') ? `http://${devHost}:3001` : '');
const selected = new Map<string, ImagePickerAsset>();
export function rememberPhoto(asset: ImagePickerAsset) { selected.set(asset.uri, asset); return asset.uri; }
export function photoUri(uri: string) { return uri.startsWith('/uploads/') ? apiUrl + uri : uri; }

async function request<T>(path: string, method = 'GET', payload?: unknown): Promise<T> {
  if (!apiUrl) throw new Error('EXPO_PUBLIC_API_URL에 맥의 서버 주소를 설정해 주세요.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(apiUrl + path, { method, signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: payload === undefined ? undefined : JSON.stringify(payload) });
    const result = await res.json();
    if (!res.ok || !result.success) throw new Error(result.error?.message || '저장 요청이 실패했습니다.');
    return result.data;
  } catch (error) {
    if (error instanceof TypeError || (error instanceof Error && error.name === 'AbortError')) throw new Error(`서버에 연결할 수 없어요. 백엔드 npm run mock 실행과 같은 Wi-Fi 연결을 확인해 주세요. (${apiUrl})`);
    throw error;
  } finally { clearTimeout(timer); }
}
export const listMockPosts = () => request<Post[]>('/posts');

// This adapter is intentionally for the local mock contract, not Supabase authentication.
export async function saveMockPost(draft: Post, author: string): Promise<Post> {
  const uploaded = new Map<string, string>();
  const days: Post['days'] = [];
  for (const day of draft.days) {
    const photos: (string | number)[] = [];
    const photoDetails: NonNullable<typeof day.photoDetails> = {};
    for (const ref of day.photos) {
      let saved = ref;
      if (typeof ref === 'string' && !ref.startsWith('/uploads/')) {
        let url = uploaded.get(ref);
        if (!url) {
          const asset = selected.get(ref);
          if (!asset?.base64) throw new Error('사진을 다시 선택해 주세요.');
          const result = await request<{ imageUrl: string }>('/posts/images', 'POST', { base64: asset.base64 });
          url = result.imageUrl; uploaded.set(ref, url);
        }
        saved = url;
      }
      photos.push(saved);
      if (day.photoDetails?.[ref]) photoDetails[saved] = day.photoDetails[ref];
    }
    days.push({ ...day, photos, photoDetails });
  }
  const saved = await request<Post>(draft.id.startsWith('mock-') ? `/posts/${draft.id}` : '/posts', draft.id.startsWith('mock-') ? 'PUT' : 'POST', { ...draft, author, days });
  for (const uri of uploaded.keys()) selected.delete(uri);
  return saved;
}

export type PlaceResult = { id: string; place: string; address: string; latitude: number; longitude: number };
export const searchPlaces = (query: string, kind: "keyword" | "address") => request<PlaceResult[]>(`/places?query=${encodeURIComponent(query)}&kind=${kind}`);

export const addressAt = (latitude:number, longitude:number) => request<Omit<import('./store').PhotoDetails,'time'> | null>(`/places/reverse?latitude=${latitude}&longitude=${longitude}`);
