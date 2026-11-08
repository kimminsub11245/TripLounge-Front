import type { Post } from '../lounge/store';
import { readPost, type StoredPost } from '../diary/post-model';

const backendUrl =
  (process.env.EXPO_PUBLIC_SHARE_API_URL ||
    process.env.EXPO_PUBLIC_BACKEND_URL || '').replace(/\/$/, '');

export async function getSharedPost(
  id: string,
  signal: AbortSignal,
): Promise<Post> {
  if (!/^\d+$/.test(id)) throw new Error('올바르지 않은 일기 링크예요.');
  if (!backendUrl)
    throw new Error(
      '일기 서버에 연결할 준비 중이에요. 잠시 후 다시 방문해 주세요.',
    );
  const response = await fetch(`${backendUrl}/shared/posts/${id}`, {
    credentials: 'omit',
    cache: 'no-store',
    signal,
  });
  if (response.status === 401 || response.status === 403)
    throw new Error('공개되지 않았거나 아직 공유할 수 없는 일기예요.');
  if (response.status === 404)
    throw new Error('삭제되었거나 찾을 수 없는 일기예요.');
  if (!response.ok)
    throw new Error('일기를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
  const reply: { data: StoredPost } = await response.json();
  if (reply.data.visibility !== 'PUBLIC')
    throw new Error('공개되지 않은 일기예요.');
  return readPost(reply.data, '');
}
