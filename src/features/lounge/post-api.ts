import { Platform } from 'react-native';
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
    } else
      form.append('image', {
        uri: asset.uri,
        name: asset.fileName || 'photo.jpg',
        type: asset.mimeType || 'image/jpeg',
      } as unknown as Blob);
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
    const photos = [];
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
      const recordedAt = info?.takenAt || uploaded?.takenAt;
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
  const saved = await apiRequest<{ id: number }>(
    draft.id ? `/posts/${draft.id}` : '/posts',
    draft.id ? 'PATCH' : 'POST',
    payload,
  );
  const post = readPost(
    {
      id: saved.id,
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
