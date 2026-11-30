import { dayBlocks } from '../diary/diary-document';
import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';
import { apiRequest } from '@/features/auth/session';
import type { Post } from './store';
import { readPost, visibility, type StoredPost } from '../diary/post-model';

type UploadedPhoto = {
  imageUrl: string;
  takenAt?: string;
  latitude?: number;
  longitude?: number;
  address?: string | null;
};
// Database timestamps can contain +00:00; the write API accepts UTC ISO strings.
function utcTimestamp(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
}
const uploadedPhotos = new Map<string, UploadedPhoto>();
const uploadingPhotos = new Map<string, Promise<UploadedPhoto>>();
const selected = new Map<string, ImagePickerAsset>();
export function rememberUpload(asset: ImagePickerAsset) {
  selected.set(asset.uri, asset);
}
export function uploadPostPhoto(uri: string): Promise<UploadedPhoto> {
  const cached = uploadedPhotos.get(uri);
  if (cached) return Promise.resolve(cached);
  const pending = uploadingPhotos.get(uri);
  if (pending) return pending;
  const upload = (async () => {
    const asset = selected.get(uri);
    if (!asset) throw new Error('저장할 사진을 다시 선택해 주세요.');
    const form = new FormData();
    if (Platform.OS === 'web') {
      const file = asset.file || (await (await fetch(asset.uri)).blob());
      form.append('image', file, asset.fileName || 'photo.jpg');
    } else {
      form.append('image', new File(asset.uri), asset.fileName || 'photo.jpg');
    }
    const photo = await apiRequest<UploadedPhoto>(
      '/posts/images',
      'POST',
      form,
    );
    uploadedPhotos.set(uri, photo);
    return photo;
  })().finally(() => uploadingPhotos.delete(uri));
  uploadingPhotos.set(uri, upload);
  return upload;
}
type FeedPost = {
  id: number;
  created_at?: string | null;
  createdAt?: string | null;
  user_id: string;
  title: string | null;
  start_date: string;
  end_date: string;
  visibility: string;
  image_url?: string | null;
  preview_images?: string[];
  author?: { nickname: string; avatar_url?: string | null } | null;
  mates?: { id: string }[];
  like_count?: number;
  likeCount?: number;
  liked?: boolean;
  likedByMe?: boolean;
};
export async function getPosts(
  scope: 'ALL' | 'ME',
  page: number,
  userId: string,
  query = '',
  options: { oldest?: boolean; total?: number } = {},
) {
  const readPage = (number: number) => apiRequest<{ items: FeedPost[]; total: number }>(
    `/posts?scope=${scope}&sort=LATEST&page=${number}&limit=20${query ? `&q=${encodeURIComponent(query)}` : ''}`,
  );
  let feed: { items: FeedPost[]; total: number };
  if (options.oldest) {
    // The API supports LATEST only. Read its pages from the end for oldest first.
    const first = options.total === undefined ? await readPage(1) : undefined;
    const total = options.total ?? first!.total;
    const lastPage = Math.max(1, Math.ceil(total / 20));
    const serverPage = lastPage - page + 1;
    const result = serverPage < 1
      ? { items: [], total }
      : serverPage === 1 && first ? first : await readPage(serverPage);
    feed = { items: result.items.slice().reverse(), total };
  } else {
    feed = await readPage(page);
  }
  const posts = feed.items.map((item) => {
    const pictures = item.preview_images?.length
      ? item.preview_images
      : item.image_url
        ? [item.image_url]
        : [];
    const post = readPost(
      {
        id: item.id,
        created_at: item.created_at ?? item.createdAt,
        user_id: item.user_id,
        start_date: item.start_date,
        end_date: item.end_date,
        visibility: item.visibility,
        post_members: (item.mates || []).map((mate) => ({ user_id: mate.id })),
        post_days: [
          {
            id: 0,
            day_number: 1,
            date: item.start_date,
            title: item.title || '여행일기',
            content: '',
            post_photos: pictures.map((image_url, order_index) => ({
              image_url,
              order_index,
            })),
          },
        ],
      },
      userId,
    );
    return {
      ...post,
      author: item.author?.nickname || post.author,
      authorAvatarUrl: item.author?.avatar_url,
      likes: item.likeCount ?? item.like_count ?? 0,
      liked: item.likedByMe ?? item.liked ?? false,
    };
  });
  return { posts, total: feed.total };
}

export async function getPopularPosts(
  scope: 'ALL' | 'ME',
  userId: string,
  isCurrent: () => boolean = () => true,
) {
  const first = await getPosts(scope, 1, userId);
  const posts = first.posts.slice();
  const pages = Math.ceil(first.total / 20);
  // Compare the whole feed; only two page requests run at a time.
  for (let page = 2; page <= pages; page += 2) {
    if (!isCurrent()) throw new Error('목록 조회를 취소했어요.');
    const batch = await Promise.all(
      Array.from({ length: Math.min(2, pages - page + 1) }, (_, offset) =>
        getPosts(scope, page + offset, userId),
      ),
    );
    for (const result of batch) posts.push(...result.posts);
  }
  if (!isCurrent()) throw new Error('목록 조회를 취소했어요.');
  const unique = Array.from(new Map(posts.map((post) => [post.id, post])).values());
  unique.sort((a, b) => b.likes - a.likes);
  return { posts: unique, total: unique.length };
}

export async function getPost(id: string, userId: string) {
  return readPost(await apiRequest<StoredPost>(`/posts/${id}`), userId);
}
export const deletePost = (id: string) => apiRequest(`/posts/${id}`, 'DELETE');
export async function savePost(draft: Post, userId: string) {
  if (!draft.startDate || !draft.endDate)
    throw new Error('여행 날짜를 선택해 주세요.');
  const days = [];
  for (const [index, day] of draft.days.entries()) {
    if (!day.title.trim() || !day.body.trim())
      throw new Error(`${index + 1}일차의 제목과 내용을 입력해 주세요.`);
    const photos: {
      imageUrl: string;
      takenAt?: string;
      placeName?: string;
      address: string | null;
      latitude: number | null;
      longitude: number | null;
      orderIndex: number;
    }[] = [];
    for (const [orderIndex, ref] of day.photos.entries()) {
      if (typeof ref !== 'string')
        throw new Error('예시 사진 대신 사진첩에서 사진을 선택해 주세요.');
      const uploaded =
        uploadedPhotos.get(ref) ||
        (!/^https?:\/\//.test(ref) ? await uploadPostPhoto(ref) : undefined);
      const imageUrl = uploaded?.imageUrl || ref;
      const info = day.photoDetails?.[ref];
      const manual = info?.locationSource === 'manual';
      const photoDate = day.date || draft.startDate;
      const recordedAt = utcTimestamp(info?.takenAt || uploaded?.takenAt);
      const recordedTime = recordedAt
        ? new Date(recordedAt).toLocaleTimeString('ko-KR', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          })
        : '';
      const takenAt =
        info?.time &&
        info.time !== recordedTime &&
        /^\d{2}:\d{2}$/.test(info.time)
          ? new Date(`${photoDate}T${info.time}:00`).toISOString()
          : recordedAt;
      photos.push({
        imageUrl,
        takenAt,
        placeName: info?.place || undefined,
        address: info?.address || (manual ? null : uploaded?.address) || null,
        latitude:
          info?.latitude ?? (manual ? null : uploaded?.latitude) ?? null,
        longitude:
          info?.longitude ?? (manual ? null : uploaded?.longitude) ?? null,
        orderIndex,
      });
      if ((info?.place?.length || 0) > 255 || (photos.at(-1)?.address?.length || 0) > 255)
        throw new Error(`${index + 1}일차 사진 ${orderIndex + 1}의 장소·주소는 255자 이내로 입력해 주세요.`);
    }
    days.push({
      dayNumber: index + 1,
      date:
        day.date ||
        new Date(Date.parse(draft.startDate) + index * 86400000)
          .toISOString()
          .slice(0, 10),
      title: day.title,
      content: JSON.stringify({
        format: 'triplounge',
        version: 2,
        blocks: dayBlocks(day).map((block) =>
          block.type === 'photo'
            ? {
                ...block,
                photo: photos[day.photos.indexOf(block.photo)]?.imageUrl,
              }
            : block,
        ),
        body: day.body,
        city: draft.city,
        bold: day.bold,
        color: day.color,
        highlight: day.highlight,
        size: day.size,
      }),
      photos,
    });
  }
  const payload = {
    startDate: draft.startDate,
    endDate: draft.endDate,
    visibility: visibility[draft.visibility as keyof typeof visibility],
    memberIds: draft.memberIds || [],
    days,
  };
  const saved = await apiRequest<{ id: number; created_at?: string; createdAt?: string }>(
    draft.id ? `/posts/${draft.id}` : '/posts',
    draft.id ? 'PATCH' : 'POST',
    payload,
  );
  const post = readPost(
    {
      id: saved.id,
      created_at: saved.created_at ?? saved.createdAt ?? draft.createdAt,
      user_id: userId,
      start_date: payload.startDate,
      end_date: payload.endDate,
      visibility: payload.visibility,
      post_members: payload.memberIds.map((user_id) => ({ user_id })),
      post_days: days.map((day, index) => ({
        id: index,
        day_number: day.dayNumber,
        date: day.date,
        title: day.title,
        content: day.content,
        post_photos: day.photos.map((photo) => ({
          image_url: photo.imageUrl,
          taken_at: photo.takenAt,
          place_name: photo.placeName,
          address: photo.address ?? undefined,
          latitude: photo.latitude ?? undefined,
          longitude: photo.longitude ?? undefined,
          order_index: photo.orderIndex,
        })),
      })),
    },
    userId,
  );
  for (const day of draft.days)
    for (const photo of day.photos)
      if (typeof photo === 'string') {
        selected.delete(photo);
        uploadedPhotos.delete(photo);
      }
  return post;
}

export const setPostLike = (id: string, liked: boolean) =>
  apiRequest<void>(`/posts/${id}/likes/me`, liked ? 'PUT' : 'DELETE');
