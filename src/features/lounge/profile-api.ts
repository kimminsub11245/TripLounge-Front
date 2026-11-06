import { Platform } from 'react-native';
import type { ImagePickerAsset } from 'expo-image-picker';
import { apiRequest } from '../auth/session';

export type Profile = {
  id: string;
  nickname: string;
  bio: string | null;
  avatar_url: string | null;
};
export const getProfile = () => apiRequest<Profile>('/users/me');
export const updateProfile = (
  nickname: string,
  bio: string,
  avatarUrl: string | null,
) => apiRequest<Profile>('/users/me', 'PATCH', { nickname, bio, avatarUrl });

export async function uploadAvatar(asset: ImagePickerAsset) {
  if ((asset.fileSize || 0) > 5 * 1024 * 1024)
    throw new Error('프로필 사진은 5MB 이하로 선택해 주세요.');
  const form = new FormData();
  if (Platform.OS === 'web') {
    const image = asset.file || (await (await fetch(asset.uri)).blob());
    form.append('image', image, asset.fileName || 'avatar.jpg');
  } else {
    form.append('image', {
      uri: asset.uri,
      name: asset.fileName || 'avatar.jpg',
      type: asset.mimeType || 'image/jpeg',
    } as unknown as Blob);
  }
  return apiRequest<{ id: string; avatar_url: string }>(
    '/users/me/avatar',
    'POST',
    form,
  );
}
